import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getStoredToken, setStoredToken } from '../services/api';
import { fetchCurrentUser, loginUser, registerCitizen } from '../services/authService';

const AuthContext = createContext(null);

export const ROLES = Object.freeze({
  CITOYEN: 'CITOYEN',
  AGENT_COLLECTE: 'AGENT_COLLECTE',
  SUPERVISEUR: 'SUPERVISEUR',
  ADMINISTRATEUR: 'ADMINISTRATEUR',
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const res = await fetchCurrentUser();
        if (active) {
          setUser(res.data?.user || null);
        }
      } catch {
        if (active) {
          logout();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, [token, logout]);

  const login = async (credentials, rememberMe = true) => {
    const res = await loginUser(credentials);
    const receivedToken = res.data?.token;
    const receivedUser = res.data?.user;
    setStoredToken(receivedToken, rememberMe);
    setToken(receivedToken);
    setUser(receivedUser);
    return receivedUser;
  };

  const register = async (payload) => {
    return registerCitizen(payload);
  };

  const updateCurrentUser = useCallback((updatedUser, newToken = null) => {
    if (updatedUser) setUser(updatedUser);
    if (newToken) {
      const wasInLocal = Boolean(localStorage.getItem('gcd_jwt_token'));
      setStoredToken(newToken, wasInLocal);
      setToken(newToken);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé à l’intérieur d’un AuthProvider.');
  }
  return ctx;
};
