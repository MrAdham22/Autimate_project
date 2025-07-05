import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import axios from 'axios';
import { API_URL } from '../config';

const AppointmentsList = ({ navigation }) => {
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const response = await axios.get(`${API_URL}/appointments`);
      setAppointments(response.data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    Alert.alert(
      'Cancel Appointment',
      'Are you sure you want to cancel this appointment?',
      [
        {
          text: 'No',
          style: 'cancel'
        },
        {
          text: 'Yes',
          onPress: async () => {
            try {
              await axios.delete(`${API_URL}/appointments/${appointmentId}`);
              fetchAppointments();
            } catch (error) {
              console.error('Error cancelling appointment:', error);
              Alert.alert('Error', 'Failed to cancel appointment');
            }
          }
        }
      ]
    );
  };

  const renderAppointment = ({ item }) => {
    const appointmentDate = new Date(item.Day);
    const formattedDate = appointmentDate.toLocaleDateString();
    const formattedTime = item.Time;

    return (
      <View style={styles.appointmentCard}>
        <View style={styles.appointmentHeader}>
          <Text style={styles.therapistName}>{item.therapist_name}</Text>
          <Text style={styles.specialty}>{item.therapist_specialty}</Text>
        </View>

        <View style={styles.appointmentDetails}>
          <Text style={styles.dateTime}>
            {formattedDate} at {formattedTime}
          </Text>
          {item.Notes && (
            <Text style={styles.notes}>Notes: {item.Notes}</Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => handleCancelAppointment(item.AppointmentID)}
        >
          <Text style={styles.cancelButtonText}>Cancel Appointment</Text>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={appointments}
        renderItem={renderAppointment}
        keyExtractor={(item) => item.AppointmentID.toString()}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <Text style={styles.emptyText}>No appointments scheduled</Text>
        }
      />

      <TouchableOpacity
        style={styles.bookButton}
        onPress={() => navigation.navigate('BookAppointment')}
      >
        <Text style={styles.bookButtonText}>Book New Appointment</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  listContainer: {
    padding: 16
  },
  appointmentCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4
  },
  appointmentHeader: {
    marginBottom: 12
  },
  therapistName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333'
  },
  specialty: {
    fontSize: 14,
    color: '#666',
    marginTop: 4
  },
  appointmentDetails: {
    marginBottom: 16
  },
  dateTime: {
    fontSize: 16,
    color: '#444',
    marginBottom: 8
  },
  notes: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic'
  },
  cancelButton: {
    backgroundColor: '#ff3b30',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  bookButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    margin: 16,
    borderRadius: 12,
    alignItems: 'center'
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600'
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#666',
    marginTop: 32
  }
});

export default AppointmentsList; 