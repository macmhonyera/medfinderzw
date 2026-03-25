import axios, { InternalAxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Base URL ─────────────────────────────────────────────────────────────────
// Set EXPO_PUBLIC_API_URL in .env for different environments.
// Android emulator → http://10.0.2.2:3000/api/v1  (loopback to host)
// iOS simulator    → http://localhost:3000/api/v1
// Physical device  → http://<your-LAN-ip>:3000/api/v1
const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000/api/v1';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15_000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT on every request
api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  const token = await AsyncStorage.getItem('auth_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap global response envelope { success, statusCode, data } → data
// Also normalise errors to a single message string for clean catch blocks.
api.interceptors.response.use(
  (res) => {
    if (
      res.data &&
      typeof res.data === 'object' &&
      'success' in res.data &&
      'data' in res.data
    ) {
      res.data = res.data.data;
    }
    return res;
  },
  (error) => {
    const raw: unknown =
      error?.response?.data?.message ??
      error?.response?.data?.error ??
      error?.message ??
      'Something went wrong. Please try again.';
    const message = Array.isArray(raw) ? String(raw[0]) : String(raw);
    return Promise.reject(new Error(message));
  },
);
