import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, ActivityIndicator, TextInput, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { API_URL } from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ChildProfileCard from '../components/ChildProfileCard';

const TherapistPortalScreen = ({ navigation }) => {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState({});
  const [comments, setComments] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  useEffect(() => {
    fetchChildren();
  }, []);
  const fetchChildren = async () => {
    setLoading(true);
    try {
      // Try to fetch all children as therapist
      let childrenList = [];
      try {
        const res = await fetch(`${API_URL}/children`);
        const data = await res.json();
        console.log('Fetched children data:', data);
        if (data && Array.isArray(data.children)) {
          childrenList = data.children;
        } else if (Array.isArray(data)) {
          childrenList = data;
        }
      } catch (e) {}
      // If still empty, try fetching as parent does
      if (!childrenList.length) {
        const therapistDataRaw = await AsyncStorage.getItem('userData');
        const therapistId = therapistDataRaw ? JSON.parse(therapistDataRaw).UserID : null;
        if (therapistId) {
          const res = await fetch(`${API_URL}/users/${therapistId}/children`);
          const data = await res.json();
          if (Array.isArray(data)) {
            childrenList = data;
          }
        }
      }
      setChildren(childrenList);
    } catch (e) {
      setChildren([]);
    } finally {
      setLoading(false);
    }
  };
  const getAvatar = (child) => {
    if (child.profileImage) return { uri: child.profileImage };
    return child.gender === 'Boy'
      ? require('../assets/default_boy_avatar.png')
      : require('../assets/default_girl_avatar.png');
  };
  const fetchProgress = async (childId) => {
    try {
      const res = await fetch(`${API_URL}/api/users/${childId}/progress`);
      const data = await res.json();
      setProgress(prev => ({ ...prev, [childId]: data }));
    } catch (e) {
      setProgress(prev => ({ ...prev, [childId]: {} }));
    }
  };
  const fetchComments = async (childId) => {
    try {
      const res = await fetch(`${API_URL}/api/users/${childId}/comments`);
      const data = await res.json();
      setComments(prev => ({ ...prev, [childId]: data }));
    } catch (e) {
      setComments(prev => ({ ...prev, [childId]: [] }));
    }
  };
  const handleAddComment = async (childId) => {
    const comment = commentInputs[childId];
    if (!comment || !comment.trim()) return;
    try {
      const therapistDataRaw = await AsyncStorage.getItem('therapistData');
      const therapistId = therapistDataRaw ? JSON.parse(therapistDataRaw).TherapistID : 1;
      const res = await fetch(`${API_URL}/api/users/${childId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ therapistId, comment: comment.trim() })
      });
      if (res.ok) {
        setCommentInputs(prev => ({ ...prev, [childId]: '' }));
        fetchComments(childId);
        Alert.alert('Success', 'Comment added!');
      } else {
        Alert.alert('Error', 'Failed to add comment');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to add comment');
    }
  };
  useEffect(() => {
    if (children.length) {
      children.forEach(child => {
        fetchProgress(child.ChildID);
        fetchComments(child.ChildID);
      });
    }
  }, [children]);
  return (
    <LinearGradient colors={['#ff69b4', '#a18cd1', '#87ceeb']} style={styles.gradient}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.title, { color: '#fff' }]}>Therapist Portal</Text>
        {loading ? <ActivityIndicator size="large" color="#a18cd1" /> :
          children.length === 0 ? (
            <Text style={{ color: '#a18cd1', marginTop: 40, fontSize: 18, textAlign: 'center' }}>No children found.</Text>
          ) : (
            <View style={{ marginTop: 32, paddingHorizontal: 8 }}>
              <Text style={{ fontSize: 28, fontWeight: 'bold', color: '#fff', marginBottom: 24, textAlign: 'center' }}>Children</Text>
              {children.map(child => (
                <View key={child.ChildID} style={{ marginBottom: 18 }}>
                  <ChildProfileCard
                    name={child.Name}
                    age={child.Age}
                    gender={child.Gender}
                    level={child.AutismLevel}
                    profileImage={child.ProfileImage}
                    selected={false}
                    onPress={() => navigation.navigate('TherapistChildProfile', { childId: child.ChildID })}
                  />
                </View>
              ))}
              </View>
          )}
      </ScrollView>
    </LinearGradient>
  );
};
const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { padding: 20, alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#a18cd1', marginBottom: 24, textAlign: 'center', marginTop: 40 },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 20, marginBottom: 20, width: '100%', maxWidth: 400, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.15, shadowRadius: 4, elevation: 5 },
  row: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32, marginRight: 16 },
  info: { flex: 1 },
  name: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  detail: { fontSize: 15, color: '#666', marginTop: 2 },
  button: { backgroundColor: '#a18cd1', borderRadius: 18, paddingVertical: 10, marginTop: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});
export default TherapistPortalScreen; 