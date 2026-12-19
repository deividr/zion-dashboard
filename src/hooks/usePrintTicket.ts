"use client";

import { useCallback, useEffect, useState } from "react";
import type { Order } from "@/domains";
import { useToast } from "@/hooks/use-toast";
import { columnsForPaperWidth, createReceipt, hexToBytes } from "@/lib/esc-pos";
import { orderToTicketData } from "@/lib/order-ticket";
import { ensurePrinterPort, printToPort } from "@/lib/web-serial";
import { usePrinterStore } from "@/stores/printer-store";

export interface OrderTicketData {
    orderNumber: string;
    date: string;
    pickupDate?: string;
    customerName?: string;
    customerPhone?: string;
    items: Array<{
        name: string;
        quantity: number;
        unit: string;
        price: number;
    }>;
    subtotal: number;
    deliveryFee?: number;
    total: number;
    observations?: string;
    paymentMethod?: string;
}

export function usePrintTicket() {
    const { toast } = useToast();
    const [isPrinting, setIsPrinting] = useState(false);

    useEffect(() => {
        usePrinterStore.persist.rehydrate();
    }, []);

    const printOrder = useCallback(
        async (order: Order): Promise<boolean> => {
            setIsPrinting(true);

            try {
                const config = usePrinterStore.getState().config;
                const port = await ensurePrinterPort();
                const receipt = createReceipt({
                    storeName: "LaBuonapasta",
                    ...orderToTicketData(order),
                    cutPaper: config.cutPaper,
                    openDrawer: config.openDrawer,
                    width: columnsForPaperWidth(config.paperWidth),
                    commandSet: config.commandSet,
                    leftMargin: config.leftMargin,
                    codepage: config.codepage,
                });
                const bytes = hexToBytes(receipt);

                for (let i = 0; i < config.copies; i++) {
                    await printToPort(port, bytes);
                }

                toast({ description: "Cupom impresso!" });
                return true;
            } catch (err) {
                console.error("Erro ao imprimir cupom:", err);
                toast({
                    variant: "destructive",
                    description: err instanceof Error ? `Erro ao imprimir: ${err.message}` : "Erro ao imprimir cupom",
                });
                return false;
            } finally {
                setIsPrinting(false);
            }
        },
        [toast]
    );

    return { printOrder, isPrinting };
}
