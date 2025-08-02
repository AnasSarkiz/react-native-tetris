// components/TetrisBoard.tsx
import React from 'react';
import { View, StyleSheet } from 'react-native';

interface TetrisBoardProps {
  board: string[][];
}

const TetrisBoard: React.FC<TetrisBoardProps> = ({ board }) => {
  return (
    <View style={styles.board}>
      {board.map((row, y) => (
        <View key={y} style={styles.row}>
          {row.map((cell, x) => (
            <View
              key={x}
              style={[
                styles.cell,
                { backgroundColor: cell || 'transparent', borderWidth: cell ? 1 : 0 },
              ]}
            />
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  board: {
    backgroundColor: '#222',
    padding: 2,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    width: 20,
    height: 20,
    margin: 1,
    borderColor: '#444',
  },
});

export default TetrisBoard;
