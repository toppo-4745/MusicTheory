import { Note } from "./note.js";
import { deepFreeze, aliasFormat, isObject } from "../tools/tools.js"
import { Interval } from "./interval.js";

export class Chord {

    static CHORD_TYPES = deepFreeze(Interval.intervalData({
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
    }));

    static TENSION_TO_INTERVAL = Object.freeze(Interval.intervalData({
        "9" :  "M9",  "#9":  "aug9",  "b9":    "m9",
        "11": "P11", "#11": "aug11", "b11": "dim11",
        "13": "M13", "#13": "aug13", "b13":   "m13",
        "6" : "M13",
        "add9": "M9", "add11": "P11", "add13": "M13"
    }));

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
        "m7b5": { type: "m7b5", tension: [], alias: ["-7b5", "min7b5", "m7-5", "-7-5", "m7(b5)", "m7(-5)", "-7(b5)", "-7(-5)", "ø", "ø7", "φ", "φ7"] },
        "dim7": { type: "dim7", tension: [], alias: ["○7"] },
        "aug7": { type: "aug7", tension: [] },
        "7sus4": { type: "sus47", tension: [], alias: ["7sus"] },
        "7sus2": { type: "sus27", tension: [] },
        "M7sus4": { type: "sus4M7", tension: [], alias: ["maj7sus4", "△7sus4", "Δ7sus4", "M7sus", "maj7sus", "△7sus", "Δ7sus"] },
        "M7sus2": { type: "sus2M7", tension: [], alias: ["maj7sus2", "△7sus2", "Δ7sus2"] },
        "6": { type: "maj6", tension: [] },
        "m6": { type: "m6", tension: [], alias: ["min6"] },

        // テンションがタイプと一体になった表記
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

    static #ACCIDENTAL_RE = /(?:#|b|)/;
    static #ADD_RE = new RegExp(`add${Chord.#ACCIDENTAL_RE.source}?\\d+`);

    // 1 つの正規表現に複数回埋め込めるように、音名の正規表現から名前付きグループの名前を外す
    static #NOTE_RE_SOURCE = Note.NOTE_NAME_RE.source.replace(/\(\?<\w+>/g, "(?:");

    // 括弧内の b5 / -5（テンションではなくコードタイプの一部）
    static #FLAT_FIVE_RE = /(?:b|-)5(?!\d)/;

    // suffix では、数字が続く / だけを表記の一部とみなす（"6/9" など）。音名が続く / はベース音の区切り
    static CHORD_NAME_RE = new RegExp(
        `(?<root>${Chord.#NOTE_RE_SOURCE})` +
        `(?<suffix>(?:(?!add)(?:[^()\\s/]|/(?=\\d)))*)` +
        `(?<addPre>(?:\\s*${Chord.#ADD_RE.source})*)` +
        `\\s*(?:\\((?<paren>[^)]*)\\))?` +
        `(?<addPost>(?:\\s*${Chord.#ADD_RE.source})*)` +
        `(?:/(?<bass>${Chord.#NOTE_RE_SOURCE}))?`
    );

    // コードネームをルート・コードタイプ・テンションに分解する
    static parseChordName(name) {
        if (typeof name !== "string") {
            throw new Error(`chord name must be a string: ${name}`);
        }

        // const ACCIDENTAL_RE = numOfAccidental => `(?:#{1,${numOfAccidental}}|b{0,${numOfAccidental}})`;
        // const NOTE_RE = `(?:[A-G]${ACCIDENTAL_RE(2)})`
        // const ADD_RE = `add${ACCIDENTAL_RE(1)}?\\d+`;

        // const CHORD_RE = new RegExp(
        //     "^" +
        //     `(?<root>${NOTE_RE})` +
        //     `(?<suffix>(?:(?!add)[^()\\s/])*)` +
        //     `(?<addPre>(?:\\s*${ADD_RE})*)` +
        //     `\\s*(?:\\((?<paren>[^)]*)\\))?` +
        //     `(?<addPost>(?:\\s*${ADD_RE})*)` +
        //     `(?:/(?<bass>${NOTE_RE}))?` +
        //     "\\s*$"
        // );

        const match = name.trim().match(new RegExp(`^${Chord.CHORD_NAME_RE.source}$`));
        if (!match) {
            throw new Error(`invalid chord name: ${name}`);
        };

        const { root, addPre, addPost, bass } = match.groups;
        let { suffix, paren } = match.groups;

        // 括弧内の b5 は suffix に移す（"m7(b5,11)" → "m7b5" と "11"）
        if (paren !== undefined && Chord.#FLAT_FIVE_RE.test(paren)) {
            suffix += "b5";
            paren = paren.replace(Chord.#FLAT_FIVE_RE, "");
        }

        // 括弧の中身と括弧の外の add 系をまとめて、テンション文字列にする．
        const tensionList = [addPre, paren, addPost]
            .map(s => (s ?? "").trim())
            .filter(s => s !== "")
            .flatMap(s => s.match(new RegExp(`${Chord.#ADD_RE.source}|${Chord.#ACCIDENTAL_RE.source}\\d+`, "g")) ?? []);

        return {
            root,
            suffix,
            extraTension: tensionList,
            bass
        }
    }

    static #buildChordName(root, suffix, extraTension = [], bass) {
        // テンションは低い順に並べる
        const sorted = [...extraTension].sort((a, b) => Chord.TENSION_TO_INTERVAL[a].semitone - Chord.TENSION_TO_INTERVAL[b].semitone);
        const tensionText = sorted.length > 0 ? `(${sorted.join(",")})` : "";

        return `${root.name}${suffix}${tensionText}` + (bass ? `/${bass.name}` : "");
    }

    // 例：Cm9(13) chordRoot->"C", suffix->"m9", extraTension->["13"]
    constructor(chordOrRoot, suffix, extraTension = [], bass) {
        let root = chordOrRoot;
        let name;

        if (typeof chordOrRoot === "string" && suffix === undefined) {
            name = chordOrRoot;
            ({ root, suffix, extraTension, bass } = Chord.parseChordName(name));
        } else if (chordOrRoot instanceof Chord) {
            ({ root, suffix, extraTension, bass, name } = chordOrRoot);
        }
        // それ以外: ルート（文字列・整数・Note）として扱う

        if (!Object.hasOwn(Chord.CHORD_SUFFIXES, suffix)) {
            throw new Error(`invalid chord suffix: ${suffix}`);
        }
        if (!Array.isArray(extraTension)) {
            throw new TypeError(`tension must be an array: ${extraTension}`);
        }
        const invalid = extraTension.filter((e) => !Object.hasOwn(Chord.TENSION_TO_INTERVAL, e));
        if (invalid.length > 0) {
            throw new Error(`invalid tension: ${invalid}`);
        }

        this.root = new Note(root);
        this.suffix = suffix;
        this.extraTension = [...extraTension]; // 呼び出し側の配列と共有しない
        this.bass = bass ? new Note(bass) : null;
        this.name = name ?? Chord.#buildChordName(this.root, this.suffix, this.extraTension, this.bass);
    }

    // 表記に含まれるテンション + 括弧内のテンション（重複は除く）
    get totalTension() {
        const { tension: impliedTension } = Chord.CHORD_SUFFIXES[this.suffix];

        return [...new Set([...impliedTension, ...this.extraTension])];
    }

    transpose(n, keepLetter = false) {
        return new Chord(
            this.root.transpose(n, keepLetter),
            this.suffix,
            this.extraTension,
            this.bass?.transpose(n, keepLetter)
        );
    }
}