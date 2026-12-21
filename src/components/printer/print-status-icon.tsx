import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui";
import type { Order } from "@/domains";
import { cn } from "@/lib/utils";
import { Printer } from "lucide-react";
import { PRINT_STATUS_LABELS } from "./print-status-badge";

const COLORS: Record<NonNullable<Order["printStatus"]>, string> = {
    pending: "text-amber-500",
    printing: "text-amber-500 animate-pulse",
    printed: "text-green-600",
    failed: "text-destructive",
};

export function PrintStatusIcon({ status }: { status: Order["printStatus"] }) {
    if (!status) return null;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span className="inline-flex">
                    <Printer className={cn("h-5 w-5", COLORS[status])} aria-hidden />
                    <span className="sr-only">{PRINT_STATUS_LABELS[status]}</span>
                </span>
            </TooltipTrigger>
            <TooltipContent>{PRINT_STATUS_LABELS[status]}</TooltipContent>
        </Tooltip>
    );
}
