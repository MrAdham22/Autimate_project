import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Import screens
import LoginScreen from './src/screens/LoginScreen.js';
import CreateAccountScreen from './src/screens/CreateAccountScreen.js';
import WelcomeScreen from './src/screens/WelcomeScreen.js';
import ChildProfileScreen from './src/screens/ChildProfileScreen.js';
import EditProfileScreen from './src/screens/EditProfileScreen.js';
import GamesScreen from './src/screens/GamesScreen.js';
import ScoreScreen from './src/screens/ScoreScreen.js';
import ArticlesScreen from './src/screens/ArticlesScreen.js';
import ParentPortalScreen from './src/screens/ParentPortalScreen.js';
import RoutineGame from './src/games/RoutineGame/RoutineGame.js';
import MemoryGameScreen from './src/screens/MemoryGameScreen.tsx';
import EmotionGame from './src/games/EmotionGame/src/pages/MainPage.js';
import GamePage from './src/games/EmotionGame/src/pages/GamePage.js';
import NewChildProfileScreen from './src/screens/NewChildProfileScreen.js';
import TherapistLoginScreen from './src/screens/TherapistLoginScreen.js';
import TherapistPortalScreen from './src/screens/TherapistPortalScreen.js';
import TherapistSignupScreen from './src/screens/TherapistSignupScreen.js';
import TherapistChildProfile from './src/screens/TherapistChildProfile.js';

import { setUnauthorizedHandler, getSessionRole } from './src/services/api';

const Stack = createStackNavigator();
const navigationRef = createNavigationContainerRef();

// When the server says the login has expired, send the user back to the login screen.
setUnauthorizedHandler(() => {
  if (navigationRef.isReady()) navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
});

const START_SCREEN = { parent: 'Welcome', therapist: 'TherapistPortal' };

const defaultScreenOptions = {
  headerStyle: {
    backgroundColor: '#fff',
    elevation: 0,
    shadowOpacity: 0,
  },
  headerTintColor: '#333',
  headerTitleStyle: {
    fontWeight: 'bold',
  },
};

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    getSessionRole()
      .then((role) => setInitialRoute(START_SCREEN[role] || 'Login'))
      .catch(() => setInitialRoute('Login'));
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#dbecff' }}>
        <ActivityIndicator size="large" color="#a18cd1" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer ref={navigationRef}>
        <StatusBar style="auto" />
        <Stack.Navigator
          initialRouteName={initialRoute}
          screenOptions={defaultScreenOptions}
        >
          <Stack.Screen 
            name="Login" 
            component={LoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="CreateAccount" 
            component={CreateAccountScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Welcome" 
            component={WelcomeScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="ChildProfile" 
            component={ChildProfileScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="EditProfile" 
            component={EditProfileScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Games" 
            component={GamesScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Score" 
            component={ScoreScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="Articles" 
            component={ArticlesScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="ParentPortal" 
            component={ParentPortalScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="TherapistLogin" 
            component={TherapistLoginScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="TherapistPortal" 
            component={TherapistPortalScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="RoutineGame" 
            component={RoutineGame}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="MemoryGameScreen" 
            component={MemoryGameScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="EmotionGame" 
            component={EmotionGame}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="GamePage" 
            component={GamePage}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="NewChildProfile" 
            component={NewChildProfileScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="TherapistSignup" 
            component={TherapistSignupScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="TherapistChildProfile" 
            component={TherapistChildProfile}
            options={{ headerShown: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
} 