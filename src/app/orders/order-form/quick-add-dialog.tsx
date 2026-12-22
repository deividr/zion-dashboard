"use client";

import { FormDialog } from "@/components/dialogs/form-dialog";
import { Input, Label } from "@/components/ui";
import { Checkbox } from "@/components/ui/checkbox";
import { OrderSubproduct, Product } from "@/domains";
import { formatCurrency, parseNumber } from "@/lib/utils";
import { KeyboardEvent, useEffect, useState } from "react";

const UNIT_LABELS: Record<string, string> = { UN: "un", KG: "kg", LT: "L" };
const MIN_WEIGHT = 0.25;

interface QuickAddDialogProps {
    product: Product | null;
    open: boolean;
    subProducts?: OrderSubproduct[];
    onOpenChangeAction: (open: boolean) => void;
    onAddAction: (product: Product, quantity: number, selectedSubProducts: string[], price: number) => void;
}

export function QuickAddDialog({ product, open, subProducts, onOpenChangeAction, onAddAction }: QuickAddDialogProps) {
    const [quantityText, setQuantityText] = useState("1");
    const [price, setPrice] = useState(0);
    const [selected, setSelected] = useState<string[]>([]);

    useEffect(() => {
        if (!open || !product) return;
        setQuantityText("1");
        setPrice(product.value);
        setSelected([]);
    }, [open, product]);

    if (!product) return null;

    const isUnit = product.unityType === "UN";
    const unit = UNIT_LABELS[product.unityType] ?? product.unityType.toLowerCase();
    const quantity = Number(quantityText.replace(",", "."));
    const quantityError = !Number.isFinite(quantity)
        ? "Quantidade inválida"
        : isUnit
          ? !Number.isInteger(quantity) || quantity < 1
              ? "Informe um número inteiro a partir de 1"
              : undefined
          : quantity < MIN_WEIGHT
            ? `Mínimo de 0,25 ${unit}`
            : undefined;

    const toggle = (id: string) =>
        setSelected((current) => (current.includes(id) ? current.filter((s) => s !== id) : [...current, id]));

    const toggleByNumber = (event: KeyboardEvent<HTMLFormElement>) => {
        if (!subProducts?.length || event.target instanceof HTMLInputElement) return;
        const index = Number(event.key) - 1;
        if (!Number.isInteger(index) || index < 0 || index >= subProducts.length) return;
        event.preventDefault();
        toggle(subProducts[index].productId);
    };

    return (
        <FormDialog
            open={open}
            onOpenChangeAction={onOpenChangeAction}
            title={product.name}
            description={`${formatCurrency(product.value)} / ${unit}`}
            submitLabel="Adicionar"
            isSubmitDisabled={!!quantityError || price <= 0}
            onSubmitAction={() => onAddAction(product, quantity, selected, price)}
            onKeyDownAction={toggleByNumber}
        >
            <div className="grid gap-2">
                <Label htmlFor="quick-add-quantity">Quantidade ({unit})</Label>
                <Input
                    id="quick-add-quantity"
                    inputMode="decimal"
                    autoComplete="off"
                    value={quantityText}
                    onChange={(e) => setQuantityText(e.target.value)}
                    onFocus={(e) => e.target.select()}
                    aria-invalid={!!quantityError}
                />
                {quantityError ? (
                    <p className="text-sm text-destructive">{quantityError}</p>
                ) : (
                    !isUnit && <p className="text-sm text-muted-foreground">Use vírgula: 0,5 = meio {unit}</p>
                )}
            </div>

            {product.isVariablePrice && (
                <div className="grid gap-2">
                    <Label htmlFor="quick-add-price">Preço por {unit}</Label>
                    <Input
                        id="quick-add-price"
                        inputMode="numeric"
                        autoComplete="off"
                        value={formatCurrency(price.toString())}
                        onChange={(e) => {
                            const value = parseInt(parseNumber(e.target.value));
                            setPrice(Number.isNaN(value) ? 0 : value);
                        }}
                        onFocus={(e) => e.target.select()}
                    />
                </div>
            )}

            {!!subProducts?.length && (
                <fieldset className="grid gap-2">
                    <legend className="mb-2 text-sm font-medium">Molhos</legend>
                    {subProducts.map((sub, index) => (
                        <div key={sub.productId} className="flex items-center gap-2">
                            <Checkbox
                                id={`quick-add-sub-${sub.productId}`}
                                checked={selected.includes(sub.productId)}
                                onCheckedChange={() => toggle(sub.productId)}
                            />
                            <Label htmlFor={`quick-add-sub-${sub.productId}`} className="font-normal">
                                {index < 9 && (
                                    <kbd className="mr-2 rounded border bg-muted px-1.5 font-mono text-xs">
                                        {index + 1}
                                    </kbd>
                                )}
                                {sub.name}
                            </Label>
                        </div>
                    ))}
                    <p className="text-sm text-muted-foreground">
                        Tab sai da quantidade; depois tecle o número do molho para marcar.
                    </p>
                </fieldset>
            )}
        </FormDialog>
    );
}
