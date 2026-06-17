import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { apiClient } from '../services/apiClient';

interface Profile {
  uid: string;
  email: string;
  name: string;
  plan: 'free' | 'paid';
  generationCount: number;
  courseCount: number;
}

interface Limits { maxCourses: number; maxGenerations: number; }

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: Profile | null;
  limits: Limits | null;
  loading: boolean;
  register: (email: string, password: string, name: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [limits, setLimits] = useState<Limits | null>(null);
  const [loading, setLoading] = useState(true);

  const syncProfile = async (user: FirebaseUser, name?: string) => {
    const token = await user.getIdToken();
    const data = await apiClient.post<{ profile: Profile; limits: Limits }>(
      '/auth/sync', { name }, token
    );
    setProfile(data.profile);
    setLimits(data.limits);
  };

  const refreshProfile = async () => {
    if (!firebaseUser) return;
    const token = await firebaseUser.getIdToken(true);
    const data = await apiClient.get<{ profile: Profile; limits: Limits }>('/auth/me', token);
    setProfile(data.profile);
    setLimits(data.limits);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await syncProfile(user);
        } catch {
          // Profile sync failed — not fatal
        }
      } else {
        setProfile(null);
        setLimits(null);
      }
      setLoading(false);
    });
    return unsub;
  }, []);

  const register = async (email: string, password: string, name: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await syncProfile(cred.user, name);
  };

  const login = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    await syncProfile(cred.user);
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setLimits(null);
  };

  return (
    <AuthContext.Provider value={{ firebaseUser, profile, limits, loading, register, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
