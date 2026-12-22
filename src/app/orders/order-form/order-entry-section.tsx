"use client";

import { Button, Card, CardContent, Input, Label } from "@/components/ui";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Category, OrderSubproduct, Product } from "@/domains";
import { cn, formatCurrency } from "@/lib/utils";
import { Plus } from "lucide-react";
import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { focusById, isDialogOpen, isTypingTarget, PRODUCT_SEARCH_ID } from "./keyboard";
import { itemTotal, OrderItem, parsePrice, parseQuantity, quantityError, unitLabel } from "./order-items";
import { ProductPicker } from "./product-picker";
import { QuantityStepper } from "./quantity-stepper";
import { SauceToggleGroup } from "./sauce-toggle-group";

const QUANTITY_ID = "order-entry-quantity";
const PRICE_ID = "order-entry-price";
const SAUCES_ID = "order-entry-sauces";

const WEIGHT_PRESETS = [
    { value: "0.25", KG: "250g", LT: "250ml" },
    { value: "0.5", KG: "500g", LT: "500ml" },
    { value: "1", KG: "1kg", LT: "1L" },
    { value: "1.5", KG: "1,5kg", LT: "1,5L" },
    { value: "2", KG: "2kg", LT: "2L" },
];

const isTouchDevice = () => window.matchMedia("(pointer: coarse)").matches;

interface OrderEntrySectionProps {
    products: Product[];
    categories: Category[];
    subProducts: OrderSubproduct[];
    isMassasProductAction: (product: Product) => boolean;
    onAddItemAction: (item: OrderItem) => void;
    onPendingChangeAction: (isPending: boolean) => void;
}

