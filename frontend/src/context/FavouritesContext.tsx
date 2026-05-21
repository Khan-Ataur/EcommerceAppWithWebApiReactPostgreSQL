import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import api from '../api/axios';
import { useAuth } from './AuthContext';

interface FavouritesContextValue {
  favourites: Set<number>;
  toggleFavourite: (productId: number) => Promise<boolean>;
  isFavourite: (productId: number) => boolean;
}

const FavouritesContext = createContext<FavouritesContextValue | null>(null);

export function FavouritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [favourites, setFavourites] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!user) { setFavourites(new Set()); return; }
    api.get<number[]>('/favourites').then(({ data }) => setFavourites(new Set(data))).catch(() => {});
  }, [user]);

  const toggleFavourite = async (productId: number): Promise<boolean> => {
    if (!user) return false;
    if (favourites.has(productId)) {
      await api.delete(`/favourites/${productId}`);
      setFavourites((prev) => { const next = new Set(prev); next.delete(productId); return next; });
    } else {
      await api.post(`/favourites/${productId}`);
      setFavourites((prev) => new Set([...prev, productId]));
    }
    return true;
  };

  const isFavourite = (productId: number) => favourites.has(productId);

  return (
    <FavouritesContext.Provider value={{ favourites, toggleFavourite, isFavourite }}>
      {children}
    </FavouritesContext.Provider>
  );
}

export const useFavourites = (): FavouritesContextValue => {
  const ctx = useContext(FavouritesContext);
  if (!ctx) throw new Error('useFavourites must be used within FavouritesProvider');
  return ctx;
};
