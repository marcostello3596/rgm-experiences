import { create } from 'zustand';
import { usersApi, type PartnerAccount } from '@/services/live/api';

/** Cuentas de socios (sólo administrador, con Beds24). La barra lateral muestra cuántas esperan habilitación. */
interface PartnersState {
  accounts: PartnerAccount[] | null;
  error: string | null;
  load: () => Promise<void>;
  set: (accounts: PartnerAccount[]) => void;
}

export const usePartners = create<PartnersState>((set) => ({
  accounts: null,
  error: null,
  load: async () => {
    try {
      set({ accounts: await usersApi.list(), error: null });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'No se pudieron leer las cuentas.' });
    }
  },
  set: (accounts) => set({ accounts }),
}));

export const pendingCount = (accounts: PartnerAccount[] | null): number => (accounts ?? []).filter((a) => a.status === 'pending').length;
