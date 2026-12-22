"use client";

import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import {
    Badge,
    Button,
    Card,
    CardContent,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    Separator,
    Textarea,
} from "@/components/ui";
import { Address, Product } from "@/domains";
import { calculateDeliveryFee } from "@/lib/delivery-fee";
import { cn, formatCurrency } from "@/lib/utils";
import { Loader2, Minus, Plus, ShoppingCart, Trash2, Truck } from "lucide-react";
import { UseFormReturn } from "react-hook-form";
import { OrderFormData } from ".";

interface OrderSummarySectionProps {
    form: UseFormReturn<OrderFormData>;
    products: Product[];
    addresses: Address[];
    isLoading: boolean;
    isEditingMode: boolean;
    isReadOnly?: boolean;
}

export function OrderSummarySection({
    form,
    products,
    addresses,
    isLoading,
    isEditingMode,
    isReadOnly = false,
}: OrderSummarySectionProps) {
    const cartItems = form.watch("products") || [];
    const selectedAddressId = form.watch("addressId");

    // Calcular subtotal
    const subtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const selectedAddress = addresses.find((addr) => addr.id === selectedAddressId);
    const deliveryFee = selectedAddress ? calculateDeliveryFee(selectedAddress.distance) : 0;

    // Total
    const total = subtotal + deliveryFee;

    // Atualizar quantidade de um item
    const handleQuantityChange = (index: number, delta: number) => {
        const item = cartItems[index];
        const newQuantity =
            item.unityType === "UN" ? Math.max(1, item.quantity + delta) : Math.max(0.25, item.quantity + delta);

        const updated = [...cartItems];
        updated[index] = { ...item, quantity: newQuantity };
        form.setValue("products", updated, { shouldDirty: true });
    };

    // Remover item
    const handleRemoveItem = (index: number) => {
        const updated = cartItems.filter((_, i) => i !== index);
        form.setValue("products", updated, { shouldDirty: true });
    };

    return (
        <Card className="flex min-h-[420px] flex-col lg:min-h-0 lg:flex-1">
            <CardHeaderWithIcon
                icon={ShoppingCart}
                title="Resumo do Pedido"
                action={
                    <Badge variant="secondary">
                        {cartItems.length} {cartItems.length === 1 ? "item" : "itens"}
                    </Badge>
                }
            />

            <CardContent className="flex flex-1 flex-col gap-4 overflow-hidden p-6 pt-0">
                {/* Lista de Produtos */}
                <div className="min-h-0 flex-1 overflow-y-auto">
                    {cartItems.length === 0 ? (
                        <div className="py-8 text-center text-muted-foreground">
                            <ShoppingCart className="mx-auto mb-2 h-12 w-12 opacity-50" />
                            <p className="text-sm">Nenhum produto adicionado</p>
                        </div>
                    ) : (
                        <ul className="divide-y">
                            {cartItems.map((item, index) => {
                                const subProductNames = item.subProducts
                                    ?.map((subProduct) => products.find((p) => p.id === subProduct.productId)?.name)
                                    .filter(Boolean);
                                const step = item.unityType === "UN" ? 1 : 0.25;
                                const quantityLabel = `${
                                    item.unityType === "UN" ? item.quantity : item.quantity.toFixed(2).replace(".", ",")
                                } ${item.unityType.toLowerCase()}`;

                                return (
                                    <li key={`${item.productId}-${index}`} className="flex items-center gap-3 py-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{item.name}</p>
                                            {subProductNames && subProductNames.length > 0 && (
                                                <p className="truncate text-xs text-muted-foreground">
                                                    + {subProductNames.join(", ")}
                                                </p>
                                            )}
                                        </div>

                                        {isReadOnly ? (
                                            <span className="text-xs text-muted-foreground">{quantityLabel}</span>
                                        ) : (
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-6 w-6"
                                                    aria-label="Diminuir quantidade"
                                                    onClick={() => handleQuantityChange(index, -step)}
                                                >
                                                    <Minus className="h-3 w-3" />
                                                </Button>
                                                <span className="min-w-[52px] text-center text-xs font-medium tabular-nums">
                                                    {quantityLabel}
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="h-6 w-6"
                                                    aria-label="Aumentar quantidade"
                                                    onClick={() => handleQuantityChange(index, step)}
                                                >
                                                    <Plus className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        )}

                                        <span className="w-20 text-right text-sm font-semibold tabular-nums">
                                            {formatCurrency(item.price * item.quantity)}
                                        </span>

                                        {!isReadOnly && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7"
                                                aria-label="Remover item"
                                                onClick={() => handleRemoveItem(index)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5 text-destructive" />
                                            </Button>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>

                {/* Observações */}
                <FormField
                    control={form.control}
                    name="observations"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel className="text-sm">Observações</FormLabel>
                            <FormControl>
                                <Textarea
                                    {...field}
                                    placeholder="Ex: Sem cebola, capricha na maionese..."
                                    className={cn(
                                        "min-h-[60px] resize-none text-sm",
                                        isReadOnly && "cursor-not-allowed bg-muted"
                                    )}
                                    disabled={isReadOnly}
                                />
                            </FormControl>
                        </FormItem>
                    )}
                />

                {/* Totais */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="font-medium">{formatCurrency(subtotal)}</span>
                    </div>

                    {addresses.length > 0 && (
                        <div className="flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1 text-muted-foreground">
                                <Truck className="h-3 w-3" />
                                Taxa de entrega
                            </span>
                            <span className="font-medium">
                                {selectedAddressId ? formatCurrency(deliveryFee) : "Selecione endereço"}
                            </span>
                        </div>
                    )}

                    <Separator />

                    <div className="flex items-center justify-between">
                        <span className="font-semibold">Total</span>
                        <span className="text-xl font-bold text-primary">{formatCurrency(total)}</span>
                    </div>
                </div>

                {/* Botão Finalizar */}
                {!isReadOnly && (
                    <Button
                        type="submit"
                        className="w-full"
                        size="lg"
                        disabled={isLoading || cartItems.length === 0 || (isEditingMode && !form.formState.isDirty)}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Finalizando...
                            </>
                        ) : (
                            <>
                                <ShoppingCart className="mr-2 h-4 w-4" />
                                {`${isEditingMode ? "Atualizar" : "Finalizar"} Pedido`}
                                <kbd className="ml-2 rounded border border-primary-foreground/30 px-1.5 font-mono text-xs text-primary-foreground/80">
                                    Ctrl+Enter
                                </kbd>
                            </>
                        )}
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
