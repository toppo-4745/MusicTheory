import { music } from "./music-theory-tools/index.js";

// assets/js/main.js の 2 つ上 = サイトのルート (MusicTheory/)
const root = new URL("../../", import.meta.url);
const path = (p) => new URL(p, root).href;

// ヘッダー（グローバルナビゲーション）を生成
let globalNav = document.querySelector(".globalNav");

globalNav.innerHTML = `
    <h1><a href="${path("")}">MusicTheory 音楽理論ポータル</a></h1>
    <ul class="globalNavMenu">
        <li><a class="link" href="${path("guitar-chord/")}">ギターコード</a></li>
        <li><a class="link" href="${path("chord-analysis/")}">コード分析</a></li>
        <li><a class="link" href="${path("scale-overview/")}">スケール 一覧</a></li>
        <li style="letter-spacing: 0.08em;"><a class="link">about</a></li>
    </ul>
`;