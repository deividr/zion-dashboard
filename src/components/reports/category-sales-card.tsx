"use client";

import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Card, CardContent } from "@/components/ui";
import { CategorySales } from "@/domains";
import { formatCompactCurrency } from "@/lib/report-period";
import { formatCurrency } from "@/lib/utils";
import { barX, defineChart } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Layers } from "lucide-react";
import { useMemo } from "react";
import { ReportEmptyState } from "./report-empty-state";

const BAR_ROW_HEIGHT = 32;

export function CategorySalesCard({ categories, totalSales }: { categories: CategorySales[]; totalSales: number }) {
    const definition = useMemo(
        () =>
            defineChart({
                marks: [
                    barX(categories, { x: "sales", y: "name", key: "name", radius: [0, 4, 4, 0], maxThickness: 24 }),
                ],
                scales: {
                    x: {
                        scale: scaleLinear,
                        nice: true,
                        grid: true,
                        axis: { ticks: { format: (value) => formatCompactCurrency(value) } },
                    },
                    y: { scale: () => scaleBand().padding(0.25) },
                },
                tooltip: {
                    use: tooltip,
                    content: (points) => {
                        const category = points[0]?.datum;
                        if (!category) return { rows: [] };
                        const rows = [{ label: "Vendas", value: formatCurrency(category.sales) }];
                        if (totalSales > 0) {
                            rows.push({
                                label: "% do total",
                                value: (category.sales / totalSales).toLocaleString("pt-BR", {
                                    style: "percent",
                                    maximumFractionDigits: 1,
                                }),
                            });
                        }
                        return { title: category.name, rows };
                    },
                },
            }),
        [categories, totalSales]
    );

    return (
        <Card>
            <CardHeaderWithIcon icon={Layers} title="Vendas por categoria" />
            <CardContent>
                {categories.length === 0 ? (
                    <ReportEmptyState />
                ) : (
                    <Chart
                        className="report-chart"
                        definition={definition}
                        height={categories.length * BAR_ROW_HEIGHT + 48}
                        ariaLabel="Vendas de produtos por categoria"
                    />
                )}
            </CardContent>
        </Card>
    );
}
