"use client";

import { Button, Input } from "@/components/ui";
import { DataTable } from "@/components/data-table";
import { FullPagination } from "@/components/full-pagination";
import { Customer } from "@/domains/customer";
import { useFetchClient } from "@/lib/fetch-client";
import { useHeaderStore } from "@/stores/header-store";
import { Plus, Search, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { columns } from "./columns";
import { customerEndpoints } from "@/repository/customerRepository";

export default function Customers() {
    const router = useRouter();
    const params = useSearchParams();
    const [isLoading, setLoading] = useState(true);
    const [page, setPage] = useState(parseInt(params.get("page") || "1"));
    const [totalPage, setTotalPage] = useState(0);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [search, setSearch] = useState(params.get("search") || "");
    const { fetch } = useFetchClient();
    const setTitle = useHeaderStore((state) => state.setTitle);

    useEffect(() => {
        setTitle(["Clientes"]);
    }, [setTitle]);

    useEffect(() => {
        setLoading(true);
        const fetchCustomers = async () => {
            try {
                const data = await fetch<{
                    customers: Customer[];
                    pagination: { total: number };
                }>(customerEndpoints.list(page, search));
                setCustomers(data?.customers || []);
                setTotalPage(data?.pagination.total || 0);
            } catch (error) {
                console.error("Erro ao carregar clientes:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCustomers();
    }, [page, search, fetch]);

    const handleChangePage = (newPage: number) => setPage(newPage);

    const buildLink = (newPage: number, newSearch: string) => {
        const query = new URLSearchParams();
        query.set("page", newPage.toString());

        if (newSearch?.length) {
            query.set("search", newSearch);
        }

        router.replace(`?${query.toString()}`);
    };

    const handleClearSearch = () => {
        setPage(1);
        setSearch("");
        buildLink(1, "");
    };

    return (
        <div className="flex flex-col gap-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:gap-10">
                <div className="relative grow">
                    <Input
                        placeholder="Pesquisar por cliente..."
                        icon={Search}
                        value={search}
                        onChange={(e) => {
                            setPage(1);
                            setSearch(e.target.value);
                            buildLink(1, e.target.value);
                        }}
                        className={search ? "pr-10" : ""}
                    />
                    {search && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 hover:bg-muted"
                            onClick={handleClearSearch}
                        >
                            <X className="h-4 w-4 text-muted-foreground" />
                        </Button>
                    )}
                </div>
                <Button onClick={() => router.push("customers/new")}>
                    <Plus /> Novo Cliente
                </Button>
            </div>
            <DataTable columns={columns} data={customers} isLoading={isLoading} />
            <FullPagination page={page} pageSize={10} totalCount={totalPage} onChangePageAction={handleChangePage} />
        </div>
    );
}
