import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Clock, PackageCheck } from "lucide-react";

export function OrderPickupIcon({ isPickedUp }: { isPickedUp: boolean }) {
    const Icon = isPickedUp ? PackageCheck : Clock;
    const label = isPickedUp ? "Entregue ou retirado" : "Pendente";

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span className="inline-flex">
                    <Icon
                        className={cn("h-5 w-5", isPickedUp ? "text-success" : "text-muted-foreground")}
                        aria-hidden
                    />
                    <span className="sr-only">{label}</span>
                </span>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
        </Tooltip>
    );
}
