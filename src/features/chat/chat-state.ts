import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type ChatToast = {
  id: string;
  tripId: string;
  tripName: string;
  authorId: string;
  authorName: string;
  body: string;
};

type ChatState = {
  lastReadAt: Record<string, string>;
  activeTripId: string | null;
  toast: ChatToast | null;
  markRead: (tripId: string) => void;
  setActiveTrip: (tripId: string | null) => void;
  showToast: (toast: ChatToast) => void;
  hideToast: () => void;
};

const ISO = /^\d{4}-\d{2}-\d{2}T/;

export const useChatState = create<ChatState>()(
  persist(
    (set) => ({
      lastReadAt: {},
      activeTripId: null,
      toast: null,
      markRead: (tripId) =>
        set((state) => ({
          lastReadAt: { ...state.lastReadAt, [tripId]: new Date().toISOString() },
        })),
      setActiveTrip: (tripId) => set({ activeTripId: tripId }),
      showToast: (toast) => set({ toast }),
      hideToast: () => set({ toast: null }),
    }),
    {
      name: 'tripsplit.chat',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ lastReadAt }) => ({ lastReadAt }),
      merge: (persisted, current) => {
        const saved = (persisted as { lastReadAt?: unknown } | null)?.lastReadAt;
        const lastReadAt: Record<string, string> = {};
        if (saved && typeof saved === 'object') {
          for (const [tripId, value] of Object.entries(saved)) {
            if (typeof value === 'string' && ISO.test(value)) lastReadAt[tripId] = value;
          }
        }
        return { ...current, lastReadAt };
      },
    },
  ),
);
