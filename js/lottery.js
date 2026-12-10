// ビンゴの抽選のルール。DOM は触らない。
// ゲームの状態は { max, drawn } で、drawn は引いた番号を引いた順に並べた配列。
// どの関数も状態を書きかえず、必要なら新しい状態を返す。

/** 範囲の上限として受け付けるいちばん大きい値。
 *  実際のビンゴは75か90。大きすぎる値で配列や画面が作れなくならないよう、100までにする。 */
export const MAX_RANGE = 100;

/**
 * 新しいゲームを作る（リセットでも使う）。
 * @param {number} max 範囲の上限（1 〜 MAX_RANGE の整数）
 * @returns {{ max: number, drawn: number[] }}
 * @throws {RangeError} max が 1 〜 MAX_RANGE の整数でないとき
 */
export function createGame(max) {
    if (!Number.isInteger(max) || max < 1 || max > MAX_RANGE) {
        throw new RangeError(`範囲の上限は1〜${MAX_RANGE}の整数にしてください: ${max}`);
    }
    return { max, drawn: [] };
}

/**
 * まだ引いていない番号を、小さい順に返す。
 * @param {{ max: number, drawn: number[] }} game
 * @returns {number[]}
 */
export function getRemaining(game) {
    const drawn = new Set(game.drawn);
    const remaining = [];
    for (let number = 1; number <= game.max; number++) {
        if (!drawn.has(number)) {
            remaining.push(number);
        }
    }
    return remaining;
}

/**
 * すべて引き終わったか。
 * @param {{ max: number, drawn: number[] }} game
 * @returns {boolean}
 */
export function isFinished(game) {
    return game.drawn.length >= game.max;
}

/**
 * 番号を1つ引く。
 * @param {{ max: number, drawn: number[] }} game
 * @param {() => number} random 0以上1未満を返す関数（本番では Math.random）
 * @returns {{ game: { max: number, drawn: number[] }, number: number | null }}
 *          引き終わっているときは number が null で、game はそのまま返す
 */
export function drawNumber(game, random) {
    const remaining = getRemaining(game);
    if (remaining.length === 0) {
        return { game, number: null };
    }

    // random() の 0以上1未満 を、remaining の添字 0〜length-1 に変えて1つ選ぶ
    const number = remaining[Math.floor(random() * remaining.length)];

    return { game: { max: game.max, drawn: [...game.drawn, number] }, number };
}
