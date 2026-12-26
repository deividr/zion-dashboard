"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import type { Order } from "@/domains";
import { sleep } from "@/lib/background-timer";
import { useFetchClient } from "@/lib/fetch-client";
import { fetchMeatProductIds } from "@/lib/meat-products";
import { printOrderReceipt } from "@/lib/print-order";
import { getGrantedPort, isWebSerialSupported } from "@/lib/web-serial";
import { orderEndpoints } from "@/repository/orderRepository";
import { usePrintQueueStore } from "@/stores/print-queue-store";
import { usePrinterStore } from "@/stores/printer-store";

const POLL_INTERVAL_MS = 4000;
const PRINTER_STORAGE_KEY = "printer-storage";

export function PrintQueueRunner() {
    const { fetch } = useFetchClient();
    const { isSignedIn } = useAuth();
    const fetchRef = useRef(fetch);
    fetchRef.current = fetch;
    const isSignedInRef = useRef(isSignedIn);
    isSignedInRef.current = isSignedIn;

    useEffect(() => {
        let stopped = false;
        let wakeLock: WakeLockSentinel | null = null;
        const { setState, addToLog } = usePrintQueueStore.getState();
        const isEnabled = () => usePrinterStore.getState().config.printQueueEnabled;

        const keepScreenOn = async () => {
            if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
            wakeLock = await navigator.wakeLock.request("screen").catch(() => null);
        };

        const releaseScreen = () => {
            document.removeEventListener("visibilitychange", keepScreenOn);
            wakeLock?.release().catch(() => undefined);
            wakeLock = null;
        };

        const syncConfigFromOtherTabs = (event: StorageEvent) => {
            if (event.key === PRINTER_STORAGE_KEY) usePrinterStore.persist.rehydrate();
        };

        const reportResult = (id: string, success: boolean) =>
            fetchRef.current(orderEndpoints.printResult(id), {
                method: "POST",
                body: JSON.stringify({ success }),
                isBackground: true,
            });

        // "idle" waits the poll interval; "printed" claims the next order at once to drain a backlog.
        const printNext = async (): Promise<"idle" | "printed"> => {
            if (!isSignedInRef.current) {
                setState("signed-out");
                return "idle";
            }
            if (!(await getGrantedPort())) {
                setState("no-printer");
                return "idle";
            }

            const order = await fetchRef.current<Order>(orderEndpoints.claimPrint(), {
                method: "POST",
                isBackground: true,
            });
            setState("active");
            if (!order?.id) return "idle";

            const orderNumber = order.number.toString().padStart(4, "0");
            try {
                await printOrderReceipt(order, await fetchMeatProductIds(fetchRef.current));
            } catch (err) {
                console.error("Erro ao imprimir pedido da fila:", err);
                addToLog({
                    orderNumber,
                    at: new Date(),
                    success: false,
                    error: err instanceof Error ? err.message : undefined,
                });
                await reportResult(order.id, false).catch(() => undefined);
                return "idle";
            }

            addToLog({ orderNumber, at: new Date(), success: true });
            // If this report is lost the order stays claimed and is handed out again after the claim timeout.
            await reportResult(order.id, true).catch((err) => console.error("Erro ao registrar impressão:", err));
            return "printed";
        };

        const drainQueue = async () => {
            setState("starting");
            await keepScreenOn();
            document.addEventListener("visibilitychange", keepScreenOn);
            while (!stopped && isEnabled()) {
                try {
                    if ((await printNext()) === "printed") continue;
                } catch {
                    setState("offline");
                }
                await sleep(POLL_INTERVAL_MS);
            }
            releaseScreen();
        };

        const start = async () => {
            await usePrinterStore.persist.rehydrate();
            while (!stopped) {
                if (!isEnabled()) {
                    setState("disabled");
                } else if (!isWebSerialSupported()) {
                    setState("unsupported");
                } else {
                    // One tab per browser drains the queue: two would fight over the same serial port.
                    const acquired = await navigator.locks.request(
                        "print-station",
                        { ifAvailable: true },
                        async (lock) => {
                            if (!lock) return false;
                            await drainQueue();
                            return true;
                        }
                    );
                    if (acquired) continue;
                    setState("other-tab");
                }
                await sleep(POLL_INTERVAL_MS);
            }
        };

        window.addEventListener("storage", syncConfigFromOtherTabs);
        start();

        return () => {
            stopped = true;
            window.removeEventListener("storage", syncConfigFromOtherTabs);
            releaseScreen();
        };
    }, []);

    return null;
}
