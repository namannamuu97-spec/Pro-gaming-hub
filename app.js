const gameBox = document.querySelector('#game');
let activeTimer = null;

const storage = {
  get(key) {
    try {
      return localStorage.getItem(`pgh-best-${key}`);
    } catch (error) {
      console.warn('Personal bests are unavailable in this browser session.', error);
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(`pgh-best-${key}`, String(value));
    } catch (error) {
      console.warn('Could not save this personal best.', error);
    }
    renderBestScores();
  }
};

function renderBestScores() {
  document.querySelectorAll('[data-score="reaction"]').forEach((element) => {
    const best = storage.get('reaction');
    element.textContent = best ? `BEST ${best} MS` : 'BEST —';
  });
  document.querySelectorAll('[data-score="memory"]').forEach((element) => {
    const best = storage.get('memory');
    element.textContent = best ? `BEST ${best} MOVES` : 'BEST —';
  });
}

function openGame(title, setup) {
  window.clearTimeout(activeTimer);
  activeTimer = null;
  gameBox.replaceChildren();
  gameBox.hidden = false;
  const heading = document.createElement('h2');
  heading.textContent = title;
  gameBox.append(heading);
  setup();
  gameBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  gameBox.focus({ preventScroll: true });
}

function addStatus(text = '') {
  const status = document.createElement('p');
  status.className = 'game-status';
  status.setAttribute('aria-live', 'polite');
  status.textContent = text;
  gameBox.append(status);
  return status;
}

function addButton(label, handler) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'gamebtn';
  button.textContent = label;
  button.addEventListener('click', handler);
  gameBox.append(button);
  return button;
}

function reactionGame() {
  const message = addStatus('Press start. Wait until the button turns green, then click quickly!');
  const result = addStatus();
  let state = 'idle';
  let startedAt = 0;
  const button = addButton('START', () => {
    if (state === 'idle' || state === 'done') {
      state = 'waiting';
      button.disabled = true;
      button.textContent = 'WAIT...';
      button.style.background = '#bd526b';
      message.textContent = 'Wait for green...';
      result.textContent = '';
      activeTimer = window.setTimeout(() => {
        state = 'ready';
        startedAt = performance.now();
        button.disabled = false;
        button.textContent = 'TAP NOW!';
        button.style.background = '#19a963';
        message.textContent = 'GO!';
      }, 1300 + Math.random() * 2300);
    } else if (state === 'waiting') {
      window.clearTimeout(activeTimer);
      activeTimer = null;
      state = 'done';
      button.disabled = false;
      button.textContent = 'TRY AGAIN';
      button.style.background = '';
      message.textContent = 'Too early! Wait for green and try again.';
    } else {
      const milliseconds = Math.round(performance.now() - startedAt);
      state = 'done';
      button.textContent = 'PLAY AGAIN';
      button.style.background = '';
      message.textContent = 'Nice reaction!';
      result.textContent = `Your time: ${milliseconds} ms`;
      const best = Number(storage.get('reaction'));
      if (!best || milliseconds < best) storage.set('reaction', milliseconds);
    }
  });
}

function ticTacToe() {
  const message = addStatus("Player X's turn");
  const board = document.createElement('div');
  board.className = 'board';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Tic Tac Toe board');
  gameBox.append(board);
  const reset = addButton('NEW GAME', startNewGame);
  const winningLines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  let cells;
  let turn;
  let finished;

  function draw() {
    board.replaceChildren();
    cells.forEach((value, index) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `cell${value ? ` mark-${value.toLowerCase()}` : ''}`;
      cell.textContent = value;
      cell.disabled = Boolean(value) || finished;
      cell.setAttribute('aria-label', value ? `Cell ${index + 1}: ${value}` : `Cell ${index + 1}: empty`);
      cell.addEventListener('click', () => play(index));
      board.append(cell);
    });
  }

  function play(index) {
    if (finished || cells[index]) return;
    cells[index] = turn;
    if (winningLines.some((line) => line.every((cell) => cells[cell] === turn))) {
      finished = true;
      message.textContent = `🎉 Player ${turn} wins!`;
    } else if (cells.every(Boolean)) {
      finished = true;
      message.textContent = "It's a draw!";
    } else {
      turn = turn === 'X' ? 'O' : 'X';
      message.textContent = `Player ${turn}'s turn`;
    }
    draw();
  }

  function startNewGame() {
    cells = Array(9).fill('');
    turn = 'X';
    finished = false;
    message.textContent = "Player X's turn";
    draw();
  }

  startNewGame();
  reset.textContent = 'NEW GAME';
}

function memoryGame() {
  const symbols = ['🚀', '🎯', '🎮', '👾', '⭐', '🔥', '💎', '🏆'];
  const deck = [...symbols, ...symbols].map((symbol, index) => ({ symbol, id: index }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const message = addStatus('Find all matching pairs · Moves: 0');
  const board = document.createElement('div');
  board.className = 'memory';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Memory cards');
  gameBox.append(board);
  let opened = [];
  let matched = new Set();
  let locked = false;
  let moves = 0;

  function draw() {
    board.replaceChildren();
    deck.forEach((card, index) => {
      const button = document.createElement('button');
      const isMatched = matched.has(index);
      const isOpen = opened.includes(index) || isMatched;
      button.type = 'button';
      button.className = `mem${isMatched ? ' matched' : ''}`;
      button.textContent = isOpen ? card.symbol : '❔';
      button.disabled = isMatched || (locked && !opened.includes(index));
      button.setAttribute('aria-label', isOpen ? `Card ${index + 1}: ${card.symbol}` : `Card ${index + 1}: face down`);
      button.addEventListener('click', () => flip(index));
      board.append(button);
    });
  }

  function flip(index) {
    if (locked || matched.has(index) || opened.includes(index)) return;
    opened.push(index);
    if (opened.length === 2) {
      moves += 1;
      const [first, second] = opened;
      if (deck[first].symbol === deck[second].symbol) {
        matched.add(first);
        matched.add(second);
        opened = [];
        if (matched.size === deck.length) {
          message.textContent = `🏆 You matched them all in ${moves} moves!`;
          const best = Number(storage.get('memory'));
          if (!best || moves < best) storage.set('memory', moves);
        } else {
          message.textContent = `Find all matching pairs · Moves: ${moves}`;
        }
      } else {
        locked = true;
        activeTimer = window.setTimeout(() => {
          opened = [];
          locked = false;
          message.textContent = `Find all matching pairs · Moves: ${moves}`;
          draw();
        }, 700);
      }
    }
    draw();
  }

  draw();
  addButton('SHUFFLE / RESTART', () => openGame('🧠 Memory Match', memoryGame));
}

const games = {
  reaction: ['⚡ Reaction Rush', reactionGame],
  tictactoe: ['⭕ Tic Tac Toe', ticTacToe],
  memory: ['🧠 Memory Match', memoryGame]
};

document.querySelectorAll('[data-game]').forEach((button) => {
  button.addEventListener('click', () => {
    const [title, setup] = games[button.dataset.game];
    openGame(title, setup);
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();
renderBestScores();
