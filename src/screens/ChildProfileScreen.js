import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import InsightsCard from '../components/InsightsCard';
import { API_URL } from '../config';
import ChildProfileCard from '../components/ChildProfileCard';

const gameIcons = {
  routine: require('../assets/games/routine_icon.png'),
  emotions: require('../assets/games/emotions_icon.png'),
};

const getGameIcon = (id) => {
  return gameIcons[id] || require('../assets/games/default_game_icon.png');
};

const GAME_ID_MAP = {
  1: 'routine',
  2: 'emotions',
  3: 'memorymatch',
  4: 'sounds',
};

const GameProgressCard = ({ game, sessions }) => {
  const totalSessions = sessions.length;
  const totalCorrect = sessions.reduce((sum, session) => sum + session.correctAnswers, 0);
  const totalIncorrect = sessions.reduce((sum, session) => sum + session.incorrectAnswers, 0);
  const totalQuestions = totalCorrect + totalIncorrect;
  const successRate = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
  
  const getImprovementStatus = () => {
    if (totalSessions < 3) return 'New';
    const recentSessions = sessions.slice(-3);
    const previousSessions = sessions.slice(-6, -3);
    
    const recentAccuracy = recentSessions.reduce((sum, session) => 
      sum + (session.correctAnswers / (session.correctAnswers + session.incorrectAnswers)), 0) / 3;
    const previousAccuracy = previousSessions.reduce((sum, session) => 
      sum + (session.correctAnswers / (session.correctAnswers + session.incorrectAnswers)), 0) / 3;
    
    if (recentAccuracy > previousAccuracy) return '↑ Improving';
    if (recentAccuracy < previousAccuracy) return '↓ Needs Practice';
    return '→ Stable';
  };

  return (
    <View style={styles.gameCard}>
      <View style={styles.gameHeader}>
        <Image
          source={getGameIcon(game.id)}
          style={styles.gameIcon}
        />
        <Text style={styles.gameTitle}>{game.title}</Text>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalSessions}</Text>
          <Text style={styles.statLabel}>Times Played</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalCorrect}</Text>
          <Text style={styles.statLabel}>Correct</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{totalIncorrect}</Text>
          <Text style={styles.statLabel}>Wrong</Text>
        </View>
      </View>

      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${successRate}%` }
            ]} 
          />
        </View>
        <Text style={styles.successRate}>{Math.round(successRate)}% Success</Text>
      </View>

      <View style={styles.improvementContainer}>
        <Text style={styles.improvementText}>{getImprovementStatus()}</Text>
      </View>
    </View>
  );
};

const ChildProfileScreen = ({ navigation }) => {
  const [children, setChildren] = useState([]);
  const [selectedChild, setSelectedChild] = useState(null);
  const [gameSessions, setGameSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState('en');
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [therapistNotes, setTherapistNotes] = useState([]);
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  const gamesList = [
    { id: 'routine', title: 'Daily Routines' },
    { id: 'emotions', title: 'Emotion Explorer' },
    { id: 'memorymatch', title: 'Memory Match' },
    { id: 'sounds', title: 'Sound Safari' },
  ];

  useEffect(() => {
    fetchChildren();
  }, []);

  useEffect(() => {
    if (selectedChild) {
      loadGameSessions(selectedChild.ChildID);
      AsyncStorage.setItem('selectedChildId', String(selectedChild.ChildID));
      AsyncStorage.setItem('childData', JSON.stringify({
        name: selectedChild.Name,
        age: selectedChild.Age,
        gender: selectedChild.Gender,
        autismLevel: selectedChild.AutismLevel,
        profileImage: selectedChild.ProfileImage,
        childId: selectedChild.ChildID,
      }));
      fetchInsights(selectedChild.ChildID);
    }
  }, [selectedChild]);

  const fetchChildren = async () => {
    setLoading(true);
    try {
      const userDataRaw = await AsyncStorage.getItem('userData');
      const userId = userDataRaw ? JSON.parse(userDataRaw).UserID : null;
      if (!userId) {
        setLoading(false);
        return;
      }
      const response = await fetch(`http://192.168.1.64:3000/api/users/${userId}/children`);
      const childrenList = await response.json();
      setChildren(childrenList);
      // Try to restore last selected child
      const savedId = await AsyncStorage.getItem('selectedChildId');
      const found = childrenList.find(c => String(c.ChildID) === savedId);
      if (found) {
        setSelectedChild(found);
      } else if (childrenList.length > 0) {
        setSelectedChild(childrenList[0]);
      }
    } catch (error) {
      console.error('Error fetching children:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadGameSessions = async (childId) => {
    try {
      const response = await fetch(`http://192.168.1.64:3000/api/gamesession/${childId}`);
      const sessions = await response.json();
      // Group by game
      const grouped = [
        { id: 'routine', sessions: [] },
        { id: 'emotions', sessions: [] },
        { id: 'memorymatch', sessions: [] },
        { id: 'sounds', sessions: [] },
      ];
      sessions.forEach(s => {
        const key = GAME_ID_MAP[s.GameID];
        if (key) {
          const group = grouped.find(g => g.id === key);
          if (group) {
            group.sessions.push({
              correctAnswers: s.CorrectAnswers,
              incorrectAnswers: s.IncorrectAnswers,
              date: s.PlayDate,
            });
          }
        }
      });
      setGameSessions(grouped);
    } catch (error) {
      console.error('Error loading game sessions:', error);
    }
  };

  const fetchTherapistNotes = async (childId) => {
    try {
      const res = await fetch(`${API_URL}/users/${childId}/comments`);
      const data = await res.json();
      console.log('Fetched therapist notes:', data);
      setTherapistNotes(data);
    } catch (e) {
      setTherapistNotes([]);
    }
  };

  const fetchInsights = async (childId) => {
    setInsightsLoading(true);
    try {
      const response = await fetch(`${API_URL}/insights/${childId}`);
      if (!response.ok) {
        setInsights(null);
        setInsightsLoading(false);
        return;
      }
      const data = await response.json();
      if (data && data.insights && Array.isArray(data.insights) && data.insights.length > 0) {
        setInsights(data.insights);
      } else {
        setInsights(null);
      }
    } catch (e) {
      setInsights(null);
    }
    setInsightsLoading(false);
  };

  // Tag color logic
  const tagColor = selectedChild && selectedChild.Gender === 'Boy' ? '#87CEEB' : '#FFCCDC';
  const tagTextColor = '#333';

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#87CEEB" />
        <Text>Loading profiles...</Text>
      </View>
    );
  }

  if (!selectedChild) {
    return (
      <SafeAreaView style={styles.container}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.noDataContainer}>
          <Text style={styles.noDataText}>No child profiles found</Text>
          <TouchableOpacity 
            style={styles.addProfileButton}
            onPress={() => navigation.navigate('NewChildProfile')}
          >
            <Text style={styles.addProfileButtonText}>Add Child Profile</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>

        {/* Therapist Notes Button */}
        <View style={{ position: 'absolute', top: 32, right: 24, zIndex: 10 }}>
          <TouchableOpacity
            style={{ backgroundColor: '#a18cd1', borderRadius: 18, paddingVertical: 8, paddingHorizontal: 16 }}
            onPress={async () => {
              await fetchTherapistNotes(selectedChild.ChildID);
              setShowNotesModal(true);
            }}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 15 }}>Therapist Notes</Text>
          </TouchableOpacity>
        </View>

        {/* Horizontal Child Selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop: 32, marginBottom: 16, paddingHorizontal: 8}}>
          {children.map(child => (
            <ChildProfileCard
              key={child.ChildID}
              name={child.Name}
              age={child.Age}
              gender={child.Gender}
              level={child.AutismLevel}
              profileImage={child.ProfileImage}
              selected={selectedChild.ChildID === child.ChildID}
              onPress={() => setSelectedChild(child)}
            />
          ))}
        </ScrollView>

        <View style={styles.profileSection}>
          <Image
            source={selectedChild.ProfileImage 
              ? { uri: selectedChild.ProfileImage }
              : selectedChild.Gender === 'Boy'
                ? require('../assets/default_boy_avatar.png')
                : require('../assets/default_girl_avatar.png')
            }
            style={styles.profileImage}
          />
          <Text style={styles.name}>{selectedChild.Name}</Text>
          <View style={styles.tagsContainer}>
            <View style={[styles.tag, { backgroundColor: tagColor }]}> 
              <Text style={[styles.tagText, { color: tagTextColor }]}>{selectedChild.Age} y/o</Text>
            </View>
            <View style={[styles.tag, { backgroundColor: tagColor }]}> 
              <Text style={[styles.tagText, { color: tagTextColor }]}>{selectedChild.Gender}</Text>
            </View>
            <View style={[styles.tag, { backgroundColor: tagColor }]}> 
              <Text style={[styles.tagText, { color: tagTextColor }]}>Level {selectedChild.AutismLevel}</Text>
            </View>
          </View>
        </View>

        {/* AI Insights - only show if approved/exists */}
        {insightsLoading ? (
          <ActivityIndicator size="large" color="#4CAF50" style={{ margin: 16 }} />
        ) : insights ? (
          <InsightsCard userId={selectedChild.ChildID} language={language} gender={selectedChild.Gender} />
        ) : null}

        <View style={styles.progressSection}>
          <Text style={styles.sectionTitle}>Game Progress</Text>
          {gamesList.map((game, index) => {
            const sessions = gameSessions.find(g => g.id === game.id)?.sessions || [];
            return (
              <GameProgressCard 
                key={game.id}
                game={game}
                sessions={sessions}
              />
            );
          })}
        </View>

        <View style={{flexDirection: 'row', justifyContent: 'center', marginBottom: 16}}>
          <TouchableOpacity
            style={styles.editProfileButton}
            onPress={() => navigation.navigate('EditProfile', { child: selectedChild })}
          >
            <LinearGradient
              colors={['#FFCCDC', '#87CEEB']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.editProfileButtonText}>Edit Profile</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.editProfileButton}
            onPress={() => navigation.navigate('NewChildProfile')}
          >
            <LinearGradient
              colors={['#87CEEB', '#FFCCDC']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Text style={styles.editProfileButtonText}>Add Child</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Therapist Notes Modal */}
      <Modal
        visible={showNotesModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowNotesModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ backgroundColor: '#fff', borderRadius: 24, padding: 24, width: '90%', maxWidth: 400 }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#a18cd1', marginBottom: 12, textAlign: 'center' }}>Therapist Notes</Text>
            {therapistNotes.length === 0 ? (
              <Text style={{ color: '#666', fontSize: 15, textAlign: 'center' }}>No notes yet.</Text>
            ) : (
              therapistNotes.map((note, idx) => (
                <View key={note.ProgressID || idx} style={{ marginBottom: 10 }}>
                  <Text style={{ color: '#333', fontSize: 15 }}>{note.comment}</Text>
                  <Text style={{ color: '#aaa', fontSize: 13 }}>{note.date ? `🕒 [${note.date.slice(0, 10)}]` : ''} {note.therapistName ? `👤 ${note.therapistName}` : ''}</Text>
                </View>
              ))
            )}
            <TouchableOpacity onPress={() => setShowNotesModal(false)} style={{ marginTop: 18, alignSelf: 'center' }}>
              <Text style={{ color: '#a18cd1', fontWeight: 'bold', fontSize: 16 }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  backButton: {
    padding: 8,
  },
  backButtonText: {
    fontSize: 24,
    color: '#333',
  },
  profileSection: {
    alignItems: 'center',
    padding: 20,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 16,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  tagsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 20,
  },
  tag: {
    backgroundColor: '#FFCCDC',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginHorizontal: 4,
  },
  tagText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },
  progressSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 16,
  },
  gameCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  gameHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  gameIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  gameTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  progressContainer: {
    marginBottom: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E0E0E0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#87CEEB',
    borderRadius: 4,
  },
  successRate: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
    textAlign: 'right',
  },
  improvementContainer: {
    alignItems: 'flex-end',
  },
  improvementText: {
    fontSize: 14,
    color: '#666',
  },
  editProfileButton: {
    margin: 16,
    borderRadius: 25,
    overflow: 'hidden',
  },
  gradientButton: {
    padding: 16,
    alignItems: 'center',
  },
  editProfileButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noDataText: {
    fontSize: 18,
    color: '#666',
    marginBottom: 20,
    textAlign: 'center',
  },
  addProfileButton: {
    backgroundColor: '#FFCCDC',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  addProfileButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ChildProfileScreen; 