"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

/**
 * Mode tampilan data.
 *
 * `official` adalah default: hanya data resmi dan laporan warga yang
 * ditampilkan. `demonstration` membuka dataset percontohan dengan banner dan
 * badge sumber. Mode tidak pernah mengubah sumber data di server; ia hanya
 * mengatur apa yang boleh tampil.
 */
export type DataMode = "official" | "demonstration";

const STORAGE_KEY = "prajvala:data-mode:v1";

interface DataModeContextValue {
  mode: DataMode;
  isDemonstration: boolean;
  setMode: (mode: DataMode) => void;
  isHydrated: boolean;
}

const DataModeContext = createContext<DataModeContextValue | null>(null);

function isDataMode(value: unknown): value is DataMode {
  return value === "official" || value === "demonstration";
}

export function DataModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<DataMode>("official");
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isDataMode(stored)) setModeState(stored);
    } catch {
      // localStorage bisa tidak tersedia pada mode privat.
    }
    setIsHydrated(true);
  }, []);

  const setMode = useCallback((next: DataMode) => {
    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Abaikan kegagalan penyimpanan.
    }
  }, []);

  const value = useMemo(
    () => ({
      mode,
      isDemonstration: mode === "demonstration",
      setMode,
      isHydrated,
    }),
    [mode, setMode, isHydrated],
  );

  return (
    <DataModeContext.Provider value={value}>{children}</DataModeContext.Provider>
  );
}

export function useDataMode(): DataModeContextValue {
  const context = useContext(DataModeContext);
  if (!context) {
    throw new Error("useDataMode harus digunakan di dalam DataModeProvider.");
  }
  return context;
}