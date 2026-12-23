import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui";
import type { Order } from "@/domains";
import { cn } from "@/lib/utils";
import { Printer } from "lucide-react";

const LABELS: Record<NonNullable<Order["printStatus"]>, string> = {
    pending: "Aguardando impressão",
    printing: "Imprimindo",
    printed: "Impresso",
    failed: "Erro na impressão",
};

const COLORS: Record<NonNullable<Order["printStatus"]>, string> = {
    pending: "text-warning",
    printing: "text-warning animate-pulse",
    printed: "text-success",
    failed: "text-destructive",
};

export function PrintStatusIcon({ status }: { status: Order["printStatus"] }) {
    if (!status) return null;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span className="inline-flex">
                    <Printer className={cn("h-5 w-5", COLORS[status])} aria-hidden />
                    <span className="sr-only">{LABELS[status]}</span>
                </span>
            </TooltipTrigger>
            <TooltipContent>{LABELS[status]}</TooltipContent>
        </Tooltip>
    );
}
