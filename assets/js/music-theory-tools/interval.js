import { assertInteger, mod12 } from "../tools/tools.js";

export class Interval {

    static SCALE_INTERVAL_TO_SEMITONE = Object.freeze({
        dim1:-1, P1: 0, aug1: 1,
        dim2: 0, m2: 1, M2: 2, aug2: 3,
        dim3: 2, m3: 3, M3: 4, aug3: 5,
        dim4: 4, P4: 5, aug4: 6,
        dim5: 6, P5: 7, aug5: 8,
        dim6: 7, m6: 8, M6: 9, aug6: 10,
        dim7: 9, m7: 10, M7: 11, aug7: 12,
        dim8: 11, P8: 12, aug8: 13
    });

    static TENSION_INTERVAL_TO_SEMITONE = Object.freeze({
        dim9: 12, m9: 13, M9: 14, aug9: 15,
        dim11: 16, P11: 17, aug11: 18,
        dim13: 19, m13: 20, M13: 21, aug13: 22
    });

    static INTERVAL_TO_SEMITONE = Object.freeze({
        ...Interval.SCALE_INTERVAL_TO_SEMITONE, ...Interval.TENSION_INTERVAL_TO_SEMITONE
    });

    static SCALE_MAIN_INTERVAL_TO_SEMITONE = Object.freeze(Object.fromEntries(
        ["P1", "M2", "m3", "M3", "P4", "dim5", "P5", "aug5", "M6", "m7", "M7"]
            .map((interval) => [interval, Interval.INTERVAL_TO_SEMITONE[interval]])
    ));

    static TENSION_MAIN_INTERVAL_TO_SEMITONE = Object.freeze(Object.fromEntries(
        ["m9", "M9", "aug9", "dim11", "P11", "aug11", "m13", "M13", "aug13"]
            .map((interval) => [interval, Interval.INTERVAL_TO_SEMITONE[interval]])
    ));

    static MAIN_INTERVAL_TO_SEMITONE = Object.freeze({
        ...Interval.SCALE_MAIN_INTERVAL_TO_SEMITONE, ...Interval.TENSION_MAIN_INTERVAL_TO_SEMITONE
    });

    // インターバルの文字列が含まれるデータを、インターバルクラスのデータにして返す
    static intervalData(data) {
        let processed = null;

        if (Array.isArray(data)) {
            processed = [];
            data.forEach((item) => {
                processed.push(Interval.intervalData(item))
            });
        } else if (typeof data === "object" && data !== null) {
            processed = {};
            for (const [key, value] of  Object.entries(data)) {
                processed[key] = Interval.intervalData(value);
            }
        } else if (typeof data === "string") {
            if (!Object.hasOwn(Interval.INTERVAL_TO_SEMITONE, data)) {
                return data;
            }
            processed = new Interval(data);
        } else if (data instanceof Interval) {
            processed = new Interval(data);
        }

        return processed;
    }

    static getAllIntervalFromSemitone(semitone, {ignoreOctave = false, number, prefix} = {}) {
        assertInteger(semitone, "semitone");

        let match = [];
        const searchTarget = Interval.INTERVAL_TO_SEMITONE;
        const mainSearchTarget = Interval.MAIN_INTERVAL_TO_SEMITONE;

        for (const [key, value] of Object.entries(searchTarget)) {
            const targetInterval = new Interval(key);
            if (mod12(targetInterval.semitone) !== mod12(semitone)) continue;
            if (!ignoreOctave && targetInterval.semitone !== semitone) continue;
            if (number !== undefined && targetInterval.number !== number) continue;
            if (prefix !== undefined && targetInterval.prefix !== prefix) continue;

            if (Object.hasOwn(mainSearchTarget, targetInterval.name)) {
                match.unshift(targetInterval);
                continue;
            }

            match.push(targetInterval);
        }

        return match;
    }

    constructor(interval) {
        let name;

        if (typeof interval === "string") {
            name = interval;
        } else if (interval instanceof Interval) {
            name = interval.name;
        }

        if (!Object.hasOwn(Interval.INTERVAL_TO_SEMITONE, name)) {
            throw new Error(`invalid interval: ${name}`);
        }

        this.name = name;
    }

    get number() {
        const match = this.name.match(/\d+/);
        return Number(match[0]);
    }

    get prefix() {
        const match = this.name.match(/\D+/);
        return match[0];
    }

    get semitone() {
        return Interval.INTERVAL_TO_SEMITONE[this.name];
    }

    greaterThan(base) {
        const baseInterval = new Interval(base);

        if (this.name === baseInterval.name) return false;

        if (this.semitone === baseInterval.semitone) {
            return this.number > baseInterval.number;
        }
        return this.semitone > baseInterval.semitone;
    }
}