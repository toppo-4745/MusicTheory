import { Note } from "./note.js";

export class Scale {
    static SCALE_TYPES = Object.freeze({
        major: [0, 2, 4, 5, 7, 9, 11],
        naturalMinor: [0, 2, 3, 5, 7, 8, 10],
        harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
        melodicMinor: [0, 2, 3, 5, 7, 9, 11],

        // Mode
        ionian: [0, 2, 4, 5, 7, 9, 11],
        dorian: [0, 2, 3, 5, 7, 9, 10],
        phrygian: [0, 1, 3, 5, 7, 8, 10],
        lydian: [0, 2, 4, 6, 7, 9, 11],
        mixolydian: [0, 2, 4, 5, 7, 9, 10],
        aeolian: [0, 2, 3, 5, 7, 8, 10],
        locrian: [0, 1, 3, 5, 6, 8, 10]
    });

    static DEGREE = Object.freeze({
        I  : 0,  "#I"  : 1,  "bI"  : 11,
        II : 2,  "#II" : 3,  "bII" : 1,
        III: 4,  "#III": 5,  "bIII": 3,
        IV : 5,  "#IV" : 6,  "bIV" : 4,
        V  : 7,  "#V"  : 8,  "bV"  : 6,
        VI : 9,  "#VI" : 10, "bVI" : 8,
        VII: 11, "#VII": 0,  "bVII": 10
    });

    static RELATION = Object.freeze([
        "parallel", "relative", "dominant", "subdominant"
    ]);

    constructor(root, type) {
        if (!(type in Scale.SCALE_TYPES)) {
            throw new Error(`invalid scale type: ${type}`);
        }
        const rootNote = new Note(root);

        if (Math.abs(rootNote.offset) <= 1) {
            this.root = new Note(rootNote);
        } else {
            this.root = new Note(Note.getNoteNameFromPitch(rootNote.pitch, rootNote.offset > 0));
        }
        this.type = type;
    }

    transpose(n) {
        return new Scale(this.root.transpose(n), this.type);
    }

    getScaleName() {
        return this.root.name + this.type;
    }

    getNoteFromDegree(degree) {
        if (!(degree in Scale.DEGREE)) {
            throw new Error("invalid degree.");
        }

        return new Note(this.root.pitch + Scale.DEGREE[degree]);
    }

    getRelatedKey(relation) {
        if (!(this.type === "major" || this.type === "naturalMinor")) {
            return null;
        }
        if (!Scale.RELATION.includes(relation)) {
            throw new Error("invalid scale relation.");
        }

        // parallel key
        if (relation === "parallel") {
            return new Scale(this.root, this.type === "major" ? "naturalMinor" : "major");

        // relative key
        } else if (relation === "relative") {
            if (this.type === "major") {
                return new Scale(this.getNoteFromDegree("VI"), "naturalMinor");
            } else if (this.type === "naturalMinor") {
                return new Scale(this.getNoteFromDegree("bIII"), "major");
            }

        // dominant key
        } else if (relation === "dominant") {
            return new Scale(this.getNoteFromDegree("V"), this.type);

        // subdominant key
        } else if (relation === "subdominant") {
            return new Scale(this.getNoteFromDegree("IV"), this.type);
        }
    }
}