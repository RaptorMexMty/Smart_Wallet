'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { onAuthStateChanged, getRedirectResult, User } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp, Firestore } from "firebase/firestore";
import { auth, firestore, storage } from "./config";
import { Loader2 } from "lucide-react";
import type { UserProfile } from "@/lib/types";
import type { Auth } from 'firebase/auth';
import type { FirebaseStorage } from "firebase/storage";
import { FirebaseErrorListener } from "@/components/FirebaseErrorListener";
import { Toaster } from "@/components/ui/toaster";
import { AuthGate } from "@/components/login/auth-gate";

interface FirebaseContextValue {
  auth: Auth | null;
  firestore: Firestore | null;
  storage: FirebaseStorage | null;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({
  children,
}: {
  children: React.ReactNode;
}) {
   const firebaseContextValue = { auth, firestore, storage };

  return (
    <FirebaseContext.Provider value={firebaseContextValue}>
      {children}
      {process.env.NODE_ENV === 'development' && <FirebaseErrorListener />}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}

// Default permissions for new users
const defaultPermissions = {
  verBienvenida: true,
  verPanel: true,
  verCuentas: true,
  verRegistros: true,
  registrarGastos: true,
  verGrupos: true,
  crearGrupos: true,
  verNegocios: false,
  configuracion: true,
  administrarUsuarios: false,
  readAccountsForRecords: false,
  verAnalisis: true,
};

// Function to ensure a user profile exists
const ensureUserProfile = async (user: User, fs: Firestore) => {
    const userRef = doc(fs, "users", user.uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
        const newUserProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
            uid: user.uid,
            email: user.email || '',
            nombre: user.displayName || user.email?.split('@')[0] || 'Nuevo Usuario',
            rol: 'user', // New users are always 'user' role
            status: 'activo',
            permisos: { ...defaultPermissions },
            avatar: user.photoURL || `https://api.dicebear.com/8.x/initials/svg?seed=${user.displayName || user.email}`
        };
        await setDoc(userRef, {
            ...newUserProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        return newUserProfile as UserProfile;
    } else {
      // If profile exists, ensure all default permissions are present
        const existingData = userDoc.data() as UserProfile;
        const completePermissions = {
            ...defaultPermissions,
            ...(existingData.permisos || {}),
        };

        if (JSON.stringify(existingData.permisos) !== JSON.stringify(completePermissions)) {
             await setDoc(userRef, { 
                permisos: completePermissions,
                updatedAt: serverTimestamp()
            }, { merge: true });
            return { ...existingData, permisos: completePermissions };
        }
       
      return existingData;
    }
};


type UserContextType = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authReady: boolean;
};

const UserContext = createContext<UserContextType>({
  user: null,
  profile: null,
  loading: true,
  authReady: false,
});


export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    if (!auth || !firestore) return;

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        const userProfile = await ensureUserProfile(firebaseUser, firestore);
        setProfile(userProfile);
      } else {
        setUser(null);
        setProfile(null);
      }
      setAuthReady(true);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  if (!authReady) {
    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-background">
            <Loader2 className="w-12 h-12 animate-spin text-primary" />
        </div>
    );
  }

  return (
    <UserContext.Provider
      value={{ user, profile, loading, authReady }}
    >
      {children}
    </UserContext.Provider>
  );
}

export const useUserContext = () => {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error('useUserContext must be used within a UserProvider');
    }
    return context;
};

/**
 * A single client-side provider to compose all essential providers for the app.
 * This is intended to be used in the root layout.
 */
export function FirebaseClientProvider({ children }: { children: ReactNode }) {
  return (
    <FirebaseProvider>
      <UserProvider>
        <AuthGate>
          {children}
        </AuthGate>
        <Toaster />
      </UserProvider>
    </FirebaseProvider>
  );
}
