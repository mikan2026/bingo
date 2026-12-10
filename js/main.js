import { createGame, drawNumber, isFinished } from './lottery.js';

const maxInput = document.querySelector('#max-input');
const errorMessage = document.querySelector('#error-message');
const currentNumber = document.querySelector('#current-number');
const drawButton = document.querySelector('#draw-button');
const resetButton = document.querySelector('#reset-button');
const finishedMessage = document.querySelector('#finished-message');
const historyList = document.querySelector('#history-list');
const viewButtons = document.querySelectorAll('.view-switch button');

// まだ1回も引いていないあいだは null。1回目に「引く」を押したときに作る。
let game = null;
// 一覧の表示：'grid'（1〜N をすべて並べる）か 'order'（引いた順）
let view = 'grid';

function createItem(number, className) {
    const item = document.createElement('li');
    item.textContent = number;
    if (className) {
        item.className = className;
    }
    return item;
}

function renderHistory() {
    historyList.className = `history-list ${view}`;
    if (game === null) {
        historyList.replaceChildren();
        return;
    }

    const last = game.drawn.at(-1);
    const items = [];
    if (view === 'grid') {
        const drawn = new Set(game.drawn);
        for (let number = 1; number <= game.max; number++) {
            const className = number === last ? 'drawn last' : drawn.has(number) ? 'drawn' : '';
            items.push(createItem(number, className));
        }
    } else {
        for (const number of game.drawn) {
            items.push(createItem(number, number === last ? 'last' : ''));
        }
    }
    historyList.replaceChildren(...items);
}

function render() {
    const last = game?.drawn.at(-1);
    currentNumber.textContent = last ?? '–';
    currentNumber.classList.toggle('empty', last === undefined);

    // 引き始めたら範囲は変えられない。消すものがないあいだはリセットも押せない。
    const started = game !== null;
    maxInput.disabled = started;
    resetButton.disabled = !started;

    const finished = started && isFinished(game);
    drawButton.disabled = finished;
    finishedMessage.hidden = !finished;

    for (const button of viewButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
    }
    renderHistory();
}

function startGame() {
    try {
        game = createGame(Number(maxInput.value));
        return true;
    } catch (error) {
        if (error instanceof RangeError) {
            errorMessage.textContent = '範囲には1以上の整数を入れてください。';
            return false;
        }
        throw error;
    }
}

drawButton.addEventListener('click', () => {
    if (game === null && !startGame()) {
        return;
    }
    errorMessage.textContent = '';
    game = drawNumber(game, Math.random).game;
    render();
});

resetButton.addEventListener('click', () => {
    if (!window.confirm('引いた番号をすべて消します。本当に消しますか？')) {
        return;
    }
    // 表示の切り替え（view）は好みなので残し、ゲームの記録だけを消す。
    game = null;
    errorMessage.textContent = '';
    render();
});

for (const button of viewButtons) {
    button.addEventListener('click', () => {
        view = button.dataset.view;
        render();
    });
}

render();
