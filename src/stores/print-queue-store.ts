import { create } from "zustand";

export type PrintQueueState =
    | "disabled"
    | "starting"
    | "unsupported"
    | "no-printer"
    | "signed-out"
    | "other-tab"
    | "active"
    | "offline";

export interface PrintLogEntry {
    orderNumber: string;
    at: Date;
    success: boolean;
    error?: string;
}

const HISTORY_SIZE = 10;

interface PrintQueueStore {
    state: PrintQueueState;
    log: PrintLogEntry[];
    setState: (state: PrintQueueState) => void;
    addToLog: (entry: PrintLogEntry) => void;
}

export const usePrintQueueStore = create<PrintQueueStore>()((set) => ({
    state: "disabled",
    log: [],
    setState: (state) => set({ state }),
    addToLog: (entry) => set((current) => ({ log: [entry, ...current.log].slice(0, HISTORY_SIZE) })),
}));
