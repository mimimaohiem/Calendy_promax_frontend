'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types/api';
import { authApi } from '@/lib/api';
import { setCookie, deleteCookie, getCookie } from 'cookies-next';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, confirm_password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = getCookie('token');
      const userCookie = getCookie('user');
      
      if (token && userCookie) {
        // Try to get user from cookie first
        try {
          const userData = JSON.parse(userCookie as string);
          setUser(userData);
        } catch (e) {
          // If parsing fails, fetch from API
          const response = await authApi.getUser();
          if (response.data) {
            setUser(response.data);
            // Update user cookie
            setCookie('user', JSON.stringify(response.data), {
              maxAge: 60 * 60 * 24 * 7,
              path: '/',
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'strict'
            });
          }
        }
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      deleteCookie('token');
      deleteCookie('user');
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    if (response.status === 'success' && response.data) {
      console.log('response.data', response.data.token);
      // Set token in cookie with 7 days expiry
      setCookie('token', response.data.token, {
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        encode: (value) => value // Prevent encoding of the token
      });
      // Store user info in cookie
      setCookie('user', JSON.stringify(response.data.user), {
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      setUser(response.data.user);
    } else {
      throw new Error(response.message || 'Login failed');
    }
  };

  const register = async (name: string, email: string, password: string, confirm_password: string) => {
    const response = await authApi.register({ name, email, password, confirm_password });
    if (response.status === 'success' && response.data) {
      // Set token in cookie with 7 days expiry
      setCookie('token', response.data.token, {
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        encode: (value) => value // Prevent encoding of the token
      });
      // Store user info in cookie
      setCookie('user', JSON.stringify(response.data.user), {
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict'
      });
      setUser(response.data.user);
    } else {
      throw new Error(response.message || 'Registration failed');
    }
  };

  const logout = async () => {
    await authApi.logout();
    deleteCookie('token');
    deleteCookie('user');
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexts = useContext(AuthContext);
  if (contexts === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return contexts;
} 