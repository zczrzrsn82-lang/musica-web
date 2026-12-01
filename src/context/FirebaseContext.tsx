import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAILS,
  clearCachedGmailAccessToken,
  connectGmailSenderPopup,
  db,
  getCachedGmailAccessToken,
  isAllowedGmailSenderEmail,
  signInWithGooglePopup,
  signOutUser,
} from '../firebase';

interface ConnectGmailResult {
  accessToken: string | null;
  blockedPersonalEmail: boolean;
  email: string | null;
}

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  gmailAccessToken: string | null;
  isAllowedGmailSender: boolean;
  signInWithGoogle: () => Promise<void>;
  connectMusicaGmail: (loginHint?: string) => Promise<ConnectGmailResult>;
  clearGmailToken: () => void;
  signOut: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [gmailAccessToken, setGmailAccessToken] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!active) return;
      setUser(nextUser);

      if (!nextUser) {
        clearCachedGmailAccessToken();
        setGmailAccessToken(null);
        setIsAdmin(false);
        setAdminCheckLoading(false);
        setAuthReady(true);
        return;
      }

      // Only allow in-memory Gmail token if signed into an authorized Musica sender account
      if (isAllowedGmailSenderEmail(nextUser.email)) {
        setGmailAccessToken(getCachedGmailAccessToken(nextUser.uid));
      } else {
        clearCachedGmailAccessToken();
        setGmailAccessToken(null);
      }

      if (!nextUser.emailVerified) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        setAuthReady(true);
        return;
      }

      const normalizedEmail = nextUser.email?.toLowerCase() ?? '';
      if (
        BOOTSTRAPPED_ADMIN_EMAILS.some(
          (allowed) => allowed.toLowerCase() === normalizedEmail
        )
      ) {
        setIsAdmin(true);
        setAdminCheckLoading(false);
        setAuthReady(true);
        return;
      }

      setAdminCheckLoading(true);
      try {
        const adminSnap = await getDoc(doc(db, 'admins', nextUser.uid));
        if (!active) return;
        setIsAdmin(adminSnap.exists() && adminSnap.data()?.role === 'admin');
      } catch {
        if (!active) return;
        setIsAdmin(false);
      } finally {
        if (active) {
          setAdminCheckLoading(false);
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setGmailAccessToken(null);
    await signInWithGooglePopup();
  }, []);

  const connectMusicaGmail = useCallback(async (loginHint?: string): Promise<ConnectGmailResult> => {
    const { result, accessToken, blockedPersonalEmail } = await connectGmailSenderPopup(
      loginHint ? { loginHint } : undefined
    );
    setGmailAccessToken(accessToken);
    return {
      accessToken,
      blockedPersonalEmail,
      email: result.user.email ?? null,
    };
  }, []);

  const clearGmailToken = useCallback(() => {
    clearCachedGmailAccessToken();
    setGmailAccessToken(null);
  }, []);

  const signOut = useCallback(async () => {
    setGmailAccessToken(null);
    await signOutUser();
  }, []);

  const isAllowedGmailSender = isAllowedGmailSenderEmail(user?.email);

  return (
    <FirebaseContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        adminCheckLoading,
        gmailAccessToken,
        isAllowedGmailSender,
        signInWithGoogle,
        connectMusicaGmail,
        clearGmailToken,
        signOut,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  );
};

export function useFirebase(): FirebaseContextValue {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside a FirebaseProvider');
  }
  return ctx;
}
