import { Codepage, encodeText, toCodepage } from "./codepage";

const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a;

export type CommandSet = "escpos" | "daruma";

export interface EscPosOptions {
    width?: number;
    codepage?: string;
    commandSet?: CommandSet;
    leftMargin?: number;
}

// Comando ESC t n para selecionar a tabela de caracteres na impressora.
const CODEPAGE_COMMAND: Record<Codepage, number> = {
    cp437: 0x00,
    cp850: 0x02,
    cp860: 0x03,
    cp1252: 0x10,
};

// Na Daruma em 80mm a 48ª coluna sai fora do papel; 46 deixa folga de uma coluna.
const COLUMNS_BY_PAPER_WIDTH: Record<58 | 80, number> = {
    58: 32,
    80: 46,
};

export function columnsForPaperWidth(paperWidth: 58 | 80): number {
    return COLUMNS_BY_PAPER_WIDTH[paperWidth];
}

export class EscPosEncoder {
    private bytes: number[] = [];
    private width: number;
    private currentCodepage: Codepage;
    private commandSet: CommandSet;
    private leftMargin: number;
    private doubleWidthOn = false;

    constructor(options: EscPosOptions = {}) {
        this.width = options.width || COLUMNS_BY_PAPER_WIDTH[80];
        this.currentCodepage = toCodepage(options.codepage || "cp850");
        this.commandSet = options.commandSet ?? "escpos";
        this.leftMargin = options.leftMargin ?? 0;
    }

    private raw(...values: number[]): this {
        for (const value of values) {
            this.bytes.push(value & 0xff);
        }
        return this;
    }

    initialize(): this {
        return this.raw(ESC, 0x40);
    }

    setCodepage(codepage: string): this {
        const cp = toCodepage(codepage);
        this.currentCodepage = cp;
        return this.raw(ESC, 0x74, CODEPAGE_COMMAND[cp]);
    }

    codepage(codepage: string): this {
        return this.setCodepage(codepage);
    }

    text(text: string): this {
        return this.raw(...encodeText(text, this.currentCodepage));
    }

    newline(): this {
        return this.raw(LF);
    }

    line(text: string): this {
        const indent = this.doubleWidthOn ? Math.ceil(this.leftMargin / 2) : this.leftMargin;
        return this.text(" ".repeat(indent) + text).newline();
    }

    alignCenter(): this {
        return this.raw(ESC, 0x61, 0x01);
    }

    alignLeft(): this {
        return this.raw(ESC, 0x61, 0x00);
    }

    alignRight(): this {
        return this.raw(ESC, 0x61, 0x02);
    }

    bold(on: boolean = true): this {
        return this.raw(ESC, 0x45, on ? 0x01 : 0x00);
    }

    underline(on: boolean = true): this {
        return this.raw(ESC, 0x2d, on ? 0x01 : 0x00);
    }

    doubleHeight(on: boolean = true): this {
        return this.raw(ESC, 0x21, on ? 0x10 : 0x00);
    }

    doubleWidth(on: boolean = true): this {
        this.doubleWidthOn = on;
        return this.raw(ESC, 0x21, on ? 0x20 : 0x00);
    }

    printMode({
        doubleWidth = false,
        doubleHeight = false,
        emphasized = false,
    }: { doubleWidth?: boolean; doubleHeight?: boolean; emphasized?: boolean } = {}): this {
        this.doubleWidthOn = doubleWidth;
        const flags = (emphasized ? 0x08 : 0) | (doubleHeight ? 0x10 : 0) | (doubleWidth ? 0x20 : 0);
        return this.raw(ESC, 0x21, flags);
    }

    big(on: boolean = true): this {
        this.doubleWidthOn = on;
        return this.raw(ESC, 0x21, on ? 0x30 : 0x00);
    }

    feed(lines: number = 1): this {
        for (let i = 0; i < lines; i++) {
            this.raw(LF);
        }
        return this;
    }

