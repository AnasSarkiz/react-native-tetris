import React, {
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  PanResponder,
} from 'react-native';
import TetrisBoard from './components/TetrisBoard';
import HomeScreen from './components/HomeScreen';
import { getRandomTetromino } from './utils/tetrominos';
import { Piece, TetrisGame } from './types';

const BOARD_WIDTH = 15;
const BOARD_HEIGHT = 25;
const BASE_DROP_INTERVAL = 600;

const createEmptyBoard = (): string[][] =>
  Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(''));

export default function App() {
  // Game state
  const [gameState, setGameState] = useState<TetrisGame>({
    board: createEmptyBoard(),
    currentPiece: null,
    gameOver: false,
    score: 0,
    gameStarted: false,
  });

  const [piecesDropped, setPiecesDropped] = useState(0);
  const [dropInterval, setDropInterval] = useState(BASE_DROP_INTERVAL);

  // Refs
  const gameStateRef = useRef(gameState);
  const triggerX = useRef(0);
  const moveDownInterval = useRef<NodeJS.Timeout | null>(null);

  // Sync state to ref
  const setGameStateWithRef = (newState: Partial<TetrisGame>) => {
    setGameState(prev => {
      const updated = { ...prev, ...newState };
      gameStateRef.current = updated;
      return updated;
    });
  };

  // Collision detection
  const checkCollision = useCallback(
    (piece: Piece, offsetX = 0, offsetY = 0): boolean => {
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

  // Spawn new piece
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

  // Place piece and clear lines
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

    // Clear completed lines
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

    setPiecesDropped(prev => prev + 1);
    spawnNewPiece();
  }, [spawnNewPiece]);

  // Movement handlers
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

    // Rotate clockwise
    const rotatedShape = currentPiece.shape[0].map((_, i) =>
      currentPiece.shape.map(row => row[i]).reverse()
    );

    const rotatedPiece = { ...currentPiece, shape: rotatedShape };
    if (!checkCollision(rotatedPiece)) {
      setGameStateWithRef({ currentPiece: rotatedPiece });
    }
  }, [checkCollision]);

  // Game control
  const startGame = useCallback(() => {
    setGameStateWithRef({
      board: createEmptyBoard(),
      score: 0,
      gameOver: false,
      gameStarted: true,
      currentPiece: null,
    });
    setPiecesDropped(0);
    setDropInterval(BASE_DROP_INTERVAL);
    spawnNewPiece();
  }, [spawnNewPiece]);

  const endGame = useCallback(() => {
    setGameStateWithRef({ gameStarted: false });
    stopMoveDown();
  }, []);

  // Dynamic drop interval based on pieces dropped
  useEffect(() => {
    const level = Math.floor(piecesDropped / 10);
    const newInterval = Math.max(100, BASE_DROP_INTERVAL - level * 50);
    setDropInterval(newInterval);
  }, [piecesDropped]);

  // Automatic game loop
  useEffect(() => {
    if (!gameState.gameStarted) return;

    const id = setInterval(() => {
      moveDown();
    }, dropInterval);

    return () => clearInterval(id);
  }, [gameState.gameStarted, moveDown, dropInterval]);

  // Merge current piece into board for rendering
  const renderMergedBoard = useCallback((): string[][] => {
    const { board, currentPiece } = gameState;
    const newBoard = board.map(row => [...row]);

    if (currentPiece) {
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
    }

    return newBoard;
  }, [gameState]);

  // Continuous moveDown while holding swipe down
  const startMoveDown = () => {
    if (moveDownInterval.current) return;
    moveDownInterval.current = setInterval(() => {
      moveDown();
    }, 100);
  };

  const stopMoveDown = () => {
    if (moveDownInterval.current) {
      clearInterval(moveDownInterval.current);
      moveDownInterval.current = null;
    }
  };

  // Gesture handling
  const HORIZONTAL_THRESHOLD = 30;
  const VERTICAL_THRESHOLD = 40;
  const TAP_THRESHOLD = 5;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        triggerX.current = 0;
        stopMoveDown();
      },

      onPanResponderMove: (_, gesture) => {
        const dx = gesture.dx;
        const dy = gesture.dy;
        const diff = dx - triggerX.current;

        if (Math.abs(diff) >= HORIZONTAL_THRESHOLD) {
          const dir = diff > 0 ? 1 : -1;
          movePiece(dir);
          triggerX.current += dir * HORIZONTAL_THRESHOLD;
        }

        if (dy > VERTICAL_THRESHOLD) {
          // Swipe down detected - one moveDown + start continuous drop
          moveDown();
          startMoveDown();
        } else {
          stopMoveDown();
        }
      },

      onPanResponderRelease: (_, gesture) => {
        stopMoveDown();
        const dy = gesture.dy;
        const dx = gesture.dx;

        if (
          Math.abs(dx) < TAP_THRESHOLD &&
          Math.abs(dy) < TAP_THRESHOLD
        ) {
          rotatePiece();
        }
      },
    })
  ).current;

  if (!gameState.gameStarted) {
    return <HomeScreen onStart={startGame} />;
  }

  const { gameOver, score } = gameState;
  const level = Math.floor(piecesDropped / 10) + 1;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={endGame} style={styles.homeButton}>
          <Text style={styles.homeButtonText}>Home</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Tetris</Text>
        <View style={styles.scoreLevel}>
          <Text style={styles.score}>Score: {score}</Text>
          <Text style={styles.level}>Level: {level}</Text>
        </View>
      </View>

      <View style={styles.boardContainer} {...panResponder.panHandlers}>
        <TetrisBoard board={renderMergedBoard()} />
      </View>

      {gameOver && (
        <View style={styles.gameOverContainer}>
          <Text style={styles.gameOverText}>Game Over</Text>
          <Text style={styles.finalScore}>Final Score: {score}</Text>
          <TouchableOpacity style={styles.button} onPress={endGame}>
            <Text style={styles.buttonText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#111',
    alignItems: 'center',
    paddingTop: 20,
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '90%',
    marginBottom: 20,
    alignItems: 'center',
  },
  homeButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#333',
    borderRadius: 5,
  },
  homeButtonText: {
    color: '#fff',
    fontSize: 18,
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
  },
  scoreLevel: {
    alignItems: 'flex-end',
  },
  score: {
    color: '#fff',
    fontSize: 20,
  },
  level: {
    color: '#fff',
    fontSize: 16,
    marginTop: 4,
  },
  boardContainer: {
    flex: 1,
    width: '90%',
    height: '80%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gameOverContainer: {
    position: 'absolute',
    top: '40%',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    width: '80%',
  },
  gameOverText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  finalScore: {
    color: '#fff',
    fontSize: 24,
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
});
