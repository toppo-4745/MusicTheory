import { assertInteger } from "../tools/tools.js";
import { Interval } from "./interval.js";

export class Note {
    static NATURAL = Object.freeze([
        "C", "D", "E", "F", "G", "A", "B"
    ]);

    static NATURAL_TO_SEMITONE = Object.freeze({
        C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11
    });

    static SEMITONE_TO_NOTE = Object.freeze([
        "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"
    ]);

    static MAX_ACCIDENTAL = 2;

    static NOTE_NAME_RE = new RegExp(
        `(?<note>(?<letter>[A-G])(?<accidental>#{1,${Note.MAX_ACCIDENTAL}}|b{1,${Note.MAX_ACCIDENTAL}}|))`
    );

    // 0~11 に正規化（負の数にも対応）
    static mod12(n) {
        return ((n % 12) + 12) % 12;
    }

    // 音名を幹音と臨時記号の数に分解する（"Bb" → { letter: "B", offset: -1 }）
    // 文字列の入り口．型検証を強化する．
    static parseNoteName(name) {
        if (typeof name !== "string") {
            throw new TypeError(`note name must be a string: ${name}`);
        }
        const match = new RegExp(`^${Note.NOTE_NAME_RE.source}$`).exec(name);
        if (!match) {
            throw new Error(`invalid note name: "${name}"`);
        }

        const { letter, accidental } = match.groups;
        const offset = accidental.startsWith("#") ? accidental.length : -accidental.length;

        return { letter, offset };
    }

    // { letter, offset }の入り口
    static generateNoteName(letter, offset) {
        if (!Note.NATURAL.includes(letter)) {
            throw new Error(`invalid letter: ${letter}`);
        }
        assertInteger(offset, "offset");
        if (Math.abs(offset) > Note.MAX_ACCIDENTAL) {
            throw new RangeError(`offset must be in ${-Note.MAX_ACCIDENTAL} - ${Note.MAX_ACCIDENTAL}: ${offset}`);
        }

        const accidental = offset > 0 ? "#".repeat(offset) : "b".repeat(-offset);
        return letter + accidental;
    }

    // 数値の入り口
    static getNoteNameFromPitch(pitch, preferSharp = true) {
        assertInteger(pitch, "pitch");
        pitch = Note.mod12(pitch);
        const noteName = Note.SEMITONE_TO_NOTE[pitch];

        if (!preferSharp && noteName.endsWith("#")) {
            return Note.SEMITONE_TO_NOTE[Note.mod12(pitch + 1)] + "b";
        }
        return noteName;
    }

    // どの形で受け取っても、まず音名文字列 name にそろえる。
    // 検証は各変換関数に任せるので、ここでは振り分けるだけ
    constructor(note) {
        let name;

        if (typeof note === "string") {
            name = note;
        } else if (typeof note === "number") {
            name = Note.getNoteNameFromPitch(note);
        } else if (note instanceof Note) {
            name = note.name;
        }else if (note !== null && typeof note === "object") {
            name = Note.generateNoteName(note.letter, note.offset);
        }else {
            throw new TypeError(`invalid note: ${note}`);
        }

        const { letter, offset } = Note.parseNoteName(name);
        this.name = name;
        this.letter = letter;
        this.offset = offset;
        this.pitch = Note.mod12(Note.NATURAL_TO_SEMITONE[this.letter] + this.offset);
    }

    // n 半音移調した新しい Note を返す
    // keepLetter: true なら幹音を保ち臨時記号で調整（"D".transpose(-2, true) → "Dbb"）
    // false なら # / b 表記は元の音の表記とそろえる
    transpose(n, keepLetter = false) {
        // 文字列 "2" が来ると this.offset + n が文字列結合になって静かに壊れる
        assertInteger(n, "semitones");
        if (n === 0) {
            return new Note(this);
        }

        // keepLeterがtrueでも、臨時記号がMAX_ACCIDENTAL以上になる場合は通常の表記にフォールバック
        const newOffset = this.offset + n;
        if (keepLetter && Math.abs(newOffset) <= Note.MAX_ACCIDENTAL) {
            return new Note({ letter: this.letter, offset: newOffset });
        }

        const preferSharp = this.offset !== 0 ? this.offset > 0 : n > 0;
        return new Note(Note.getNoteNameFromPitch(this.pitch + n, preferSharp));
    }

    equals(other, strict = false) {
        if (!strict) {
            return this.pitch === new Note(other).pitch;
        } else {
            return this.name === new Note(other).name;
        }
    }

    getNoteFromInterval(interval, strict = false) {
        const intervalObject = new Interval(interval);

        // まずインターバルに合わせて臨時記号を除いた音名を計算（例：D#のM3 -> Dから2つ進める -> F）
        const letterIndex = (Note.NATURAL.indexOf(this.letter) + intervalObject.number - 1) % Note.NATURAL.length;
        const targetNote = new Note(Note.NATURAL[letterIndex]);

        // 臨時記号のずれを計算．ずれは -6 ~ +5 に正規化する（例：Cのdim1 -> -1で"Cb"）
        const diff = intervalObject.semitone - (targetNote.pitch - this.pitch);
        const offset = Note.mod12(diff + 6) - 6;

        return targetNote.transpose(offset, strict);
    }

    getIntervalFromNote(note, strict = false, preferTension = false) {
        const target = new Note(note);
        const semitone = Note.mod12(target.pitch - this.pitch);

        function selectInterval(intervalArr, preferTension) {
            if (preferTension) {
                return intervalArr.filter(interval => interval.number >= 9)[0] ?? intervalArr[0];
            } else {
                return intervalArr.filter(interval => interval.number < 9)[0] ?? intervalArr[0];
            }
        }

        // 幹音の並びの差から度数を求める（例：B -> C は2度）
        let number;
        if (strict) {
            const length = Note.NATURAL.length;
            const diff = Note.NATURAL.indexOf(target.letter) - Note.NATURAL.indexOf(this.letter);
            number = (diff + length) % length + 1;
        }

        const options = { ignoreOctave: true };
        const matches = Interval.getAllIntervalFromSemitone(semitone, {...options, number});
        if (matches.length > 0) {
            return selectInterval(matches, preferTension)
        };

        // 表にない度数（例：C -> Cb）は、度数を問わずに選びなおす
        return selectInterval(Interval.getAllIntervalFromSemitone(semitone, options), preferTension);
    }
}