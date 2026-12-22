"use client";

import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import { Badge, Card, CardContent } from "@/components/ui";
import { OrderSubproduct, Product } from "@/domains";
import { ShoppingCart } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { OrderFormData } from ".";
import { OrderItemRow } from "./order-item-row";

interface OrderItemsSectionProps {
    form: UseFormReturn<OrderFormData>;
    itemIds: string[];
    products: Product[];
    subProducts: OrderSubproduct[];
    isMassasProductAction: (product: Product) => boolean;
    onRemoveItemAction: (index: number) => void;
    isReadOnly: boolean;
}

export function OrderItemsSection({
    form,
    itemIds,
    products,
    subProducts,
    isMassasProductAction,
    onRemoveItemAction,
    isReadOnly,
}: OrderItemsSectionProps) {
    const items = form.watch("products");
    const listRef = useRef<HTMLUListElement>(null);
    const previousCount = useRef(items.length);
    const [lastAddedId, setLastAddedId] = useState<string>();
    const newestId = itemIds[itemIds.length - 1];

    useEffect(() => {
        if (itemIds.length > previousCount.current) {
            setLastAddedId(newestId);
            listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
        }
        previousCount.current = itemIds.length;
    }, [itemIds.length, newestId]);

    return (
        <Card>
            <CardHeaderWithIcon
                icon={ShoppingCart}
                title="Itens do Pedido"
                className="compact:px-4"
                action={
                    <Badge variant="secondary">
                        {items.length} {items.length === 1 ? "item" : "itens"}
                    </Badge>
                }
            />
            <CardContent className="compact:px-4">
                {items.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">
                        <ShoppingCart className="mx-auto mb-2 h-12 w-12 opacity-50" />
                        <p className="text-sm">Nenhum produto adicionado</p>
                    </div>
                ) : (
                    <ul
                        ref={listRef}
                        className="divide-y split:max-h-[max(16rem,calc(100dvh-26rem))] split:overflow-y-auto split:pr-2"
                    >
                        {itemIds.map((id, index) => {
                            const item = items[index];
                            if (!item) return null;
                            const product = products.find((p) => p.id === item.productId);
                            const sauceNames = (item.subProducts ?? [])
                                .map((sauce) => products.find((p) => p.id === sauce.productId)?.name)
                                .filter((name): name is string => !!name);

                            return (
                                <OrderItemRow
                                    key={id}
                                    item={item}
                                    sauceNames={sauceNames}
                                    sauces={product && isMassasProductAction(product) ? subProducts : []}
                                    isReadOnly={isReadOnly}
                                    isHighlighted={id === lastAddedId}
                                    onChangeAction={({ quantity, price, subProducts: sauces }) => {
                                        const options = { shouldDirty: true };
                                        if (quantity !== undefined)
                                            form.setValue(`products.${index}.quantity`, quantity, options);
                                        if (price !== undefined)
                                            form.setValue(`products.${index}.price`, price, options);
                                        if (sauces) form.setValue(`products.${index}.subProducts`, sauces, options);
                                    }}
                                    onRemoveAction={() => onRemoveItemAction(index)}
                                />
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}
