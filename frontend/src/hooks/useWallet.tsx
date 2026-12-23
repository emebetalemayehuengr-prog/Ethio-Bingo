import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { TransactionRecord } from "../types";

export type WalletContextValue = {
  balance: number;
  bonusBalance: number;
  currency: string;
  isLoading: boolean;
  transactions: TransactionRecord[];
  syncServerBalance: (newBalance: number) => void;
  refreshWallet: () => Promise<void>;
};

const WalletContext = createContext<WalletContextValue | null>(null);

export function WalletProvider({
  balance,
  bonusBalance,
  currency,
  isLoading,
  transactions,
  onSyncServerBalance,
  onRefreshWallet,
  children,
}: {
  balance: number;
  bonusBalance: number;
  currency: string;
  isLoading: boolean;
  transactions: TransactionRecord[];
  onSyncServerBalance: (newBalance: number) => void;
  onRefreshWallet: () => Promise<void>;
  children: ReactNode;
}) {
  const syncServerBalance = useCallback(
    (newBalance: number) => {
      if (!Number.isFinite(newBalance) || newBalance < 0) return;
      onSyncServerBalance(Math.round(newBalance * 100) / 100);
    },
    [onSyncServerBalance],
  );

  const refreshWallet = useCallback(async () => {
    await onRefreshWallet();
  }, [onRefreshWallet]);

  const value = useMemo<WalletContextValue>(
    () => ({
      balance,
      bonusBalance,
      currency,
      isLoading,
      transactions,
      syncServerBalance,
      refreshWallet,
    }),
    [balance, bonusBalance, currency, isLoading, transactions, syncServerBalance, refreshWallet],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletContextValue {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error("useWallet must be used inside a WalletProvider");
  }
  return ctx;
}
