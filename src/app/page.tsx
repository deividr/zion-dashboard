"use client";

import { CategorySalesCard } from "@/components/reports/category-sales-card";
import { DailySalesCard } from "@/components/reports/daily-sales-card";
import { PendingOrdersCard } from "@/components/reports/pending-orders-card";
import { ProductsSoldCard } from "@/components/reports/products-sold-card";
import { ReportPeriodFilter } from "@/components/reports/report-period-filter";
import { SummaryCards } from "@/components/reports/summary-cards";
import { TopCustomersCard } from "@/components/reports/top-customers-card";
import { Skeleton } from "@/components/ui";
import { SalesReport } from "@/domains";
import { useFetchClient } from "@/lib/fetch-client";
import { presetPeriod, ReportPeriod, toReportDate } from "@/lib/report-period";
import { reportEndpoints } from "@/repository/reportRepository";
import { useHeaderStore } from "@/stores/header-store";
import { useEffect, useState } from "react";

export default function Home() {
    const setTitle = useHeaderStore((state) => state.setTitle);
    const { fetch } = useFetchClient();
    const [period, setPeriod] = useState<ReportPeriod>(() => presetPeriod("this-week"));
    const [report, setReport] = useState<SalesReport | null>(null);
    const [isLoading, setLoading] = useState(true);
    const [hasError, setError] = useState(false);

    useEffect(() => {
        setTitle(["Início"]);
    }, [setTitle]);

    useEffect(() => {
        let isCurrent = true;
        setLoading(true);
        setError(false);

        fetch<SalesReport>(reportEndpoints.sales(toReportDate(period.from), toReportDate(period.to)))
            .then((data) => {
                if (isCurrent && data) setReport(data);
            })
            .catch(() => {
                if (isCurrent) setError(true);
            })
            .finally(() => {
                if (isCurrent) setLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [period, fetch]);

    return (
        <div className="flex flex-col gap-6">
            <PendingOrdersCard />
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold">Visão geral</h1>
                    <p className="text-sm text-muted-foreground">
                        Pedidos pela data de retirada ou entrega. Valores somam só os produtos, sem taxa de entrega.
                    </p>
                </div>
                <ReportPeriodFilter period={period} onChangeAction={setPeriod} />
            </div>

            {hasError && !isLoading ? (
                <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                    Não foi possível carregar os relatórios do período.
                </p>
            ) : isLoading || !report ? (
                <ReportSkeleton />
            ) : (
                <>
                    <SummaryCards summary={report.summary} previous={report.previousSummary} />
                    <ProductsSoldCard products={report.products} totalSales={report.summary.productSales} />
                    <div className="grid gap-6 xl:grid-cols-3">
                        <div className="xl:col-span-2">
                            <DailySalesCard days={report.days} />
                        </div>
                        <CategorySalesCard categories={report.categories} totalSales={report.summary.productSales} />
                    </div>
                    <TopCustomersCard customers={report.customers ?? []} />
                </>
            )}
        </div>
    );
}

function ReportSkeleton() {
    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="h-[108px] rounded-xl" />
                ))}
            </div>
            <Skeleton className="h-[480px] rounded-xl" />
            <div className="grid gap-6 xl:grid-cols-3">
                <Skeleton className="h-[360px] rounded-xl xl:col-span-2" />
                <Skeleton className="h-[360px] rounded-xl" />
            </div>
        </>
    );
}
