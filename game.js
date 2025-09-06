/* テトリスゲーム */

const canvas = document.getElementById('board');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const startBtn = document.getElementById('start');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30; // 300x600
canvas.width = COLS * BLOCK_SIZE;
canvas.height = ROWS * BLOCK_SIZE;

// テトロミノ形状定義 (回転毎の 4x4 行列)
const TETROMINOS = {
  I: [
    [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    [
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0],
      [0, 1, 0, 0]
    ]
  ],
  J: [
    [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    [
      [0, 1, 1],
      [0, 1, 0],
      [0, 1, 0]
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 0, 1]
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [1, 1, 0]
    ]
  ],
  L: [
    [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ],
    [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 1]
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [1, 0, 0]
    ],
    [
      [1, 1, 0],
      [0, 1, 0],
      [0, 1, 0]
    ]
  ],
  O: [
    [
      [1, 1],
      [1, 1]
    ]
  ],
  S: [
    [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 0, 1]
    ]
  ],
  T: [
    [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    [
      [0, 1, 0],
      [0, 1, 1],
      [0, 1, 0]
    ],
    [
      [0, 0, 0],
      [1, 1, 1],
      [0, 1, 0]
    ],
    [
      [0, 1, 0],
      [1, 1, 0],
      [0, 1, 0]
    ]
  ],
  Z: [
    [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ],
    [
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0]
    ]
  ]
};

const COLORS = {
  I: '#00f0f0',
  J: '#0000f0',
  L: '#f0a000',
  O: '#f0f000',
  S: '#00f000',
  T: '#a000f0',
  Z: '#f00000'
};

let board;
let currentPiece;
let nextPiece;
let score;
let dropInterval;

function resetBoard() {
  board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
  const types = Object.keys(TETROMINOS);
  const type = types[Math.floor(Math.random() * types.length)];
  return {
    type,
    rotation: 0,
    matrix: TETROMINOS[type][0],
    row: 0,
    col: Math.floor((COLS - TETROMINOS[type][0][0].length) / 2)
  };
}

function rotate(matrix) {
  const N = matrix.length;
  const res = Array.from({ length: N }, () => Array(N).fill(0));
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      res[c][N - 1 - r] = matrix[r][c];
    }
  }
  return res;
}

function isValid(posRow, posCol, mat) {
  for (let r = 0; r < mat.length; r++) {
    for (let c = 0; c < mat[r].length; c++) {
      if (mat[r][c]) {
        const newR = posRow + r;
        const newC = posCol + c;
        if (
          newR < 0 ||
          newR >= ROWS ||
          newC < 0 ||
          newC >= COLS ||
          board[newR][newC]
        ) {
          return false;
        }
      }
    }
  }
  return true;
}

function mergePiece() {
  const { matrix, row, col, type } = currentPiece;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        board[row + r][col + c] = type;
      }
    }
  }
}

function clearLines() {
  let lines = 0;
  for (let r = ROWS - 1; r >= 0; ) {
    if (board[r].every(cell => cell !== null)) {
      board.splice(r, 1);
      board.unshift(Array(COLS).fill(null));
      lines++;
    } else {
      r--;
    }
  }
  if (lines > 0) {
    score += lines * 100;
    updateScore();
  }
}

function updateScore() {
  scoreEl.textContent = score;
}

function drawCell(x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x * BLOCK_SIZE, y * BLOCK_SIZE, BLOCK_SIZE - 1, BLOCK_SIZE - 1);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // board
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c]) {
        drawCell(c, r, COLORS[board[r][c]]);
      }
    }
  }

  // current piece
  const { matrix, row, col, type } = currentPiece;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) {
        drawCell(col + c, row + r, COLORS[type]);
      }
    }
  }
}

function drop() {
  if (isValid(currentPiece.row + 1, currentPiece.col, currentPiece.matrix)) {
    currentPiece.row++;
  } else {
    mergePiece();
    clearLines();
    spawnPiece();
  }
  render();
}

function spawnPiece() {
  if (!nextPiece) {
    currentPiece = randomPiece();
  } else {
    currentPiece = nextPiece;
  }
  nextPiece = randomPiece();
  renderNext();
  if (!isValid(currentPiece.row, currentPiece.col, currentPiece.matrix)) {
    // game over
    clearInterval(dropInterval);
    alert('ゲームオーバー! スコア: ' + score);
  }
}

function move(offset) {
  if (isValid(currentPiece.row, currentPiece.col + offset, currentPiece.matrix)) {
    currentPiece.col += offset;
    render();
  }
}

function hardDrop() {
  while (isValid(currentPiece.row + 1, currentPiece.col, currentPiece.matrix)) {
    currentPiece.row++;
  }
  drop();
}

function rotatePiece() {
  const rotated = rotate(currentPiece.matrix);
  if (isValid(currentPiece.row, currentPiece.col, rotated)) {
    currentPiece.matrix = rotated;
    render();
  }
}

function renderNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (!nextPiece) return;
  const mat = nextPiece.matrix;
  const cellSize = nextCanvas.width / 4;
  for (let r = 0; r < mat.length; r++) {
    for (let c = 0; c < mat[r].length; c++) {
      if (mat[r][c]) {
        nextCtx.fillStyle = COLORS[nextPiece.type];
        nextCtx.fillRect(c * cellSize, r * cellSize, cellSize - 2, cellSize - 2);
      }
    }
  }
}

function init() {
  nextPiece = null;
  resetBoard();
  score = 0;
  updateScore();
  spawnPiece();
  render();
  clearInterval(dropInterval);
  dropInterval = setInterval(drop, 1200);
}

// キー入力
document.addEventListener('keydown', e => {
  switch (e.code) {
    case 'ArrowLeft':
      move(-1);
      break;
    case 'ArrowRight':
      move(1);
      break;
    case 'ArrowDown':
      drop();
      break;
    case 'ArrowUp':
    case 'Space':
      rotatePiece();
      break;
    case 'KeyZ':
      hardDrop();
      break;
  }
});

startBtn.addEventListener('click', init);

// 初期化
init();
