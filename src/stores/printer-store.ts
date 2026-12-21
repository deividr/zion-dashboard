import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CommandSet } from "@/lib/esc-pos";

export interface PrinterConfig {
    paperWidth: 58 | 80;
    copies: number;
    cutPaper: boolean;
    openDrawer: boolean;
    codepage: string;
    commandSet: CommandSet;
    leftMargin: number;
    printQueueEnabled: boolean;
}

interface PrinterState {
    config: PrinterConfig;
    setConfig: (config: Partial<PrinterConfig>) => void;
}

const defaultConfig: PrinterConfig = {
    paperWidth: 80,
    copies: 1,
    cutPaper: true,
    openDrawer: false,
    codepage: "cp850",
    commandSet: "escpos",
    leftMargin: 0,
    printQueueEnabled: false,
};

export const usePrinterStore = create<PrinterState>()(
    persist(
        (set) => ({
            config: defaultConfig,
            setConfig: (config) => set((state) => ({ config: { ...state.config, ...config } })),
        }),
        {
            name: "printer-storage",
            partialize: (state) => ({ config: state.config }),
            merge: (persisted, current) => ({
                ...current,
                config: { ...defaultConfig, ...(persisted as Partial<PrinterState> | undefined)?.config },
            }),
            skipHydration: true,
        }
    )
);
