import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export interface Brand {
  id: string;
  name: string;
  color: string;
}

const BRANDS: Brand[] = [
  { id: "onesource", name: "Onesource", color: "#3b82f6" },
  { id: "snowkap", name: "Snowkap", color: "#8b5cf6" },
  { id: "procure", name: "Procure", color: "#10b981" },
];

interface BrandContextType {
  brands: Brand[];
  activeBrand: Brand;
  setActiveBrand: (brand: Brand) => void;
}

const BrandContext = createContext<BrandContextType | null>(null);

const STORAGE_KEY = "pw_active_brand";

export function BrandProvider({ children }: { children: ReactNode }) {
  const [activeBrand, setActiveBrandState] = useState<Brand>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const found = BRANDS.find(b => b.id === stored);
        if (found) return found;
      }
    } catch {}
    return BRANDS[0];
  });

  const setActiveBrand = (brand: Brand) => {
    setActiveBrandState(brand);
    try {
      localStorage.setItem(STORAGE_KEY, brand.id);
    } catch {}
  };

  return (
    <BrandContext.Provider value={{ brands: BRANDS, activeBrand, setActiveBrand }}>
      {children}
    </BrandContext.Provider>
  );
}

export function useBrand() {
  const ctx = useContext(BrandContext);
  if (!ctx) throw new Error("useBrand must be used within BrandProvider");
  return ctx;
}
