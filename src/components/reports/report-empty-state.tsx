import { ChartNoAxesColumn } from "lucide-react";

export function ReportEmptyState({ message = "Nenhuma venda no período." }: { message?: string }) {
    return (
        <div className="flex h-40 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <ChartNoAxesColumn className="h-6 w-6" />
            {message}
        </div>
    );
}
