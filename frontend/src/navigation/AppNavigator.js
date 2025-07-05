import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

import ParentPortal from '../components/ParentPortal';
import AppointmentsList from '../components/AppointmentsList';
import AppointmentBooking from '../components/AppointmentBooking';
import ChildProgress from '../components/ChildProgress';
import Resources from '../components/Resources';
import Profile from '../components/Profile';

const Stack = createStackNavigator();

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="ParentPortal"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#fff',
            elevation: 0,
            shadowOpacity: 0,
            borderBottomWidth: 1,
            borderBottomColor: '#e0e0e0',
          },
          headerTitleStyle: {
            fontSize: 20,
            fontWeight: '600',
            color: '#333',
          },
          headerBackTitleVisible: false,
        }}
      >
        <Stack.Screen 
          name="ParentPortal" 
          component={ParentPortal}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Appointments" 
          component={AppointmentsList}
          options={{ title: 'My Appointments' }}
        />
        <Stack.Screen 
          name="BookAppointment" 
          component={AppointmentBooking}
          options={{ title: 'Book Appointment' }}
        />
        <Stack.Screen 
          name="ChildProgress" 
          component={ChildProgress}
          options={{ title: 'Child Progress' }}
        />
        <Stack.Screen 
          name="Resources" 
          component={Resources}
          options={{ title: 'Resources' }}
        />
        <Stack.Screen 
          name="Profile" 
          component={Profile}
          options={{ title: 'Profile' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator; 