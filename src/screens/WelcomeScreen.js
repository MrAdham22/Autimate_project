import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Image,
  Dimensions,
  ScrollView,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';

const WelcomeScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [childData, setChildData] = useState(null);

  useEffect(() => {
    const checkRoleAndLoadData = async () => {
      try {
        const role = await AsyncStorage.getItem('userRole');
        if (role === 'therapist') {
          navigation.replace('TherapistPortal');
          return;
        }
        // Parent or unknown: load user/child data as before
        const userData = await AsyncStorage.getItem('userData');
        const childProfile = await AsyncStorage.getItem('childData');
        if (userData) setUser(JSON.parse(userData));
        if (childProfile) setChildData(JSON.parse(childProfile));
      } catch (error) {
        console.error('Error loading data:', error);
      }
    };
    checkRoleAndLoadData();
    const unsubscribe = navigation.addListener('focus', checkRoleAndLoadData);
    return unsubscribe;
  }, [navigation]);

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('userToken');
      await AsyncStorage.removeItem('userData');
      await AsyncStorage.removeItem('userRole');
      await AsyncStorage.removeItem('therapistName');
      navigation.navigate('Login');
    } catch (error) {
      Alert.alert('Error', 'Failed to log out. Please try again.');
    }
  };

  const getDefaultAvatar = () => {
    if (!childData) return require('../assets/default_boy_avatar.png');
    return childData.gender === 'Boy' 
      ? require('../assets/default_boy_avatar.png')
      : require('../assets/default_girl_avatar.png');
  };

  const getPortalImages = () => {
    const isBoy = childData?.gender === 'Boy';
    return {
      childPortal: isBoy 
        ? require('../assets/images/boy_Child_Portal.png')
        : require('../assets/images/girl_Child_Portal.png'),
      parentPortal: isBoy
        ? require('../assets/images/boy_Parent_Portal.png')
        : require('../assets/images/girl_Parent_Portal.png'),
    };
  };

  const portalImages = getPortalImages();

  const screenWidth = Dimensions.get('window').width;

  return (
    <LinearGradient
      colors={['#ff83d0', '#b0deff']}
      style={styles.gradient}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
      <View style={styles.container}>
          <View style={[styles.centeredProfile, { marginTop: 90 }]}>
          <TouchableOpacity 
            onPress={() => navigation.navigate('ChildProfile')}
          >
            <Image
              source={childData?.profileImage 
                ? { uri: childData.profileImage }
                : getDefaultAvatar()
              }
                style={[styles.profileImage, { width: 120, height: 120 }]}
            />
          </TouchableOpacity>
        </View>
          <View style={{ marginVertical: -60 }} />
          <View style={styles.portalAreaBox}>
            <View style={{
              flexDirection: 'row',
              justifyContent: 'center',
              alignItems: 'center',
              width: '100%'
            }}>
              <TouchableOpacity
                style={styles.portalButton}
                onPress={() => navigation.navigate('Games')}
              >
                <Image
                  source={portalImages.childPortal}
                  style={{ width: 200, height: 200 }}
                  resizeMode="contain"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.portalButton}
                onPress={() => navigation.navigate('ParentPortal')}
              >
                <Image
                  source={portalImages.parentPortal}
                  style={{ width: 200, height: 200 }}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.menuItem, styles.logoutButton]}
              onPress={handleLogout}
            >
              <Text style={[styles.menuText, styles.logoutText]}>Logout</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
  },
  centeredProfile: {
    alignItems: 'center',
    marginTop: 90,
    marginBottom: 20,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  portalAreaBox: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: -220,
    paddingBottom: 100,
    width: '100%',
  },
  portalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    maxWidth: 500,
    marginBottom: 32,
  },
  portalButton: {
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
  },
  portalImage: {
    width: '100%',
    height: undefined,
    aspectRatio: 1,
    marginBottom: 0,
    // Make icons bigger
    minWidth: 140,
    minHeight: 140,
    maxWidth: 200,
    maxHeight: 200,
  },
  logoutButton: {
    backgroundColor: '#fff0f0',
    marginTop: 130,
    marginBottom: -50,
    alignSelf: 'center',
    borderRadius: 30,
    width: 100,
    paddingVertical: 14,
    paddingHorizontal: 0,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
  },
  logoutText: {
    color: '#ff4444',
    fontWeight: 'bold',
    textAlign: 'center',
    fontSize: 16,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
});

export default WelcomeScreen; 