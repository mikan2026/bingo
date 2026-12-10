import { MAX_RANGE, createGame, drawNumber, getRemaining, isFinished } from './lottery.js';

const maxInput = document.querySelector('#max-input');
const errorMessage = document.querySelector('#error-message');
const ball = document.querySelector('#ball');
const currentNumber = document.querySelector('#current-number');
const announce = document.querySelector('#announce');
const drawButton = document.querySelector('#draw-button');
const resetButton = document.querySelector('#reset-button');
const finishedMessage = document.querySelector('#finished-message');
const drawCount = document.querySelector('#draw-count');
const historyList = document.querySelector('#history-list');
const viewButtons = document.querySelectorAll('.view-switch button');
const soundButton = document.querySelector('#sound-button');

// まだ1回も引いていないあいだは null。1回目に「引く」を押したときに作る。
let game = null;
// 一覧の表示：'grid'（1〜N をすべて並べる）か 'order'（引いた順）
let view = 'grid';
// 演出中だけ { result, candidates, step, timer } が入る。
// 結果（result）は演出の前に決めておき、演出が終わってから game に入れる。
let spin = null;
// 音を鳴らすか。ページを開き直すと「音あり」に戻る。
let soundOn = true;

// 入力欄の上限も、ルールと同じ値にそろえる（矢印キーや ▲ ボタンで上限を超えないように）
maxInput.max = String(MAX_RANGE);

// 演出で数字を何回切りかえるか
const SPIN_STEPS = 24;

/**
 * 演出の step 回目（0 から数える）に出した数字を、次に切りかえるまで何ミリ秒見せるか。
 * @param {number} step 0 〜 totalSteps - 1
 * @param {number} totalSteps 切りかえの回数（SPIN_STEPS）
 * @returns {number} ミリ秒
 */
function spinDelay(step, totalSteps) {
    // 進み具合（0 〜 1 に近い値）を3乗して、最初はほとんど 35ms のまま速く回り、
    // 終わりに近づくほど急にゆっくりになるようにする。全部で約2.6秒。
    const progress = step / totalSteps;
    return 35 + 300 * progress ** 3;
}

// ---------- 音（Web Audio API でその場で作る。音声ファイルは使わない） ----------

let audio = null;

function getAudio() {
    if (audio === null) {
        const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
        if (!AudioContextClass) {
            return null;
        }
        audio = new AudioContextClass();
    }
    if (audio.state === 'suspended') {
        audio.resume();
    }
    return audio;
}

function beep(frequency, startAfter, duration, type, volume) {
    if (!soundOn) {
        return;
    }
    const context = getAudio();
    if (context === null) {
        return;
    }
    const start = context.currentTime + startAfter;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
}

function playTick() {
    beep(1100, 0, 0.03, 'square', 0.03);
}

function playReveal() {
    // ド・ミ・ソ・ドを少しずつずらして鳴らす
    [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
        beep(frequency, i * 0.08, 0.6, 'triangle', 0.12);
    });
}

// ---------- 画面の更新 ----------

// 3桁の番号（100）は幅が広いので、wide クラスを付けて文字を小さくする
function isWide(value) {
    return String(value).length >= 3;
}

function showCurrent(value) {
    currentNumber.textContent = value;
    currentNumber.classList.toggle('wide', isWide(value));
}

function createItem(number, className) {
    const item = document.createElement('li');
    item.textContent = number;
    item.className = className;
    item.classList.toggle('wide', isWide(number));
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
    const spinning = spin !== null;

    // 演出中の数字は tick() が書きかえるので、ここでは触らない
    if (!spinning) {
        const last = game?.drawn.at(-1);
        showCurrent(last ?? '–');
        currentNumber.classList.toggle('empty', last === undefined);
    }
    ball.classList.toggle('spinning', spinning);

    // 引き始めたら範囲は変えられない。消すものがないときと演出中は、リセットも押せない。
    const started = game !== null;
    maxInput.disabled = started;
    resetButton.disabled = !started || spinning;

    const finished = started && isFinished(game);
    drawButton.disabled = finished;
    drawButton.textContent = spinning ? 'スキップ' : '引く';
    drawButton.classList.toggle('skip', spinning);
    finishedMessage.hidden = !finished;

    drawCount.textContent = started ? `${game.drawn.length} / ${game.max}` : '';

    for (const button of viewButtons) {
        button.setAttribute('aria-pressed', String(button.dataset.view === view));
    }
    soundButton.setAttribute('aria-pressed', String(soundOn));
    soundButton.textContent = soundOn ? '🔊 音あり' : '🔇 音なし';
    renderHistory();
}

// ---------- 演出 ----------

function tick() {
    if (spin.step >= SPIN_STEPS) {
        finishSpin();
        return;
    }
    const { candidates } = spin;
    showCurrent(candidates[Math.floor(Math.random() * candidates.length)]);
    currentNumber.classList.remove('empty');
    playTick();
    spin.timer = setTimeout(tick, spinDelay(spin.step, SPIN_STEPS));
    spin.step++;
}

function startSpin() {
    spin = {
        result: drawNumber(game, Math.random),
        candidates: getRemaining(game),
        step: 0,
        timer: 0,
    };
    render();
    tick();
}

function finishSpin() {
    clearTimeout(spin.timer);
    game = spin.result.game;
    const number = spin.result.number;
    spin = null;
    render();

    announce.textContent = `${number}番`;
    // クラスを外して付け直すと、CSS のアニメーションがもう一度最初から動く
    ball.classList.remove('reveal');
    void ball.offsetWidth;
    ball.classList.add('reveal');
    playReveal();
}

// ---------- 操作 ----------

function startGame() {
    try {
        game = createGame(Number(maxInput.value));
        return true;
    } catch (error) {
        if (error instanceof RangeError) {
            errorMessage.textContent = `範囲には1〜${MAX_RANGE}の整数を入れてください。`;
            return false;
        }
        throw error;
    }
}

drawButton.addEventListener('click', () => {
    if (spin !== null) {
        finishSpin(); // 演出中に押したらスキップ
        return;
    }
    if (game === null && !startGame()) {
        return;
    }
    errorMessage.textContent = '';
    startSpin();
});

resetButton.addEventListener('click', () => {
    if (!window.confirm('引いた番号をすべて消します。本当に消しますか？')) {
        return;
    }
    // 表示の切り替え（view）は好みなので残し、ゲームの記録だけを消す。
    game = null;
    errorMessage.textContent = '';
    announce.textContent = '';
    ball.classList.remove('reveal');
    render();
});

soundButton.addEventListener('click', () => {
    soundOn = !soundOn;
    render();
});

for (const button of viewButtons) {
    button.addEventListener('click', () => {
        view = button.dataset.view;
        render();
    });
}

render();
