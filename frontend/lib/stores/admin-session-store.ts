"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AdminSessionState {
  authenticated: boolean;
  token: string | null;
  login: (token: string) => void;
  logout: () => void;
}

export const useAdminSessionStore = create<AdminSessionState>()(
  persist(
    (set) => ({
      authenticated: false,
      token: null,
      login: (token: string) => set({ authenticated: true, token }),
      logout: () => set({ authenticated: false, token: null }),
    }),
    {
      name: "zaki-admin-session-v1",
    },
  ),
);
