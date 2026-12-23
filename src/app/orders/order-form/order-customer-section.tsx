"use client";

import { AddressForm } from "@/components/address-form";
import { CardHeaderWithIcon } from "@/components/card-header-with-icon";
import {
    Button,
    Calendar,
    Card,
    CardContent,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
    Input,
    Popover,
    PopoverContent,
    PopoverTrigger,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui";
import { Address, Customer } from "@/domains";
import { useToast } from "@/hooks/use-toast";
import { useFetchClient } from "@/lib/fetch-client";
import { cn, formatPhone, parseNumber } from "@/lib/utils";
import { customerEndpoints } from "@/repository/customerRepository";
import { CalendarIcon, ChevronDown, Loader2, MapPin, Phone, Plus, User } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { OrderFormData } from ".";
import { focusById, PHONE_INPUT_ID, PRODUCT_SEARCH_ID } from "./keyboard";

interface OrderCustomerSectionProps {
    form: UseFormReturn<OrderFormData>;
    selectedCustomer: Customer | null;
    onSelectedCustomerAction: (customer: Customer | null) => void;
    addresses: Address[];
    onAddressesAction: (addresses: Address[]) => void;
    isEditMode: boolean;
    isReadOnly?: boolean;
}

export function OrderCustomerSection({
    form,
    selectedCustomer,
    onSelectedCustomerAction,
    addresses,
    onAddressesAction,
    isEditMode,
    isReadOnly = false,
}: OrderCustomerSectionProps) {
    const { fetch } = useFetchClient();
    const { toast } = useToast();
    const router = useRouter();
    const searchParams = useSearchParams();
    const phoneFromUrl = searchParams.get("phone");
    const [customerPhone, setCustomerPhone] = useState("");
    const [isSearchingCustomer, setIsSearchingCustomer] = useState(false);
    const [customerNotFound, setCustomerNotFound] = useState(false);
    const [hasSearchedFromUrl, setHasSearchedFromUrl] = useState(false);
    const [isAddressFormOpen, setIsAddressFormOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(isEditMode);
    const lastSearchedPhone = useRef("");

    const customerId = form.watch("customerId");
    const pickupDate = form.watch("pickupDate");
    const addressId = form.watch("addressId");
    const selectedAddress = addresses.find((address) => address.id === addressId);
    const isCompactCollapsed = isCollapsed && !!selectedCustomer;

    useEffect(() => {
        if (!customerId) {
            onAddressesAction([]);
            return;
        }

        if (selectedCustomer?.id === customerId) {
            const loadAddresses = async () => {
                try {
                    const data = await fetch<{ customer: Customer; addresses: Address[] }>(
                        customerEndpoints.get(customerId)
                    );
                    onAddressesAction(data?.addresses || []);
                } catch (error) {
                    console.error("Erro ao carregar endereços:", error);
                }
            };
            loadAddresses();
            return;
        }

        const loadCustomerData = async () => {
            try {
                const data = await fetch<{ customer: Customer; addresses: Address[] }>(
                    customerEndpoints.get(customerId)
                );
                onAddressesAction(data?.addresses || []);

                if (!selectedCustomer) {
                    onSelectedCustomerAction(data?.customer || null);
                }
            } catch (error) {
                console.error("Erro ao carregar endereços:", error);
            }
        };

        loadCustomerData();
    }, [customerId, fetch, form, selectedCustomer, onAddressesAction, onSelectedCustomerAction]);

    useEffect(() => {
        if (selectedCustomer?.phone) {
            setCustomerPhone(selectedCustomer.phone);
            lastSearchedPhone.current = parseNumber(selectedCustomer.phone);
        }
    }, [selectedCustomer]);

    const handleClearCustomer = () => {
        if (!isEditMode) {
            lastSearchedPhone.current = "";
            onSelectedCustomerAction(null);
            form.setValue("customerId", "");
            onAddressesAction([]);
            form.setValue("addressId", "");
            setCustomerNotFound(false);
            form.clearErrors("customerId");
        }
    };

    const handleSearchCustomerByPhone = async (phone: string, { advanceFocus = false } = {}) => {
        const cleanPhone = parseNumber(phone);
        lastSearchedPhone.current = cleanPhone;

        if (cleanPhone.length < 10) {
            form.setValue("customerId", "");
            form.trigger("customerId");
            setCustomerNotFound(false);
            return;
        }

        setIsSearchingCustomer(true);
        setCustomerNotFound(false);

        try {
            const data = await fetch<{ customers: Customer[] }>(customerEndpoints.findByPhone(cleanPhone));

            const customer = data?.customers?.[0];

            if (customer) {
                // Primeiro define o customerId para evitar que o useEffect sobrescreva
                form.setValue("customerId", customer.id || "");
                form.clearErrors("customerId");

                onSelectedCustomerAction(customer);

                const customerData = await fetch<{ customer: Customer; addresses: Address[] }>(
                    customerEndpoints.get(customer.id || "")
                );
                onAddressesAction(customerData?.addresses || []);

                if (!isEditMode) {
                    form.setValue("addressId", "");
                }

                setCustomerNotFound(false);
                setIsCollapsed(true);
                if (advanceFocus) focusById(PRODUCT_SEARCH_ID);
            } else {
                onSelectedCustomerAction(null);
                form.setValue("customerId", "");
                onAddressesAction([]);
                form.setValue("addressId", "");
                setCustomerNotFound(true);
                form.setError("customerId", {
                    type: "manual",
                    message: "Cliente não encontrado com este telefone",
                });
            }
        } catch (error) {
            console.error("Erro ao buscar cliente:", error);
            onSelectedCustomerAction(null);
            form.setValue("customerId", "");
            onAddressesAction([]);
            form.setValue("addressId", "");
            setCustomerNotFound(true);
            form.setError("customerId", {
                type: "manual",
                message: "Erro ao buscar cliente",
            });
            toast({
                variant: "destructive",
                description: "Erro ao buscar cliente",
            });
        } finally {
            setIsSearchingCustomer(false);
        }
    };

    const handleAddressCreated = async (address: Address) => {
        if (!address.id) return;
        const previous = address.isDefault ? addresses.map((a) => ({ ...a, isDefault: false })) : addresses;
        onAddressesAction([...previous, address]);
        form.setValue("addressId", address.id, { shouldDirty: true });
    };

    const searchIfPhoneChanged = (options?: { advanceFocus: boolean }) => {
        if (isEditMode || isReadOnly || isSearchingCustomer) return;
        const cleanPhone = parseNumber(customerPhone);
        if (cleanPhone && cleanPhone === lastSearchedPhone.current && selectedCustomer && options?.advanceFocus) {
            focusById(PRODUCT_SEARCH_ID);
            return;
        }
        if (!cleanPhone || cleanPhone === lastSearchedPhone.current) return;
        handleSearchCustomerByPhone(cleanPhone, options);
    };

    const handleCreateNewCustomer = () => {
        const cleanPhone = parseNumber(customerPhone);
        router.push(`/customers/new?phone=${cleanPhone}&returnToOrder=true`);
    };

    useEffect(() => {
        if (phoneFromUrl && !isEditMode && !hasSearchedFromUrl && !selectedCustomer) {
            const cleanPhone = parseNumber(phoneFromUrl);
            setCustomerPhone(cleanPhone);
            setHasSearchedFromUrl(true);
            handleSearchCustomerByPhone(cleanPhone, { advanceFocus: true });
            setTimeout(() => {
                router.replace("/orders/new", { scroll: false });
            }, 500);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [phoneFromUrl, isEditMode, hasSearchedFromUrl, selectedCustomer]);

    return (
        <Card className="flex-shrink-0">
            <CardHeaderWithIcon
                icon={User}
                title="Identificação do Cliente"
                className="compact:px-4"
                action={
                    selectedCustomer && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="-my-2 hidden touch:h-11 touch:w-11 compact:inline-flex"
                            aria-expanded={!isCompactCollapsed}
                            aria-label={isCompactCollapsed ? "Mostrar dados do cliente" : "Recolher dados do cliente"}
                            onClick={() => setIsCollapsed(!isCollapsed)}
                        >
                            <ChevronDown className={cn("transition-transform", !isCompactCollapsed && "rotate-180")} />
                        </Button>
                    )
                }
            />
            {isCompactCollapsed && (
                <CardContent className="hidden compact:block compact:px-4">
                    <p className="truncate font-semibold">{selectedCustomer.name}</p>
                    <p className="text-sm text-muted-foreground">
                        {addressId ? "Entrega" : "Retirada"} · {pickupDate.toLocaleDateString("pt-BR")}
                    </p>
                </CardContent>
            )}
            <CardContent className={cn("space-y-4 compact:px-4", isCompactCollapsed && "compact:hidden")}>
                {selectedCustomer && <p className="truncate text-lg font-semibold">{selectedCustomer.name}</p>}

                <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                        control={form.control}
                        name="customerId"
                        render={() => (
                            <FormItem>
                                <FormLabel className="flex items-center gap-2 text-sm">
                                    <Phone className="h-4 w-4" />
                                    Telefone
                                </FormLabel>
                                <FormControl>
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <Input
                                                id={PHONE_INPUT_ID}
                                                autoFocus={!isEditMode && !isReadOnly && !phoneFromUrl}
                                                value={formatPhone(customerPhone)}
                                                onChange={(e) => {
                                                    const rawValue = parseNumber(e.target.value);
                                                    setCustomerPhone(rawValue);
                                                    if (!isEditMode && selectedCustomer) {
                                                        handleClearCustomer();
                                                    }
                                                }}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") {
                                                        e.preventDefault();
                                                        searchIfPhoneChanged({ advanceFocus: true });
                                                    }
                                                }}
                                                onBlur={() => searchIfPhoneChanged()}
                                                placeholder="(00) 00000-0000"
                                                inputMode="tel"
                                                disabled={isEditMode || isReadOnly}
                                                readOnly={isEditMode || isReadOnly || isSearchingCustomer}
                                                className={cn(
                                                    "touch:h-11 touch:px-2 touch:md:text-base",
                                                    isSearchingCustomer && "pr-9",
                                                    (isEditMode || isReadOnly) && "cursor-not-allowed bg-muted"
                                                )}
                                            />
                                            {isSearchingCustomer && (
                                                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                                                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                                </span>
                                            )}
                                        </div>
                                        {customerNotFound && !isEditMode && (
                                            <Button
                                                type="button"
                                                variant="default"
                                                className="w-full touch:h-11"
                                                onClick={handleCreateNewCustomer}
                                            >
                                                <Plus />
                                                Novo Cliente
                                            </Button>
                                        )}
                                    </div>
                                </FormControl>
                                <FormMessage />
                                {!selectedCustomer && !customerNotFound && (
                                    <p className="text-xs text-muted-foreground">
                                        A busca acontece ao teclar Enter ou sair do campo
                                    </p>
                                )}
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="pickupDate"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel className="flex items-center gap-2 text-sm">
                                    <CalendarIcon className="h-4 w-4" />
                                    Data de Retirada
                                </FormLabel>
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <FormControl>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                disabled={isReadOnly}
                                                className={cn(
                                                    "w-full justify-start text-left font-normal touch:h-11",
                                                    !field.value && "text-muted-foreground",
                                                    isReadOnly && "cursor-not-allowed bg-muted"
                                                )}
                                            >
                                                {field.value
                                                    ? field.value.toLocaleDateString("pt-BR")
                                                    : "Selecione a data"}
                                            </Button>
                                        </FormControl>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0" align="start">
                                        <Calendar
                                            mode="single"
                                            selected={field.value}
                                            onSelect={(date) => date && field.onChange(date)}
                                            captionLayout="dropdown"
                                        />
                                    </PopoverContent>
                                </Popover>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                {selectedCustomer && (
                    <FormField
                        control={form.control}
                        name="addressId"
                        render={({ field }) => (
                            <FormItem>
                                <div className="flex items-center justify-between">
                                    <FormLabel className="flex items-center gap-2 text-sm">
                                        <MapPin className="h-4 w-4" />
                                        Endereço de Entrega
                                    </FormLabel>
                                    {!isReadOnly && addresses.length > 0 && (
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            className="h-auto p-0 touch:h-11"
                                            onClick={() => setIsAddressFormOpen(true)}
                                        >
                                            <Plus className="mr-1 h-3 w-3" />
                                            Novo endereço
                                        </Button>
                                    )}
                                </div>
                                {!isReadOnly && addresses.length === 0 ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full border-dashed touch:h-11"
                                        onClick={() => setIsAddressFormOpen(true)}
                                    >
                                        <Plus className="mr-2 h-4 w-4" />
                                        Cadastrar endereço de entrega
                                    </Button>
                                ) : (
                                    <Select
                                        onValueChange={(value) => {
                                            field.onChange(value === "none" ? "" : value);
                                        }}
                                        value={field.value || "none"}
                                        disabled={isReadOnly}
                                    >
                                        <FormControl>
                                            <SelectTrigger className="touch:h-11">
                                                <SelectValue placeholder="Selecione...">
                                                    {selectedAddress ? (
                                                        `${selectedAddress.street}, ${selectedAddress.number} - ${selectedAddress.neighborhood}`
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            Não é entrega (Retirada)
                                                        </span>
                                                    )}
                                                </SelectValue>
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="none">
                                                <span className="text-muted-foreground">Não é entrega (Retirada)</span>
                                            </SelectItem>
                                            {addresses.length > 0 ? (
                                                addresses.map((address) => (
                                                    <SelectItem key={address.id} value={address.id || ""}>
                                                        <div className="text-xs">
                                                            <p className="font-medium">
                                                                {address.street}, {address.number}
                                                            </p>
                                                            <p className="text-muted-foreground">
                                                                {address.neighborhood}
                                                            </p>
                                                        </div>
                                                    </SelectItem>
                                                ))
                                            ) : (
                                                <SelectItem value="no-address" disabled>
                                                    <span className="text-muted-foreground">
                                                        Nenhum endereço cadastrado
                                                    </span>
                                                </SelectItem>
                                            )}
                                        </SelectContent>
                                    </Select>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                )}
            </CardContent>

            {selectedCustomer && !isReadOnly && (
                <div onSubmit={(e) => e.stopPropagation()}>
                    <AddressForm
                        isOpen={isAddressFormOpen}
                        onOpenChangeAction={setIsAddressFormOpen}
                        onSubmitAction={handleAddressCreated}
                        isEditing={false}
                        customer={selectedCustomer}
                    />
                </div>
            )}
        </Card>
    );
}
