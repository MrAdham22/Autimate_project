import axios from 'axios';

const API_BASE_URL = 'http://192.168.1.64:3000/api';

class AuthService {
  static async login(email, password) {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/login`, {
        email,
        password
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  }

  static async signup(name, email, password) {
    try {
      const response = await axios.post(`${API_BASE_URL}/auth/signup`, {
        name,
        email,
        password
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Signup failed');
    }
  }

  static async logout() {
    // Clear any stored tokens or user data
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('userData');
  }
}

export default AuthService; 