    cutPartial(): this {
        // A DR800 no modo Daruma não reconhece GS V e imprime lixo no lugar do corte.
        if (this.commandSet === "daruma") {
            return this.raw(ESC, 0x6d);
        }
        return this.raw(GS, 0x56, 0x01);
    }

    cutFull(): this {
        return this.raw(GS, 0x56, 0x00);
    }

    cut(): this {
        this.feed(3);
        return this.cutPartial();
    }

    openCashDrawer(): this {
        return this.raw(ESC, 0x70, 0x00, 0x19, 0xfa);
    }

    qrcode(data: string): this {
        const bytes = encodeText(data, this.currentCodepage);
        const len = bytes.length + 3;
        const pL = len % 256;
        const pH = Math.floor(len / 256);
        return this.raw(GS, 0x6b, 0x51, 0x00, pL, pH, ...bytes);
    }

    encode(): string {
        return this.toHex();
    }

    toBytes(): Uint8Array {
        return Uint8Array.from(this.bytes);
    }

    toHex(): string {
        return this.bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
    }
}

export function createReceipt(data: {
    storeName: string;
    address?: string;
    phone?: string;
    orderNumber: string;
    date: string;
    pickupDate?: string;
    pickupLabel?: string;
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
    cutPaper?: boolean;
    openDrawer?: boolean;
    width?: number;
    codepage?: string;
    commandSet?: CommandSet;
    leftMargin?: number;
}): string {
    const leftMargin = data.leftMargin ?? 0;
    const width = (data.width ?? COLUMNS_BY_PAPER_WIDTH[80]) - leftMargin;
    const codepage = toCodepage(data.codepage || "cp850");

    // Colunas da tabela de itens dimensionadas pela largura do papel.
    const valueCol = width >= 42 ? 10 : 8;
    const qtyCol = width >= 42 ? 10 : 9;
    const nameCol = width - valueCol - qtyCol;
    // Largura da coluna esquerda dos totais (label) = tudo menos o valor.
    const labelCol = width - valueCol;

    const commandSet = data.commandSet ?? "escpos";
    const encoder = new EscPosEncoder({ width, codepage, commandSet, leftMargin });

    encoder.initialize();
    // No modo Daruma o ESC t é ignorado: a impressora fica em Latin-1, por isso a codepage vem da configuração.
    if (commandSet === "escpos") {
        encoder.codepage(codepage);
    }

    // Centraliza com espaços: na Daruma o ESC a engole o texto que vem depois.
    encoder
        .big(true)
        .line(centerText(data.storeName, Math.floor(width / 2)))
        .big(false);

    if (data.address) {
        encoder.line(centerText(data.address, width));
    }
    if (data.phone) {
        encoder.line(centerText(data.phone, width));
    }

    encoder.line("-".repeat(width));

    encoder
        .printMode({ doubleWidth: true, doubleHeight: true, emphasized: true })
        .line(centerText(data.orderNumber, Math.floor(width / 2)));

    if (data.pickupDate) {
        encoder
            .printMode({ doubleHeight: true, emphasized: true })
            .line(`${data.pickupLabel ?? "RETIRA"}: ${data.pickupDate}`);
    }

    encoder.printMode().line("-".repeat(width));

    encoder.line(`Pedido em: ${data.date}`);

    if (data.customerName) {
        encoder.line(`Cliente: ${data.customerName}`);
    }
    if (data.customerPhone) {
        encoder.line(`Tel: ${data.customerPhone}`);
    }

    encoder.feed(1).line("-".repeat(width));

    encoder.line("PRODUTO".padEnd(nameCol) + "QTD".padStart(qtyCol) + "VALOR".padStart(valueCol));

    encoder.line("-".repeat(width));

    for (const item of data.items) {
        const maxName = nameCol - 2;
        const name = item.name.length > maxName ? item.name.substring(0, maxName) + ".." : item.name;
        const qty = formatQuantity(item.quantity, item.unit);
        const total = formatCurrency(item.total);
        encoder.line(name.padEnd(nameCol) + qty.padStart(qtyCol) + total.padStart(valueCol));
        item.sauces?.forEach((sauce) => encoder.line(`  + ${sauce}`.substring(0, width)));
    }

    encoder.line("-".repeat(width));

    encoder.line("SUBTOTAL:".padEnd(labelCol) + formatCurrency(data.subtotal).padStart(valueCol));

    if (data.deliveryFee && data.deliveryFee > 0) {
        encoder.line("TAXA ENTREGA:".padEnd(labelCol) + formatCurrency(data.deliveryFee).padStart(valueCol));
    }

    encoder
        .bold(true)
        .line("TOTAL:".padEnd(labelCol) + formatCurrency(data.total).padStart(valueCol))
        .bold(false);

    if (data.observations) {
        encoder.feed(1).bold(true).line("OBS:").bold(false);
        encoder.line(data.observations);
    }

    if (data.paymentMethod) {
        encoder.line(`Pagamento: ${data.paymentMethod}`);
    }

    encoder.feed(3).line(centerText("Obrigado pela preferência!", width));

    if (data.cutPaper !== false) {
        encoder.cut();
    }

    if (data.openDrawer) {
        encoder.openCashDrawer();
    }

    return encoder.toHex();
}

