import { Note } from "./note.js";
import { deepFreeze } from "../tools/tools.js";
import { Interval } from "./interval.js";

export class Scale {
    static SCALE_TYPES = deepFreeze({
        major:         ["I", "II",  "III", "IV", "V",  "VI",  "VII"],
        naturalMinor:  ["I", "II", "bIII", "IV", "V", "bVI", "bVII"],
        harmonicMinor: ["I", "II", "bIII", "IV", "V", "bVI",  "VII"],
        melodicMinor:  ["I", "II", "bIII", "IV", "V",  "VI",  "VII"],

        // Mode
        ionian:     ["I",  "II",  "III",  "IV",  "V",  "VI",  "VII"],
        dorian:     ["I",  "II", "bIII",  "IV",  "V",  "VI", "bVII"],
        phrygian:   ["I", "bII", "bIII",  "IV",  "V", "bVI", "bVII"],
        lydian:     ["I",  "II",  "III", "#IV",  "V",  "VI",  "VII"],
        mixolydian: ["I",  "II",  "III",  "IV",  "V",  "VI", "bVII"],
        aeolian:    ["I",  "II", "bIII",  "IV",  "V", "bVI", "bVII"],
        locrian:    ["I", "bII", "bIII",  "IV", "bV", "bVI", "bVII"]
    });

    static DEGREE_TO_INTERVAL = Object.freeze(Interval.intervalData({
        I  : "P1", "#I"  : "aug1", "bI"  : "dim1",
        II : "M2", "#II" : "aug2", "bII" : "m2",
        III: "M3", "#III": "aug3", "bIII": "m3",
        IV : "P4", "#IV" : "aug4", "bIV" : "dim4",
        V  : "P5", "#V"  : "aug5", "bV"  : "dim5",
        VI : "M6", "#VI" : "aug6", "bVI" : "m6",
        VII: "M7", "#VII": "aug7", "bVII": "m7"
    }));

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
        this.name = this.root.name + this.type;
    }

    transpose(n) {
        return new Scale(this.root.transpose(n), this.type);
    }

    getNoteFromDegree(degree) {
        if (!(degree in Scale.DEGREE_TO_INTERVAL)) {
            throw new Error("invalid degree.");
        }

        const interval = Scale.DEGREE_TO_INTERVAL[degree]
        return this.root.getNoteFromInterval(interval, true);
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