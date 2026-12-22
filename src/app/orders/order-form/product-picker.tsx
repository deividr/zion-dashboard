"use client";

import {
    Button,
    Command,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandList,
    Input,
    Popover,
    PopoverAnchor,
    PopoverContent,
} from "@/components/ui";
import { Category, Product } from "@/domains";
import { Command as CommandPrimitive } from "cmdk";
import { ChevronsUpDown, Search, X } from "lucide-react";
import { KeyboardEvent, useMemo, useRef, useState } from "react";
import { focusById, PRODUCT_SEARCH_ID } from "./keyboard";
import { unitPriceLabel } from "./order-items";

const CATEGORY_ORDER = ["Massas", "Carnes", "Bebidas", "Diversos"];

const normalize = (text: string) =>
    text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

function groupByCategory(products: Product[], categories: Category[]): [string, Product[]][] {
    const names = new Map(categories.map((c) => [c.id, c.name]));
    const groups = new Map<string, Product[]>();
    products.forEach((product) => {
        const name = names.get(product.categoryId) ?? "Outros";
        groups.set(name, [...(groups.get(name) ?? []), product]);
    });
    const rank = (name: string) => {
        const index = CATEGORY_ORDER.indexOf(name);
        return index === -1 ? CATEGORY_ORDER.length : index;
    };
    return Array.from(groups).sort(([a], [b]) => rank(a) - rank(b));
}

interface ProductPickerProps {
    products: Product[];
    categories: Category[];
    selected: Product | null;
    search: string;
    onSearchChangeAction: (search: string) => void;
    onSelectAction: (product: Product, viaKeyboard: boolean) => void;
    onConfirmSelectedAction: () => void;
    onClearAction: () => void;
}

export function ProductPicker({
    products,
    categories,
    selected,
    search,
    onSearchChangeAction,
    onSelectAction,
    onConfirmSelectedAction,
    onClearAction,
}: ProductPickerProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [highlighted, setHighlighted] = useState("");
    const anchorRef = useRef<HTMLDivElement>(null);
    const isKeyboardSelection = useRef(false);

    const filterGroups = (text: string) => {
        const query = normalize(text);
        return groupByCategory(
            products.filter((p) => normalize(p.name).includes(query)),
            categories
        );
    };

    const groups = useMemo(
        () => filterGroups(search),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [products, categories, search]
    );

    const openWith = (text: string) => {
        setHighlighted(filterGroups(text)[0]?.[1][0]?.id ?? "");
        setIsOpen(true);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        isKeyboardSelection.current = true;
        if (event.key === "Escape") {
            event.preventDefault();
            setIsOpen(false);
            onClearAction();
        } else if (event.key === "Enter" && !isOpen) {
            event.preventDefault();
            if (selected && !event.ctrlKey && !event.metaKey) onConfirmSelectedAction();
        } else if (event.key === "ArrowDown" && !isOpen && !selected) {
            event.preventDefault();
            openWith(search);
        }
    };

    const isEmpty = !selected && !search;

    return (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
            <Command
                shouldFilter={false}
                value={highlighted}
                onValueChange={setHighlighted}
                className="h-auto overflow-visible bg-transparent"
            >
                <PopoverAnchor asChild>
                    <div ref={anchorRef} className="relative">
                        <CommandPrimitive.Input
                            asChild
                            value={search}
                            onValueChange={(text) => {
                                onSearchChangeAction(text);
                                openWith(text);
                            }}
                        >
                            {/* cmdk moves focus to the list when the focused cmdk-input has a custom id */}
                            <Input
                                cmdk-input={undefined}
                                id={PRODUCT_SEARCH_ID}
                                icon={Search}
                                placeholder="Digite o nome do produto..."
                                aria-expanded={isOpen}
                                aria-describedby="product-search-hint"
                                className="pr-11 touch:h-11 touch:md:text-base"
                                onKeyDown={handleKeyDown}
                                onClick={(event) => {
                                    if (selected) event.currentTarget.select();
                                    else openWith(search);
                                }}
                            />
                        </CommandPrimitive.Input>
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            tabIndex={-1}
                            className="absolute inset-y-0 right-0 touch:h-11 touch:w-11"
                            aria-label={isEmpty ? "Ver todos os produtos" : "Limpar produto"}
                            onClick={() => {
                                if (!isEmpty) {
                                    setIsOpen(false);
                                    onClearAction();
                                } else if (isOpen) {
                                    setIsOpen(false);
                                } else {
                                    focusById(PRODUCT_SEARCH_ID);
                                    openWith("");
                                }
                            }}
                        >
                            {isEmpty ? <ChevronsUpDown className="opacity-50" /> : <X />}
                        </Button>
                    </div>
                </PopoverAnchor>
                <PopoverContent
                    align="start"
                    className="w-[var(--radix-popover-trigger-width)] p-0"
                    onOpenAutoFocus={(event) => event.preventDefault()}
                    onCloseAutoFocus={(event) => event.preventDefault()}
                    onInteractOutside={(event) => {
                        if (anchorRef.current?.contains(event.target as Node)) event.preventDefault();
                    }}
                    onPointerDown={() => (isKeyboardSelection.current = false)}
                    onMouseDown={(event) => event.preventDefault()}
                >
                    <CommandList className="max-h-[min(24rem,var(--radix-popover-content-available-height))]">
                        <CommandEmpty>Nenhum produto encontrado.</CommandEmpty>
                        {groups.map(([name, items]) => (
                            <CommandGroup key={name} heading={name}>
                                {items.map((product) => (
                                    <CommandItem
                                        key={product.id}
                                        value={product.id}
                                        className="touch:py-3"
                                        onSelect={() => {
                                            setIsOpen(false);
                                            onSelectAction(product, isKeyboardSelection.current);
                                        }}
                                    >
                                        <span className="min-w-0 flex-1 truncate">{product.name}</span>
                                        <span className="tabular-nums text-muted-foreground">
                                            {unitPriceLabel(product.value, product.unityType)}
                                        </span>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        ))}
                    </CommandList>
                </PopoverContent>
            </Command>
        </Popover>
    );
}
