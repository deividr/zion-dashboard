import { endOfMonth, endOfWeek, format, startOfMonth, startOfWeek, subMonths, subWeeks } from "date-fns";

export type ReportPeriodPreset = "this-week" | "last-week" | "this-month" | "last-month" | "custom";

export interface ReportPeriod {
    preset: ReportPeriodPreset;
    from: Date;
    to: Date;
}

export const reportPeriodPresets: { value: Exclude<ReportPeriodPreset, "custom">; label: string }[] = [
    { value: "this-week", label: "Esta semana" },
    { value: "last-week", label: "Semana passada" },
    { value: "this-month", label: "Este mês" },
    { value: "last-month", label: "Mês passado" },
];

const weekOptions = { weekStartsOn: 1 } as const;

export function presetPeriod(preset: Exclude<ReportPeriodPreset, "custom">, today = new Date()): ReportPeriod {
    switch (preset) {
        case "this-week":
            return { preset, from: startOfWeek(today, weekOptions), to: endOfWeek(today, weekOptions) };
        case "last-week": {
            const lastWeek = subWeeks(today, 1);
            return { preset, from: startOfWeek(lastWeek, weekOptions), to: endOfWeek(lastWeek, weekOptions) };
        }
        case "this-month":
            return { preset, from: startOfMonth(today), to: endOfMonth(today) };
        case "last-month": {
            const lastMonth = subMonths(today, 1);
            return { preset, from: startOfMonth(lastMonth), to: endOfMonth(lastMonth) };
        }
    }
}

export function toReportDate(date: Date) {
    return format(date, "yyyy-MM-dd");
}

export function parseReportDate(value: string) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
}

export function formatReportQuantity(unityType: string, quantity: number) {
    if (unityType === "UN") return `${quantity.toLocaleString("pt-BR")} un`;
    const unit = unityType === "LT" ? "L" : "kg";
    return `${(quantity / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 3 })} ${unit}`;
}

const compactCurrency = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1,
});

export function formatCompactCurrency(cents: number) {
    return compactCurrency.format(cents / 100);
}
