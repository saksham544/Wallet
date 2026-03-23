import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { apiGet } from '@/utils/api';

export interface Wallet {
  id: string;
  esewa_id: string;
  balance: number;
  user_id: string;
}

interface WalletContextType {
  wallet: Wallet | null;
  walletLoading: boolean;
  walletError: string | null;
  fetchWallet: () => Promise<void>;
  setWallet: (wallet: Wallet | null) => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  const fetchWallet = useCallback(async () => {
    console.log('[Wallet] Fetching wallet info...');
    setWalletLoading(true);
    setWalletError(null);
    try {
      const data = await apiGet<Wallet>('/api/wallet');
      console.log('[Wallet] Wallet fetched:', data);
      setWallet(data);
    } catch (err: any) {
      console.log('[Wallet] Fetch error:', err.message);
      if (err.message?.includes('404') || err.message?.includes('not found')) {
        setWallet(null);
      } else {
        setWalletError(err.message || 'Failed to load wallet');
      }
    } finally {
      setWalletLoading(false);
    }
  }, []);

  return (
    <WalletContext.Provider value={{ wallet, walletLoading, walletError, fetchWallet, setWallet }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
