import { createContext } from "react";

export interface PrivacyContextValue {
  hideValues: boolean;
  toggleHideValues: () => void;
}

export const PRIVACY_STORAGE_KEY = "controlefin-hide-values";

export const PrivacyContext = createContext<PrivacyContextValue | undefined>(undefined);
