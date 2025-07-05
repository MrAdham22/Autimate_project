import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { TextInput } from 'react-native-paper';
import axios from 'axios';
import { API_URL } from '../config';

const AppointmentBooking = ({ navigation }) => {
  const [therapists, setTherapists] = useState([]);
  const [selectedTherapist, setSelectedTherapist] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);

  useEffect(() => {
    fetchTherapists();
  }, []);

  const fetchTherapists = async () => {
    try {
      const response = await axios.get(`${API_URL}/therapists`);
      setTherapists(response.data);
    } catch (error) {
      console.error('Error fetching therapists:', error);
    }
  };

  const fetchAvailableSlots = async (therapistId, date) => {
    try {
      const formattedDate = date.toISOString().split('T')[0];
      const response = await axios.get(`${API_URL}/appointments/available-slots`, {
        params: {
          therapistId,
          date: formattedDate
        }
      });
      setAvailableSlots(response.data);
    } catch (error) {
      console.error('Error fetching available slots:', error);
    }
  };

  const handleDateChange = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setSelectedDate(selectedDate);
      if (selectedTherapist) {
        fetchAvailableSlots(selectedTherapist, selectedDate);
      }
    }
  };

  const handleTherapistChange = (therapistId) => {
    setSelectedTherapist(therapistId);
    if (therapistId) {
      fetchAvailableSlots(therapistId, selectedDate);
    }
  };

  const handleBooking = async () => {
    try {
      const formattedDate = selectedDate.toISOString().split('T')[0];
      await axios.post(`${API_URL}/appointments`, {
        therapistId: selectedTherapist,
        date: formattedDate,
        time: selectedTime,
        notes
      });
      navigation.navigate('Appointments');
    } catch (error) {
      console.error('Error booking appointment:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Book an Appointment</Text>

      <View style={styles.section}>
        <Text style={styles.label}>Select Therapist</Text>
        <Picker
          selectedValue={selectedTherapist}
          onValueChange={handleTherapistChange}
          style={styles.picker}
        >
          <Picker.Item label="Select a therapist" value="" />
          {therapists.map((therapist) => (
            <Picker.Item
              key={therapist.TherapistID}
              label={`${therapist.Name} - ${therapist.specialty}`}
              value={therapist.TherapistID}
            />
          ))}
        </Picker>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Select Date</Text>
        <TouchableOpacity
          style={styles.dateButton}
          onPress={() => setShowDatePicker(true)}
        >
          <Text>{selectedDate.toLocaleDateString()}</Text>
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
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Select Time</Text>
        <Picker
          selectedValue={selectedTime}
          onValueChange={setSelectedTime}
          style={styles.picker}
          enabled={availableSlots.length > 0}
        >
          <Picker.Item label="Select a time slot" value="" />
          {availableSlots.map((slot) => (
            <Picker.Item key={slot} label={slot} value={slot} />
          ))}
        </Picker>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Notes (Optional)</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={4}
          style={styles.notesInput}
          placeholder="Add any additional notes or concerns"
        />
      </View>

      <TouchableOpacity
        style={[
          styles.bookButton,
          (!selectedTherapist || !selectedTime) && styles.disabledButton
        ]}
        onPress={handleBooking}
        disabled={!selectedTherapist || !selectedTime}
      >
        <Text style={styles.bookButtonText}>Book Appointment</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff'
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center'
  },
  section: {
    marginBottom: 20
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8
  },
  picker: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8
  },
  dateButton: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center'
  },
  notesInput: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 10
  },
  bookButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20
  },
  disabledButton: {
    backgroundColor: '#ccc'
  },
  bookButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  }
});

export default AppointmentBooking; 