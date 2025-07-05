import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { API_URL } from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AppointmentsList = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const userDataRaw = await AsyncStorage.getItem('userData');
      const userId = userDataRaw ? JSON.parse(userDataRaw).UserID : null;
      if (!userId) throw new Error('User ID not found');
      const appointmentsRaw = await AsyncStorage.getItem('appointments');
      const allAppointments = appointmentsRaw ? JSON.parse(appointmentsRaw) : [];
      // Show only appointments for this user
      const userAppointments = allAppointments.filter(a => a.userId === userId);
      setAppointments(userAppointments);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    try {
      const appointmentsRaw = await AsyncStorage.getItem('appointments');
      let allAppointments = appointmentsRaw ? JSON.parse(appointmentsRaw) : [];
      allAppointments = allAppointments.filter(a => a.id !== appointmentId);
      await AsyncStorage.setItem('appointments', JSON.stringify(allAppointments));
      fetchAppointments();
    } catch (err) {
      setError('Error cancelling appointment');
    }
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'upcoming':
        return ['#a18cd1', '#fbc2eb'];
      case 'completed':
        return ['#4CAF50', '#81C784'];
      case 'cancelled':
        return ['#F44336', '#E57373'];
      default:
        return ['#a18cd1', '#fbc2eb'];
    }
  };

  const renderAppointmentCard = ({ item }) => {
    const statusColors = getStatusColor(item.status);
    const appointmentDate = new Date(item.date);
    const formattedDate = appointmentDate.toLocaleDateString();
    const formattedTime = item.time;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.therapistName}>{item.therapistName || (item.therapist && item.therapist.name) || 'Therapist'}</Text>
          {(item.therapistSpecialty || (item.therapist && item.therapist.specialty)) ? (
            <Text style={styles.specialty}>{item.therapistSpecialty || (item.therapist && item.therapist.specialty)}</Text>
          ) : null}
          <TouchableOpacity style={styles.statusButton}>
            <LinearGradient
              colors={statusColors}
              style={styles.statusGradient}
            >
              <Text style={styles.statusText}>{item.status}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
        
        <View style={styles.detailsContainer}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Date:</Text>
            <Text style={styles.detailValue}>{formattedDate}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Time:</Text>
            <Text style={styles.detailValue}>{formattedTime}</Text>
          </View>
        </View>

        {item.status === 'upcoming' && (
          <TouchableOpacity style={styles.cancelButton} onPress={() => handleCancelAppointment(item.id)}>
            <Text style={styles.cancelButtonText}>Cancel Appointment</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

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
        <Text style={styles.errorText}>Error loading appointments: {error}</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={appointments}
      renderItem={renderAppointmentCard}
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
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  therapistName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  specialty: {
    fontSize: 16,
    color: '#666',
  },
  statusButton: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  statusGradient: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  detailsContainer: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 16,
    color: '#666',
    width: 80,
  },
  detailValue: {
    fontSize: 16,
    color: '#333',
    flex: 1,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: 'bold',
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default AppointmentsList; 