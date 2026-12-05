export class Note {
    static NOTE_TO_SEMITONE = {
        C: 0,  "C#": 1,  "Cb": 11,
        D: 2,  "D#": 3,  "Db": 1,
        E: 4,  "E#": 5,  "Eb": 3,
        F: 5,  "F#": 6,  "Fb": 4,
        G: 7,  "G#": 8,  "Gb": 6,
        A: 9,  "A#": 10, "Ab": 8,
        B: 11, "B#": 0,  "Bb": 10
    };

    static SEMITONE_TO_NOTE = [
        "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"
    ];

    static getPitchFromChordName(name) {
        if ((typeof name) !== (typeof "")) {
            throw new Error("argument should be a string of note name.");
        }
        // name can have 2 or more accidentals.
        if (!(name.at(0) in Note.NOTE_TO_SEMITONE && /^(#*|b*)$/.test(name.slice(1, -1)))) {
            throw new Error("invalid note name.");
        }

        let pitch = Note.NOTE_TO_SEMITONE[name.at(0)];
        let accidental = name.slice(1, -1);

        if (/^#+$/.test(accidental)) {
            pitch = (pitch + accidental.match(/#/g).length) % 12;
        } else if (/^b+$/.test(accidental)) {
            pitch = (pitch - accidental.match(/b/g).length) % 12;
        }

        return pitch;
    }

    constructor(note) {
        // note: String (e.g. "C")
        if ((typeof note) === (typeof "")) {
            if (!(note.at(0) in Note.NOTE_TO_SEMITONE && /^(#*|b*)$/.test(note.slice(1, -1)))) {
                throw new Error("invalid note name.");
            }

            this.pitch = Note.NOTE_TO_SEMITONE[note];
            this.name = note;

        // note: Number (e.g. 5)
        } else if ((typeof note) === (typeof 0)) {
            this.pitch = note % 12;
            this.name = Note.SEMITONE_TO_NOTE[this.pitch];

        // note: Note class
        } else if (note instanceof Note) {
            this.pitch = note.pitch;
            this.name = note.name;

        } else {
            throw new Error("invalid note.");
        }
    }

    transpose(n) {
        this.pitch = (this.pitch + n) % 12;
        this.name = Note.SEMITONE_TO_NOTE[this.pitch];
    }
}