export function OrderEntrySection({
    products,
    categories,
    subProducts,
    isMassasProductAction,
    onAddItemAction,
    onPendingChangeAction,
}: OrderEntrySectionProps) {
    const [product, setProduct] = useState<Product | null>(null);
    const [search, setSearch] = useState("");
    const [quantityText, setQuantityText] = useState("");
    const [price, setPrice] = useState(0);
    const [sauceIds, setSauceIds] = useState<string[]>([]);
    const shouldFocusQuantity = useRef(false);

    const isPending = !!product || !!search.trim();
    useEffect(() => onPendingChangeAction(isPending), [isPending, onPendingChangeAction]);

    useEffect(() => {
        if (product && shouldFocusQuantity.current) focusById(QUANTITY_ID);
    }, [product]);

    useEffect(() => {
        const focusSearchShortcut = (event: globalThis.KeyboardEvent) => {
            const isSlash = event.key === "/" && !isTypingTarget(event.target);
            if ((event.key !== "F2" && !isSlash) || isDialogOpen()) return;
            event.preventDefault();
            focusById(PRODUCT_SEARCH_ID);
        };
        document.addEventListener("keydown", focusSearchShortcut);
        return () => document.removeEventListener("keydown", focusSearchShortcut);
    }, []);

    const quantity = parseQuantity(quantityText);
    const error = product ? quantityError(quantity, product.unityType) : undefined;
    const canAdd = !!product && !error && price > 0;
    const hasSauces = !!product && subProducts.length > 0 && isMassasProductAction(product);
    const isWeighed = !!product && product.unityType !== "UN";

    const resetFields = () => {
        setProduct(null);
        setQuantityText("");
        setPrice(0);
        setSauceIds([]);
    };

    const clear = (viaKeyboard = false) => {
        resetFields();
        setSearch("");
        if (viaKeyboard || !isTouchDevice()) focusById(PRODUCT_SEARCH_ID);
    };

    const selectProduct = (selected: Product, viaKeyboard: boolean) => {
        shouldFocusQuantity.current = viaKeyboard || !isTouchDevice();
        if (!shouldFocusQuantity.current) document.getElementById(PRODUCT_SEARCH_ID)?.blur();
        setProduct(selected);
        setSearch(selected.name);
        setQuantityText("1");
        setPrice(selected.value);
        setSauceIds([]);
    };

    const add = (viaKeyboard = false) => {
        if (!product?.id || !canAdd) return;
        onAddItemAction({
            productId: product.id,
            name: product.name,
            unityType: product.unityType,
            quantity,
            price,
            isVariablePrice: product.isVariablePrice,
            subProducts: sauceIds.map((productId) => ({ productId })),
        });
        clear(viaKeyboard);
    };

    const advanceFrom = (field: "quantity" | "price" | "sauces") => {
        if (field === "quantity" && error) return;
        if (field === "quantity" && product?.isVariablePrice) focusById(PRICE_ID);
        else if (field !== "sauces" && hasSauces) document.getElementById(SAUCES_ID)?.querySelector("button")?.focus();
        else add(true);
    };

    const handleFieldKeyDown = (field: "quantity" | "price" | "sauces") => (event: KeyboardEvent) => {
        if (event.key === "Escape") {
            event.preventDefault();
            clear(true);
        } else if (event.key === "Enter") {
            event.preventDefault();
            if (!event.ctrlKey && !event.metaKey) advanceFrom(field);
        } else if (field === "sauces") {
            const sauce = /^[1-9]$/.test(event.key) ? subProducts[Number(event.key) - 1] : undefined;
            if (!sauce) return;
            event.preventDefault();
            setSauceIds((ids) =>
                ids.includes(sauce.productId) ? ids.filter((id) => id !== sauce.productId) : [...ids, sauce.productId]
            );
        }
    };

    return (
        <Card>
            <CardContent className="space-y-4 p-6 compact:p-4">
                <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1 space-y-2 compact:basis-full">
                        <Label htmlFor={PRODUCT_SEARCH_ID}>Adicionar produto</Label>
                        <ProductPicker
                            products={products}
                            categories={categories}
                            selected={product}
                            search={search}
                            onSearchChangeAction={(text) => {
                                if (product) resetFields();
                                setSearch(text);
                            }}
                            onSelectAction={selectProduct}
                            onConfirmSelectedAction={() => focusById(QUANTITY_ID)}
                            onClearAction={() => clear()}
                        />
                    </div>
                    <div className={product ? "space-y-2 compact:flex-1" : "space-y-2 compact:hidden"}>
                        <Label htmlFor={QUANTITY_ID}>Quantidade{product && ` (${unitLabel(product.unityType)})`}</Label>
                        <QuantityStepper
                            id={QUANTITY_ID}
                            value={quantityText}
                            unityType={product?.unityType ?? "UN"}
                            disabled={!product}
                            aria-invalid={!!error}
                            onValueChangeAction={setQuantityText}
                            onKeyDown={handleFieldKeyDown("quantity")}
                        />
                    </div>
                    {product?.isVariablePrice && (
                        <div className="w-28 space-y-2">
                            <Label htmlFor={PRICE_ID}>Preço por {unitLabel(product.unityType)}</Label>
                            <Input
                                id={PRICE_ID}
                                inputMode="numeric"
                                autoComplete="off"
                                className="tabular-nums touch:h-11 touch:md:text-base"
                                value={formatCurrency(price)}
                                onChange={(e) => setPrice(parsePrice(e.target.value))}
                                onFocus={(e) => e.target.select()}
                                onKeyDown={handleFieldKeyDown("price")}
                            />
                        </div>
                    )}
                </div>

                {error && <p className="text-sm text-destructive">{error}</p>}

                <div className="flex items-end justify-between gap-4 compact:flex-col compact:items-stretch">
                    {product ? (
                        <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3">
                            {isWeighed && (
                                <ToggleGroup
                                    type="single"
                                    variant="outline"
                                    size="sm"
                                    aria-label="Peso"
                                    className="flex-wrap justify-start"
                                    value={String(quantity)}
                                    onValueChange={(value) => value && setQuantityText(value.replace(".", ","))}
                                >
                                    {WEIGHT_PRESETS.map((preset) => (
                                        <ToggleGroupItem
                                            key={preset.value}
                                            value={preset.value}
                                            className="px-2 text-xs touch:h-11 touch:min-w-11"
                                        >
                                            {product.unityType === "LT" ? preset.LT : preset.KG}
                                        </ToggleGroupItem>
                                    ))}
                                </ToggleGroup>
                            )}
                            {hasSauces && (
                                <div
                                    className="flex flex-wrap items-center gap-2"
                                    onKeyDown={handleFieldKeyDown("sauces")}
                                >
                                    <span className="text-sm font-medium">Molhos</span>
                                    <SauceToggleGroup
                                        id={SAUCES_ID}
                                        sauces={subProducts}
                                        value={sauceIds}
                                        onValueChangeAction={setSauceIds}
                                        showShortcuts
                                    />
                                </div>
                            )}
                        </div>
                    ) : (
                        <p id="product-search-hint" className="text-xs text-muted-foreground touch:hidden">
                            ↑ ↓ escolhe · Enter avança e adiciona · Esc recomeça
                        </p>
                    )}
                    <Button
                        type="button"
                        className={cn(
                            "ml-auto shrink-0 tabular-nums touch:h-11 compact:ml-0",
                            !product && "compact:hidden"
                        )}
                        disabled={!canAdd}
                        onClick={(event) => add(event.detail === 0)}
                    >
                        <Plus />
                        Adicionar{canAdd && ` · ${formatCurrency(itemTotal({ price, quantity }))}`}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
