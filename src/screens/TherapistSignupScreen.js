import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AuthService from '../services/AuthService';

const TherapistSignupScreen = ({ navigation }) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [qualification, setQualification] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!name || !username || !password || !confirmPassword || !specialty || !phone || !address || !qualification) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters long');
      return;
    }
    setLoading(true);
    try {
      await AuthService.therapistSignup({
        name: name.trim(),
        username: username.trim(),
        password,
        specialty,
        phone,
        address,
        qualification,
      });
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
        <ScrollView style={styles.scrollView}>
          <View style={styles.card}>
            <Text style={styles.title}>Therapist Sign Up</Text>
            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={name}
              onChangeText={setName}
              placeholderTextColor="#aaa"
            />
            <TextInput
              style={styles.input}
              placeholder="Username"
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
            <TextInput
              style={styles.input}
              placeholder="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholderTextColor="#aaa"
              secureTextEntry
            />
            <TextInput
              style={styles.input}
              placeholder="Specialty"
              value={specialty}
              onChangeText={setSpecialty}
              placeholderTextColor="#aaa"
            />
            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              value={phone}
              onChangeText={setPhone}
              placeholderTextColor="#aaa"
              keyboardType="phone-pad"
            />
            <TextInput
              style={styles.input}
              placeholder="Address"
              value={address}
              onChangeText={setAddress}
              placeholderTextColor="#aaa"
            />
            <TextInput
              style={styles.input}
              placeholder="Qualifications"
              value={qualification}
              onChangeText={setQualification}
              placeholderTextColor="#aaa"
              multiline
            />
            <TouchableOpacity style={styles.buttonContainer} onPress={handleSignup} disabled={loading}>
              <LinearGradient colors={['#a18cd1', '#fbc2eb']} style={styles.gradientButton}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
              </LinearGradient>
            </TouchableOpacity>
            <TouchableOpacity style={{ marginTop: 18 }} onPress={() => navigation.navigate('TherapistLogin')}>
              <Text style={styles.signupText}>Already have an account? <Text style={{ color: '#a18cd1', fontWeight: 'bold' }}>Login</Text></Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  container: { flex: 1 },
  scrollView: { flex: 1 },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 24, 
    padding: 32, 
    width: '85%', 
    alignSelf: 'center',
    marginVertical: 20,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 4, 
    elevation: 6 
  },
  title: { fontSize: 26, fontWeight: 'bold', color: '#a18cd1', marginBottom: 24, textAlign: 'center' },
  input: { 
    backgroundColor: '#f5f5f5', 
    borderRadius: 16, 
    padding: 16, 
    fontSize: 18, 
    color: '#333', 
    marginBottom: 18 
  },
  buttonContainer: { borderRadius: 20, overflow: 'hidden' },
  gradientButton: { padding: 14, alignItems: 'center', borderRadius: 20 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  signupText: { color: '#666', fontSize: 16, textAlign: 'center' },
});

export default TherapistSignupScreen; 