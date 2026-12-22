"use client";

import { Address, Category, Customer, Order, Product } from "@/domains";
import { useToast } from "@/hooks/use-toast";
import { useFetchClient } from "@/lib/fetch-client";
import { calculateDeliveryFee } from "@/lib/delivery-fee";
import { cn } from "@/lib/utils";
import { orderEndpoints } from "@/repository/orderRepository";
import { productEndpoints } from "@/repository/productRepository";
import { categoryEndpoints } from "@/repository/categoryRepository";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { CreatedOrderSummary, OrderCreatedDialog } from "./order-created-dialog";
import { OrderCustomerSection } from "./order-customer-section";
import { OrderMenuSection } from "./order-menu-section";
import { OrderSummarySection } from "./order-summary-section";
import { isDialogOpen } from "./keyboard";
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

    useEffect(() => {
        const loadProducts = async () => {
            try {
                const productsData = await fetch<{ products: Product[] }>(productEndpoints.list(1, ""));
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

    // Atualizar isVariablePrice nos produtos do pedido ao carregar catálogo (modo edição)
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
            formRef.current?.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
        };
        document.addEventListener("keydown", submitShortcut);
        return () => document.removeEventListener("keydown", submitShortcut);
    }, [isReadOnly]);

    const subProducts = useMemo(() => {
        const molhos = categories?.find((c) => c.name === "Molhos" || c.name === "Molho");
        return products
            .filter((p) => p.categoryId === molhos?.id)
            .map((p) => ({ productId: p.id as string, name: p.name }));
    }, [products, categories]);

    const isMassasProduct = useCallback(
        (product: Product) => {
            const massasCategory = categories?.find((c) => c.name === "Massas" || c.name === "Massa");
            return product.categoryId === massasCategory?.id;
        },
        [categories]
    );

    const onSubmit = async (data: OrderFormData) => {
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
                    quantity: p.unityType === "UN" ? p.quantity : p.quantity * 1000,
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
                const subtotal = data.products.reduce((sum, p) => sum + p.price * p.quantity, 0);
                setCreatedOrder({
                    number: result.number,
                    customerName: selectedCustomer?.name,
                    pickupDate: data.pickupDate,
                    deliveryAddress: address ? `${address.street}, ${address.number}` : undefined,
                    total: subtotal + (address ? calculateDeliveryFee(address.distance) : 0),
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
                    <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">
                        <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                        <p className="text-sm font-medium">Este pedido já foi entregue e não pode ser editado.</p>
                    </div>
                )}
                <div
                    key={formKey}
                    className={cn(
                        "grid h-full grid-cols-1 gap-4",
                        isReadOnly ? "mx-auto max-w-3xl" : "lg:grid-cols-[3fr_2fr]"
                    )}
                >
                    {!isReadOnly && (
                        <OrderMenuSection
                            form={form}
                            products={products}
                            categories={categories}
                            subProducts={subProducts}
                            isMassasProductAction={isMassasProduct}
                        />
                    )}

                    <div className="flex flex-col gap-4 lg:h-[calc(100vh-200px)]">
                        <OrderCustomerSection
                            form={form}
                            selectedCustomer={selectedCustomer}
                            onSelectedCustomerAction={setSelectedCustomer}
                            addresses={addresses}
                            onAddressesAction={setAddresses}
                            isEditMode={isEditMode}
                            isReadOnly={isReadOnly}
                        />

                        <OrderSummarySection
                            form={form}
                            products={products}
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
