import { music } from "./musicTheoryTools/index.js";

// ヘッダー（グローバルナビゲーション）を生成
let globalNav = document.querySelector(".globalNav");

globalNav.innerHTML = `
    <h1><a href="./index.html">MusicTheory 音楽理論ポータル</a></h1>
    <ul class="globalNavMenu">
        <li><a class="link" href="./guitarChord/index.html">ギターコード</a></li>
        <li><a class="link">コード 一覧</a></li>
        <li><a class="link" href="./scaleOverview/index.html">スケール 一覧</a></li>
        <li><a class="link">about</a></li>
    </ul>
`;