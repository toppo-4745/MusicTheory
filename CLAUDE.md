# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

「MusicTheory 音楽理論ポータル」は、日本語の音楽理論ポータルサイトです。素の HTML / CSS / JavaScript（ES モジュール）で書かれた静的サイトで、ビルド手順・パッケージマネージャ・リンター・テストはありません。

## 起動方法

各ページは `assets/js/main.js` を `type="module"` で読み込むため、`file://` で直接開くとブラウザにブロックされます。リポジトリのルートを HTTP で配信してください。例:

```powershell
python -m http.server 8000
```

その後 `http://localhost:8000/` を開きます。

## 構成

- **フォルダ構成:** ルート直下に各ページのフォルダとトップの `index.html` を置き、共通のファイル（CSS・JS・画像）はすべて `assets/` にまとめます（`assets/css/`、`assets/js/`、`assets/img/`）。
- **ページ構成:** 各セクションは専用フォルダ内の `index.html` です（`guitar-chord/` = ギターコード、`chord-analysis/` = コード分析（作成中。分析結果の表示は仮の固定値）、`scale-overview/` = スケール一覧）。フォルダ名はケバブケースにします（`assets/img/` 以下も同じ）。全ページが同じ `<head>` の定型部分を持ちます。新しいページを追加するときは、空のページのひな形 `tmp.txt` をコピーします。
- **パスの規約:** `<base href>` は使いません。各 HTML のアセットやリンクは、そのファイルからの相対パスで書きます（トップの `index.html` は `./assets/...`、1 階層下のページは `../assets/css/...`、`../assets/js/...`、`../assets/img/...`）。`tmp.txt` はトップ階層用の `./` で書かれているので、サブフォルダのページにコピーしたら `../` に直します。
- **大文字・小文字:** 公開先（GitHub Pages など）ではパスの大文字・小文字が区別されます。Windows のローカル環境では区別されず間違いに気づきにくいので、パスは実際のファイル名と完全に一致させます。大文字・小文字だけを変える名前変更は `git mv` で行います（このリポジトリは `core.ignorecase = true` のため、エクスプローラーでの変更を Git が検出しないことがあります）。
- **共通ヘッダー:** `assets/js/main.js` が各ページの空の `<header class="globalNav">` にグローバルナビゲーションを挿入します。ナビのリンクを追加・変更するときは各 HTML ではなくここを編集します。リンクの URL は `import.meta.url`（`main.js` の位置）から 2 階層上をサイトのルートとして求めて組み立てるので（`path("chord-analysis/")` など）、どの階層のページから読み込まれても正しく解決されます。`main.js` を別の階層に移したら、ルートを求める `new URL("../../", import.meta.url)` も合わせて直します。
- **`assets/js/pages/`:** ページ固有のスクリプトを、ページのフォルダと同じ名前で置きます（`chord-analysis.js` = コード分析ページの検索フォーム）。`chord-analysis.js` は現在 `defer` の通常スクリプトとして読み込まれているので、ライブラリを `import` するときは HTML 側を `type="module"` に変えます。
- **`assets/js/tools/tools.js`:** 音楽理論に依存しない汎用の補助関数です。`isObject`、`deepFreeze`（入れ子のオブジェクトや配列まで凍結）、`aliasFormat`（`alias` に書いた別名を同じ内容のキーとして展開し、代表のキーを `representative` に記録）、`assertInteger`（整数でなければ `TypeError`）があります。
- **音楽理論ライブラリ（`assets/js/music-theory-tools/`）:** `index.js` が `Note`、`Scale`、`Chord` を 1 つの `music` オブジェクトとしてまとめてエクスポートします。`Scale` と `Chord` は `Note` に依存します。定数テーブルは各クラスの静的フィールドに置き（`Scale.SCALE_TYPES` など）、入れ子があるものは `deepFreeze`、ないものは `Object.freeze` で凍結します。
  - `Note`: ピッチクラス（`pitch`、0〜11）と表記（`name`）、さらに幹音（`letter`、`"A"`〜`"G"`）と臨時記号の数（`offset`、`#` は正・`b` は負）を持ちます。音名（`"C#"`、`"Bbb"` など臨時記号は `MAX_ACCIDENTAL` = 2 個まで）、整数、別の `Note`、または `{ letter, offset }` から生成します。コンストラクタはどの形の入力もまず音名の文字列にそろえ、値の検証は各変換メソッドに任せます。整数から生成した場合の表記はシャープ表記です。
    - 静的メソッド: `mod12`（負の数も 0〜11 に正規化）、`parseNoteName`（`"Bb"` → `{ letter: "B", offset: -1 }`）、`generateNoteName(letter, offset)`（その逆）、`getNoteNameFromPitch(pitch, preferSharp)`。
    - `getNoteFromInterval(interval)`: `INTERVAL` のキー（`"M3"`、`"dim7"` など）だけ上の音を、度数に合った幹音の表記で返します（C の `"dim7"` → `Bbb`）。結果の臨時記号が 3 個以上になる場合はエラーになります。
    - `transpose(n, keepLetter)` は**元の `Note` を変更せず**新しい `Note` を返します。`keepLetter` が `true` なら幹音を保って臨時記号で調整します（臨時記号が 3 個以上になる場合は通常の表記に戻します）。`false` なら元の音の # / b の向き（幹音なら移調の向き）に合わせた表記にします。
    - `equals(other, strict)`: 既定ではピッチクラスで比較し、`strict` が `true` なら表記で比較します（異名同音を区別）。
  - `Scale`: ルートの `Note` と `SCALE_TYPES`（度数の配列）のキーで構成されます。ルートの臨時記号が 2 個の場合は 1 個以下の表記に直します。`transpose` は新しい `Scale` を返します。度数は `#` / `b` 付きのローマ数字で表し（`"bIII"` など）、`DEGREE_TO_INTERVAL` で `Note.INTERVAL` のキーに変換します。`getNoteFromDegree(degree)` は度数にあたる `Note` を返します。`getRelatedKey`（同主調・平行調・属調・下属調）は `major` と `naturalMinor` でのみ動作し、それ以外では `null` を返します。
  - `Chord`: ルートの `Note`（`root`）、コードネームの接尾辞（`suffix`、`CHORD_SUFFIXES` のキー。`"m7"` など）、括弧内のテンション（`extraTension`、`TENSION` のキーの配列）、表記（`name`）を持ちます。`new Chord("Cm9(13)")` のようなコードネーム、`new Chord("C", "m9", ["13"])` のような要素の組、または別の `Chord` から生成します。
    - `CHORD_SUFFIXES` は接尾辞を `CHORD_TYPES` のキー（`type`）と、表記に含まれるテンション（`tension`）に対応づける表です。表記ゆれ（`"maj7"`、`"△7"` など）は `alias` に追加します。`CHORD_TYPES` は構成音を `Note.INTERVAL` のキーで表します。
    - 静的メソッド: `parseChordName(name)`（`{ root, suffix, extraTension }` に分解）、`buildChordName(root, suffix, extraTension)`（その逆）、`getTension(suffix, extraTension)`（表記に含まれるテンションと括弧内のテンションを合わせる）。
    - `transpose(n, keepLetter)` は新しい `Chord` を返します。
  - ライブラリは開発途中です。`index.js` の `formatChordName` / `chordToName` は未完成です。ライブラリを実際に使っているのは、トップの `index.html` にある `Note` の動作確認用コードだけです（`main.js` は `music` を読み込むだけで、まだ使っていません）。
