"use client";

import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Card, CardContent } from "@/components/ui";
import { DailySales } from "@/domains";
import { formatCompactCurrency, parseReportDate } from "@/lib/report-period";
import { formatCurrency } from "@/lib/utils";
import { barY, defineChart } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays } from "lucide-react";
import { useMemo } from "react";
import { ReportEmptyState } from "./report-empty-state";

const MAX_DAILY_LABEL_DAYS = 14;

export function DailySalesCard({ days }: { days: DailySales[] }) {
    const hasSales = days.some((day) => day.orders > 0);
    const labels = useMemo(() => {
        const step = Math.ceil(days.length / MAX_DAILY_LABEL_DAYS);
        const pattern = days.length <= 7 ? "EEEEEE dd/MM" : "dd/MM";
        return new Map(
            days.map((day, index) => [
                day.date,
                index % step === 0 ? format(parseReportDate(day.date), pattern, { locale: ptBR }) : "",
            ])
        );
    }, [days]);

    const definition = useMemo(
        () =>
            defineChart({
                marks: [barY(days, { x: "date", y: "productSales", radius: [4, 4, 0, 0], maxThickness: 40 })],
                scales: {
                    x: {
                        scale: () => scaleBand().padding(0.2),
                        axis: {
                            ticks: { format: (value) => labels.get(String(value)) ?? "" },
                        },
                    },
                    y: {
                        scale: scaleLinear,
                        nice: true,
                        grid: true,
                        axis: { ticks: { format: (value) => formatCompactCurrency(value) } },
                    },
                },
                tooltip: {
                    use: tooltip,
                    content: (points) => {
                        const day = points[0]?.datum;
                        if (!day) return { rows: [] };
                        return {
                            title: format(parseReportDate(day.date), "EEEE, dd/MM", { locale: ptBR }),
                            rows: [
                                { label: "Vendas", value: formatCurrency(day.productSales) },
                                { label: "Pedidos", value: day.orders.toLocaleString("pt-BR") },
                            ],
                        };
                    },
                },
            }),
        [days, labels]
    );

    return (
        <Card>
            <CardHeaderWithIcon icon={CalendarDays} title="Vendas por dia" />
            <CardContent>
                {hasSales ? (
                    <Chart
                        className="report-chart"
                        definition={definition}
                        height={280}
                        ariaLabel="Vendas de produtos por dia de retirada"
                    />
                ) : (
                    <ReportEmptyState />
                )}
            </CardContent>
        </Card>
    );
}
