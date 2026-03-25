import { api } from '@/lib/api';
import { AuthResponse, User } from '@/types';

// The backend returns { access_token, user }.
// We normalise to { token, user } so the rest of the app uses a consistent shape.

export const authService = {
  register: async (data: {
    email:     string;
    firstName: string;
    lastName:  string;
    phone?:    string;
    password:  string;
    role?:     string;
  }): Promise<AuthResponse> => {
    const res = await api.post<{ token: string; user: User }>('/auth/register', data);
    return { token: res.data.token, user: res.data.user };
  },

  login: async (email: string, password: string): Promise<AuthResponse> => {
    const res = await api.post<{ token: string; user: User }>('/auth/login', { email, password });
    return { token: res.data.token, user: res.data.user };
  },

  me: async (): Promise<User> => {
    const res = await api.get<User>('/auth/me');
    return res.data;
  },
};
