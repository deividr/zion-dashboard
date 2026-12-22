import { formatCurrency, parseNumber } from "@/lib/utils";
import { OrderFormData } from ".";

export type OrderItem = OrderFormData["products"][number];

const UNIT_LABELS: Record<string, string> = { UN: "un", KG: "kg", LT: "L" };
const MIN_WEIGHT = 0.25;

const isUnit = (unityType: string) => unityType === "UN";

export function unitLabel(unityType: string): string {
    return UNIT_LABELS[unityType] ?? unityType.toLowerCase();
}

export function parseQuantity(text: string): number {
    return /^\d+([.,]\d{1,3})?$/.test(text.trim()) ? Number(text.trim().replace(",", ".")) : NaN;
}

export function formatQuantity(quantity: number): string {
    return quantity.toLocaleString("pt-BR", { maximumFractionDigits: 3, useGrouping: false });
}

export function quantityError(quantity: number, unityType: string): string | undefined {
    if (Number.isNaN(quantity)) return "Quantidade inválida";
    if (isUnit(unityType)) {
        return !Number.isInteger(quantity) || quantity < 1 ? "Informe um número inteiro a partir de 1" : undefined;
    }
    return quantity < MIN_WEIGHT ? `Mínimo de ${formatQuantity(MIN_WEIGHT)} ${unitLabel(unityType)}` : undefined;
}

export function stepQuantity(quantity: number, direction: 1 | -1, unityType: string): number {
    const step = isUnit(unityType) ? 1 : MIN_WEIGHT;
    const current = Number.isNaN(quantity) ? 0 : quantity;
    return Math.max(step, Number((current + direction * step).toFixed(3)));
}

export function parsePrice(text: string): number {
    return Number(parseNumber(text));
}

export function itemTotal({ price, quantity }: Pick<OrderItem, "price" | "quantity">): number {
    return Math.round(price * quantity);
}

export function itemsSubtotal(items: OrderItem[]): number {
    return items.reduce((sum, item) => sum + itemTotal(item), 0);
}

export function unitPriceLabel(price: number, unityType: string): string {
    return `${formatCurrency(price)}/${unitLabel(unityType)}`;
}
