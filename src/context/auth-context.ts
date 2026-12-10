import { createContext } from "react";
import type { AuthState } from "../types/authe";

export interface AuthContextValue {
  authState: AuthState;
  signWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
