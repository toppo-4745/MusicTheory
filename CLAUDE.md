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

- **ページ構成:** 各セクションは専用フォルダ内の `index.html`（`guitarChord/`、`scaleOverview/`）です。全ページが同じ `<head>` の定型部分を持ちます。新しいページを追加するときは、空のページのひな形 `tmp.txt` をコピーします。
- **`<base href>` の規約:** 各ページは `<base href>` をサイトのルートに向けます（トップの `index.html` は `"."`、1 階層下のページは `".."`）。そのうえで、アセットやリンクのパスはすべて `./css/...`、`./js/...`、`./img/...` のようにルート基準で書きます。階層の異なるページを作る場合は `<base>` もそれに合わせる必要があります。
- **共通ヘッダー:** `js/main.js` が各ページの空の `<header class="globalNav">` にグローバルナビゲーションを挿入します。ナビのリンクを追加・変更するときは各 HTML ではなくここを編集します。
- **音楽理論ライブラリ（`js/musicTheoryTools/`）:** `index.js` が `Note`、`Scale`、`Chord` を 1 つの `music` オブジェクトとしてまとめてエクスポートし、`main.js` がそれを読み込みます。
  - `Note`: ピッチクラス 0〜11。音名（`"C#"`）、数値、または別の `Note` から生成します。
  - `Scale`: ルートの `Note` と `SCALE_TYPES`（音程の配列）のキーで構成されます。度数は `#` / `b` 付きのローマ数字で表します（`"bIII"` など）。`getRelatedKey`（同主調・平行調・属調・下属調）は `major` と `naturalMinor` でのみ動作します。
  - `Chord`: ルート、`CHORD_TYPES` のキー、`TENSION` のキーの配列で構成されます。
  - ライブラリは開発途中です。`index.js` の `formatChordName` / `chordToName` は未完成で、ページからはまだライブラリを呼び出していません。
- **スケール画像:** `img/scale/<n>.svg` は調号の画像で、ファイル名は臨時記号の数です。正の `n` はシャープの数、負の値はフラットの数を表します（`0` = C メジャー / A マイナー、`1` = G / Em、`-1` = F / Dm）。
- **スタイル:** すべて `css/main.css` にまとめています（全ページ共通のスタイルシート 1 つ。テーマカラーは `:root` の CSS 変数）。ページ固有の動作はそのページ内のインライン `<script>` に書きます（例: `guitarChord/index.html` のラジオボタンによる表示切り替え）。

## 規約

- 画面の文言とコードのコメントは日本語です。識別子とエラーメッセージは英語です。
