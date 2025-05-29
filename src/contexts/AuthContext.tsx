'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@/types/api';
import { authApi } from '@/lib/api';
import { setCookie, deleteCookie, getCookie } from 'cookies-next';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (name: string, email: string, password: string) => Promise<any>;
  logout: () => void;
  setToken: (token: string) => void;
  setUser: (user: User | null) => void;
  handleSocialLogin: (token: string, user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  // Function to clear all auth data
  const clearAuthData = () => {
    setUser(null);
    setToken(null);
    deleteCookie('token');
    deleteCookie('user');
  };

  // Function to set auth data
  const setAuthData = (newToken: string, newUser: User) => {
    console.log('Setting auth data:', { token: newToken, user: newUser });
    setToken(newToken);
    setUser(newUser);
    setCookie('token', newToken, {
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      encode: (value) => value
    });
  };

  // Function to fetch and set user data
  const fetchAndSetUserData = async (currentToken: string) => {
    try {
      console.log('Fetching user data with token:', currentToken);
      const response = await authApi.getUser();
      console.log('User data response:', response);
      
      if (response.status === 'success' && response.data) {
        setAuthData(currentToken, response.data);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Failed to fetch user data:', error);
      return false;
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      if (isInitialized) return;

      const storedToken = getCookie('token');
      console.log('AuthContext init: Stored Token', storedToken);

      if (storedToken) {
        const success = await fetchAndSetUserData(storedToken);
        if (!success) {
          clearAuthData();
          router.push('/login');
        }
      } else {
        clearAuthData();
        router.push('/login');
      }
      setLoading(false);
      setIsInitialized(true);
    };

    initAuth();
  }, [isInitialized]);

  const handleSocialLogin = async (token: string, user: User) => {
    console.log('Handling social login with token:', token);
    clearAuthData();
    setAuthData(token, user);
  };

  const login = async (email: string, password: string) => {
    clearAuthData();

    const response = await authApi.login({ email, password });
    console.log('Login response:', response);
    
    if (response.status === 'success' && response.data) {
      setAuthData(response.data.token, response.data.user);
    }
    return response;
  };

  const register = async (name: string, email: string, password: string) => {
    clearAuthData();

    const response = await authApi.register({ name, email, password });
    console.log('Register response:', response);
    
    if (response.status === 'success' && response.data) {
      setAuthData(response.data.token, response.data.user);
    }
    return response;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      clearAuthData();
      router.push('/login');
    }
  };

  const handleSetToken = async (newToken: string) => {
    console.log('Setting new token:', newToken);
    const success = await fetchAndSetUserData(newToken);
    if (!success) {
      clearAuthData();
      router.push('/login');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        setToken: handleSetToken,
        setUser,
        handleSocialLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 