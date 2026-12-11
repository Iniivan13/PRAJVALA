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
 * Kunjungan pertama dibuka dalam `demonstration` agar seluruh produk langsung
 * terlihat: dataset percontohan selalu membawa banner, badge sumber, dan label
 * "bukan temuan resmi", sehingga tidak ada data contoh yang menyamar sebagai
 * data resmi. Begitu pengunjung memilih mode lewat toggle, pilihan itu diingat
 * dan menjadi default berikutnya — termasuk bila ia memilih `official`.
 *
 * Mode tidak pernah mengubah sumber data di server; ia hanya mengatur apa yang
 * boleh tampil.
 */
export type DataMode = "official" | "demonstration";

/** Mode sebelum pengunjung menyatakan pilihan eksplisit. */
const FIRST_VISIT_MODE: DataMode = "demonstration";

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
  const [mode, setModeState] = useState<DataMode>(FIRST_VISIT_MODE);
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