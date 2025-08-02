export type TetrominoKey = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export const TETROMINOS: Record<TetrominoKey, { shape: number[][]; color: string }> = {
  I: { shape: [[1, 1, 1, 1]], color: 'cyan' },
  J: { shape: [[1, 0, 0], [1, 1, 1]], color: 'blue' },
  L: { shape: [[0, 0, 1], [1, 1, 1]], color: 'orange' },
  O: { shape: [[1, 1], [1, 1]], color: 'yellow' },
  S: { shape: [[0, 1, 1], [1, 1, 0]], color: 'green' },
  T: { shape: [[0, 1, 0], [1, 1, 1]], color: 'purple' },
  Z: { shape: [[1, 1, 0], [0, 1, 1]], color: 'red' },
};

export const getRandomTetromino = (): { shape: number[][]; color: string } => {
  const keys = Object.keys(TETROMINOS) as TetrominoKey[];
  const rand = keys[Math.floor(Math.random() * keys.length)];
  return TETROMINOS[rand];
};
