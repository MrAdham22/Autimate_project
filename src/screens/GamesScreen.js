import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const GamesScreen = ({ navigation }) => {
  const games = [
    {
      id: 'routine',
      title: 'Daily Routines',
      description: 'Learn and practice daily activities in the correct order',
      ageRange: '4-8 years',
      skills: ['Memory', 'Sequential thinking', 'Daily life skills'],
      screen: 'RoutineGame'
    },
    {
      id: 'emotions',
      title: 'Emotion Explorer',
      description: 'Learn to recognize and understand different emotions',
      ageRange: '4-8 years',
      skills: ['Emotional recognition', 'Social understanding'],
      screen: 'EmotionGame'
    },
    {
      id: 'memorymatch',
      title: 'Memory Match',
      description: 'Flip and match the cards to boost memory and focus through fun and challenge!',
      ageRange: '5-10 years',
      skills: ['Memory skills', 'Focus', 'Cognitive development'],
      screen: 'MemoryGameScreen',
    },
    {
      id: 'sounds',
      title: 'Sound Safari',
      description: 'Identify everyday sounds and associate them with objects',
      ageRange: '3-7 years',
      skills: ['Auditory processing', 'Object association'],
    },
  ];

  const gameIcons = {
    routine: require('../assets/games/routine_icon.png'),
    emotions: require('../assets/games/emotions_icon.png'),
  };

  const getGameIcon = (id) => {
    return gameIcons[id] || require('../assets/games/default_game_icon.png');
  };

  const renderGameCard = (game, index) => (
    <View key={index} style={styles.gameCard}>
      <View style={styles.gameImagePlaceholder}>
        <Image source={getGameIcon(game.id)} style={styles.gameIcon} />
      </View>
      <View style={styles.gameInfo}>
        <Text style={styles.gameTitle}>{game.title}</Text>
        <Text style={styles.ageRange}>Age range: {game.ageRange}</Text>
        <Text style={styles.gameDescription}>{game.description}</Text>
        <View style={styles.skillsContainer}>
          {game.skills.map((skill, idx) => (
            <View key={idx} style={styles.skillTag}>
              <Text style={styles.skillText}>{skill}</Text>
            </View>
          ))}
        </View>
        <TouchableOpacity
          style={styles.buttonContainer}
          onPress={() => game.screen ? navigation.navigate(game.screen) : null}
        >
          <LinearGradient
            colors={['#ffbbe5', '#a3c9f4']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientButton}
          >
            <Text style={styles.buttonText}>Play Game</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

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
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Interactive Mini-Games</Text>
        <Text style={styles.subtitle}>
          Fun and engaging activities designed to support development while having fun!
        </Text>
        <ScrollView style={styles.gamesContainer}>
          {games.map((game, index) => renderGameCard(game, index))}
        </ScrollView>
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
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    marginTop: 60,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 24,
    lineHeight: 24,
    marginTop: 16,
  },
  gamesContainer: {
    flex: 1,
  },
  gameCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    overflow: 'hidden',
  },
  gameImagePlaceholder: {
    height: 140,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 0,
  },
  gameIcon: {
    width: 130,
    height: 130,
    borderRadius: 20,
    marginVertical: 0,
    resizeMode: 'cover',
  },
  gameInfo: {
    padding: 20,
  },
  gameTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  ageRange: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  gameDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 12,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  skillTag: {
    backgroundColor: '#FFE4E1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginRight: 8,
    marginBottom: 8,
  },
  skillText: {
    color: '#ffbbe5',
    fontSize: 12,
    fontWeight: '500',
  },
  buttonContainer: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  gradientButton: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 25,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
});

export default GamesScreen; 