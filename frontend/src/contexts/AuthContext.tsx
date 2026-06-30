import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, setAccessToken } from '../services/api';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Manager' | 'Sales Executive' | 'Viewer';
  isVerified: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Silent login on boot
  useEffect(() => {
    const initAuth = async () => {
      try {
        const refreshResponse = await api.post('/auth/refresh');
        const token = refreshResponse.data.data.accessToken;
        setAccessToken(token);

        const meResponse = await api.get('/auth/me');
        setUser(meResponse.data.data);
      } catch (error) {
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Listen to token refresh failures (unauthorized calls)
    const handleUnauthorized = () => {
      setUser(null);
      setAccessToken(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const token = response.data.data.accessToken;
      const loggedUser = response.data.data.user;

      setAccessToken(token);
      setUser(loggedUser);
      return loggedUser;
    } catch (error: any) {
      throw error.response?.data?.message || 'Login failed';
    }
  };

  const signup = async (name: string, email: string, password: string): Promise<void> => {
    try {
      await api.post('/auth/signup', { name, email, password });
    } catch (error: any) {
      throw error.response?.data?.message || 'Registration failed';
    }
  };

  const logout = async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.error('Logout failed on server:', error);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const forgotPassword = async (email: string): Promise<void> => {
    try {
      await api.post('/auth/forgot-password', { email });
    } catch (error: any) {
      throw error.response?.data?.message || 'Password reset request failed';
    }
  };

  const resetPassword = async (token: string, password: string): Promise<void> => {
    try {
      await api.post('/auth/reset-password', { token, password });
    } catch (error: any) {
      throw error.response?.data?.message || 'Password reset failed';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        signup,
        logout,
        forgotPassword,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
