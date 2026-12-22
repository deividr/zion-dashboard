import { Card, CardContent } from "@/components/ui";
import { SalesSummary } from "@/domains";
import { formatCurrency } from "@/lib/utils";
import { LucideIcon, Minus, Receipt, ShoppingBag, TrendingDown, TrendingUp, Truck, Wallet } from "lucide-react";

const percent = (value: number) => value.toLocaleString("pt-BR", { style: "percent", maximumFractionDigits: 0 });

function averageTicket(summary: SalesSummary) {
    return summary.orders > 0 ? Math.round(summary.productSales / summary.orders) : 0;
}

function Comparison({ current, previous }: { current: number; previous: number }) {
    if (previous === 0) {
        return <span className="text-xs text-muted-foreground">Sem dados no período anterior</span>;
    }

    const change = (current - previous) / previous;
    const Icon = change > 0.005 ? TrendingUp : change < -0.005 ? TrendingDown : Minus;

    return (
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Icon className="h-3.5 w-3.5" />
            {change > 0 ? "+" : ""}
            {percent(change)} vs. período anterior
        </span>
    );
}

function SummaryCard({
    icon: Icon,
    label,
    value,
    footer,
}: {
    icon: LucideIcon;
    label: string;
    value: string;
    footer: React.ReactNode;
}) {
    return (
        <Card>
            <CardContent className="flex flex-col gap-1 p-5">
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    {label}
                    <Icon className="h-4 w-4" />
                </div>
                <div className="text-2xl font-semibold tabular-nums">{value}</div>
                {footer}
            </CardContent>
        </Card>
    );
}

export function SummaryCards({ summary, previous }: { summary: SalesSummary; previous: SalesSummary }) {
    const deliveryShare = summary.orders > 0 ? summary.deliveries / summary.orders : 0;

    return (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
                icon={Wallet}
                label="Vendas de produtos"
                value={formatCurrency(summary.productSales)}
                footer={<Comparison current={summary.productSales} previous={previous.productSales} />}
            />
            <SummaryCard
                icon={ShoppingBag}
                label="Pedidos"
                value={summary.orders.toLocaleString("pt-BR")}
                footer={<Comparison current={summary.orders} previous={previous.orders} />}
            />
            <SummaryCard
                icon={Receipt}
                label="Ticket médio"
                value={formatCurrency(averageTicket(summary))}
                footer={<Comparison current={averageTicket(summary)} previous={averageTicket(previous)} />}
            />
            <SummaryCard
                icon={Truck}
                label="Entregas"
                value={summary.orders > 0 ? percent(deliveryShare) : "—"}
                footer={
                    <>
                        <span className="text-xs text-muted-foreground">
                            {summary.deliveries.toLocaleString("pt-BR")} entregas ·{" "}
                            {summary.pickups.toLocaleString("pt-BR")} retiradas
                        </span>
                        <Comparison current={summary.deliveries} previous={previous.deliveries} />
                    </>
                }
            />
        </div>
    );
}
