import { useEffect, useState, type ReactNode } from "react";
import { PrivacyContext, PRIVACY_STORAGE_KEY } from "./privacy-context";

export const PrivacyProvider = ({ children }: { children: ReactNode }) => {
  const [hideValues, setHideValues] = useState(
    () => window.localStorage.getItem(PRIVACY_STORAGE_KEY) === "true",
  );

  useEffect(() => {
    window.localStorage.setItem(PRIVACY_STORAGE_KEY, String(hideValues));
  }, [hideValues]);

  const toggleHideValues = (): void => {
    setHideValues((current) => !current);
  };

  return (
    <PrivacyContext.Provider value={{ hideValues, toggleHideValues }}>
      {children}
    </PrivacyContext.Provider>
  );
};
