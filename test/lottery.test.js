import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_RANGE, createGame, drawNumber, getRemaining, isFinished } from '../js/lottery.js';

test('createGame は範囲の上限と空の drawn を持つゲームを作る', () => {
    assert.deepEqual(createGame(75), { max: 75, drawn: [] });
    assert.deepEqual(createGame(1), { max: 1, drawn: [] });
});

test('createGame は上限ちょうど（MAX_RANGE = 100）まで受け付ける', () => {
    assert.equal(MAX_RANGE, 100);
    assert.deepEqual(createGame(MAX_RANGE), { max: MAX_RANGE, drawn: [] });
});

test('createGame は 1 〜 MAX_RANGE の整数でない値で RangeError を投げる', () => {
    for (const max of [0, -1, 7.5, NaN, Infinity, '75', undefined, MAX_RANGE + 1, 1e9]) {
        assert.throws(() => createGame(max), RangeError, `max = ${String(max)}`);
    }
});

test('random が 0 を返すと、残りの中でいちばん小さい番号が出る', () => {
    let game = createGame(75);
    for (const expected of [1, 2, 3]) {
        const result = drawNumber(game, () => 0);
        assert.equal(result.number, expected);
        game = result.game;
    }
    assert.deepEqual(game.drawn, [1, 2, 3]);
});

test('random が 1 に近い値を返すと、残りの中でいちばん大きい番号が出る', () => {
    const result = drawNumber(createGame(75), () => 0.9999999);
    assert.equal(result.number, 75);
});

test('drawNumber は元のゲームを書きかえない', () => {
    const game = createGame(10);
    drawNumber(game, () => 0.5);
    assert.deepEqual(game, { max: 10, drawn: [] });
});

for (const max of [75, 90]) {
    test(`範囲を ${max} にして ${max} 回引くと、同じ数字が1回も出ない`, () => {
        let game = createGame(max);
        for (let i = 0; i < max; i++) {
            assert.equal(isFinished(game), false);
            const result = drawNumber(game, Math.random);
            assert.ok(Number.isInteger(result.number), `${i + 1} 回目: ${result.number}`);
            game = result.game;
        }
        assert.equal(new Set(game.drawn).size, max);
        assert.deepEqual([...game.drawn].sort((a, b) => a - b), getRemaining(createGame(max)));
        assert.equal(isFinished(game), true);
    });
}

test('引き終わった後に引くと number が null で、ゲームは変わらない', () => {
    let game = createGame(2);
    game = drawNumber(game, () => 0).game;
    game = drawNumber(game, () => 0).game;
    const result = drawNumber(game, () => 0);
    assert.equal(result.number, null);
    assert.equal(result.game, game);
});

test('getRemaining はまだ引いていない番号を小さい順に返す', () => {
    const game = { max: 5, drawn: [4, 2] };
    assert.deepEqual(getRemaining(game), [1, 3, 5]);
    assert.deepEqual(getRemaining(createGame(3)), [1, 2, 3]);
});
