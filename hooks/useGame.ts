import { useState, useRef, useCallback } from 'react';
import { TetrisGame, Piece } from '../types';
import { createEmptyBoard } from '../utils/board';
import { getRandomTetromino } from '../utils/tetrominos';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../constants';

export const useGame = () => {
  const [gameState, setGameState] = useState<TetrisGame>({
    board: createEmptyBoard(),
    currentPiece: null,
    gameOver: false,
    score: 0,
    gameStarted: false,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const setGameStateWithRef = (newState: Partial<TetrisGame>) => {
    setGameState(prev => {
      const updated = { ...prev, ...newState };
      gameStateRef.current = updated;
      return updated;
    });
  };

  const checkCollision = useCallback(
    (piece: Piece, offsetX = 0, offsetY = 0) => {
      const { shape, x, y } = piece;
      const board = gameStateRef.current.board;

      for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
          if (shape[row][col]) {
            const newX = x + col + offsetX;
            const newY = y + row + offsetY;

            if (
              newX < 0 ||
              newX >= BOARD_WIDTH ||
              newY >= BOARD_HEIGHT ||
              (newY >= 0 && board[newY][newX] !== '')
            ) {
              return true;
            }
          }
        }
      }
      return false;
    },
    []
  );

  const spawnNewPiece = useCallback(() => {
    const tetromino = getRandomTetromino();
    const newPiece: Piece = {
      shape: tetromino.shape,
      color: tetromino.color,
      x: Math.floor(BOARD_WIDTH / 2) - Math.floor(tetromino.shape[0].length / 2),
      y: 0,
    };

    if (checkCollision(newPiece)) {
      setGameStateWithRef({
        gameOver: true,
        gameStarted: false,
      });
      return;
    }
    setGameStateWithRef({ currentPiece: newPiece });
  }, [checkCollision]);

  const placePiece = useCallback(() => {
    const { board, currentPiece } = gameStateRef.current;
    if (!currentPiece) return;

    const newBoard = board.map(row => [...row]);
    const { shape, x, y, color } = currentPiece;

    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < shape[row].length; col++) {
        if (shape[row][col]) {
          const boardY = y + row;
          const boardX = x + col;
          if (
            boardY >= 0 &&
            boardY < BOARD_HEIGHT &&
            boardX >= 0 &&
            boardX < BOARD_WIDTH
          ) {
            newBoard[boardY][boardX] = color;
          }
        }
      }
    }

    let completedLines = 0;
    for (let row = BOARD_HEIGHT - 1; row >= 0; row--) {
      if (newBoard[row].every(cell => cell !== '')) {
        newBoard.splice(row, 1);
        newBoard.unshift(Array(BOARD_WIDTH).fill(''));
        completedLines++;
      }
    }

    setGameStateWithRef({
      board: newBoard,
      score: gameStateRef.current.score + completedLines * 100,
    });

    spawnNewPiece();
  }, [spawnNewPiece]);

  const movePiece = useCallback(
    (dir: number) => {
      const { currentPiece, gameOver, gameStarted } = gameStateRef.current;
      if (!currentPiece || gameOver || !gameStarted) return;

      const newPiece = { ...currentPiece, x: currentPiece.x + dir };
      if (!checkCollision(newPiece)) {
        setGameStateWithRef({ currentPiece: newPiece });
      }
    },
    [checkCollision]
  );

  const moveDown = useCallback(() => {
    const { currentPiece, gameOver, gameStarted } = gameStateRef.current;
    if (!currentPiece || gameOver || !gameStarted) return;

    const newPiece = { ...currentPiece, y: currentPiece.y + 1 };
    if (!checkCollision(newPiece)) {
      setGameStateWithRef({ currentPiece: newPiece });
    } else {
      placePiece();
    }
  }, [checkCollision, placePiece]);

  const rotatePiece = useCallback(() => {
    const { currentPiece, gameOver, gameStarted } = gameStateRef.current;
    if (!currentPiece || gameOver || !gameStarted) return;

    const rotatedShape = currentPiece.shape[0].map((_, i) =>
      currentPiece.shape.map(row => row[i]).reverse()
    );

    const rotatedPiece = { ...currentPiece, shape: rotatedShape };
    if (!checkCollision(rotatedPiece)) {
      setGameStateWithRef({ currentPiece: rotatedPiece });
    }
  }, [checkCollision]);

  const startGame = useCallback(() => {
    setGameStateWithRef({
      board: createEmptyBoard(),
      score: 0,
      gameOver: false,
      gameStarted: true,
      currentPiece: null,
    });
    spawnNewPiece();
  }, [spawnNewPiece]);

  const endGame = useCallback(() => {
    setGameStateWithRef({ gameStarted: false });
  }, []);

  return {
    gameState,
    startGame,
    endGame,
    movePiece,
    moveDown,
    rotatePiece,
    spawnNewPiece,
  };
};
