"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { type PrintQueueState, usePrintQueueStore } from "@/stores/print-queue-store";
import { CircleAlert, CircleCheck, Loader2, MonitorDot } from "lucide-react";

export const PRINT_QUEUE_CARD_ID = "fila-de-impressao";

export function PrintQueueCard() {
    const state = usePrintQueueStore((store) => store.state);
    const log = usePrintQueueStore((store) => store.log);

    return (
        <Card id={PRINT_QUEUE_CARD_ID} className="scroll-mt-20">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <MonitorDot className="h-5 w-5" />
                    Fila de impressão
                </CardTitle>
                <CardDescription>
                    Situação da fila neste computador e os últimos cupons impressos desde que o dashboard abriu.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <QueueStatus state={state} />

                <div className="space-y-2">
                    <p className="text-sm font-medium">Últimas impressões</p>
                    {log.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                            Nenhum cupom impresso desde que o dashboard abriu.
                        </p>
                    ) : (
                        <ul className="space-y-2 text-sm">
                            {log.map((entry, index) => (
                                <li key={index} className="flex items-start gap-2">
                                    {entry.success ? (
                                        <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
                                    ) : (
                                        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                                    )}
                                    <span>
                                        <span className="font-medium">Pedido {entry.orderNumber}</span>{" "}
                                        <span className="text-muted-foreground">
                                            {entry.at.toLocaleTimeString("pt-BR")}
                                        </span>
                                        {entry.error && <span className="block text-destructive">{entry.error}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

function QueueStatus({ state }: { state: PrintQueueState }) {
    switch (state) {
        case "disabled":
            return (
                <p className="text-sm text-muted-foreground">
                    Este computador não imprime a fila. Para ligar, marque &quot;Imprimir a fila de pedidos neste
                    computador&quot; acima.
                </p>
            );
        case "starting":
            return (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Iniciando...
                </p>
            );
        case "active":
            return (
                <p className="flex items-center gap-2 font-medium text-green-600">
                    <span className="h-3 w-3 animate-pulse rounded-full bg-green-600" />
                    Imprimindo a fila, aguardando pedidos
                </p>
            );
        case "offline":
            return (
                <p className="flex items-center gap-2 font-medium text-destructive">
                    <CircleAlert className="h-4 w-4" />
                    Sem conexão com o servidor. Tentando novamente...
                </p>
            );
        case "signed-out":
            return (
                <p className="flex items-center gap-2 font-medium text-destructive">
                    <CircleAlert className="h-4 w-4" />
                    Sessão expirada. Entre novamente para voltar a imprimir.
                </p>
            );
        case "other-tab":
            return <p className="text-sm text-muted-foreground">Outra aba deste navegador está imprimindo a fila.</p>;
        case "unsupported":
            return (
                <p className="text-sm text-destructive">
                    Este navegador não consegue imprimir. Use Chrome ou Edge no computador ligado à impressora.
                </p>
            );
        case "no-printer":
            return (
                <p className="text-sm text-destructive">
                    Nenhuma impressora autorizada neste navegador. Use &quot;Autorizar impressora&quot; acima.
                </p>
            );
    }
}
