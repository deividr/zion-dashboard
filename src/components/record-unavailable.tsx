"use client";

import { Button } from "@/components/ui";
import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function RecordUnavailable({ message }: { message: string }) {
    const router = useRouter();

    return (
        <div className="flex h-64 flex-col items-center justify-center gap-4">
            <p className="text-muted-foreground">{message}</p>
            <Button variant="ghost" type="button" onClick={() => router.back()}>
                <ArrowLeft />
                Voltar
            </Button>
        </div>
    );
}
