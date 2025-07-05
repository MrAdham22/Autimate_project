import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { API_URL } from '../config';

const TherapistList = ({ onSelectTherapist }) => {
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTherapists();
  }, []);

  const fetchTherapists = async () => {
    try {
      const response = await fetch(`${API_URL}/therapists`);
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error('Server did not return JSON. Response: ' + text.slice(0, 100));
      }
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setTherapists(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const renderTherapistCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <Image
          source={require('../assets/default_boy_avatar.png')}
          style={styles.avatar}
        />
        <View style={styles.infoContainer}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.specialty}>{item.specialty}</Text>
          <Text style={styles.qualification}>{item.qualification}</Text>
          <Text style={styles.address}>{item.address}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 8 }}>
        <TouchableOpacity style={styles.pillButton} onPress={() => Linking.openURL(`tel:${item.phone}`)}>
          <LinearGradient colors={['#b39ddb', '#fbc2eb']} style={styles.pillGradient}>
            <Text style={styles.pillButtonText}>Call Doctor</Text>
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity style={styles.pillButton} onPress={() => onSelectTherapist(item)}>
          <LinearGradient colors={['#fbc2eb', '#b3e5fc']} style={styles.pillGradient}>
            <Text style={styles.pillButtonText}>Book Session</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#a18cd1" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>Error loading therapists: {error}</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={therapists}
      renderItem={renderTherapistCard}
      keyExtractor={(item) => item.id.toString()}
      contentContainerStyle={styles.listContainer}
    />
  );
};

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardContent: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    marginRight: 16,
  },
  infoContainer: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  specialty: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  qualification: {
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
  address: {
    fontSize: 14,
    color: '#888',
  },
  pillButton: {
    flex: 1,
    marginHorizontal: 6,
    borderRadius: 30,
    overflow: 'hidden',
    minWidth: 130,
    maxWidth: 170,
  },
  pillGradient: {
    paddingVertical: 13,
    alignItems: 'center',
    borderRadius: 30,
  },
  pillButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default TherapistList; 