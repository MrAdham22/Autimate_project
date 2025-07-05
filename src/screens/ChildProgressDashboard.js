import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { API_URL } from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const ChildProgressDashboard = ({ route }) => {
  const { child } = route.params;
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState({});

  useEffect(() => {
    fetchComments();
    fetchProgress();
  }, []);

  const fetchComments = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/users/${child.ChildID}/comments`);
      const data = await res.json();
      setComments(data);
    } catch (e) {
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchProgress = async () => {
    try {
      const res = await fetch(`${API_URL}/api/users/${child.ChildID}/progress`);
      const data = await res.json();
      setProgress(data);
    } catch (e) {
      setProgress({});
    }
  };

  const handleAddComment = async () => {
    if (!comment.trim()) return;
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
      const res = await fetch(`${API_URL}/api/users/${child.ChildID}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ therapistId, comment: comment.trim() })
      });
      if (res.ok) {
        setComment('');
        fetchComments();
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

  if (loading) {
    return <ActivityIndicator size="large" color="#a18cd1" style={{ marginTop: 40 }} />;
  }
  return (
    <LinearGradient colors={['#ff69b4', '#a18cd1', '#87ceeb']} style={styles.gradient}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{child.Name}'s Progress</Text>
        <View style={styles.card}>
          <Text style={styles.label}>Games Played: <Text style={styles.value}>{progress.TotalGamesPlayed || 0}</Text></Text>
          <Text style={styles.label}>Correct Answers: <Text style={styles.value}>{progress.CorrectAnswers || 0}</Text></Text>
          <Text style={styles.label}>Incorrect Answers: <Text style={styles.value}>{progress.IncorrectAnswers || 0}</Text></Text>
          <Text style={styles.label}>Most Played Game: <Text style={styles.value}>{progress.MostPlayedGame || 'N/A'}</Text></Text>
          <Text style={styles.label}>Improvement Trend: <Text style={styles.value}>{progress.ImprovementTrend || 'N/A'}</Text></Text>
        </View>
        <View style={styles.notesCard}>
          <Text style={styles.notesTitle}>Therapist Comments</Text>
          <ScrollView style={styles.notesBox}>
            {comments.length === 0 ? (
              <Text style={styles.notesText}>No comments yet.</Text>
            ) : (
              comments.map((c, idx) => (
                <Text key={c.ProgressID || idx} style={styles.notesText}>
                  {c.Timestamp ? `🕒 [${c.Timestamp.slice(0, 16).replace('T', ' ')}] ` : ''}{c.Notes}
                </Text>
              ))
            )}
          </ScrollView>
          <TextInput
            style={styles.input}
            placeholder="Add a comment on the child's progress..."
            value={comment}
            onChangeText={setComment}
            multiline
          />
          <TouchableOpacity style={styles.button} onPress={handleAddComment} disabled={submitting}>
            <Text style={styles.buttonText}>{submitting ? 'Submitting...' : 'Add Comment'}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};
const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { padding: 20, alignItems: 'center' },
  title: { fontSize: 26, fontWeight: 'bold', color: '#a18cd1', marginBottom: 18, textAlign: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 20, marginBottom: 24, width: '100%', maxWidth: 400, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 4, elevation: 4 },
  label: { fontSize: 17, color: '#333', marginBottom: 6 },
  value: { fontWeight: 'bold', color: '#a18cd1' },
  notesCard: { backgroundColor: '#fff', borderRadius: 24, padding: 20, width: '100%', maxWidth: 400, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 4, elevation: 4 },
  notesTitle: { fontSize: 18, fontWeight: 'bold', color: '#a18cd1', marginBottom: 10 },
  notesBox: { maxHeight: 120, marginBottom: 10 },
  notesText: { color: '#666', fontSize: 15 },
  input: { backgroundColor: '#f5f5f5', borderRadius: 16, padding: 12, fontSize: 16, color: '#333', marginBottom: 12, minHeight: 48 },
  button: { backgroundColor: '#a18cd1', borderRadius: 18, paddingVertical: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
export default ChildProgressDashboard; 