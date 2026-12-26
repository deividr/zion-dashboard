"use client";

import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Button, Card, CardContent, Skeleton } from "@/components/ui";
import { Order } from "@/domains";
import { useFetchClient } from "@/lib/fetch-client";
import { orderEndpoints } from "@/repository/orderRepository";
import { endOfDay, startOfDay } from "date-fns";
import { Clock } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const VISIBLE_ORDERS = 5;

interface PendingOrders {
    orders: Order[];
    total: number;
}

function pendingOrdersLink() {
    const today = new Date();
    return `/orders?${new URLSearchParams({
        pickupStart: startOfDay(today).toISOString(),
        pickupEnd: endOfDay(today).toISOString(),
        status: "pending",
    })}`;
}

export function PendingOrdersCard() {
    const { fetch } = useFetchClient();
    const [pending, setPending] = useState<PendingOrders | null>(null);
    const [hasError, setError] = useState(false);

    useEffect(() => {
        const today = new Date();
        const query = new URLSearchParams({
            pickupDateStart: startOfDay(today).toISOString(),
            pickupDateEnd: endOfDay(today).toISOString(),
            isPickedUp: "false",
            limit: VISIBLE_ORDERS.toString(),
            page: "1",
        });

        fetch<{ orders: Order[] | null; pagination: { total: number } }>(orderEndpoints.list(query.toString()))
            .then((data) => data && setPending({ orders: data.orders ?? [], total: data.pagination.total }))
            .catch(() => setError(true));
    }, [fetch]);

    return (
        <Card>
            <CardHeaderWithIcon
                icon={Clock}
                title={pending ? `Pendentes de hoje (${pending.total})` : "Pendentes de hoje"}
                action={
                    pending && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={pendingOrdersLink()}>Ver todos</Link>
                        </Button>
                    )
                }
            />
            <CardContent>
                {hasError ? (
                    <p className="text-sm text-muted-foreground">Não foi possível carregar os pedidos de hoje.</p>
                ) : !pending ? (
                    <Skeleton className="h-24" />
                ) : pending.orders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum pedido pendente para hoje.</p>
                ) : (
                    <ul className="divide-y">
                        {pending.orders.map((order) => (
                            <li key={order.id}>
                                <Link
                                    href={`/orders/${order.id}`}
                                    className="flex items-center gap-4 rounded-md px-2 py-2.5 text-sm hover:bg-muted/50"
                                >
                                    <span className="font-semibold tabular-nums">{order.number}</span>
                                    <span className="min-w-0 flex-1 truncate">{order.customer?.name}</span>
                                    {order.orderLocal && (
                                        <span className="text-muted-foreground">{order.orderLocal}</span>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
