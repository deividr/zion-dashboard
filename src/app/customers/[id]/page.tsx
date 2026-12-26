"use client";

import { FormSkeleton } from "@/components/form-skeleton";
import { RecordUnavailable } from "@/components/record-unavailable";
import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Card, CardContent } from "@/components/ui";
import { Address, Customer } from "@/domains";
import { useFetchClient } from "@/lib/fetch-client";
import { useHeaderStore } from "@/stores/header-store";
import { MapPin } from "lucide-react";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AddressSection } from "./address-section";
import { CustomerForm } from "./customer-form";
import { customerEndpoints } from "@/repository/customerRepository";

const emptyCustomer: Customer = { id: "", name: "", email: "", phone: "", phone2: "" };

export default function CustomerEdit() {
    const { fetch } = useFetchClient();
    const { id } = useParams<{ id: string }>();
    const searchParams = useSearchParams();
    const phoneFromQuery = searchParams.get("phone") || "";
    const returnToOrder = searchParams.get("returnToOrder") === "true";
    const [customer, setCustomer] = useState<Customer | null>(id === "new" ? emptyCustomer : null);
    const [hasLoadError, setHasLoadError] = useState(false);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const setTitle = useHeaderStore((state) => state.setTitle);

    useEffect(() => {
        setTitle(["Clientes", customer?.name || (id === "new" ? "Novo Cliente" : "Cliente")]);
    }, [setTitle, customer, id]);

    useEffect(() => {
        const fetchCustomer = async () => {
            const result = await fetch<{
                customer: Customer;
                addresses: Address[];
            }>(customerEndpoints.get(id));
            setCustomer(result?.customer ?? null);
            setAddresses(result?.addresses ?? []);
        };

        if (id && id !== "new" && id !== "") {
            fetchCustomer().catch(() => setHasLoadError(true));
        }
    }, [id, fetch]);

    if (hasLoadError) return <RecordUnavailable message="Não foi possível carregar este cliente." />;
    if (!customer) return <FormSkeleton />;

    return (
        <CustomerForm customer={customer} returnToOrder={returnToOrder} phoneFromQuery={phoneFromQuery}>
            <Card>
                <CardHeaderWithIcon icon={MapPin} title="Endereços do Cliente" />
                <CardContent>
                    <AddressSection initialAddresses={addresses} customer={customer} />
                </CardContent>
            </Card>
        </CustomerForm>
    );
}
