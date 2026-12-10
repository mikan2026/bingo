import { createGame, drawNumber } from './lottery.js';

const maxInput = document.querySelector('#max-input');
const errorMessage = document.querySelector('#error-message');
const currentNumber = document.querySelector('#current-number');
const drawButton = document.querySelector('#draw-button');

// まだ1回も引いていないあいだは null。1回目に「引く」を押したときに作る。
let game = null;

function render() {
    const last = game?.drawn.at(-1);
    currentNumber.textContent = last ?? '–';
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

render();
