import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, FlatList, Alert, Dimensions } from 'react-native';
import MemoryCardComponent from '../components/MemoryCard';
import { generateCards, MemoryCard } from '../utils/generateCards';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';

const GRID_SIZES = {
  easy: { columns: 4, rows: 4 },
  hard: { columns: 5, rows: 5 },
};

type Difficulty = 'easy' | 'hard';

enum ScreenState {
  Start,
  Game,
  End,
}

const MemoryGameScreen: React.FC = () => {
  const [screen, setScreen] = useState<ScreenState>(ScreenState.Start);
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [firstCard, setFirstCard] = useState<MemoryCard | null>(null);
  const [secondCard, setSecondCard] = useState<MemoryCard | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [moves, setMoves] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [startTime, setStartTime] = useState<number>(0);
  const [endTime, setEndTime] = useState<number>(0);
  const backgroundMusicRef = useRef<Audio.Sound | null>(null);
  const gameOverSoundRef = useRef<Audio.Sound | null>(null);

  // Time taken
  const timeTaken = endTime && startTime ? Math.round((endTime - startTime) / 1000) : 0;

  // Start a new game
  const startGame = () => {
    setCards(generateCards(difficulty));
    setFirstCard(null);
    setSecondCard(null);
    setIsChecking(false);
    setMoves(0);
    setGameOver(false);
    setStartTime(Date.now());
    setEndTime(0);
    setScreen(ScreenState.Game);
  };

  // Handle card press
  const handleCardPress = (card: MemoryCard) => {
    if (isChecking || card.isFlipped || card.isMatched) return;
    let newCards = cards.map(c =>
      c.id === card.id ? { ...c, isFlipped: true } : c
    );
    if (!firstCard) {
      setFirstCard({ ...card, isFlipped: true });
      setCards(newCards);
    } else if (!secondCard) {
      setSecondCard({ ...card, isFlipped: true });
      setCards(newCards);
      setIsChecking(true);
      setMoves(moves + 1);
      setTimeout(() => {
        checkMatch(card);
      }, 1200);
    }
  };

  // Check for match
  const checkMatch = (second: MemoryCard) => {
    if (!firstCard) return;
    let newCards = [...cards];
    if (firstCard.symbol === second.symbol) {
      newCards = newCards.map(c =>
        c.symbol === firstCard.symbol ? { ...c, isMatched: true } : c
      );
    } else {
      newCards = newCards.map(c =>
        c.id === firstCard.id || c.id === second.id
          ? { ...c, isFlipped: false }
          : c
      );
    }
    setCards(newCards);
    setFirstCard(null);
    setSecondCard(null);
    setIsChecking(false);
  };

  // Check for game over
  useEffect(() => {
    if (screen === ScreenState.Game && cards.length > 0 && cards.every(c => c.isMatched)) {
      setGameOver(true);
      setEndTime(Date.now());
      setTimeout(() => setScreen(ScreenState.End), 800);
    }
  }, [cards, screen]);

  // Save progress after game ends
  useEffect(() => {
    if (screen === ScreenState.End && moves > 0 && endTime > 0) {
      const saveSession = async () => {
        const session = {
          game: 'memorymatch',
          date: new Date().toISOString(),
          moves,
          time: timeTaken,
          difficulty,
        };
        try {
          // Save locally
          const existing = await AsyncStorage.getItem('memoryMatchSessions');
          const sessions = existing ? JSON.parse(existing) : [];
          sessions.push(session);
          await AsyncStorage.setItem('memoryMatchSessions', JSON.stringify(sessions));

          // Save to backend
          const childDataRaw = await AsyncStorage.getItem('childData');
          const childData = childDataRaw ? JSON.parse(childDataRaw) : null;
          const childId = childData?.childId;
          if (childId) {
            const pairs = difficulty === 'easy' ? 8 : 10;
            const correctAnswers = pairs;
            const incorrectAnswers = Math.max(0, moves - pairs);
            await fetch('http://192.168.1.64:3000/api/gamesession', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ChildID: childId,
                GameID: 3,
                PlayDate: new Date().toISOString(),
                CorrectAnswers: correctAnswers,
                IncorrectAnswers: incorrectAnswers,
              }),
            });
          }
        } catch (e) {
          console.error('Failed to save Memory Match session', e);
        }
      };
      saveSession();
    }
  }, [screen, moves, endTime, difficulty, timeTaken]);

  // Card size calculation
  const screenWidth = Dimensions.get('window').width;
  const screenHeight = Dimensions.get('window').height;
  const { columns, rows } = GRID_SIZES[difficulty];
  const cardMargin = 6;
  // Make cards a bit smaller for more breathing room
  const maxGridWidth = screenWidth - cardMargin * (columns + 1) - 12;
  const maxGridHeight = screenHeight - 240; // more space for header/tries
  const cardWidth = Math.min(
    (maxGridWidth / columns) * 0.92, // scale down a bit
    (maxGridHeight / rows) * 0.92
  );

  // Render grid
  const renderGrid = () => {
    return (
      <FlatList
        data={cards}
        key={columns}
        numColumns={columns}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <MemoryCardComponent
            card={item}
            onPress={() => handleCardPress(item)}
            disabled={isChecking}
            cardWidth={cardWidth}
            cardMargin={cardMargin}
          />
        )}
        contentContainerStyle={[
          styles.grid,
          {
            minHeight: cardWidth * rows + cardMargin * (rows + 1),
            maxHeight: cardWidth * rows + cardMargin * (rows + 1),
            justifyContent: 'center',
            alignItems: 'center',
            flexGrow: 1,
            marginTop: screenHeight * 0.20, // move grid further down (20% from top)
          },
        ]}
        scrollEnabled={false}
      />
    );
  };

  // Main render
  return (
    <SafeAreaView style={styles.container}>
      {screen === ScreenState.Start && (
        <View style={styles.centered}>
          <Text style={styles.title}>Memory Match</Text>
          <View style={styles.toggleRow}>
            <TouchableOpacity
              style={[styles.toggleButton, difficulty === 'easy' && styles.toggleSelected]}
              onPress={() => setDifficulty('easy')}
            >
              <Text style={styles.toggleText}>Easy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, difficulty === 'hard' && styles.toggleSelected]}
              onPress={() => setDifficulty('hard')}
            >
              <Text style={styles.toggleText}>Hard</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity style={styles.startButton} onPress={startGame}>
            <Text style={styles.startButtonText}>Start Game</Text>
          </TouchableOpacity>
        </View>
      )}
      {screen === ScreenState.Game && (
        <View style={styles.gameArea}>
          <Text style={styles.moves}>Tries: {moves}</Text>
          {renderGrid()}
        </View>
      )}
      {screen === ScreenState.End && (
        <View style={styles.centered}>
          <Text style={styles.congrats}>🎉 Great job! 🎉</Text>
          <Text style={styles.stats}>Tries: {moves}</Text>
          <Text style={styles.stats}>Time: {timeTaken} seconds</Text>
          <TouchableOpacity style={styles.startButton} onPress={startGame}>
            <Text style={styles.startButtonText}>Play Again</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backButton} onPress={() => setScreen(ScreenState.Start)}>
            <Text style={styles.backButtonText}>Back to Child Portal</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f7fb',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#6c63ff',
    marginBottom: 32,
    fontFamily: 'Nunito',
  },
  toggleRow: {
    flexDirection: 'row',
    marginBottom: 24,
  },
  toggleButton: {
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 20,
    backgroundColor: '#e6e6fa',
    marginHorizontal: 8,
  },
  toggleSelected: {
    backgroundColor: '#b2f7ef',
  },
  toggleText: {
    fontSize: 18,
    color: '#333',
    fontFamily: 'Nunito',
  },
  startButton: {
    backgroundColor: '#6c63ff',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 30,
    marginTop: 16,
  },
  startButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    fontFamily: 'Nunito',
  },
  gameArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 0,
  },
  grid: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  moves: {
    fontSize: 24,
    color: '#6c63ff',
    marginBottom: 12,
    fontFamily: 'Nunito',
    marginTop: 24,
    alignSelf: 'center',
  },
  congrats: {
    fontSize: 28,
    color: '#6c63ff',
    fontWeight: 'bold',
    marginBottom: 16,
    fontFamily: 'Nunito',
  },
  stats: {
    fontSize: 18,
    color: '#333',
    marginBottom: 8,
    fontFamily: 'Nunito',
  },
  backButton: {
    marginTop: 16,
    padding: 10,
    borderRadius: 20,
    backgroundColor: '#e6e6fa',
  },
  backButtonText: {
    color: '#6c63ff',
    fontSize: 16,
    fontFamily: 'Nunito',
  },
});

export default MemoryGameScreen; 