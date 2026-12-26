"use client";

import { Button } from "@/components/ui";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error("Erro ao exibir a página:", error);
    }, [error]);

    return (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
            <AlertTriangle className="h-10 w-10 text-warning" />
            <div>
                <h2 className="text-lg font-semibold">Algo deu errado nesta tela</h2>
                <p className="text-sm text-muted-foreground">Tente novamente. Se continuar, recarregue a página.</p>
            </div>
            <Button type="button" onClick={reset}>
                <RotateCcw />
                Tentar novamente
            </Button>
        </div>
    );
}
