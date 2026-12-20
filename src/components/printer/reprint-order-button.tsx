"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Order } from "@/domains";
import { useToast } from "@/hooks/use-toast";
import { useFetchClient } from "@/lib/fetch-client";
import { orderEndpoints } from "@/repository/orderRepository";

interface ReprintOrderButtonProps {
    order: Order;
    onRequested?: () => void;
}

export function ReprintOrderButton({ order, onRequested }: ReprintOrderButtonProps) {
    const { fetch } = useFetchClient();
    const { toast } = useToast();
    const [isSending, setIsSending] = useState(false);

    const handleReprint = async () => {
        if (!order.id) return;
        setIsSending(true);
        try {
            await fetch(orderEndpoints.reprint(order.id), { method: "POST" });
            toast({ description: "Pedido enviado para impressão." });
            onRequested?.();
        } catch (err) {
            console.error("Erro ao enviar para impressão:", err);
        } finally {
            setIsSending(false);
        }
    };

    return (
        <Button variant="outline" onClick={handleReprint} disabled={isSending || !order.id}>
            <Printer className="h-4 w-4" />
            {isSending ? "Enviando..." : "Reimprimir"}
        </Button>
    );
}
