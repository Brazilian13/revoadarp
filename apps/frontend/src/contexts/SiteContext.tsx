import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';

import { api } from '../services/api';
import type { SiteResponse } from '../utils/types';

type SiteContextValue = {
  data?: SiteResponse;
  isLoading: boolean;
  refetch: () => void;
};

const SiteContext = createContext<SiteContextValue | undefined>(undefined);

async function fetchSite(): Promise<SiteResponse> {
  const response = await api.get<SiteResponse>('/public/site');
  return response.data;
}

export function SiteProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ['site-info'],
    queryFn: fetchSite,
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (!data) return;
    const root = document.documentElement;
    root.style.setProperty('--primary-color', data.site.primaryColor);
    root.style.setProperty('--secondary-color', data.site.secondaryColor);
    root.style.setProperty('--accent-color', data.site.accentColor);
    document.title = data.site.siteName;
    if (data.site.faviconUrl) {
      let link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = data.site.faviconUrl;
    }
  }, [data]);

  return (
    <SiteContext.Provider value={{ data, isLoading, refetch }}>{children}</SiteContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useSite = () => {
  const context = useContext(SiteContext);
  if (!context) {
    throw new Error('useSite deve ser utilizado dentro de SiteProvider');
  }

  return context;
};
