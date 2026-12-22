import { Note } from "./note.js";
import { deepFreeze, aliasFormat, isObject } from "../tools/tools.js"

export class Chord {

    static CHORD_TYPES = deepFreeze({
        major: ["P1", "M3",   "P5"],
        minor: ["P1", "m3",   "P5"],
        dim  : ["P1", "m3", "dim5"],
        aug  : ["P1", "M3", "aug5"],
        sus4 : ["P1", "P4",   "P5"],
        sus2 : ["P1", "M2",   "P5"],

        M7   : ["P1", "M3",   "P5",   "M7"],
        m7   : ["P1", "m3",   "P5",   "m7"],
        mM7  : ["P1", "m3",   "P5",   "M7"],
        dom7 : ["P1", "M3",   "P5",   "m7"],
        m7b5 : ["P1", "m3", "dim5",   "m7"],
        dim7 : ["P1", "m3", "dim5", "dim7"],
        aug7 : ["P1", "M3", "aug5",   "m7"],
        sus47: ["P1", "P4",   "P5",   "m7"],
        sus27: ["P1", "M2",   "P5",   "m7"],
        sus4M7:["P1", "P4",   "P5",   "M7"],
        sus2M7:["P1", "M2",   "P5",   "M7"],
        maj6 : ["P1", "M3",   "P5",   "M6"],
        m6   : ["P1", "m3",   "P5",   "M6"]
    });

    static TENSION = Object.freeze({
         "9":  "M9",  "#9":  "aug9",  "b9":    "m9",
        "11": "P11", "#11": "aug11", "b11": "dim11",
        "13": "M13", "#13": "aug13", "b13":   "m13",
         "6": "M13"
    });

    // コードネームの表記 -> CHORD_TYPESのキーとテンションに変換
    static CHORD_SUFFIXES = deepFreeze(aliasFormat({
        "": { type: "major", tension: [], alias: ["major"] },
        "m": { type: "minor", tension: [], alias: ["-", "min"] },
        "dim": { type: "dim", tension: [], alias: ["○"] },
        "aug": { type: "aug", tension: [], alias: ["+"] },
        "sus4": { type: "sus4", tension: [], alias: ["sus"] },
        "sus2": { type: "sus2", tension: [] },

        "M7": { type: "M7", tension: [], alias: ["maj7", "△7", "Δ7"] },
        "m7": { type: "m7", tension: [], alias: ["-7", "min7"] },
        "mM7": { type: "mM7", tension: [], alias: ["m△7", "mΔ7", "-△7", "-Δ7"] },
        "7": { type: "dom7", tension: [] },
        "m7b5": { type: "m7b5", tension: [], alias: ["-7b5", "m7-5", "-7-5", "m7(b5)", "m7(-5)", "-7(b5)", "-7(-5)", "ø", "ø7", "φ", "φ7"] },
        "dim7": { type: "dim7", tension: [], alias: ["○7"] },
        "aug7": { type: "aug7", tension: [] },
        "7sus4": { type: "sus47", tension: [], alias: ["7sus"] },
        "7sus2": { type: "sus27", tension: [] },
        "M7sus4": { type: "sus4M7", tension: [], alias: ["maj7sus4", "△7sus4", "Δ7sus4", "M7sus", "maj7sus", "△7sus", "Δ7sus"] },
        "M7sus2": { type: "sus2M7", tension: [], alias: ["maj7sus2", "△7sus2", "Δ7sus2"] },
        "6": { type: "maj6", tension: [] },
        "m6": { type: "m6", tension: [], alias: ["min6"] },

        // テンションがタイプと一体になった表記
        "add9": { type: "major", tension: ["9"] },
        "9": { type: "dom7", tension: ["9"] },
        "11": { type: "dom7", tension: ["9", "11"] },
        "13": { type: "dom7", tension: ["9", "13"] },  //ドミナントの 13 では 11 を省くのが一般的
        "M9": { type: "M7", tension: ["9"], alias: ["maj9", "△9", "Δ9"] },
        "M13": { type: "M7", tension: ["9", "13"], alias: ["maj13", "△13", "Δ13"] },
        "m9": { type: "m7", tension: ["9"] },
        "m11": { type: "m7", tension: ["9", "11"] },
        "m13": { type: "m7", tension: ["9", "11", "13"] },
        "69": { type: "maj6", tension: ["9"], alias: ["6/9"] },
        "m69": { type: "m6", tension: ["9"], alias: ["m6/9"]},

    }));

