"use client";

import { useEffect } from "react";
import { useHeaderStore } from "@/stores/header-store";
import { OrderForm } from "../order-form";
import { BackToOrdersButton } from "../back-to-orders-button";

export default function NewOrder() {
    const setTitle = useHeaderStore((state) => state.setTitle);

    useEffect(() => {
        setTitle(["Pedidos", "Novo Pedido"]);
    }, [setTitle]);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center">
                <BackToOrdersButton />
            </div>
            <OrderForm />
        </div>
    );
}
