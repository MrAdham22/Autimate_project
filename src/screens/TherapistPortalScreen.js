import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { apiFetch } from '../services/api';
import AuthService from '../services/AuthService';
import ChildProfileCard from '../components/ChildProfileCard';

const TherapistPortalScreen = ({ navigation }) => {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/children');
      setChildren(data.children || []);
      setError(null);
    } catch (e) {
      setError(e.message);
      setChildren([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await AuthService.logout();
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  return (
    <LinearGradient colors={['#ff69b4', '#a18cd1', '#87ceeb']} style={styles.gradient}>
      <ScrollView contentContainerStyle={styles.container}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
        <Text style={[styles.title, { color: '#fff' }]}>Therapist Portal</Text>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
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
  logoutButton: { alignSelf: 'flex-end', marginTop: 24, backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 14 },
  logoutText: { color: '#a18cd1', fontWeight: 'bold', fontSize: 15 },
  errorText: { color: '#fff', backgroundColor: 'rgba(244,67,54,0.8)', padding: 10, borderRadius: 12, marginBottom: 12 },
});
export default TherapistPortalScreen; 