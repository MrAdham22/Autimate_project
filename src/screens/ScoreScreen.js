import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Audio } from 'expo-av';

const ScoreScreen = ({ navigation }) => {
  const soundRef = useRef();

  useEffect(() => {
    let sound;
    (async () => {
      sound = new Audio.Sound();
      await sound.loadAsync(require('../games/EmotionGame/assets/sounds/game_over.mp3'));
      await sound.playAsync();
      soundRef.current = sound;
    })();
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  return (
    <LinearGradient
      colors={['#ffbbe5', '#a3c9f4']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.gradientContainer}
    >
      <View style={styles.container}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backText}>← Emotion Explorer</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.title}>Woohoo! Game Complete!</Text>
          <Text style={styles.subtitle}>You're an emotions superstar!</Text>

          <View style={styles.scoreCircle}>
            <Text style={styles.score}>3/5</Text>
          </View>

          <Text style={styles.feedback}>
            Good job! You're learning about emotions! 😊
          </Text>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={[styles.button, styles.playAgainButton]}
              onPress={() => navigation.goBack()}
            >
              <LinearGradient
                colors={['#ffbbe5', '#a3c9f4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientButton}
              >
                <Text style={styles.playAgainText}>Play Again</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.button, styles.backToGamesButton]}
              onPress={() => navigation.navigate('Games')}
            >
              <Text style={styles.backToGamesText}>Back to Games</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  backButton: {
    marginBottom: 20,
  },
  backText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffbbe5',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#fff',
    borderWidth: 3,
    borderColor: '#ffbbe5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  score: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#ffbbe5',
  },
  feedback: {
    fontSize: 18,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    width: '100%',
    gap: 12,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
  },
  playAgainButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  gradientButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  playAgainText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  backToGamesButton: {
    backgroundColor: '#F5F5F5',
  },
  backToGamesText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ScoreScreen; 