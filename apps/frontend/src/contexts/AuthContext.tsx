import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import { api, setAuthToken } from '../services/api';
import type { UserProfile, VipPurchase } from '../utils/types';
import { useToast } from '../hooks/useToast';

type LoginResponse = {
  token: string;
  user: UserProfile;
};

type MeResponse = {
  user: UserProfile;
  vipPurchases: VipPurchase[];
};

type AuthContextValue = {
  token: string | null;
  user?: UserProfile;
  vipPurchases: VipPurchase[];
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  setToken: (token: string | null) => void;
  refetch: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function fetchMe(): Promise<MeResponse> {
  const response = await api.get<MeResponse>('/auth/me');
  return response.data;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [token, setTokenState] = useState<string | null>(() => localStorage.getItem('auth:token'));

  useEffect(() => {
    setAuthToken(token);
    if (token) {
      localStorage.setItem('auth:token', token);
    } else {
      localStorage.removeItem('auth:token');
    }
  }, [token]);

  const { data, isLoading, refetch: queryRefetch } = useQuery({
    queryKey: ['auth', token],
    queryFn: fetchMe,
    enabled: Boolean(token),
    retry: false,
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user: data?.user,
      vipPurchases: data?.vipPurchases ?? [],
      isLoading,
      async login(identifier: string, password: string) {
        try {
          const response = await api.post<LoginResponse>('/auth/local/login', { identifier, password });
          setTokenState(response.data.token);
          setAuthToken(response.data.token);
          queryRefetch();
          toast({
            title: 'Login realizado com sucesso!',
            status: 'success',
            position: 'top-right',
          });
        } catch (error) {
          console.error(error);
          toast({
            title: 'Falha no login',
            description: 'Verifique seus dados e tente novamente.',
            status: 'error',
            position: 'top-right',
          });
          throw error;
        }
      },
      logout() {
        setTokenState(null);
        setAuthToken(null);
      },
      setToken(newToken: string | null) {
        setTokenState(newToken);
        setAuthToken(newToken);
        if (newToken) {
          queryRefetch();
        }
      },
      async refetch() {
        await queryRefetch();
      },
    }),
    [token, data, isLoading, queryRefetch, toast],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de AuthProvider');
  }

  return context;
};
