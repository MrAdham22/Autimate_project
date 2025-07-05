import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, TextInput, Button, StyleSheet, ActivityIndicator, Alert, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { API_URL } from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import InsightsCard from '../components/InsightsCard';

const GAME_ID_MAP = {
  1: 'routine',
  2: 'emotions',
  3: 'memorymatch',
  4: 'sounds',
};

const gamesList = [
  { id: 'routine', title: 'Daily Routines' },
  { id: 'emotions', title: 'Emotion Explorer' },
  { id: 'memorymatch', title: 'Memory Match' },
  { id: 'sounds', title: 'Sound Safari' },
];

const TherapistChildProfile = ({ route, navigation }) => {
  const { childId } = route.params;
  const [child, setChild] = useState(null);
  const [gameSessions, setGameSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [therapistNotes, setTherapistNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);

  useEffect(() => {
    fetchChild();
    fetchGameSessions();
    fetchTherapistNotes();
    fetchInsights(childId);
  }, []);

  const fetchChild = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/children`);
      const data = await res.json();
      const found = (data.children || []).find(c => c.ChildID === childId);
      setChild(found);
    } catch (e) {
      setChild(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchGameSessions = async () => {
    try {
      const res = await fetch(`${API_URL}/gamesession/${childId}`);
      const sessions = await res.json();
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
    } catch (e) {
      setGameSessions([]);
    }
  };

  const fetchTherapistNotes = async () => {
    try {
      const res = await fetch(`${API_URL}/users/${childId}/comments`);
      const data = await res.json();
      setTherapistNotes(data);
    } catch (e) {
      setTherapistNotes([]);
    }
  };

  const fetchInsights = async (childId) => {
    setInsightsLoading(true);
    try {
      const response = await fetch(`${API_URL}/insights/${childId}?isTherapist=true`);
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

  const handleSubmitNote = async () => {
    if (!newNote.trim()) return;
    setSubmitting(true);
    try {
      let therapistId = 1;
      try {
        const therapistDataRaw = await AsyncStorage.getItem('therapistData');
        if (therapistDataRaw) {
          const parsed = JSON.parse(therapistDataRaw);
          therapistId = parsed.TherapistID || 1;
        }
      } catch (e) {}
      const res = await fetch(`${API_URL}/users/${childId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ therapistId, comment: newNote.trim() })
      });
      if (res.ok) {
        setNewNote('');
        fetchTherapistNotes();
        Alert.alert('Success', 'Comment added!');
      } else {
        Alert.alert('Error', 'Failed to add comment');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to add comment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !child) {
    return <ActivityIndicator size="large" color="#a18cd1" style={{ marginTop: 40 }} />;
  }

  const tagColor = child.Gender === 'Boy' ? '#87CEEB' : '#FFCCDC';
  const tagTextColor = '#333';

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#fff' }}>
      <TouchableOpacity style={{ padding: 8 }} onPress={() => navigation.goBack()}>
        <Text style={{ fontSize: 24, color: '#333' }}>←</Text>
      </TouchableOpacity>
      <View style={{ alignItems: 'center', padding: 20 }}>
        <Image
          source={child.ProfileImage
            ? { uri: child.ProfileImage }
            : child.Gender === 'Boy'
              ? require('../assets/default_boy_avatar.png')
              : require('../assets/default_girl_avatar.png')
          }
          style={{ width: 120, height: 120, borderRadius: 60, marginBottom: 16 }}
        />
        <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 16 }}>{child.Name}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginBottom: 20 }}>
          <View style={{ backgroundColor: tagColor, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginHorizontal: 4 }}>
            <Text style={{ color: tagTextColor, fontSize: 14, fontWeight: '600' }}>{child.Age} y/o</Text>
          </View>
          <View style={{ backgroundColor: tagColor, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginHorizontal: 4 }}>
            <Text style={{ color: tagTextColor, fontSize: 14, fontWeight: '600' }}>{child.Gender}</Text>
          </View>
          <View style={{ backgroundColor: tagColor, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginHorizontal: 4 }}>
            <Text style={{ color: tagTextColor, fontSize: 14, fontWeight: '600' }}>Level {child.AutismLevel}</Text>
          </View>
        </View>
      </View>

      {/* AI Insights Section - only show if exists */}
      {insightsLoading ? (
        <ActivityIndicator size="large" color="#4CAF50" style={{ margin: 16 }} />
      ) : insights ? (
        <InsightsCard userId={child.ChildID} isTherapist={true} gender={child.Gender} />
      ) : null}

      <View style={{ padding: 16 }}>
        <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 16 }}>Game Progress</Text>
        {gamesList.map((game, index) => {
          const sessions = gameSessions.find(g => g.id === game.id)?.sessions || [];
          return (
            <View key={game.id} style={{ backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3.84, elevation: 5 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 8 }}>{game.title}</Text>
              <Text style={{ color: '#333' }}>Sessions: {sessions.length}</Text>
              <Text style={{ color: '#333' }}>Correct: {sessions.reduce((sum, s) => sum + s.correctAnswers, 0)}</Text>
              <Text style={{ color: '#333' }}>Incorrect: {sessions.reduce((sum, s) => sum + s.incorrectAnswers, 0)}</Text>
            </View>
          );
        })}
      </View>
      <View style={{ marginTop: 20, padding: 16 }}>
        <Text style={{ fontWeight: 'bold', fontSize: 16, marginBottom: 8 }}>Therapist Notes</Text>
        {therapistNotes.map((note, index) => (
          <Text key={index} style={{ marginVertical: 4 }}>{note.Notes || note.comment}</Text>
        ))}
        <TextInput
          placeholder="Add a comment..."
          value={newNote}
          onChangeText={setNewNote}
          style={{ borderColor: '#ccc', borderWidth: 1, marginVertical: 10, padding: 10, borderRadius: 8 }}
          multiline
        />
        <Button title={submitting ? 'Submitting...' : 'Submit'} onPress={handleSubmitNote} disabled={submitting} />
      </View>
    </ScrollView>
  );
};

export default TherapistChildProfile; 