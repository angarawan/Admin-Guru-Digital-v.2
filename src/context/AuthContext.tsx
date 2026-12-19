import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth } from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  authError: string | null;
  unauthorizedDomain: string | null;
  signInWithGoogle: () => Promise<User | null>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function mapAuthErrorToIndonesian(err: unknown): { message: string; unauthorizedDomain: string | null } {
  const code = (err as { code?: string })?.code || '';
  const msg = (err as { message?: string })?.message || '';
  if (code === 'auth/popup-blocked') {
    return {
      message:
        'Jendela login diblokir oleh browser. Izinkan pop-up untuk situs ini, atau buka link aplikasi menggunakan Chrome/Safari (bukan browser dalam WhatsApp).',
      unauthorizedDomain: null,
    };
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return {
      message: 'Login Google dibatalkan sebelum selesai. Silakan klik tombol Masuk Google lagi untuk melanjutkan.',
      unauthorizedDomain: null,
    };
  }
  if (code === 'auth/network-request-failed') {
    return {
      message: 'Koneksi internet sedang terganggu. Periksa jaringan Anda lalu coba masuk kembali.',
      unauthorizedDomain: null,
    };
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return {
      message: `Domain aplikasi (${host}) belum terdaftar di Authorized domains Firebase Auth.`,
      unauthorizedDomain: host || null,
    };
  }
  return {
    message: msg ? `Gagal masuk dengan Google: ${msg}` : 'Gagal masuk dengan akun Google.',
    unauthorizedDomain: null,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async (): Promise<User | null> => {
    setIsSigningIn(true);
    setAuthError(null);
    setUnauthorizedDomain(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return cred.user;
    } catch (err) {
      const mapped = mapAuthErrorToIndonesian(err);
      setAuthError(mapped.message);
      setUnauthorizedDomain(mapped.unauthorizedDomain);
      return null;
    } finally {
      setIsSigningIn(false);
    }
  };

  const signOutUser = async (): Promise<void> => {
    setAuthError(null);
    setUnauthorizedDomain(null);
    try {
      await signOut(auth);
    } catch (err) {
      const mapped = mapAuthErrorToIndonesian(err);
      setAuthError(mapped.message);
      setUnauthorizedDomain(mapped.unauthorizedDomain);
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isSigningIn,
        authError,
        unauthorizedDomain,
        signInWithGoogle,
        signOutUser,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
