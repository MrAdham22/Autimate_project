import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

const EditProfileScreen = ({ navigation, route }) => {
  const passedChild = route?.params?.child;
  const [childData, setChildData] = useState({
    name: '',
    age: '',
    gender: 'Boy',
    autismLevel: '1',
    profileImage: null,
    childId: null,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (passedChild) {
      setChildData({
        name: passedChild.Name,
        age: String(passedChild.Age),
        gender: passedChild.Gender,
        autismLevel: String(passedChild.AutismLevel),
        profileImage: passedChild.ProfileImage,
        childId: passedChild.ChildID,
      });
      setLoading(false);
    } else {
      loadChildData();
    }
  }, []);

  const loadChildData = async () => {
    try {
      const data = await AsyncStorage.getItem('childData');
      if (data) {
        setChildData(JSON.parse(data));
      }
    } catch (error) {
      console.error('Error loading child data:', error);
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant permission to access your photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
    });

    if (!result.canceled) {
      setChildData(prev => ({
        ...prev,
        profileImage: result.assets[0].uri,
      }));
    }
  };

  const handleSave = async () => {
    if (!childData.name || !childData.age) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }
    try {
      const userDataRaw = await AsyncStorage.getItem('userData');
      const userId = userDataRaw ? JSON.parse(userDataRaw).UserID : null;
      if (!userId) {
        Alert.alert('Error', 'User not found. Please log in again.');
        return;
      }
      // Save to backend
      const response = await fetch('http://192.168.1.64:3000/api/gamesession/children', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: childData.name,
          age: childData.age,
          gender: childData.gender,
          autismLevel: childData.autismLevel,
          profileImage: childData.profileImage,
          userId,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Failed to save child profile');
      if (!result.childId) throw new Error('Failed to save child profile');
      Alert.alert('Success', 'Profile updated successfully');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to save profile');
    }
  };

  // Color logic for gender/level buttons
  const activeColor = childData.gender === 'Boy' ? '#87CEEB' : '#FFCCDC';
  const inactiveColor = '#F5F5F5';
  const activeText = '#333';
  const inactiveText = '#666';

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading profile...</Text>
      </View>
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

        <View style={styles.profileSection}>
          <TouchableOpacity onPress={pickImage}>
            <Image
              source={childData.profileImage 
                ? { uri: childData.profileImage }
                : childData.gender === 'Boy'
                  ? require('../assets/default_boy_avatar.png')
                  : require('../assets/default_girl_avatar.png')
              }
              style={styles.profileImage}
            />
            <View style={styles.editImageOverlay}>
              <Text style={styles.editImageText}>Change Photo</Text>
            </View>
          </TouchableOpacity>
          {childData.profileImage && (
            <TouchableOpacity style={styles.removePhotoButton} onPress={() => setChildData(prev => ({ ...prev, profileImage: null }))}>
              <Text style={styles.removePhotoText}>Remove Photo</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.formSection}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={childData.name}
              onChangeText={(text) => setChildData(prev => ({ ...prev, name: text }))}
              placeholder="Enter child's name"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Age</Text>
            <TextInput
              style={styles.input}
              value={childData.age}
              onChangeText={(text) => setChildData(prev => ({ ...prev, age: text }))}
              placeholder="Enter age"
              keyboardType="numeric"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.radioContainer}>
              <TouchableOpacity
                style={[
                  styles.radioButton,
                  { backgroundColor: childData.gender === 'Boy' ? activeColor : inactiveColor },
                ]}
                onPress={() => setChildData(prev => ({ ...prev, gender: 'Boy' }))}
              >
                <Text style={{ color: childData.gender === 'Boy' ? activeText : inactiveText, fontWeight: childData.gender === 'Boy' ? '600' : 'normal' }}>Boy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.radioButton,
                  { backgroundColor: childData.gender === 'Girl' ? activeColor : inactiveColor },
                ]}
                onPress={() => setChildData(prev => ({ ...prev, gender: 'Girl' }))}
              >
                <Text style={{ color: childData.gender === 'Girl' ? activeText : inactiveText, fontWeight: childData.gender === 'Girl' ? '600' : 'normal' }}>Girl</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Autism Level</Text>
            <View style={styles.levelContainer}>
              {[1, 2, 3].map((level) => (
                <TouchableOpacity
                  key={level}
                  style={[
                    styles.levelButton,
                    { backgroundColor: childData.autismLevel === level.toString() ? activeColor : inactiveColor },
                  ]}
                  onPress={() => setChildData(prev => ({ ...prev, autismLevel: level.toString() }))}
                >
                  <Text style={{ color: childData.autismLevel === level.toString() ? activeText : inactiveText, fontWeight: childData.autismLevel === level.toString() ? '600' : 'normal' }}>{`Level ${level}`}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.saveButton}
          onPress={handleSave}
        >
          <LinearGradient
            colors={['#FFCCDC', '#87CEEB']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientButton}
          >
            <Text style={styles.saveButtonText}>Save Changes</Text>
          </LinearGradient>
        </TouchableOpacity>
      </ScrollView>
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
  },
  editImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    padding: 8,
    borderBottomLeftRadius: 60,
    borderBottomRightRadius: 60,
  },
  editImageText: {
    color: '#fff',
    textAlign: 'center',
    fontSize: 12,
  },
  formSection: {
    padding: 16,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 12,
    fontSize: 16,
    color: '#333',
  },
  radioContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  radioButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    marginHorizontal: 4,
    alignItems: 'center',
  },
  levelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  levelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F5F5F5',
    marginHorizontal: 4,
    alignItems: 'center',
  },
  saveButton: {
    margin: 16,
    borderRadius: 25,
    overflow: 'hidden',
  },
  gradientButton: {
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  removePhotoButton: {
    marginTop: 8,
    padding: 6,
    backgroundColor: '#FFCCDC',
    borderRadius: 10,
    alignItems: 'center',
  },
  removePhotoText: {
    color: '#fff',
    fontSize: 14,
  },
});

export default EditProfileScreen; 