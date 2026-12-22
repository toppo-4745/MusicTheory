import { assertInteger } from "../tools/tools.js";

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

    static INTERVAL = Object.freeze({
        dim1: 11, P1: 0, aug1: 1,
        dim2: 0, m2: 1, M2: 2, aug2: 3,
        dim3: 2, m3: 3, M3: 4, aug3: 5,
        dim4: 4, P4: 5, aug4: 6,
        dim5: 6, P5: 7, aug5: 8,
        dim6: 7, m6: 8, M6: 9, aug6: 10,
        dim7: 9, m7: 10, M7: 11, aug7: 0,
        dim8: 11, P8: 0, aug8: 1,
        dim9: 0, m9: 1, M9: 2, aug9: 3,
        dim11: 4, P11: 5, aug11: 6,
        dim13: 7, m13: 8, M13: 9, aug13: 10
    });

    static MAX_ACCIDENTAL = 2;

    static #NOTE_NAME_RE = new RegExp(
        `^([A-G])(#{0,${Note.MAX_ACCIDENTAL}}|b{0,${Note.MAX_ACCIDENTAL}})$`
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
        const match = Note.#NOTE_NAME_RE.exec(name);
        if (!match) {
            throw new Error(`invalid note name: "${name}"`);
        }

        const [, letter, accidental] = match;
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

        if (typeof note === "string") name = note;
        else if (typeof note === "number") name = Note.getNoteNameFromPitch(this.pitch);
        else if (note instanceof Note) name = note.name;
        else if (note !== null && typeof note === "object") name = Note.generateNoteName(note.letter, note.offset);

        else throw new TypeError(`invalid note: ${note}`);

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

    getNoteFromInterval(interval) {
        if (!Note.INTERVAL.hasOwnProperty(interval)) {
            throw new Error(`invalid interval: ${interval}`);
        }

        function stepNaturalLetter(letter, step) {
            // step: unsigned int
            const current = Note.NATURAL.indexOf(letter);
            const wholeLength = Note.NATURAL.length;

            return Note.NATURAL[(current + step) % wholeLength];
        }
        function shiftedMod12(n) {
            return Note.mod12(n + 6) - 6;
        }

        const intervalIndex = Number(interval.replace(/[^0-9]/g, ""));

        const targetLetter = stepNaturalLetter(this.letter, intervalIndex - 1);
        const targetOffset = shiftedMod12(Note.INTERVAL[interval] - (Note.NATURAL_TO_SEMITONE[targetLetter] - this.pitch));

        return new Note({ letter: targetLetter, offset: targetOffset });
    }
}