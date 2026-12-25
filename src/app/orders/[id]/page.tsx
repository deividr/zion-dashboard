"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useHeaderStore } from "@/stores/header-store";
import { useFetchClient } from "@/lib/fetch-client";
import { Order } from "@/domains";
import { orderEndpoints } from "@/repository/orderRepository";
import { OrderForm } from "../order-form";
import { BackToOrdersButton } from "../back-to-orders-button";
import { PrintStatusIcon } from "@/components/printer/print-status-icon";
import { ReprintOrderButton } from "@/components/printer/reprint-order-button";
import { Loader2 } from "lucide-react";

const PRINT_STATUS_POLL_MS = 4000;

export default function EditOrder() {
    const { id } = useParams();
    const setTitle = useHeaderStore((state) => state.setTitle);
    const { fetch } = useFetchClient();
    const [order, setOrder] = useState<Order | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                setIsLoading(true);
                const result = await fetch<Order>(orderEndpoints.get(id as string));
                if (result) {
                    setOrder(result);
                    setTitle(["Pedidos", `Editar Pedido #${result.number}`]);
                }
            } catch (error) {
                console.error("Erro ao carregar pedido:", error);
            } finally {
                setIsLoading(false);
            }
        };

        if (id) {
            fetchOrder();
        }
    }, [id, fetch, setTitle]);

    const refreshPrintStatus = useCallback(async () => {
        const result = await fetch<Order>(orderEndpoints.get(id as string)).catch(() => null);
        if (result) {
            setOrder((current) => (current ? { ...current, printStatus: result.printStatus } : result));
        }
    }, [id, fetch]);

    const isQueued = order?.printStatus === "pending" || order?.printStatus === "printing";
    useEffect(() => {
        if (!isQueued) return;
        const timer = setInterval(refreshPrintStatus, PRINT_STATUS_POLL_MS);
        return () => clearInterval(timer);
    }, [isQueued, refreshPrintStatus]);

    if (isLoading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <div className="text-center">
                    <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground">Carregando pedido...</p>
                </div>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="flex h-64 flex-col items-center justify-center gap-4">
                <p className="text-muted-foreground">Pedido não encontrado</p>
                <BackToOrdersButton />
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
                <BackToOrdersButton />
                <div className="flex items-center gap-3">
                    <PrintStatusIcon status={order.printStatus} />
                    <ReprintOrderButton
                        order={order}
                        onRequested={() => setOrder({ ...order, printStatus: "pending" })}
                    />
                </div>
            </div>
            <OrderForm initialData={order} onSaved={refreshPrintStatus} />
        </div>
    );
}
