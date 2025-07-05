import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import { MemoryCard } from '../utils/generateCards';

interface MemoryCardProps {
  card: MemoryCard;
  onPress: () => void;
  disabled?: boolean;
  cardWidth?: number;
  cardMargin?: number;
}

const MemoryCardComponent: React.FC<MemoryCardProps> = ({ card, onPress, disabled, cardWidth = 64, cardMargin = 8 }) => {
  return (
    <TouchableOpacity
      style={[
        styles.card,
        { width: cardWidth, height: cardWidth * 1.25, margin: cardMargin },
        card.isFlipped || card.isMatched ? styles.flipped : styles.faceDown
      ]}
      onPress={onPress}
      disabled={card.isFlipped || card.isMatched || disabled}
      activeOpacity={0.8}
    >
      <View style={styles.inner}>
        {card.isFlipped || card.isMatched ? (
          <Text style={styles.symbol}>{card.symbol}</Text>
        ) : (
          <Text style={styles.star}>★</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 64,
    height: 80,
    margin: 8,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  faceDown: {
    backgroundColor: '#d1e7f7', // pastel blue
  },
  flipped: {
    backgroundColor: '#e6e6fa', // pastel purple
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  symbol: {
    fontSize: 36,
    fontFamily: 'Nunito',
    color: '#6c63ff',
  },
  star: {
    fontSize: 32,
    color: '#b0c4de',
  },
});

export default MemoryCardComponent; 