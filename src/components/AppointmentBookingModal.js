import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import { API_URL } from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const TIME_SLOTS = [
  '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'
];

const AppointmentBookingModal = ({
  visible,
  onClose,
  therapist,
  onBookingComplete,
}) => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [availableSlots, setAvailableSlots] = useState(TIME_SLOTS);
  const [loading, setLoading] = useState(false);
  const [lastBookedSlot, setLastBookedSlot] = useState(null);

  useEffect(() => {
    if (visible && therapist) {
      setAvailableSlots(TIME_SLOTS);
    }
  }, [visible, therapist, selectedDate]);

  useEffect(() => {
    // Load last booked slot from AsyncStorage
    AsyncStorage.getItem('lastBookedSlot').then(data => {
      if (data) setLastBookedSlot(JSON.parse(data));
    });
  }, [visible, selectedDate]);

  const handleDateChange = (event, date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      setSelectedTime(null);
    }
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
  };

  const handleBooking = async () => {
    if (!selectedTime) {
      Alert.alert('Error', 'Please select a time slot');
      return;
    }
    setLoading(true);
    try {
      const userDataRaw = await AsyncStorage.getItem('userData');
      const userId = userDataRaw ? JSON.parse(userDataRaw).UserID : null;
      if (!userId) throw new Error('User ID not found');
      // Read current appointments
      const appointmentsRaw = await AsyncStorage.getItem('appointments');
      const appointments = appointmentsRaw ? JSON.parse(appointmentsRaw) : [];
      // Create new appointment object
      const newAppointment = {
        id: Date.now(),
        userId,
        therapistId: therapist.id,
        date: selectedDate.toISOString().split('T')[0],
        time: selectedTime,
        notes: '',
        therapistName: therapist.name,
        therapistSpecialty: therapist.specialty,
        status: 'upcoming',
      };
      // Add and save
      appointments.push(newAppointment);
      await AsyncStorage.setItem('appointments', JSON.stringify(appointments));
      // Save last booked slot
      const lastSlot = { date: newAppointment.date, time: newAppointment.time };
      await AsyncStorage.setItem('lastBookedSlot', JSON.stringify(lastSlot));
      setLastBookedSlot(lastSlot);
      Alert.alert('Success', 'Appointment booked successfully!');
      onBookingComplete();
      onClose();
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>Book Appointment</Text>
          
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={styles.dateButtonText}>
              {selectedDate.toLocaleDateString()}
            </Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display="default"
              onChange={handleDateChange}
              minimumDate={new Date()}
            />
          )}

          <Text style={styles.sectionTitle}>Available Time Slots</Text>
          <ScrollView style={styles.timeSlotsContainer}>
            {TIME_SLOTS.map((time) => {
              const isDimmed = lastBookedSlot &&
                lastBookedSlot.date === selectedDate.toISOString().split('T')[0] &&
                lastBookedSlot.time === time;
              return (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeSlot,
                    selectedTime === time && styles.selectedTimeSlot,
                    isDimmed && styles.dimmedSlot,
                    !availableSlots.includes(time) && styles.unavailableTimeSlot,
                  ]}
                  onPress={() => handleTimeSelect(time)}
                  disabled={!availableSlots.includes(time)}
                >
                  <Text
                    style={[
                      styles.timeSlotText,
                      selectedTime === time && styles.selectedTimeSlotText,
                      isDimmed && styles.dimmedSlotText,
                      !availableSlots.includes(time) && styles.unavailableTimeSlotText,
                    ]}
                  >
                    {time}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={onClose}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bookButton}
              onPress={handleBooking}
              disabled={loading || !selectedTime}
            >
              <LinearGradient
                colors={['#a18cd1', '#fbc2eb']}
                style={styles.gradientButton}
              >
                <Text style={styles.bookButtonText}>
                  {loading ? 'Booking...' : 'Book Appointment'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  dateButton: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  dateButtonText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  timeSlotsContainer: {
    maxHeight: 200,
    marginBottom: 20,
  },
  timeSlot: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  selectedTimeSlot: {
    backgroundColor: '#a18cd1',
  },
  unavailableTimeSlot: {
    backgroundColor: '#f0f0f0',
    opacity: 0.5,
  },
  timeSlotText: {
    fontSize: 16,
    color: '#333',
    textAlign: 'center',
  },
  selectedTimeSlotText: {
    color: '#fff',
  },
  unavailableTimeSlotText: {
    color: '#999',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    marginRight: 10,
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  bookButton: {
    flex: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  gradientButton: {
    padding: 15,
    alignItems: 'center',
  },
  bookButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
  dimmedSlot: {
    opacity: 0.5,
  },
  dimmedSlotText: {
    color: '#888',
  },
});

export default AppointmentBookingModal; 