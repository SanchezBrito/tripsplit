import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/** A new message to show as a banner at the top of the screen. */
export type ChatToast = {
  /** Unique per message, so two toasts in a row both animate. */
  id: string;
  tripId: string;
  tripName: string;
  authorId: string;
  authorName: string;
  body: string;
};

type ChatState = {
  /** When I last looked at each trip's chat (ISO). Saved on the phone. */
  lastReadAt: Record<string, string>;
  /** The chat on screen right now: its messages don't need a banner. */
  activeTripId: string | null;
  toast: ChatToast | null;
  markRead: (tripId: string) => void;
  setActiveTrip: (tripId: string | null) => void;
  showToast: (toast: ChatToast) => void;
  hideToast: () => void;
};

const ISO = /^\d{4}-\d{2}-\d{2}T/;

/**
 * Chat state that lives on the device: what I've read (for the unread badges), which chat
 * is open, and the current notification banner. Why Zustand: several screens read it and
 * it isn't server data.
 */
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
      // Stored data is untrusted: keep only well-formed timestamps.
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
