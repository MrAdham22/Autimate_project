import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { apiFetch } from '../services/api';

const TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'];
const DAYS_AHEAD = 14;

/** YYYY-MM-DD in the phone's local time zone (toISOString would shift it to UTC). */
const toLocalIsoDate = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const AppointmentBookingModal = ({ visible, onClose, therapist, onBookingComplete }) => {
  const days = useMemo(() => {
    const list = [];
    for (let i = 1; i <= DAYS_AHEAD; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      list.push(d);
    }
    return list;
  }, [visible]);

  const [selectedDate, setSelectedDate] = useState(days[0]);
  const [selectedTime, setSelectedTime] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    if (visible) {
      setSelectedDate(days[0]);
      setSelectedTime(null);
    }
  }, [visible, therapist]);

  useEffect(() => {
    if (!visible || !therapist) return;
    let cancelled = false;
    setSlotsLoading(true);
    apiFetch(`/appointments/available-slots?therapistId=${therapist.id}&date=${toLocalIsoDate(selectedDate)}`)
      .then((slots) => !cancelled && setAvailableSlots(slots))
      .catch(() => !cancelled && setAvailableSlots([]))
      .finally(() => !cancelled && setSlotsLoading(false));
    return () => {
      cancelled = true;
    };
  }, [visible, therapist, selectedDate]);

  const handleBooking = async () => {
    if (!selectedTime) {
      Alert.alert('Error', 'Please select a time slot');
      return;
    }
    setBooking(true);
    try {
      await apiFetch('/appointments', {
        method: 'POST',
        body: { therapistId: therapist.id, date: toLocalIsoDate(selectedDate), time: selectedTime },
      });
      Alert.alert('Booked!', `Your session with ${therapist.name} is confirmed.`);
      onBookingComplete();
      onClose();
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to book appointment');
    } finally {
      setBooking(false);
    }
  };

  const isSameDay = (a, b) => toLocalIsoDate(a) === toLocalIsoDate(b);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <Text style={styles.title}>Book Appointment</Text>
          {therapist ? <Text style={styles.subtitle}>{therapist.name}</Text> : null}

          <Text style={styles.sectionTitle}>Choose a day</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.daysRow}>
            {days.map((d) => {
              const selected = isSameDay(d, selectedDate);
              return (
                <TouchableOpacity
                  key={d.toDateString()}
                  style={[styles.dayChip, selected && styles.selectedTimeSlot]}
                  onPress={() => {
                    setSelectedDate(d);
                    setSelectedTime(null);
                  }}
                >
                  <Text style={[styles.dayName, selected && styles.selectedTimeSlotText]}>
                    {d.toLocaleDateString(undefined, { weekday: 'short' })}
                  </Text>
                  <Text style={[styles.dayNumber, selected && styles.selectedTimeSlotText]}>{d.getDate()}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Text style={styles.sectionTitle}>Available time slots</Text>
          {slotsLoading ? (
            <ActivityIndicator color="#a18cd1" style={{ marginVertical: 24 }} />
          ) : availableSlots.length === 0 ? (
            <Text style={styles.noSlots}>No free slots on this day. Please choose another day.</Text>
          ) : (
            <ScrollView style={styles.timeSlotsContainer} contentContainerStyle={styles.timeGrid}>
              {TIME_SLOTS.map((time) => {
                const available = availableSlots.includes(time);
                const selected = selectedTime === time;
                return (
                  <TouchableOpacity
                    key={time}
                    style={[
                      styles.timeSlot,
                      selected && styles.selectedTimeSlot,
                      !available && styles.unavailableTimeSlot,
                    ]}
                    onPress={() => setSelectedTime(time)}
                    disabled={!available}
                  >
                    <Text
                      style={[
                        styles.timeSlotText,
                        selected && styles.selectedTimeSlotText,
                        !available && styles.unavailableTimeSlotText,
                      ]}
                    >
                      {time}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <View style={styles.buttonContainer}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose} disabled={booking}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bookButton} onPress={handleBooking} disabled={booking || !selectedTime}>
              <LinearGradient
                colors={selectedTime ? ['#a18cd1', '#fbc2eb'] : ['#d6d0e0', '#e8dcea']}
                style={styles.gradientButton}
              >
                <Text style={styles.bookButtonText}>{booking ? 'Booking...' : 'Book now'}</Text>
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
    maxWidth: 480,
    maxHeight: '85%',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#a18cd1',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  daysRow: {
    flexGrow: 0,
    marginBottom: 20,
  },
  dayChip: {
    backgroundColor: '#f5f5f5',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginRight: 8,
    alignItems: 'center',
    minWidth: 58,
  },
  dayName: {
    fontSize: 13,
    color: '#666',
  },
  dayNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  timeSlotsContainer: {
    maxHeight: 220,
    marginBottom: 20,
  },
  timeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  timeSlot: {
    backgroundColor: '#f5f5f5',
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 10,
    width: '48%',
  },
  selectedTimeSlot: {
    backgroundColor: '#a18cd1',
  },
  unavailableTimeSlot: {
    backgroundColor: '#f0f0f0',
    opacity: 0.4,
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
    textDecorationLine: 'line-through',
  },
  noSlots: {
    color: '#888',
    textAlign: 'center',
    marginVertical: 24,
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
    justifyContent: 'center',
    flex: 1,
  },
  bookButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

export default AppointmentBookingModal;
