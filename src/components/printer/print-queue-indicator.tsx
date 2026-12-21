"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { PRINT_QUEUE_CARD_ID } from "./print-queue-card";
import { type PrintQueueState, usePrintQueueStore } from "@/stores/print-queue-store";

const INDICATOR: Record<Exclude<PrintQueueState, "disabled">, { label: string; dot: string }> = {
    starting: { label: "Iniciando impressão", dot: "bg-muted-foreground" },
    active: { label: "Impressão ativa", dot: "bg-green-600 animate-pulse" },
    "other-tab": { label: "Imprimindo em outra aba", dot: "bg-muted-foreground" },
    offline: { label: "Impressão sem conexão", dot: "bg-destructive" },
    "signed-out": { label: "Impressão parada: sessão expirada", dot: "bg-destructive" },
    "no-printer": { label: "Impressora não autorizada", dot: "bg-destructive" },
    unsupported: { label: "Navegador não imprime", dot: "bg-destructive" },
};

export function PrintQueueIndicator() {
    const state = usePrintQueueStore((store) => store.state);
    if (state === "disabled") return null;

    const { label, dot } = INDICATOR[state];
    return (
        <Link
            href={`/settings/printer#${PRINT_QUEUE_CARD_ID}`}
            className="ml-auto flex items-center gap-2 rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted"
        >
            <span className={cn("h-2.5 w-2.5 rounded-full", dot)} />
            {label}
        </Link>
    );
}
