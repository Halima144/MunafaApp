import { createContext, useContext } from 'react';

export const AuthContext = createContext({
  signedIn: false,
  signIn: () => {},
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);