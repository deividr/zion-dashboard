"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui";

export function BackToOrdersButton() {
    const router = useRouter();

    const goBack = () => {
        if (window.history.length > 1) {
            router.back();
            return;
        }
        router.push("/orders");
    };

    return (
        <Button variant="ghost" type="button" onClick={goBack}>
            <ArrowLeft />
            Voltar
        </Button>
    );
}
