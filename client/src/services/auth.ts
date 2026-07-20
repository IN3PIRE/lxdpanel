import api from '@/utils/api';
import type { AuthResponse, User } from '@/types';

class AuthService {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', { email, password });
    return data;
  }

  async register(email: string, username: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', { email, username, password });
    return data;
  }

  async getMe(): Promise<User> {
    const { data } = await api.get<User>('/auth/me');
    return data;
  }

  logout(): void {
    localStorage.removeItem('token');
  }
}

export const authService = new AuthService();