- **調号画像:** `assets/img/key-signature/<音部記号>/<n>.svg` は調号の画像です。音部記号のフォルダは `g-clef/`（ト音記号）と `f-clef/`（ヘ音記号）で、どちらも `-7`〜`7` の 15 枚がそろっています。ファイル名は臨時記号の数で、正の `n` はシャープの数、負の値はフラットの数を表します（`0` = C メジャー / A マイナー、`1` = G / Em、`-1` = F / Dm）。
- **ボタン画像:** `assets/img/button/` に、ボタン用のアイコン（`search.svg`、`arrow-up.svg`、`arrow-down.svg`）を置きます。
- **スタイル:** 共通のスタイルは `assets/css/main.css` にまとめています（全ページ共通のスタイルシート 1 つ。テーマカラーは `:root` の CSS 変数）。
- **ページ固有の動作:** `assets/js/pages/` のスクリプトに書きます。`guitar-chord/index.html` のラジオボタンによる表示切り替えは、ページ内のインライン `<script>` に書かれています。

## 規約

- 画面の文言とコードのコメントは日本語です。識別子とエラーメッセージは英語です。エラーメッセージには、原因となった値を含めます（例: `` `invalid note name: "${name}"` ``）。
- ライブラリのメソッドは、元のオブジェクトを変更せずに新しいオブジェクトを返す形（イミュータブル）にそろえます。
