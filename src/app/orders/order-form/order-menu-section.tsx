"use client";

import { ProductCard } from "@/components/product-card";
import { Card, CardContent, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import { Category, OrderSubproduct, Product } from "@/domains";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";
import { KeyboardEvent, useEffect, useMemo, useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { OrderFormData } from ".";
import { focusById, isDialogOpen, isTypingTarget, PRODUCT_SEARCH_ID } from "./keyboard";
import { QuickAddDialog } from "./quick-add-dialog";

interface OrderMenuSectionProps {
    form: UseFormReturn<OrderFormData>;
    products: Product[];
    categories: Category[];
    subProducts: OrderSubproduct[];
    isMassasProductAction: (product: Product) => boolean;
}

export function OrderMenuSection({
    form,
    products,
    categories,
    subProducts,
    isMassasProductAction,
}: OrderMenuSectionProps) {
    const [search, setSearch] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string>("all");
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [quickAddProduct, setQuickAddProduct] = useState<Product | null>(null);
    const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);

    const orderedCategories = useMemo(() => {
        const categoryOrder = ["Massas", "Carnes", "Bebidas", "Diversos"];
        const ordered: Category[] = [];
        const others: Category[] = [];

        categoryOrder.forEach((categoryName) => {
            const category = categories.find((c) => c.name === categoryName);
            if (category) {
                ordered.push(category);
            }
        });

        categories.forEach((category) => {
            if (!categoryOrder.includes(category.name || "")) {
                others.push(category);
            }
        });

        return [...ordered, ...others].slice(0, 4);
    }, [categories]);

    const filteredProducts = useMemo(() => {
        let filtered = products;

        if (search) {
            filtered = filtered.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()));
        }

        if (selectedCategory !== "all") {
            filtered = filtered.filter((p) => p.categoryId === selectedCategory);
        }

        return filtered;
    }, [products, search, selectedCategory]);

    const productsByCategory = useMemo(() => {
        const grouped = new Map<string, Product[]>();

        filteredProducts.forEach((product) => {
            const category = categories.find((c) => c.id === product.categoryId);
            const categoryName = category?.name || "Outros";

            if (!grouped.has(categoryName)) {
                grouped.set(categoryName, []);
            }
            grouped.get(categoryName)!.push(product);
        });

        return Array.from(grouped.entries());
    }, [filteredProducts, categories]);

    const visibleProducts = useMemo(
        () => (selectedCategory === "all" ? productsByCategory.flatMap(([, list]) => list) : filteredProducts),
        [selectedCategory, productsByCategory, filteredProducts]
    );
    const highlightedId = visibleProducts[highlightedIndex]?.id;

    useEffect(() => {
        setHighlightedIndex(search ? 0 : -1);
    }, [search, selectedCategory]);

    useEffect(() => {
        if (highlightedId)
            document.getElementById(`menu-product-${highlightedId}`)?.scrollIntoView({ block: "nearest" });
    }, [highlightedId]);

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

    const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        const last = visibleProducts.length - 1;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (last < 0) return;
            const step = event.key === "ArrowDown" ? 1 : -1;
            setHighlightedIndex((index) => Math.min(last, Math.max(0, index + step)));
        } else if (event.key === "Enter" && !event.ctrlKey && !event.metaKey) {
            event.preventDefault();
            const product = visibleProducts[highlightedIndex];
            if (!product) return;
            setQuickAddProduct(product);
            setIsQuickAddOpen(true);
        } else if (event.key === "Escape" && search) {
            event.preventDefault();
            setSearch("");
        }
    };

    const handleQuickAdd = (product: Product, quantity: number, selectedSubProducts: string[], price: number) => {
        handleAddToCart(product, quantity, selectedSubProducts, price);
        setIsQuickAddOpen(false);
        setSearch("");
    };

    const renderProduct = (product: Product, index: number) => (
        <div
            key={product.id}
            id={`menu-product-${product.id}`}
            className={cn(
                "scroll-mt-14 rounded-xl",
                product.id === highlightedId && "outline outline-2 -outline-offset-2 outline-primary"
            )}
        >
            <ProductCard
                product={product}
                imageUrl={product.imageUrl}
                priority={index < 2 && !!product.imageUrl}
                subProducts={isMassasProductAction(product) ? subProducts : undefined}
                onAddToCart={handleAddToCart}
            />
        </div>
    );

    const handleAddToCart = (product: Product, quantity: number, selectedSubProducts: string[], price: number) => {
        const currentProducts = form.getValues("products") || [];

        form.setValue(
            "products",
            [
                ...currentProducts,
                {
                    productId: product.id!,
                    name: product.name,
                    unityType: product.unityType,
                    quantity,
                    price,
                    isVariablePrice: product.isVariablePrice,
                    subProducts: selectedSubProducts.map((p) => ({
                        productId: p,
                    })),
                },
            ],
            { shouldDirty: true }
        );
    };

    return (
        <Card className="flex h-[calc(100vh-200px)] flex-col overflow-hidden">
            <CardContent className="flex h-full flex-col gap-4 overflow-hidden p-6">
                <div className="relative flex-shrink-0">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        id={PRODUCT_SEARCH_ID}
                        placeholder="Buscar produto..."
                        autoComplete="off"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onKeyDown={handleSearchKeyDown}
                        aria-describedby="product-search-hint"
                        className="pl-9 pr-10"
                    />
                    <kbd className="pointer-events-none absolute inset-y-0 right-3 my-auto h-5 rounded border bg-muted px-1.5 font-mono text-xs leading-5 text-muted-foreground">
                        /
                    </kbd>
                </div>
                <p id="product-search-hint" className="-mt-2 flex-shrink-0 text-xs text-muted-foreground">
                    ↑ ↓ escolhe · Enter adiciona · Esc limpa a busca
                </p>

                <Tabs
                    value={selectedCategory}
                    onValueChange={setSelectedCategory}
                    className="flex min-h-0 flex-1 flex-col overflow-hidden"
                >
                    <TabsList className="grid w-full flex-shrink-0 grid-cols-5 gap-2">
                        <TabsTrigger value="all">Todos</TabsTrigger>
                        {orderedCategories.map((category) => (
                            <TabsTrigger key={category.id} value={category.id || ""}>
                                {category.name}
                            </TabsTrigger>
                        ))}
                    </TabsList>

                    <TabsContent value={selectedCategory} className="mt-4 min-h-0 flex-1 overflow-y-auto pr-3">
                        <div className="space-y-4">
                            {selectedCategory === "all" ? (
                                productsByCategory.map(([categoryName, categoryProducts]) => (
                                    <div key={categoryName} className="space-y-3">
                                        <h3 className="sticky top-0 z-10 rounded-md bg-background px-3 py-2 text-lg font-semibold">
                                            {categoryName}
                                        </h3>
                                        <div className="space-y-3">{categoryProducts.map(renderProduct)}</div>
                                    </div>
                                ))
                            ) : (
                                <div className="space-y-3">{filteredProducts.map(renderProduct)}</div>
                            )}
                        </div>
                    </TabsContent>
                </Tabs>
            </CardContent>
            <QuickAddDialog
                product={quickAddProduct}
                open={isQuickAddOpen}
                subProducts={quickAddProduct && isMassasProductAction(quickAddProduct) ? subProducts : undefined}
                onOpenChangeAction={setIsQuickAddOpen}
                onAddAction={handleQuickAdd}
            />
        </Card>
    );
}
