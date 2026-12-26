"use client";

import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { Button } from "@/components/ui";
import { Order } from "@/domains";
import { useToast } from "@/hooks/use-toast";
import { useFetchClient } from "@/lib/fetch-client";
import { orderEndpoints } from "@/repository/orderRepository";
import { PackageCheck, Undo2 } from "lucide-react";
import { useState } from "react";

interface OrderPickupButtonProps {
    order: Order;
    onChangedAction: () => Promise<void>;
}

export function OrderPickupButton({ order, onChangedAction }: OrderPickupButtonProps) {
    const { fetch } = useFetchClient();
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    const isDelivery = !!order.address;

    const save = async (isPickedUp: boolean) => {
        if (!order.id) return;
        setIsSaving(true);
        try {
            await fetch(orderEndpoints.pickup(order.id), {
                method: "PUT",
                body: JSON.stringify({ isPickedUp }),
            });
            await onChangedAction();
            toast({
                variant: "success",
                description: isPickedUp
                    ? `Pedido marcado como ${isDelivery ? "entregue" : "retirado"}.`
                    : "Pedido voltou para pendente.",
            });
        } catch (error) {
            console.error("Erro ao mudar a situação do pedido:", error);
        } finally {
            setIsSaving(false);
        }
    };

    if (order.isPickedUp) {
        return (
            <Button variant="outline" type="button" onClick={() => save(false)} disabled={isSaving}>
                <Undo2 />
                {isDelivery ? "Desfazer entrega" : "Desfazer retirada"}
            </Button>
        );
    }

    const label = isDelivery ? "Marcar como entregue" : "Marcar como retirado";

    return (
        <ConfirmDialog
            title={`${label}?`}
            description="O pedido fica bloqueado para edição, e alterações que ainda não foram salvas são perdidas. Você pode desfazer depois."
            confirmLabel={label}
            confirmVariant="default"
            onConfirmAction={() => save(true)}
            trigger={
                <Button type="button" disabled={isSaving}>
                    <PackageCheck />
                    {label}
                </Button>
            }
        />
    );
}
