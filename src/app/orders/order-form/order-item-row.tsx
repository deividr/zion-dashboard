"use client";

import { Button, Input } from "@/components/ui";
import { OrderSubproduct } from "@/domains";
import { cn, formatCurrency } from "@/lib/utils";
import { ChevronDown, Trash2 } from "lucide-react";
import { KeyboardEvent, useState } from "react";
import { focusById, PRODUCT_SEARCH_ID } from "./keyboard";
import {
    formatQuantity,
    itemTotal,
    OrderItem,
    parsePrice,
    parseQuantity,
    quantityError,
    unitLabel,
    unitPriceLabel,
} from "./order-items";
import { QuantityStepper } from "./quantity-stepper";
import { SauceToggleGroup } from "./sauce-toggle-group";

interface OrderItemRowProps {
    item: OrderItem;
    sauceNames: string[];
    sauces: OrderSubproduct[];
    isReadOnly: boolean;
    isHighlighted: boolean;
    onChangeAction: (change: Partial<Pick<OrderItem, "quantity" | "price" | "subProducts">>) => void;
    onRemoveAction: () => void;
}

export function OrderItemRow({
    item,
    sauceNames,
    sauces,
    isReadOnly,
    isHighlighted,
    onChangeAction,
    onRemoveAction,
}: OrderItemRowProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [quantityDraft, setQuantityDraft] = useState<string | null>(null);
    const [priceDraft, setPriceDraft] = useState<number | null>(null);

    const quantityText = quantityDraft ?? formatQuantity(item.quantity);
    const hasSauces = sauces.length > 0;
    const quantityLabel = `${formatQuantity(item.quantity)} ${unitLabel(item.unityType)}`;
    const saucesLabel = sauceNames.join(", ");

    const changeQuantity = (text: string) => {
        setQuantityDraft(text);
        const quantity = parseQuantity(text);
        if (!quantityError(quantity, item.unityType)) onChangeAction({ quantity });
    };

    const changePrice = (text: string) => {
        const price = parsePrice(text);
        setPriceDraft(price);
        if (price > 0) onChangeAction({ price });
    };

    const returnToSearch = (event: KeyboardEvent) => {
        if (event.key !== "Enter") return;
        event.preventDefault();
        if (!event.ctrlKey && !event.metaKey) focusById(PRODUCT_SEARCH_ID);
    };

    return (
        <li className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 py-2", isHighlighted && "bg-accent/50")}>
            <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium" title={item.name}>
                    {item.name}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                    <span className={isReadOnly ? undefined : "hidden compact:inline"}>{quantityLabel} · </span>
                    {unitPriceLabel(item.price, item.unityType)}
                </p>
                {saucesLabel && (
                    <p className={cn("truncate text-xs text-muted-foreground", !isReadOnly && "hidden compact:block")}>
                        + {saucesLabel}
                    </p>
                )}
            </div>

            {!isReadOnly && hasSauces && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="max-w-32 px-2 touch:h-11 compact:hidden"
                    aria-expanded={isOpen}
                    aria-label={`Molhos de ${item.name}`}
                    onClick={() => setIsOpen(!isOpen)}
                >
                    <span className="truncate">{saucesLabel || "Sem molho"}</span>
                    <ChevronDown className={cn("transition-transform", isOpen && "rotate-180")} />
                </Button>
            )}

            {!isReadOnly && (
                <div
                    className={cn(
                        "flex items-center gap-2 compact:order-last compact:basis-[calc(100%-4rem)]",
                        !isOpen && "compact:hidden"
                    )}
                >
                    {item.isVariablePrice && (
                        <div className="w-24 shrink-0">
                            <Input
                                inputMode="numeric"
                                autoComplete="off"
                                aria-label={`Preço de ${item.name}`}
                                aria-invalid={priceDraft === 0}
                                className="px-2 text-right tabular-nums aria-[invalid=true]:border-destructive touch:h-11 touch:md:text-base"
                                value={formatCurrency(priceDraft ?? item.price)}
                                onChange={(e) => changePrice(e.target.value)}
                                onFocus={(e) => e.target.select()}
                                onBlur={() => setPriceDraft(null)}
                                onKeyDown={returnToSearch}
                            />
                        </div>
                    )}
                    <QuantityStepper
                        className="compact:flex-1"
                        aria-label={`Quantidade de ${item.name}`}
                        aria-invalid={!!quantityError(parseQuantity(quantityText), item.unityType)}
                        value={quantityText}
                        unityType={item.unityType}
                        onValueChangeAction={changeQuantity}
                        onBlur={() => setQuantityDraft(null)}
                        onKeyDown={returnToSearch}
                    />
                </div>
            )}

            <span className="w-24 text-right text-sm font-semibold tabular-nums">
                {formatCurrency(itemTotal(item))}
            </span>

            {!isReadOnly && (
                <>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="hidden touch:h-11 touch:w-11 compact:inline-flex"
                        aria-expanded={isOpen}
                        aria-label={`Editar ${item.name}`}
                        onClick={() => setIsOpen(!isOpen)}
                    >
                        <ChevronDown className={cn("transition-transform", isOpen && "rotate-180")} />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn("touch:h-11 touch:w-11 compact:order-last", !isOpen && "compact:hidden")}
                        aria-label={`Remover ${item.name}`}
                        onClick={onRemoveAction}
                    >
                        <Trash2 className="text-destructive" />
                    </Button>
                </>
            )}

            {!isReadOnly && hasSauces && isOpen && (
                <div className="order-last basis-full">
                    <SauceToggleGroup
                        sauces={sauces}
                        value={item.subProducts?.map((s) => s.productId) ?? []}
                        onValueChangeAction={(ids) =>
                            onChangeAction({ subProducts: ids.map((productId) => ({ productId })) })
                        }
                    />
                </div>
            )}
        </li>
    );
}
