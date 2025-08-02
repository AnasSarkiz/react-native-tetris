import { BOARD_HEIGHT, BOARD_WIDTH } from '../constants';

export const createEmptyBoard = (): string[][] =>
  Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(''));
