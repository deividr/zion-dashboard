"use client";

import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Card, CardContent, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui";
import { ProductSales } from "@/domains";
import { formatCompactCurrency, formatReportQuantity } from "@/lib/report-period";
import { formatCurrency } from "@/lib/utils";
import { barX, defineChart } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { Package } from "lucide-react";
import { useMemo } from "react";
import { ReportEmptyState } from "./report-empty-state";

const TOP_PRODUCTS = 10;
const BAR_ROW_HEIGHT = 32;

interface ProductBar extends ProductSales {
    key: string;
    label: string;
}

function toProductBars(products: ProductSales[]): ProductBar[] {
    const nameCount = new Map<string, number>();
    products.forEach((p) => nameCount.set(p.name, (nameCount.get(p.name) ?? 0) + 1));

    return products.map((p) => ({
        ...p,
        key: `${p.productId}-${p.unityType}`,
        label: (nameCount.get(p.name) ?? 0) > 1 ? `${p.name} (${p.unityType})` : p.name,
    }));
}

export function ProductsSoldCard({ products, totalSales }: { products: ProductSales[]; totalSales: number }) {
    const bars = useMemo(() => toProductBars(products), [products]);
    const topBars = useMemo(() => bars.slice(0, TOP_PRODUCTS), [bars]);

    const definition = useMemo(
        () =>
            defineChart({
                marks: [
                    barX(topBars, {
                        x: "sales",
                        y: "label",
                        key: "key",
                        radius: [0, 4, 4, 0],
                        maxThickness: 24,
                    }),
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
                        const product = points[0]?.datum;
                        if (!product) return { rows: [] };
                        return {
                            title: product.label,
                            rows: [
                                { label: "Vendas", value: formatCurrency(product.sales) },
                                {
                                    label: "Quantidade",
                                    value: formatReportQuantity(product.unityType, product.quantity),
                                },
                                { label: "Pedidos", value: product.orders.toLocaleString("pt-BR") },
                            ],
                        };
                    },
                },
            }),
        [topBars]
    );

    return (
        <Card>
            <CardHeaderWithIcon icon={Package} title="Produtos vendidos" />
            <CardContent>
                {bars.length === 0 ? (
                    <ReportEmptyState />
                ) : (
                    <div className="grid gap-6 xl:grid-cols-2">
                        <div className="flex flex-col gap-2">
                            <p className="text-sm text-muted-foreground">
                                {bars.length > TOP_PRODUCTS
                                    ? `Top ${TOP_PRODUCTS} por valor vendido`
                                    : "Por valor vendido"}
                            </p>
                            <Chart
                                className="report-chart"
                                definition={definition}
                                height={topBars.length * BAR_ROW_HEIGHT + 48}
                                ariaLabel="Produtos mais vendidos por valor"
                            />
                        </div>
                        <div className="max-h-[420px] overflow-auto rounded-md border">
                            <Table>
                                <TableHeader className="sticky top-0 bg-card">
                                    <TableRow>
                                        <TableHead>Produto</TableHead>
                                        <TableHead className="text-right">Quantidade</TableHead>
                                        <TableHead className="text-right">Pedidos</TableHead>
                                        <TableHead className="text-right">Vendas</TableHead>
                                        <TableHead className="text-right">% do total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {bars.map((product) => (
                                        <TableRow key={product.key}>
                                            <TableCell>
                                                <div className="font-medium">{product.label}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {product.categoryName}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatReportQuantity(product.unityType, product.quantity)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {product.orders.toLocaleString("pt-BR")}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {formatCurrency(product.sales)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums text-muted-foreground">
                                                {totalSales > 0
                                                    ? (product.sales / totalSales).toLocaleString("pt-BR", {
                                                          style: "percent",
                                                          maximumFractionDigits: 1,
                                                      })
                                                    : "—"}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
