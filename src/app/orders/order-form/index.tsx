"use client";

import { Address, Category, Customer, isCategory, Order, Product } from "@/domains";
import { useToast } from "@/hooks/use-toast";
import { useFetchClient } from "@/lib/fetch-client";
import { calculateDeliveryFee } from "@/lib/delivery-fee";
import { cn } from "@/lib/utils";
import { orderEndpoints } from "@/repository/orderRepository";
import { productEndpoints } from "@/repository/productRepository";
import { categoryEndpoints } from "@/repository/categoryRepository";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { CreatedOrderSummary, OrderCreatedDialog } from "./order-created-dialog";
import { OrderCustomerSection } from "./order-customer-section";
import { OrderEntrySection } from "./order-entry-section";
import { itemsSubtotal } from "./order-items";
import { OrderItemsSection } from "./order-items-section";
import { OrderObservationsSection, OrderTotalsSection } from "./order-checkout-section";
import { focusById, isDialogOpen, PRODUCT_SEARCH_ID } from "./keyboard";
import { Form } from "@/components/ui";
import { AlertTriangle } from "lucide-react";

const orderFormSchema = z.object({
    customerId: z.string().uuid("Selecione um cliente"),
    pickupDate: z.date({
        required_error: "Selecione a data de retirada",
    }),
    orderLocal: z.string().optional(),
    observations: z.string().optional(),
    addressId: z.string().optional(),
    products: z
        .array(
            z.object({
                productId: z.string().uuid(),
                name: z.string(),
                unityType: z.string(),
                quantity: z.number().min(0.25, "Quantidade deve ser maior que 0"),
                price: z.number().min(1, "Preço deve ser maior que 0"),
                isVariablePrice: z.boolean().optional(),
                subProducts: z.array(z.object({ productId: z.string().uuid() })).optional(),
            })
        )
        .min(1, "Adicione pelo menos um produto"),
});

export type OrderFormData = z.infer<typeof orderFormSchema>;

const emptyOrderValues = (): OrderFormData => ({
    customerId: "",
    pickupDate: new Date(),
    orderLocal: "",
    observations: "",
    addressId: "",
    products: [],
});

interface OrderFormProps {
    initialData?: Order;
    onSaved?: () => void;
}

