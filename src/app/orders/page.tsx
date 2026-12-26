"use client";

import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui";
import Calendar23 from "@/components/calendar-23";
import { Combobox } from "@/components/combobox";
import { DataTable } from "@/components/data-table";
import { FullPagination } from "@/components/full-pagination";
import { Product } from "@/domains";
import { Order } from "@/domains/order";
import { useFetchClient } from "@/lib/fetch-client";
import { useHeaderStore } from "@/stores/header-store";
import { addDays, endOfDay, startOfDay } from "date-fns";
import { Plus, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { columns } from "./columns";
import { orderEndpoints } from "@/repository/orderRepository";
import { productEndpoints } from "@/repository/productRepository";
import { DateRange } from "react-day-picker";

const STATUS_OPTIONS = [
    { value: "all", label: "Todas as situações" },
    { value: "pending", label: "Pendentes" },
    { value: "done", label: "Entregues ou retirados" },
];

export default function Orders() {
    const router = useRouter();
    const params = useSearchParams();
    const pickupStartParam = params.get("pickupStart");
    const pickupEndParam = params.get("pickupEnd");
    const [isLoading, setLoading] = useState(true);
    const [page, setPage] = useState(parseInt(params.get("page") || "1"));
    const [search, setSearch] = useState(params.get("search") || "");
    const [productId, setProductId] = useState(params.get("productId") || "");
    const [status, setStatus] = useState(params.get("status") || "all");
    const [products, setProducts] = useState<Product[]>([]);
    const [pickupStart, setPickupStart] = useState<Date | undefined>(
        pickupStartParam ? new Date(pickupStartParam) : undefined
    );
    const [pickupEnd, setPickupEnd] = useState<Date | undefined>(pickupEndParam ? new Date(pickupEndParam) : undefined);
    const [totalPage, setTotalPage] = useState(0);
    const [orders, setOrders] = useState<Order[]>([]);
    const { fetch } = useFetchClient();
    const setTitle = useHeaderStore((state) => state.setTitle);

    const buildLink = useCallback(
        (newPage: number, newSearch: string) => {
            const query = new URLSearchParams();
            query.set("page", newPage.toString());

            if (pickupStart) {
                query.set("pickupStart", pickupStart.toISOString());
            }

            if (pickupEnd) {
                query.set("pickupEnd", pickupEnd.toISOString());
            }

            if (newSearch?.length) {
                query.set("search", newSearch);
            }

            if (productId) {
                query.set("productId", productId);
            }

            if (status !== "all") {
                query.set("status", status);
            }

            router.replace(`?${query.toString()}`);
        },
        [pickupStart, pickupEnd, productId, status, router]
    );

    useEffect(() => {
        setTitle(["Pedidos"]);
    }, [setTitle]);

    useEffect(() => {
        const fetchProducts = async () => {
            const data = await fetch<{ products: Product[] }>(productEndpoints.listAll());
            setProducts(data?.products || []);
        };

        fetchProducts().catch((error) => console.error("Erro ao carregar produtos:", error));
    }, [fetch]);

    const productOptions = useMemo(
        () => [
            { value: "", label: "Todos os produtos" },
            ...products
                .map((product) => ({ value: product.id as string, label: product.name }))
                .sort((a, b) => a.label.localeCompare(b.label, "pt-BR")),
        ],
        [products]
    );

    useEffect(() => {
        if (!pickupStartParam) {
            setPickupStart(new Date());
        }
        if (!pickupEndParam) {
            setPickupEnd(addDays(new Date(), 10));
        }
    }, [pickupStartParam, pickupEndParam]);

    useEffect(() => {
        if (!pickupStart || !pickupEnd) {
            return;
        }
        setLoading(true);
        const fetchOrders = async () => {
            try {
                const data = await fetch<{
                    orders: Order[];
                    pagination: { total: number };
                }>(
                    orderEndpoints.list(
                        new URLSearchParams({
                            pickupDateStart: startOfDay(pickupStart).toISOString(),
                            pickupDateEnd: endOfDay(pickupEnd).toISOString(),
                            limit: "10",
                            page: page.toString(),
                            search,
                            ...(productId && { productId }),
                            ...(status !== "all" && { isPickedUp: String(status === "done") }),
                        }).toString()
                    )
                );
                setOrders(data?.orders || []);
                setTotalPage(data?.pagination.total || 0);
                buildLink(page, search);
            } catch (error) {
                console.error("Erro ao carregar pedidos:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [page, search, productId, status, pickupStart, pickupEnd, fetch, buildLink]);

    const handleChangePage = (newPage: number) => setPage(newPage);
    const handleChangePickup = (range?: DateRange) => {
        const from = range?.from ?? new Date();
        setPage(1);
        setPickupStart(from);
        setPickupEnd(range?.to ?? from);
    };

    return (
        <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap xl:flex-nowrap">
                <Button onClick={() => router.push("orders/new")} className="lg:order-4">
                    <Plus /> Novo Pedido
                </Button>
                <div className="grow lg:order-1 lg:basis-full xl:basis-0">
                    <Input
                        placeholder="Pesquisar por número, cliente ou telefone..."
                        icon={Search}
                        value={search}
                        onChange={(e) => {
                            setPage(1);
                            setSearch(e.target.value);
                        }}
                    />
                </div>
                <div className="lg:order-2 lg:w-64">
                    <Combobox
                        options={productOptions}
                        value={productId}
                        onValueChange={(value) => {
                            setPage(1);
                            setProductId(value);
                        }}
                        searchPlaceholder="Buscar produto..."
                        emptyText="Nenhum produto encontrado."
                        className="font-normal"
                    />
                </div>
                <div className="lg:order-2 lg:w-52">
                    <Select
                        value={status}
                        onValueChange={(value) => {
                            setPage(1);
                            setStatus(value);
                        }}
                    >
                        <SelectTrigger aria-label="Situação do pedido">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {STATUS_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div className="lg:order-3">
                    <Calendar23 range={{ from: pickupStart, to: pickupEnd }} onSelect={handleChangePickup} />
                </div>
            </div>
            <DataTable columns={columns} data={orders} isLoading={isLoading} />
            <FullPagination page={page} pageSize={10} totalCount={totalPage} onChangePageAction={handleChangePage} />
        </div>
    );
}
