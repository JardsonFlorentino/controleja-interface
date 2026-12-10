import { useEffect, useState, type ReactNode } from "react";
import { signInWithPopup, onAuthStateChanged, signOut as firebaseSignOut } from "firebase/auth";
import { firebaseAuth, googleAuthProvider } from "../config/firebase";
import { AuthContext } from "./AuthContext";
import type { AuthState } from "../types/authe";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    error: null,
    loading: false,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      if (user) {
        setAuthState({
          user: {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
          },
          error: null,
          loading: false,
        });
      } else {
        setAuthState({
          user: null,
          error: null,
          loading: false,
        });
      }
    });

    return () => unsubscribe();
  }, []);

  const signWithGoogle = async () => {
    setAuthState((prev) => ({ ...prev, loading: true }));
    await signInWithPopup(firebaseAuth, googleAuthProvider);
  };

  const signOut = async () => {
    setAuthState((prev) => ({ ...prev, loading: true }));
    await firebaseSignOut(firebaseAuth);
  };

  return (
    <AuthContext.Provider value={{ authState, signWithGoogle, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
