import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

const KEYS = {
  token: 'authToken',
  role: 'userRole',
  user: 'userData',
  therapist: 'therapistData',
};

/** Thrown for any non-2xx response; `message` is safe to show to the user. */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = null;
/** App.js registers this so an expired token sends the user back to the login screen. */
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/**
 * Calls the Autimate API with the saved login token.
 *   apiFetch('/children')
 *   apiFetch('/children', { method: 'POST', body: { name: 'Ali' } })
 */
export async function apiFetch(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth) {
    const token = await AsyncStorage.getItem(KEYS.token);
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.');
  }

  const isJson = (response.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401 && auth) {
      await clearSession();
      onUnauthorized?.();
    }
    throw new ApiError(response.status, data?.message || `Request failed (${response.status})`);
  }
  return data;
}

// ---------- Session helpers ----------

export async function saveSession({ token, role, user, therapist }) {
  const entries = [
    [KEYS.token, token],
    [KEYS.role, role],
  ];
  if (user) entries.push([KEYS.user, JSON.stringify(user)]);
  if (therapist) entries.push([KEYS.therapist, JSON.stringify(therapist)]);
  await AsyncStorage.multiSet(entries);
}

export async function clearSession() {
  await AsyncStorage.multiRemove([
    KEYS.token,
    KEYS.role,
    KEYS.user,
    KEYS.therapist,
    'childData',
    'selectedChildId',
  ]);
}

export async function getSessionRole() {
  return AsyncStorage.getItem(KEYS.role);
}
