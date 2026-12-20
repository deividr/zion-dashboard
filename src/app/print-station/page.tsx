"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, Loader2, MonitorDot } from "lucide-react";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import type { Order } from "@/domains";
import { useFetchClient } from "@/lib/fetch-client";
import { printOrderReceipt } from "@/lib/print-order";
import { getGrantedPort, isWebSerialSupported } from "@/lib/web-serial";
import { orderEndpoints } from "@/repository/orderRepository";
import { useHeaderStore } from "@/stores/header-store";
import { usePrinterStore } from "@/stores/printer-store";

const POLL_INTERVAL_MS = 4000;
const HISTORY_SIZE = 10;

type StationState = "starting" | "unsupported" | "no-printer" | "other-tab" | "active" | "offline";

interface PrintLogEntry {
    orderNumber: string;
    at: Date;
    success: boolean;
    error?: string;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function PrintStationPage() {
    const setTitle = useHeaderStore((state) => state.setTitle);
    const { fetch } = useFetchClient();
    const [state, setState] = useState<StationState>("starting");
    const [log, setLog] = useState<PrintLogEntry[]>([]);
    const fetchRef = useRef(fetch);
    fetchRef.current = fetch;

    useEffect(() => {
        setTitle(["Estação de impressão"]);
    }, [setTitle]);

    useEffect(() => {
        let stopped = false;
        let wakeLock: WakeLockSentinel | null = null;

        const keepScreenOn = async () => {
            if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
            wakeLock = await navigator.wakeLock.request("screen").catch(() => null);
        };

        const addToLog = (entry: PrintLogEntry) => setLog((current) => [entry, ...current].slice(0, HISTORY_SIZE));

        const printNext = async (): Promise<boolean> => {
            const order = await fetchRef.current<Order>(orderEndpoints.claimPrint(), { method: "POST" });
            if (!order?.id) return false;

            const orderNumber = order.number.toString().padStart(4, "0");
            try {
                await printOrderReceipt(order);
                await fetchRef.current(orderEndpoints.printResult(order.id), {
                    method: "POST",
                    body: JSON.stringify({ success: true }),
                });
                addToLog({ orderNumber, at: new Date(), success: true });
            } catch (err) {
                console.error("Erro ao imprimir pedido da fila:", err);
                await fetchRef
                    .current(orderEndpoints.printResult(order.id), {
                        method: "POST",
                        body: JSON.stringify({ success: false }),
                    })
                    .catch(() => undefined);
                addToLog({
                    orderNumber,
                    at: new Date(),
                    success: false,
                    error: err instanceof Error ? err.message : undefined,
                });
            }
            return true;
        };

        const run = async () => {
            while (!stopped) {
                try {
                    const printed = await printNext();
                    setState("active");
                    if (printed) continue;
                } catch {
                    setState("offline");
                }
                await delay(POLL_INTERVAL_MS);
            }
        };

        const start = async () => {
            usePrinterStore.persist.rehydrate();

            if (!isWebSerialSupported()) return setState("unsupported");
            if (!(await getGrantedPort())) return setState("no-printer");
            if (stopped) return;

            // One station per browser: two tabs would fight over the same serial port.
            await navigator.locks.request("print-station", { ifAvailable: true }, async (lock) => {
                if (!lock) return setState("other-tab");
                await keepScreenOn();
                document.addEventListener("visibilitychange", keepScreenOn);
                await run();
            });
        };

        start();

        return () => {
            stopped = true;
            document.removeEventListener("visibilitychange", keepScreenOn);
            wakeLock?.release().catch(() => undefined);
        };
    }, []);

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <MonitorDot className="h-5 w-5" />
                        Estação de impressão
                    </CardTitle>
                    <CardDescription>
                        Deixe esta página aberta, em primeiro plano, no computador ligado à impressora. Ela imprime os
                        pedidos salvos em qualquer aparelho.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <StationStatus state={state} />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Últimas impressões</CardTitle>
                </CardHeader>
                <CardContent>
                    {log.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Nenhum cupom impresso desde que a página abriu.</p>
                    ) : (
                        <ul className="space-y-2 text-sm">
                            {log.map((entry, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    {entry.success ? (
                                        <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                                    ) : (
                                        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                                    )}
                                    <span>
                                        <span className="font-medium">Pedido {entry.orderNumber}</span>{" "}
                                        <span className="text-muted-foreground">
                                            {entry.at.toLocaleTimeString("pt-BR")}
                                        </span>
                                        {entry.error && <span className="block text-destructive">{entry.error}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

function StationStatus({ state }: { state: StationState }) {
    switch (state) {
        case "starting":
            return (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Iniciando...
                </p>
            );
        case "active":
            return (
                <p className="flex items-center gap-2 font-medium text-green-600">
                    <span className="h-3 w-3 animate-pulse rounded-full bg-green-600" />
                    Estação ativa, aguardando pedidos
                </p>
            );
        case "offline":
            return (
                <p className="flex items-center gap-2 font-medium text-destructive">
                    <CircleAlert className="h-4 w-4" />
                    Sem conexão com o servidor. Tentando novamente...
                </p>
            );
        case "other-tab":
            return (
                <p className="text-sm text-muted-foreground">
                    Outra aba deste navegador já está funcionando como estação de impressão.
                </p>
            );
        case "unsupported":
            return (
                <p className="text-sm text-destructive">
                    Este navegador não consegue imprimir. Use Chrome ou Edge no computador ligado à impressora.
                </p>
            );
        case "no-printer":
            return (
                <div className="flex items-center justify-between gap-4">
                    <p className="text-sm text-destructive">Nenhuma impressora autorizada neste navegador.</p>
                    <Button asChild variant="outline">
                        <Link href="/settings/printer">Autorizar impressora</Link>
                    </Button>
                </div>
            );
    }
}
