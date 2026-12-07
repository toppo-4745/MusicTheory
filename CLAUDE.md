# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 概要

「MusicTheory 音楽理論ポータル」は、日本語の音楽理論ポータルサイトです。素の HTML / CSS / JavaScript（ES モジュール）で書かれた静的サイトで、ビルド手順・パッケージマネージャ・リンター・テストはありません。

## 起動方法

各ページは `js/main.js` を `type="module"` で読み込むため、`file://` で直接開くとブラウザにブロックされます。リポジトリのルートを HTTP で配信してください。例:

```powershell
python -m http.server 8000
```

その後 `http://localhost:8000/` を開きます。

## 構成

- **ページ構成:** 各セクションは専用フォルダ内の `index.html` です（`guitar-chord/` = ギターコード、`chord/` = コード一覧（作成中で中身は空）、`scale-overview/` = スケール一覧）。フォルダ名はケバブケースにします。全ページが同じ `<head>` の定型部分を持ちます。新しいページを追加するときは、空のページのひな形 `tmp.txt` をコピーします。
- **パスの規約:** `<base href>` は使いません。各 HTML のアセットやリンクは、そのファイルからの相対パスで書きます（トップの `index.html` は `./css/...`、1 階層下のページは `../css/...`、`../js/...`、`../img/...`）。`tmp.txt` はトップ階層用の `./` で書かれているので、サブフォルダのページにコピーしたら `../` に直します。
- **共通ヘッダー:** `js/main.js` が各ページの空の `<header class="globalNav">` にグローバルナビゲーションを挿入します。ナビのリンクを追加・変更するときは各 HTML ではなくここを編集します。リンクの URL は `import.meta.url`（`main.js` の位置）からサイトのルートを求めて組み立てるので（`path("chord/")` など）、どの階層のページから読み込まれても正しく解決されます。
- **`js/pages/`:** ページ固有のスクリプトを置く予定のフォルダです（現在は空）。
- **音楽理論ライブラリ（`js/musicTheoryTools/`）:** `index.js` が `Note`、`Scale`、`Chord` を 1 つの `music` オブジェクトとしてまとめてエクスポートし、`main.js` がそれを読み込みます。定数テーブル（`SCALE_TYPES`、`DEGREE` など）は `Object.freeze` で凍結しています。
  - `Note`: ピッチクラス（`pitch`、0〜11）と表記（`name`）、さらに幹音（`letter`、`"A"`〜`"G"`）と臨時記号の数（`offset`、`#` は正・`b` は負）を持ちます。音名（`"C#"`、`"Bbb"` など臨時記号は 2 個まで）、整数、または別の `Note` から生成します。整数から生成した場合の表記はシャープ表記です。
    - 静的メソッド: `mod12`（負の数も 0〜11 に正規化）、`parseNoteName`（`"Bb"` → `{ letter: "B", offset: -1 }`）、`getPitchFromNoteName`、`getNoteNameFromPitch(pitch, preferSharp)`。
    - `transpose(n, keepLetter)` は**元の `Note` を変更せず**新しい `Note` を返します。`keepLetter` が `true` なら幹音を保って臨時記号で調整します（臨時記号が 3 個以上になる場合は通常の表記に戻します）。`false` なら元の音の # / b の向き（幹音なら移調の向き）に合わせた表記にします。
    - `equals(other, strict)`: 既定ではピッチクラスで比較し、`strict` が `true` なら表記で比較します（異名同音を区別）。
  - `Scale`: ルートの `Note` と `SCALE_TYPES`（音程の配列）のキーで構成されます。ルートの臨時記号が 2 個の場合は 1 個以下の表記に直します。`transpose` は新しい `Scale` を返します。度数は `#` / `b` 付きのローマ数字で表します（`"bIII"` など）。`getRelatedKey`（同主調・平行調・属調・下属調）は `major` と `naturalMinor` でのみ動作します。
  - `Chord`: ルート、`CHORD_TYPES` のキー、`TENSION` のキーの配列で構成されます。
  - ライブラリは開発途中です。`index.js` の `formatChordName` / `chordToName` は未完成で、ページからはまだライブラリを呼び出していません。
- **調号画像:** `img/keySignature/<音部記号>/<n>.svg` は調号の画像です。音部記号のフォルダは `G-clef/`（ト音記号）と `F-clef/`（ヘ音記号、現在は空）です。ファイル名は臨時記号の数で、正の `n` はシャープの数、負の値はフラットの数を表します（`0` = C メジャー / A マイナー、`1` = G / Em、`-1` = F / Dm）。
- **スタイル:** すべて `css/main.css` にまとめています（全ページ共通のスタイルシート 1 つ。テーマカラーは `:root` の CSS 変数）。ページ固有の動作はそのページ内のインライン `<script>` に書きます（例: `guitar-chord/index.html` のラジオボタンによる表示切り替え）。

## 規約

- 画面の文言とコードのコメントは日本語です。識別子とエラーメッセージは英語です。エラーメッセージには、原因となった値を含めます（例: `` `invalid note name: "${name}"` ``）。
- ライブラリのメソッドは、元のオブジェクトを変更せずに新しいオブジェクトを返す形（イミュータブル）にそろえます。
