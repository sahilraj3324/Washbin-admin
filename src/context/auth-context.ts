import { createContext } from 'react';

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface AuthState {
  admin: Admin | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);
