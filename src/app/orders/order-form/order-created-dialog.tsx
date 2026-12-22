"use client";

import { NoticeDialog } from "@/components/dialogs/notice-dialog";
import { formatCurrency } from "@/lib/utils";
import { focusById, PHONE_INPUT_ID } from "./keyboard";

export interface CreatedOrderSummary {
    number: string;
    customerName?: string;
    pickupDate: Date;
    deliveryAddress?: string;
    total: number;
}

interface OrderCreatedDialogProps {
    order: CreatedOrderSummary | null;
    onConfirmAction: () => void;
}

export function OrderCreatedDialog({ order, onConfirmAction }: OrderCreatedDialogProps) {
    return (
        <NoticeDialog
            open={!!order}
            tone="success"
            title="Pedido criado"
            description="Enviado para a fila de impressão."
            confirmLabel="OK, novo pedido"
            onConfirmAction={onConfirmAction}
            onCloseAutoFocusAction={(event) => {
                event.preventDefault();
                focusById(PHONE_INPUT_ID);
            }}
        >
            {order && (
                <div className="space-y-3">
                    <p className="text-4xl font-bold tabular-nums">#{order.number}</p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
                        {order.customerName && (
                            <>
                                <dt className="text-muted-foreground">Cliente</dt>
                                <dd className="truncate font-medium">{order.customerName}</dd>
                            </>
                        )}
                        <dt className="text-muted-foreground">{order.deliveryAddress ? "Entrega" : "Retirada"}</dt>
                        <dd className="font-medium">{order.pickupDate.toLocaleDateString("pt-BR")}</dd>
                        {order.deliveryAddress && (
                            <>
                                <dt className="text-muted-foreground">Endereço</dt>
                                <dd className="truncate font-medium">{order.deliveryAddress}</dd>
                            </>
                        )}
                        <dt className="text-muted-foreground">Total</dt>
                        <dd className="font-semibold tabular-nums">{formatCurrency(order.total)}</dd>
                    </dl>
                </div>
            )}
        </NoticeDialog>
    );
}
