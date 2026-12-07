import { Note } from "./note.js";
import { Scale } from "./scale.js";
import { Chord } from "./chord.js";

export const music = {
    Note, Scale, Chord,

    formatChordName: function(name){
        let formatted = name;

        // 名前前後の空白を消去
        formatted = formatted.trim();
        // 空白の繰り返しを消去
        formatted = formatted.replace(/[ \t　]+/g, "");
        // 全角英数字を半角に変換
        formatted = formatted.replace(/[Ａ-Ｚａ-ｚ０-９]/g, s => 
            String.fromCharCode(s.charCodeAt(0) - 0xFEE0)
        );

    },
    chordToName: function(){}
};