    // 表記に含まれるテンション + 括弧内のテンション（重複は除く）
    static getTension(suffix, extraTension = []) {
        if (!(suffix in Chord.CHORD_SUFFIXES)) {
            throw new Error(`unknown chord suffix: ${suffix}`);
        }
        if (!Object.isArray(extraTension)) {
            throw new Error(`tension must be an array: ${extraTension}`);
        }
        const { tension: impliedTension } = Chord.CHORD_SUFFIXES[suffix];

        return [...new Set([...impliedTension, ...extraTension])];
    }

    // コードネームをルート・コードタイプ・テンションに分解する
    static parseChordName(name) {
        if (typeof name !== "string") {
            throw new Error(`chord name must be a string: ${name}`);
        }
        const match = /^([A-G](?:#{1,2}|b{1,2})?)([^(]*)(?:\((.*)\))?$/.exec(name);
        if (!match) {
            throw new Error(`invalid chord name: "${name}"`);
        }

        const [, root, suffix, tensionText] = match;
        if (!(suffix in Chord.CHORD_SUFFIXES)) {
            throw new Error(`unknown chord suffix: "${suffix}" in "${name}"`);
        }
        
        const extraTension = tensionText ? tensionText.split(",").map((s) => s.trim()) : [];
        return { root, suffix, extraTension };
    }

    static buildChordName(root, suffix, extraTension = []) {
        const rootName = new Note(root).name;
        if (!(suffix in Chord.CHORD_SUFFIXES)) {
            throw new Error(`invalid chord suffix: ${suffix}`);
        }
        // テンションは低い順に並べる
        const sorted = [...extraTension].sort((a, b) => Chord.TENSION[a] - Chord.TENSION[b]);
        const tensionText = sorted.length > 0 ? `(${sorted.join(",")})` : "";

        return rootName + suffix + tensionText;
    }

    // 例：Cm9(13) chordRoot->"C", suffix->"m9", extraTension->["13"]
    constructor(chordOrRoot, suffix, extraTension = []) {
        let root = chordOrRoot;
        let name;

        // chordOrRoot: コードネームの文字列（例: "Cm7(9)"）
        if (typeof chordOrRoot === "string" && suffix === undefined) {
            ({ root, suffix, extraTension } = Chord.parseChordName(chordOrRoot));
            name = chordOrRoot;

        // chordOrRoot: Chord クラス
        } else if (chordOrRoot instanceof Chord) {
            ({ root, suffix, extraTension, name } = chordOrRoot);
        }
        // それ以外: ルート（文字列・整数・Note）として扱う

        if (!(suffix in Chord.CHORD_SUFFIXES)) {
            throw new Error(`invalid chord suffix: ${suffix}`);
        }
        if (!Array.isArray(extraTension)) {
            throw new Error(`tension must be an array: ${extraTension}`);
        }
        const invalid = extraTension.filter((e) => !(e in Chord.TENSION));
        if (invalid.length > 0) {
            throw new Error(`invalid tension: ${invalid}`);
        }

        this.root = new Note(root);
        this.suffix = suffix;
        this.extraTension = [...extraTension]; // 呼び出し側の配列と共有しない
        this.name = name ?? Chord.buildChordName(this.root, this.suffix, this.extraTension);
    }

    transpose(n, keepLetter = false) {
        return new Chord(this.root.transpose(n, keepLetter), this.suffix, this.extraTension);
    }
}