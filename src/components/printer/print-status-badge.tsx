import { Badge } from "@/components/ui";
import type { Order } from "@/domains";
import { cn } from "@/lib/utils";

export const PRINT_STATUS_LABELS: Record<NonNullable<Order["printStatus"]>, string> = {
    pending: "Aguardando impressão",
    printing: "Imprimindo",
    printed: "Impresso",
    failed: "Erro na impressão",
};

export function PrintStatusBadge({ status }: { status: Order["printStatus"] }) {
    if (!status) return null;

    return (
        <Badge
            variant={status === "failed" ? "destructive" : status === "printed" ? "secondary" : "outline"}
            className={cn("whitespace-nowrap", (status === "pending" || status === "printing") && "animate-pulse")}
        >
            {PRINT_STATUS_LABELS[status]}
        </Badge>
    );
}
