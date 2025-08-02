export interface Piece {
  x: number;
  y: number;
  shape: number[][];
  color: string;
}
export interface TetrisGame {
  board: string[][];
  currentPiece: Piece | null;
  gameOver: boolean;
  score: number;
  gameStarted: boolean;
}