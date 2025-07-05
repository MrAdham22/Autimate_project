import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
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
import ChildProgressDashboard from './src/screens/ChildProgressDashboard.js';
import TherapistSignupScreen from './src/screens/TherapistSignupScreen.js';
import TherapistChildProfile from './src/screens/TherapistChildProfile.js';

// Import components
import ProfileIcon from './src/components/ProfileIcon';

const Stack = createStackNavigator();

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
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator
          initialRouteName="Login"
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
            name="ChildProgressDashboard" 
            component={ChildProgressDashboard}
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