export function OrderForm({ initialData, onSaved }: OrderFormProps) {
    const { fetch } = useFetchClient();
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);
    const [products, setProducts] = useState<Product[]>([]);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [createdOrder, setCreatedOrder] = useState<CreatedOrderSummary | null>(null);
    const [formKey, setFormKey] = useState(0);
    const [hasPendingItem, setHasPendingItem] = useState(false);
    const formRef = useRef<HTMLFormElement>(null);
    const isEditMode = !!initialData?.id;
    const isReadOnly = !!initialData?.isPickedUp;

    const form = useForm<OrderFormData>({
        resolver: zodResolver(orderFormSchema),
        defaultValues: {
            customerId: initialData?.customer?.id ?? "",
            pickupDate: initialData?.pickupDate ? new Date(initialData.pickupDate) : new Date(),
            orderLocal: initialData?.orderLocal ?? "",
            observations: initialData?.observations ?? "",
            addressId: initialData?.address?.id ?? "",
            products:
                initialData?.products?.map((p) => ({
                    productId: p.productId,
                    name: p.name,
                    unityType: p.unityType,
                    quantity: p.unityType === "UN" ? p.quantity : p.quantity / 1000,
                    price: p.price,
                    subProducts: p.subProducts ?? [],
                })) ?? [],
        },
    });

    const { fields, append, remove } = useFieldArray({ control: form.control, name: "products" });

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const productsData = await fetch<{ products: Product[] }>(productEndpoints.listAll());
                setProducts(productsData?.products || []);
            } catch (error) {
                console.error("Erro ao carregar produtos:", error);
                toast({
                    variant: "destructive",
                    description: "Erro ao carregar produtos",
                });
            }
        };

        loadProducts();
    }, [fetch, toast]);

    useEffect(() => {
        if (!initialData?.products || products.length === 0) return;

        const currentProducts = form.getValues("products");
        if (currentProducts.length === 0) return;

        const updatedProducts = currentProducts.map((p) => {
            const catalogProduct = products.find((prod) => prod.id === p.productId);
            return {
                ...p,
                isVariablePrice: catalogProduct?.isVariablePrice ?? false,
            };
        });

        form.setValue("products", updatedProducts);
    }, [products, initialData, form]);

    useEffect(() => {
        const fetchCategories = async () => {
            const dataCategories = await fetch<Category[]>(categoryEndpoints.list());
            setCategories(dataCategories || []);
        };
        fetchCategories();
    }, [fetch]);

    useEffect(() => {
        if (isReadOnly) return;
        const submitShortcut = (event: KeyboardEvent) => {
            if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey) || isDialogOpen()) return;
            event.preventDefault();
            if (document.activeElement?.getAttribute("aria-invalid") === "true") return;
            formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
        };
        document.addEventListener("keydown", submitShortcut);
        return () => document.removeEventListener("keydown", submitShortcut);
    }, [isReadOnly]);

    const subProducts = useMemo(() => {
        const molhos = categories?.find((c) => isCategory(c, "sauces"));
        return products
            .filter((p) => p.categoryId === molhos?.id)
            .map((p) => ({ productId: p.id as string, name: p.name }));
    }, [products, categories]);

    const isMassasProduct = useCallback(
        (product: Product) => {
            const massasCategory = categories?.find((c) => isCategory(c, "pastas"));
            return product.categoryId === massasCategory?.id;
        },
        [categories]
    );

    const onSubmit = async (data: OrderFormData) => {
        if (hasPendingItem) {
            toast({
                variant: "destructive",
                description: "Há um produto ainda não adicionado. Adicione ou limpe o campo antes de salvar.",
            });
            focusById(PRODUCT_SEARCH_ID);
            return;
        }

        try {
            setIsLoading(true);

            const orderData = {
                id: initialData?.id,
                customerId: data.customerId,
                pickupDate: data.pickupDate.toISOString(),
                orderLocal: data.orderLocal,
                observations: data.observations || "",
                addressId: data.addressId || null,
                products: data.products.map((p) => ({
                    productId: p.productId,
                    name: p.name,
                    unityType: p.unityType,
                    quantity: p.unityType === "UN" ? p.quantity : Math.round(p.quantity * 1000),
                    price: p.price,
                    subProducts: p.subProducts,
                })),
            };

            const endpoint = initialData?.id ? orderEndpoints.update(initialData?.id) : orderEndpoints.create();
            const method = initialData?.id ? "PUT" : "POST";

            const result = await fetch<{ id: string; number: string }>(endpoint, {
                method,
                body: JSON.stringify(orderData),
            });

            if (initialData?.id) {
                toast({ variant: "success", description: "Pedido atualizado com sucesso!" });
                form.reset(data);
                onSaved?.();
            } else if (result?.id) {
                const address = addresses.find((a) => a.id === data.addressId);
                setCreatedOrder({
                    number: result.number,
                    customerName: selectedCustomer?.name,
                    pickupDate: data.pickupDate,
                    deliveryAddress: address ? `${address.street}, ${address.number}` : undefined,
                    total: itemsSubtotal(data.products) + (address ? calculateDeliveryFee(address.distance) : 0),
                });
            }
        } catch (error) {
            console.error("Erro ao salvar pedido:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const startNewOrder = () => {
        form.reset(emptyOrderValues());
        setSelectedCustomer(null);
        setAddresses([]);
        setFormKey((key) => key + 1);
        setCreatedOrder(null);
    };

    return (
        <Form {...form}>
            <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)}>
                {isReadOnly && (
                    <div className="mb-4 flex items-center gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4">
                        <AlertTriangle className="h-5 w-5 flex-shrink-0 text-warning" />
                        <p className="text-sm font-medium">Este pedido já foi entregue e não pode ser editado.</p>
                    </div>
                )}
                <div key={formKey} className="[container:order-form/inline-size]">
                    <div
                        className={cn(
                            "flex flex-col gap-4",
                            isReadOnly
                                ? "mx-auto max-w-3xl"
                                : "split:grid split:grid-cols-[minmax(0,1fr)_clamp(22rem,38cqi,27rem)] split:grid-rows-[auto_auto_1fr] split:items-start"
                        )}
                    >
                        <OrderCustomerSection
                            form={form}
                            selectedCustomer={selectedCustomer}
                            onSelectedCustomerAction={setSelectedCustomer}
                            addresses={addresses}
                            onAddressesAction={setAddresses}
                            isEditMode={isEditMode}
                            isReadOnly={isReadOnly}
                        />

                        <div className="flex min-w-0 flex-col gap-4 split:col-start-1 split:row-span-3 split:row-start-1">
                            {!isReadOnly && (
                                <OrderEntrySection
                                    products={products}
                                    categories={categories}
                                    subProducts={subProducts}
                                    isMassasProductAction={isMassasProduct}
                                    onAddItemAction={(item) => append(item, { shouldFocus: false })}
                                    onPendingChangeAction={setHasPendingItem}
                                />
                            )}
                            <OrderItemsSection
                                form={form}
                                itemIds={fields.map((field) => field.id)}
                                products={products}
                                subProducts={subProducts}
                                isMassasProductAction={isMassasProduct}
                                onRemoveItemAction={remove}
                                isReadOnly={isReadOnly}
                            />
                        </div>

                        <OrderObservationsSection form={form} isReadOnly={isReadOnly} />
                        <OrderTotalsSection
                            form={form}
                            addresses={addresses}
                            isLoading={isLoading}
                            isEditingMode={isEditMode}
                            isReadOnly={isReadOnly}
                        />
                    </div>
                </div>
            </form>
            <OrderCreatedDialog order={createdOrder} onConfirmAction={startNewOrder} />
        </Form>
    );
}
