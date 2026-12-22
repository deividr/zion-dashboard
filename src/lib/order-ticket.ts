import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Order } from "@/domains";
import { calculateDeliveryFee } from "@/lib/delivery-fee";

export interface OrderTicketData {
    orderNumber: string;
    date: string;
    pickupDate?: string;
    pickupLabel?: "ENTREGA" | "RETIRA";
    customerName?: string;
    customerPhone?: string;
    items: Array<{
        name: string;
        quantity: number;
        unit: string;
        total: number;
        sauces?: string[];
    }>;
    subtotal: number;
    deliveryFee?: number;
    total: number;
    observations?: string;
    paymentMethod?: string;
}

export interface MeatTicketData {
    orderNumber: string;
    customerName?: string;
    fulfillment: "ENTREGA" | "RETIRADA";
    items: Array<{ name: string; quantity: number; unit: string }>;
}

export function orderToTicketData(order: Order): OrderTicketData {
    const subtotal = order.products.reduce((acc, p) => acc + lineTotal(p.unityType, p.price, p.quantity), 0);
    const deliveryFee = order.address ? calculateDeliveryFee(order.address.distance) : undefined;

    return {
        orderNumber: order.number.toString().padStart(4, "0"),
        date: new Date(order.createdAt).toLocaleString("pt-BR"),
        pickupDate: formatPickupDate(new Date(order.pickupDate)),
        pickupLabel: order.address ? "ENTREGA" : "RETIRA",
        customerName: order.customer?.name,
        customerPhone: order.customer?.phone,
        items: order.products.map((p) => ({
            name: p.name,
            ...ticketQuantity(p.unityType, p.quantity),
            total: lineTotal(p.unityType, p.price, p.quantity),
            sauces: p.subProducts?.flatMap((sauce) => sauce.name ?? []),
        })),
        subtotal,
        deliveryFee,
        total: subtotal + (deliveryFee ?? 0),
        observations: order.observations,
        // Fixo por ora: o pedido ainda não tem forma de pagamento no backend.
        // Serve de lembrete para o entregador cobrar na entrega.
        paymentMethod: "Pendente",
    };
}

export function orderToMeatTicketData(order: Order, meatProductIds: Set<string>): MeatTicketData | null {
    const meats = order.products.filter((p) => meatProductIds.has(p.productId));
    if (meats.length === 0) return null;

    return {
        orderNumber: order.number.toString().padStart(4, "0"),
        customerName: order.customer?.name,
        fulfillment: order.address ? "ENTREGA" : "RETIRADA",
        items: meats.map((p) => ({ name: p.name, ...ticketQuantity(p.unityType, p.quantity) })),
    };
}

function formatPickupDate(date: Date): string {
    const weekday = format(date, "EEEE", { locale: ptBR }).slice(0, 3);
    return `${format(date, "dd/MM/yyyy")} (${weekday})`.toUpperCase();
}

function lineTotal(unityType: string, unitPrice: number, quantity: number): number {
    return unityType === "UN" ? unitPrice * quantity : Math.round((unitPrice * quantity) / 1000);
}

function ticketQuantity(unityType: string, quantity: number): { quantity: number; unit: string } {
    if (unityType === "UN") return { quantity, unit: "un" };
    return unityType === "LT" ? scaleUnit(quantity, "ml", "L") : scaleUnit(quantity, "g", "kg");
}

function scaleUnit(quantity: number, unit: string, thousandUnit: string): { quantity: number; unit: string } {
    return quantity >= 1000 ? { quantity: quantity / 1000, unit: thousandUnit } : { quantity, unit };
}
