"use client";

import { Button, Input } from "@/components/ui";
import { cn } from "@/lib/utils";
import { Minus, Plus } from "lucide-react";
import { ComponentProps } from "react";
import { formatQuantity, parseQuantity, stepQuantity } from "./order-items";

interface QuantityStepperProps extends Omit<ComponentProps<typeof Input>, "value" | "onChange"> {
    value: string;
    unityType: string;
    onValueChangeAction: (value: string) => void;
}

export function QuantityStepper({
    value,
    unityType,
    onValueChangeAction,
    disabled,
    className,
    ...inputProps
}: QuantityStepperProps) {
    const step = (direction: 1 | -1) =>
        onValueChangeAction(formatQuantity(stepQuantity(parseQuantity(value), direction, unityType)));

    return (
        <div className={cn("flex items-center gap-1", className)}>
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0 touch:h-11 touch:w-11"
                aria-label="Diminuir quantidade"
                disabled={disabled}
                onClick={() => step(-1)}
            >
                <Minus />
            </Button>
            <div className="w-16 compact:w-auto compact:flex-1">
                <Input
                    {...inputProps}
                    inputMode="decimal"
                    autoComplete="off"
                    value={value}
                    disabled={disabled}
                    onChange={(e) => onValueChangeAction(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    className="px-1 text-center tabular-nums aria-[invalid=true]:border-destructive touch:h-11 touch:md:text-base"
                />
            </div>
            <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0 touch:h-11 touch:w-11"
                aria-label="Aumentar quantidade"
                disabled={disabled}
                onClick={() => step(1)}
            >
                <Plus />
            </Button>
        </div>
    );
}
