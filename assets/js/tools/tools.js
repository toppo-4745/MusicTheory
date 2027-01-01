export function isObject(value) {
    return (typeof value === "object" && value !== null)
}

export function deepFreeze(obj) {
    Object.freeze(obj);
    for (const val of Object.values(obj)) {
        if (isObject(val) && !Object.isFrozen(val)) {
            deepFreeze(val);
        }
    }
    return obj;
}

// const obj = {
//     a: { content1: "1", content2: "2", alias: ["b", "c"] },
//     d: { content3: "3", alias: "e" }
// };
//
// aliasFormat(obj);
// -> {
//     a: { content1: "1", content2: "2" },
//     b: { content1: "1", content2: "2" },
//     c: { content1: "1", content2: "2" },
//     d: { content3: "3" },
//     e: { content3: "3" }
// }
//
// 注意： alias 同士の内容（オブジェクト）は同じものを参照する．（メモリ節約 & readonlyを想定）

export function aliasFormat(obj) {
    if (!isObject(obj)) return null;

    let formatted = new Object();

    for (const [key, value] of Object.entries(obj)) {
        if (!isObject(value)) {
            formatted[key] = value;
            continue;
        } else if (!value.hasOwnProperty("alias")) {
            formatted[key] = value;
            formatted[key].representative = key;
            continue;
        }

        let {alias, ...content} = value;
        content.representative = key;
        formatted[key] = content;

        if (Array.isArray(value.alias)) {
            value.alias.forEach((alias) => { formatted[alias] = content; });
        } else if (typeof value.alias === "string") {
            formatted[value.alias] = content;
        }
    }

    return formatted;
}

export function assertInteger(value, name) {
    if (!Number.isInteger(value)) {
        throw new TypeError(`${name} must be an integer: ${value}`);
    }
}

export function mod12(n) {
    return ((n % 12) + 12) % 12;
}