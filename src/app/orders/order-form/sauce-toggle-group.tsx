"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { OrderSubproduct } from "@/domains";

interface SauceToggleGroupProps {
    id?: string;
    sauces: OrderSubproduct[];
    value: string[];
    onValueChangeAction: (value: string[]) => void;
    showShortcuts?: boolean;
}

export function SauceToggleGroup({ id, sauces, value, onValueChangeAction, showShortcuts }: SauceToggleGroupProps) {
    return (
        <ToggleGroup
            id={id}
            type="multiple"
            variant="outline"
            size="sm"
            aria-label="Molhos"
            className="flex-wrap justify-start"
            value={value}
            onValueChange={onValueChangeAction}
        >
            {sauces.map((sauce, index) => (
                <ToggleGroupItem key={sauce.productId} value={sauce.productId} className="px-2 text-xs touch:h-11">
                    {showShortcuts && index < 9 && (
                        <kbd className="rounded border bg-muted px-1.5 font-mono text-xs touch:hidden">{index + 1}</kbd>
                    )}
                    {sauce.name}
                </ToggleGroupItem>
            ))}
        </ToggleGroup>
    );
}
