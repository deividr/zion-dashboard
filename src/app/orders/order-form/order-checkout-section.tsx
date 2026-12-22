"use client";

import {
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
import { Address } from "@/domains";
import { calculateDeliveryFee } from "@/lib/delivery-fee";
import { cn, formatCurrency } from "@/lib/utils";
import { Loader2, ShoppingCart, Truck } from "lucide-react";
import { UseFormReturn } from "react-hook-form";
import { OrderFormData } from ".";
import { itemsSubtotal } from "./order-items";

interface OrderObservationsSectionProps {
    form: UseFormReturn<OrderFormData>;
    isReadOnly: boolean;
}

export function OrderObservationsSection({ form, isReadOnly }: OrderObservationsSectionProps) {
    return (
        <Card>
            <CardContent className="p-6 compact:p-4">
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
                                        "min-h-[60px] resize-none text-sm touch:text-base",
                                        isReadOnly && "cursor-not-allowed bg-muted"
                                    )}
                                    disabled={isReadOnly}
                                />
                            </FormControl>
                        </FormItem>
                    )}
                />
            </CardContent>
        </Card>
    );
}

interface OrderTotalsSectionProps {
    form: UseFormReturn<OrderFormData>;
    addresses: Address[];
    isLoading: boolean;
    isEditingMode: boolean;
    isReadOnly: boolean;
}

export function OrderTotalsSection({ form, addresses, isLoading, isEditingMode, isReadOnly }: OrderTotalsSectionProps) {
    const items = form.watch("products");
    const addressId = form.watch("addressId");
    const address = addresses.find((a) => a.id === addressId);
    const subtotal = itemsSubtotal(items);
    const deliveryFee = address ? calculateDeliveryFee(address.distance) : 0;

    return (
        <Card className="sticky bottom-2 z-10 split:bottom-auto split:top-4">
            <CardContent className="flex items-center justify-between gap-4 p-4 split:flex-col split:items-stretch split:p-6">
                <div className="split:space-y-2">
                    <div className="flex items-center justify-between gap-3 text-xs split:text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="font-medium tabular-nums">{formatCurrency(subtotal)}</span>
                    </div>
                    {addresses.length > 0 && (
                        <div className="flex items-center justify-between gap-3 text-xs split:text-sm">
                            <span className="flex items-center gap-1 text-muted-foreground">
                                <Truck className="h-3 w-3" />
                                <span className="compact:hidden">Taxa de entrega</span>
                                <span className="hidden compact:inline">Entrega</span>
                            </span>
                            <span className="font-medium tabular-nums">
                                {addressId ? formatCurrency(deliveryFee) : "Retirada"}
                            </span>
                        </div>
                    )}
                    <Separator className="hidden split:block" />
                    <div className="flex items-center justify-between gap-3">
                        <span className="font-semibold">Total</span>
                        <span className="text-xl font-bold tabular-nums text-primary">
                            {formatCurrency(subtotal + deliveryFee)}
                        </span>
                    </div>
                </div>

                {!isReadOnly && (
                    <Button
                        type="submit"
                        className="touch:h-11 compact:px-4 split:w-full"
                        size="lg"
                        disabled={isLoading || items.length === 0 || (isEditingMode && !form.formState.isDirty)}
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="animate-spin" />
                                Finalizando...
                            </>
                        ) : (
                            <>
                                <ShoppingCart />
                                {isEditingMode ? "Atualizar" : "Finalizar"} Pedido
                                <kbd className="rounded border border-primary-foreground/30 px-1.5 font-mono text-xs text-primary-foreground/80 touch:hidden compact:hidden">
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
