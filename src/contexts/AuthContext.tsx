'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '@/types/api';
import { authApi } from '@/lib/api';
import { setCookie, deleteCookie, getCookie } from 'cookies-next';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<{ token: string; user: User }>;
  register: (name: string, email: string, password: string, confirm_password: string) => Promise<{ token: string; user: User }>;
  logout: () => Promise<void>;
  updateUser: (userData: User) => void;
  setToken: (token: string) => void;
  setUser: (user: User | null) => void;
  handleSocialLogin: (token: string, user: User) => void;
  updateProfile: (data: { name?: string; email?: string; currentPassword?: string; newPassword?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Function to clear all auth data
  const clearAuthData = () => {
    console.log('=== Clearing Auth Data ===');
    console.log('Current Token:', token);
    console.log('Current User:', user);
    console.log('Current Cookies:', document.cookie);
    
    setUser(null);
    setToken(null);
    deleteCookie('token');
    
    console.log('After Clearing - Cookies:', document.cookie);
    console.log('Auth data cleared');
    console.log('=======================');
  };

  // Function to set auth data
  const setAuthData = async (newToken: string) => {
    console.log('=== Setting Auth Data ===');
    console.log('New Token:', newToken);
    console.log('Old Token:', token);
    console.log('Current Cookies:', document.cookie);
    
    setToken(newToken);
    
    // Set token cookie
    const cookieOptions = {
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
    };
    
    setCookie('token', newToken, cookieOptions);
    
    // Fetch user data from API
    try {
      const response = await authApi.getUser();
      if (response.status === 'success' && response.data) {
        setUser(response.data);
        console.log('User data fetched:', response.data);
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
    }
    
    console.log('After Setting - Cookies:', document.cookie);
    console.log('Auth data set');
    console.log('=======================');
  };

  useEffect(() => {
    const initAuth = async () => {
      if (isInitialized) return;

      const storedToken = getCookie('token');
      console.log('AuthContext init: Stored Token', storedToken);

      if (storedToken) {
        try {
          const response = await authApi.getUser();
          if (response.status === 'success' && response.data) {
            setToken(storedToken);
            setUser(response.data);
          } else {
            clearAuthData();
            router.push('/login');
          }
        } catch (error) {
          console.error('Failed to fetch user data:', error);
          clearAuthData();
          router.push('/login');
        }
      }
      
      setLoading(false);
      setIsInitialized(true);
    };

    initAuth();
  }, [isInitialized]);

  const handleSocialLogin = async (token: string, user: User) => {
    console.log('Handling social login with token:', token);
    try {
      // Clear old data first
      clearAuthData();
      
      // Set token and user data
      setToken(token);
      setUser(user);
      
      // Set token cookie
      const cookieOptions = {
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax' as const,
      };
      
      setCookie('token', token, cookieOptions);
      
      // Get return URL from cookie or default to dashboard
      const returnUrl = getCookie('returnUrl') || '/dashboard';
      deleteCookie('returnUrl');
      
      console.log('Social login successful, redirecting to:', returnUrl);
      router.push(returnUrl);
      
      return true;
    } catch (error) {
      console.error('Social login failed:', error);
      clearAuthData();
      throw error;
    }
  };

  const login = async (email: string, password: string) => {
    try {
      setError(null);
      // Clear old data first
      clearAuthData();

      const response = await authApi.login({ email, password });
      if (response.status === 'success' && response.data) {
        // Set token in cookie first
        const cookieOptions = {
          maxAge: 60 * 60 * 24 * 7, // 7 days
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax' as const,
        };
        setCookie('token', response.data.token, cookieOptions);
        
        // Then set auth data
        await setAuthData(response.data.token);
        return response.data;
      } else {
        setError(response.message || 'Login failed');
        throw new Error(response.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('An error occurred during login');
      throw error;
    }
  };

  const register = async (name: string, email: string, password: string, confirm_password: string) => {
    try {
      setError(null);
      // Clear old data first
      clearAuthData();

      const response = await authApi.register({ name, email, password, confirm_password });
      if (response.status === 'success' && response.data) {
        // Set token in cookie first
        const cookieOptions = {
          maxAge: 60 * 60 * 24 * 7, // 7 days
          path: '/',
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax' as const,
        };
        setCookie('token', response.data.token, cookieOptions);
        
        // Set token in state
        setToken(response.data.token);
        
        // Set user data directly from response
        if (response.data.user) {
          setUser(response.data.user);
        }
        
        // Then fetch fresh user data
        await setAuthData(response.data.token);
        return response.data;
      } else {
        setError(response.message || 'Registration failed');
        throw new Error(response.message || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('An error occurred during registration');
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Clear all auth data
      clearAuthData();
      // Redirect to login page
      router.push('/login');
    }
  };

  const updateUser = (userData: User) => {
    setUser(userData);
  };

  const handleSetToken = async (newToken: string) => {
    console.log('Setting new token:', newToken);
    try {
      const response = await authApi.getUser();
      if (response.status === 'success' && response.data) {
        setAuthData(newToken);
      } else {
        // If we can't get user data but have a token, just set the token
        setToken(newToken);
      }
    } catch (error) {
      console.error('Failed to fetch user data:', error);
      // If we can't get user data but have a token, just set the token
      setToken(newToken);
    }
  };

  const updateProfile = async (data: { name?: string; email?: string; currentPassword?: string; newPassword?: string }) => {
    try {
      setError(null);
      const response = await authApi.updateProfile(data);
      if (response.status === 'success' && response.data) {
        setUser(response.data);
      } else {
        setError(response.message || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setError('An error occurred while updating profile');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        login,
        register,
        logout,
        updateUser,
        setToken: handleSetToken,
        setUser,
        handleSocialLogin,
        updateProfile,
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