export function createMeatTicket(data: {
    orderNumber: string;
    customerName?: string;
    fulfillment: string;
    items: Array<{ name: string; quantity: number; unit: string }>;
    cutPaper?: boolean;
    width?: number;
    codepage?: string;
    commandSet?: CommandSet;
    leftMargin?: number;
}): string {
    const leftMargin = data.leftMargin ?? 0;
    const width = (data.width ?? COLUMNS_BY_PAPER_WIDTH[80]) - leftMargin;
    const codepage = toCodepage(data.codepage || "cp850");
    const qtyCol = width >= 42 ? 10 : 9;
    const nameCol = width - qtyCol;

    const commandSet = data.commandSet ?? "escpos";
    const encoder = new EscPosEncoder({ width, codepage, commandSet, leftMargin });

    encoder.initialize();
    if (commandSet === "escpos") {
        encoder.codepage(codepage);
    }

    encoder
        .printMode({ doubleWidth: true, doubleHeight: true, emphasized: true })
        .line(centerText(data.orderNumber, Math.floor(width / 2)));

    if (data.customerName) {
        encoder.printMode({ doubleHeight: true, emphasized: true }).line(data.customerName);
    }

    encoder
        .printMode()
        .line("=".repeat(width))
        .printMode({ doubleWidth: true, doubleHeight: true, emphasized: true })
        .line(centerText(`>> ${data.fulfillment} <<`, Math.floor(width / 2)))
        .printMode()
        .line("=".repeat(width));

    encoder.line("CARNE".padEnd(nameCol) + "QTD".padStart(qtyCol));
    encoder.line("-".repeat(width));

    for (const item of data.items) {
        const maxName = nameCol - 2;
        const name = item.name.length > maxName ? item.name.substring(0, maxName) + ".." : item.name;
        encoder.line(name.padEnd(nameCol) + formatQuantity(item.quantity, item.unit).padStart(qtyCol));
    }

    if (data.cutPaper !== false) {
        encoder.cut();
    }

    return encoder.toHex();
}

export function hexToBytes(hex: string): Uint8Array {
    const clean = hex.trim();

    if (clean.length % 2 !== 0) {
        throw new Error("String hexadecimal com número ímpar de dígitos");
    }
    if (!/^[0-9a-fA-F]*$/.test(clean)) {
        throw new Error("String hexadecimal contém caracteres inválidos");
    }

    const bytes = new Uint8Array(clean.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(clean.substring(i * 2, i * 2 + 2), 16);
    }
    return bytes;
}

export function formatQuantity(quantity: number, unit: string): string {
    return `${quantity.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} ${unit}`;
}

function centerText(text: string, columns: number): string {
    const padding = Math.max(0, Math.floor((columns - text.length) / 2));
    return " ".repeat(padding) + text;
}

function formatCurrency(cents: number): string {
    return (cents / 100).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}
