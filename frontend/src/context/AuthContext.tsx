import { createContext, useContext, useState, ReactNode } from 'react';
import api from '../api/axios';
import type { UserDto } from '../types/api';

interface AuthContextValue {
  user: UserDto | null;
  login: (email: string, password: string) => Promise<UserDto>;
  register: (
    name: string,
    email: string,
    password: string,
    phone?: string | null,
    address?: string | null
  ) => Promise<UserDto>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(() => {
    const stored = localStorage.getItem('user');
    return stored ? (JSON.parse(stored) as UserDto) : null;
  });

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user as UserDto;
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    phone: string | null = null,
    address: string | null = null
  ) => {
    const { data } = await api.post('/auth/register', { name, email, password, phone, address });
    localStorage.setItem('token', data.accessToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user as UserDto;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
