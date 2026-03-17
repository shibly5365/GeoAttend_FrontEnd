import { createContext, useContext, useEffect, useState } from "react";

export const AUTH_STORAGE_KEY = "geoattend-auth";

const AuthContext = createContext(null);

const readStoredAuth = () => {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const rawValue = window.localStorage.getItem(AUTH_STORAGE_KEY);
    return rawValue ? JSON.parse(rawValue) : null;
  } catch (_error) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [authState, setAuthState] = useState(() => readStoredAuth());

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (authState?.token) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authState));
      return;
    }

    window.localStorage.removeItem(AUTH_STORAGE_KEY);
  }, [authState]);

  const login = (payload) => {
    setAuthState(payload);
  };

  const logout = () => {
    setAuthState(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user: authState?.user || null,
        token: authState?.token || null,
        isAuthenticated: Boolean(authState?.token),
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
};

