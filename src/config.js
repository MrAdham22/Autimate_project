import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the app finds the API, in order of preference:
 *  1. EXPO_PUBLIC_API_URL (set it in a .env file for a deployed server)
 *  2. In development: the same computer that runs Expo (works on phones on the same Wi-Fi)
 *  3. localhost (web) / 10.0.2.2 (Android emulator)
 */
function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');

  if (Platform.OS !== 'web') {
    const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
    if (devHost) return `http://${devHost}:3000/api`;
  }
  const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${host}:3000/api`;
}

export const API_URL = resolveApiUrl();
