export class Note {
    static NATURAL_TO_SEMITONE = Object.freeze({
        C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11
    });

    static SEMITONE_TO_NOTE = Object.freeze([
        "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"
    ]);

    // 0~11 に正規化（負の数にも対応）
    static mod12(n) {
        return ((n % 12) + 12) % 12;
    }

    // 音名を幹音と臨時記号の数に分解する（"Bb" → { letter: "B", offset: -1 }）
    static parseNoteName(name) {
        if (typeof name !== "string") {
            throw new Error(`note name must be a string: ${name}`);
        }
        const match = /^([A-G])(#{0,2}|b{0,2})$/.exec(name);
        if (!match) {
            throw new Error(`invalid note name: "${name}"`);
        }

        const [, letter, accidental] = match;
        const offset = accidental.startsWith("#") ? accidental.length : -accidental.length;

        return { letter, offset };
    }

    static getPitchFromNoteName(name) {
        const { letter, offset } = Note.parseNoteName(name);
        return Note.mod12(Note.NATURAL_TO_SEMITONE[letter] + offset);
    }

    static getNoteNameFromPitch(pitch, preferSharp = true) {
        pitch = Note.mod12(pitch);
        let noteName = Note.SEMITONE_TO_NOTE[pitch];

        if (!preferSharp && noteName.endsWith("#")) {
            const root = Note.SEMITONE_TO_NOTE[Note.mod12(pitch + 1)];
            noteName = root + "b";
        }

        return noteName;
    }

    constructor(note) {
        // note: String (e.g. "C")
        if (typeof note === "string") {
            this.pitch = Note.getPitchFromNoteName(note);
            this.name = note;

        // note: Number (e.g. 5)
        } else if (typeof note === "number") {
            if (!Number.isInteger(note)) {
                throw new Error(`pitch must be an integer: ${note}`);
            }
            this.pitch = Note.mod12(note);
            this.name = Note.getNoteNameFromPitch(this.pitch);

        // note: Note class
        } else if (note instanceof Note) {
            this.pitch = note.pitch;
            this.name = note.name;

        } else {
            throw new Error(`invalid note: ${note}`);
        }

        ({letter: this.letter, offset: this.offset} = Note.parseNoteName(this.name));
    }

    // n 半音移調した新しい Note を返す
    // keepLetter: true なら幹音を保ち臨時記号で調整（"D".transpose(-2, true) → "Dbb"）
    // false なら # / b 表記は元の音の表記とそろえる
    transpose(n, keepLetter = false) {
        if (!Number.isInteger(n)) {
            throw new Error(`semitones must be an integer: ${n}`);
        }
        if (n === 0) {
            return new Note(this);
        }

        // keepLeterがtrueでも、臨時記号が3個以上になる場合は通常の表記にフォールバック
        if (keepLetter && Math.abs(this.offset + n) <= 2) {
            const newOffset = this.offset + n;
            const accidental = newOffset >= 0 ? "#".repeat(newOffset) : "b".repeat(-newOffset);

            return new Note(this.letter + accidental);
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
}