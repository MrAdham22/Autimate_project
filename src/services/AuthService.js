import { apiFetch, saveSession, clearSession } from './api';

/** Parent and therapist sign-in. Each call saves the session on success. */
const AuthService = {
  async login(email, password) {
    const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password }, auth: false });
    await saveSession(data);
    return data;
  },

  async signup(name, email, password) {
    const data = await apiFetch('/auth/signup', { method: 'POST', body: { name, email, password }, auth: false });
    await saveSession(data);
    return data;
  },

  async therapistLogin(username, password) {
    const data = await apiFetch('/auth/therapist-login', {
      method: 'POST',
      body: { username, password },
      auth: false,
    });
    await saveSession(data);
    return data;
  },

  async therapistSignup(details) {
    const data = await apiFetch('/auth/therapist-signup', { method: 'POST', body: details, auth: false });
    await saveSession(data);
    return data;
  },

  logout: clearSession,
};

export default AuthService;
