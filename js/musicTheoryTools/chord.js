import { Note } from "./note.js";

export class Chord {
    static CHORD_TYPES = {
        major: [0, 4, 7],
        minor: [0, 3, 7],
        dim: [0, 3, 6],
        aug: [0, 4, 8],

        maj7: [0, 4, 7, 11],
        m7: [0, 3, 7, 10],
        dom7: [0, 4, 7, 10],
        m7b5: [0, 3, 6, 10],
        dim7: [0, 3, 6, 9]
    };

    static TENSION = {
        "9": 14, "#9": 15, "b9": 13,
        "11": 17, "#11": 18, "b11": 16,
        "13": 21, "#13": 22, "b13": 20
    };

    constructor(root, type, tension) {
        if (!(type in Chord.CHORD_TYPES)) {
            throw new Error("invalid chord type.");
        }
        if ((typeof tension) !== (typeof [])) {
            throw new Error("argument \"tension\" should be List.");
        }
        if (!tension.every((e) => e in Chord.TENSION)) {
            throw new Error("invalid tension.");
        }

        this.root = new Note(root);
        this.type = type;
        this.tension = tension;
    }
}