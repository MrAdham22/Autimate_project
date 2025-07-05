import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const TherapistLoginScreen = ({ navigation }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/auth/therapist-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      await AsyncStorage.setItem('therapistToken', data.token);
      await AsyncStorage.setItem('therapistData', JSON.stringify(data.therapist));
      navigation.replace('TherapistPortal');
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#ff69b4', '#a18cd1', '#87ceeb']} style={styles.gradient}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.card}>
          <Text style={styles.title}>Therapist Login</Text>
          <TextInput
            style={styles.input}
            placeholder="Nickname"
            value={username}
            onChangeText={setUsername}
            placeholderTextColor="#aaa"
            autoCapitalize="none"
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            placeholderTextColor="#aaa"
            secureTextEntry
          />
          <TouchableOpacity style={styles.buttonContainer} onPress={handleLogin} disabled={loading}>
            <LinearGradient colors={['#a18cd1', '#fbc2eb']} style={styles.gradientButton}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity style={{ marginTop: 18 }} onPress={() => navigation.navigate('TherapistSignup')}>
            <Text style={styles.signupText}>Don't have an account? <Text style={{ color: '#a18cd1', fontWeight: 'bold' }}>Sign Up</Text></Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: '#fff', borderRadius: 24, padding: 32, width: '85%', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 6 },
  title: { fontSize: 26, fontWeight: 'bold', color: '#a18cd1', marginBottom: 24, textAlign: 'center' },
  input: { backgroundColor: '#f5f5f5', borderRadius: 16, padding: 16, fontSize: 18, color: '#333', marginBottom: 18 },
  buttonContainer: { borderRadius: 20, overflow: 'hidden' },
  gradientButton: { padding: 14, alignItems: 'center', borderRadius: 20 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  signupText: { color: '#666', fontSize: 16, textAlign: 'center' },
});

export default TherapistLoginScreen; 