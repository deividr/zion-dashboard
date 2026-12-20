import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Order } from "@/domains";

export interface OrderTicketData {
    orderNumber: string;
    date: string;
    pickupDate?: string;
    customerName?: string;
    customerPhone?: string;
    items: Array<{
        name: string;
        quantity: number;
        unit: string;
        price: number;
    }>;
    subtotal: number;
    deliveryFee?: number;
    total: number;
    observations?: string;
    paymentMethod?: string;
}

// Taxa de entrega: R$ 5,00 por km percorrido (valores em centavos).
const DELIVERY_FEE_PER_KM = 500;

/** Converte um pedido no formato que o cupom ESC/POS espera. */
export function orderToTicketData(order: Order): OrderTicketData {
    const subtotal = order.products.reduce((acc, p) => acc + p.price, 0);
    const deliveryFee = order.address?.distance ? Math.round(order.address.distance * DELIVERY_FEE_PER_KM) : undefined;

    return {
        orderNumber: order.number.toString().padStart(4, "0"),
        date: new Date(order.createdAt).toLocaleString("pt-BR"),
        pickupDate: formatPickupDate(new Date(order.pickupDate)),
        customerName: order.customer?.name,
        customerPhone: order.customer?.phone,
        items: order.products.map((p) => ({
            name: p.name,
            ...ticketQuantity(p.unityType, p.quantity),
            price: p.price,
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

function formatPickupDate(date: Date): string {
    const weekday = format(date, "EEEE", { locale: ptBR }).slice(0, 3);
    return `${format(date, "dd/MM/yyyy")} (${weekday})`.toUpperCase();
}

function ticketQuantity(unityType: string, quantity: number): { quantity: number; unit: string } {
    if (unityType === "UN") return { quantity, unit: "un" };
    return unityType === "LT" ? scaleUnit(quantity, "ml", "L") : scaleUnit(quantity, "g", "kg");
}

function scaleUnit(quantity: number, unit: string, thousandUnit: string): { quantity: number; unit: string } {
    return quantity >= 1000 ? { quantity: quantity / 1000, unit: thousandUnit } : { quantity, unit };
}
