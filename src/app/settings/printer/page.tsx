"use client";

import { useEffect, useState } from "react";
import { Printer, Settings2, Usb } from "lucide-react";
import { OrderTicketPreview } from "@/components/printer/order-ticket-preview";
import { PrintQueueCard } from "@/components/printer/print-queue-card";
import {
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Input,
    Label,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import type { CommandSet } from "@/lib/esc-pos";
import {
    authorizePrinter,
    BAUD_RATE_OPTIONS,
    describePort,
    getBaudRate,
    getGrantedPort,
    isWebSerialSupported,
    setBaudRate,
} from "@/lib/web-serial";
import { useHeaderStore } from "@/stores/header-store";
import { usePrinterStore } from "@/stores/printer-store";

const LEFT_MARGIN_OPTIONS = [0, 1, 2, 3, 4];

export default function PrinterSettingsPage() {
    const { config, setConfig } = usePrinterStore();
    const setTitle = useHeaderStore((state) => state.setTitle);
    const { toast } = useToast();

    const [serialSupported, setSerialSupported] = useState(true);
    const [baudRate, setBaudRateState] = useState<number>(9600);
    const [portLabel, setPortLabel] = useState<string | null>(null);

    useEffect(() => {
        setTitle(["Configurações", "Impressora"]);
    }, [setTitle]);

    useEffect(() => {
        usePrinterStore.persist.rehydrate();
        // `navigator` e `localStorage` só existem no cliente.
        setSerialSupported(isWebSerialSupported());
        setBaudRateState(getBaudRate());
        getGrantedPort().then((port) => setPortLabel(port ? describePort(port) : null));
    }, []);

    const handleAuthorize = async () => {
        try {
            const port = await authorizePrinter();
            setPortLabel(describePort(port));
            toast({ description: "Impressora autorizada!" });
        } catch (err) {
            if (err instanceof DOMException && err.name === "NotFoundError") return;
            toast({
                variant: "destructive",
                description: err instanceof Error ? err.message : "Erro ao autorizar impressora",
            });
        }
    };

    const handleBaudRateChange = (value: string) => {
        const parsed = parseInt(value);
        setBaudRateState(parsed);
        setBaudRate(parsed);
    };

    return (
        <div className="flex flex-col gap-10">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Printer className="h-5 w-5" />
                        Configurações da Impressora
                    </CardTitle>
                    <CardDescription>
                        Imprime direto na porta COM da impressora. Use Chrome ou Edge; não precisa instalar nada.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
                        <div>
                            <p className="font-medium">Impressora</p>
                            <p className="text-sm text-muted-foreground">
                                {!serialSupported
                                    ? "Web Serial indisponível neste navegador. Use Chrome ou Edge, em HTTPS."
                                    : portLabel
                                      ? `Autorizada: ${portLabel}`
                                      : "Nenhuma impressora autorizada"}
                            </p>
                        </div>
                        <Button variant="outline" onClick={handleAuthorize} disabled={!serialSupported}>
                            <Usb className="h-4 w-4" />
                            {portLabel ? "Trocar impressora" : "Autorizar impressora"}
                        </Button>
                    </div>

                    <div className="flex items-start space-x-3 rounded-lg border p-4">
                        <Checkbox
                            id="print-queue-enabled"
                            className="mt-0.5"
                            checked={config.printQueueEnabled}
                            disabled={!serialSupported}
                            onCheckedChange={(checked) => setConfig({ printQueueEnabled: checked as boolean })}
                        />
                        <div className="space-y-1">
                            <Label htmlFor="print-queue-enabled">Imprimir a fila de pedidos neste computador</Label>
                            <p className="text-sm text-muted-foreground">
                                Ligue só no computador da impressora. Os pedidos salvos em qualquer aparelho saem aqui
                                enquanto alguma página do dashboard estiver aberta.
                            </p>
                        </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="paper-width">Largura do Papel</Label>
                            <Select
                                value={config.paperWidth.toString()}
                                onValueChange={(value) => setConfig({ paperWidth: parseInt(value) as 58 | 80 })}
                            >
                                <SelectTrigger id="paper-width">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="58">58mm</SelectItem>
                                    <SelectItem value="80">80mm</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="copies">Cópias</Label>
                            <Input
                                id="copies"
                                type="number"
                                min={1}
                                max={10}
                                value={config.copies}
                                onChange={(e) => setConfig({ copies: parseInt(e.target.value) || 1 })}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="command-set">Conjunto de comandos</Label>
                            <Select
                                value={config.commandSet}
                                onValueChange={(value) => setConfig({ commandSet: value as CommandSet })}
                            >
                                <SelectTrigger id="command-set">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="escpos">ESC/POS (Bematech e similares)</SelectItem>
                                    <SelectItem value="daruma">Daruma (DR800 em modo Daruma)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="left-margin">Margem esquerda</Label>
                            <Select
                                value={config.leftMargin.toString()}
                                onValueChange={(value) => setConfig({ leftMargin: parseInt(value) })}
                            >
                                <SelectTrigger id="left-margin">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {LEFT_MARGIN_OPTIONS.map((columns) => (
                                        <SelectItem key={columns} value={columns.toString()}>
                                            {columns === 0
                                                ? "Nenhuma"
                                                : `${columns} ${columns === 1 ? "coluna" : "colunas"}`}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="codepage">Codificação</Label>
                            <Select value={config.codepage} onValueChange={(value) => setConfig({ codepage: value })}>
                                <SelectTrigger id="codepage">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cp850">CP850 (Latin1)</SelectItem>
                                    <SelectItem value="cp437">CP437 (USA)</SelectItem>
                                    <SelectItem value="cp860">CP860 (Português)</SelectItem>
                                    <SelectItem value="cp1252">Windows-1252</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="baud-rate">Baud rate</Label>
                            <Select
                                value={baudRate.toString()}
                                onValueChange={handleBaudRateChange}
                                disabled={!serialSupported}
                            >
                                <SelectTrigger id="baud-rate">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {BAUD_RATE_OPTIONS.map((rate) => (
                                        <SelectItem key={rate} value={rate.toString()}>
                                            {rate}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <Label>Opções de Impressão</Label>
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="cut-paper"
                                    checked={config.cutPaper}
                                    onCheckedChange={(checked) => setConfig({ cutPaper: checked as boolean })}
                                />
                                <Label htmlFor="cut-paper" className="font-normal">
                                    Cortar papel automaticamente
                                </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="open-drawer"
                                    checked={config.openDrawer}
                                    onCheckedChange={(checked) => setConfig({ openDrawer: checked as boolean })}
                                />
                                <Label htmlFor="open-drawer" className="font-normal">
                                    Abrir gaveta de dinheiro
                                </Label>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <PrintQueueCard />

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Settings2 className="h-5 w-5" />
                        Preview do Cupom
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <OrderTicketPreview
                        data={{
                            orderNumber: "001",
                            date: "21/12/2026, 14:30:00",
                            pickupDate: "23/12/2026 (QUA)",
                            customerName: "João Silva",
                            customerPhone: "(11) 99999-9999",
                            items: [
                                { name: "Pasta ao Pesto", quantity: 1, unit: "un", total: 3500 },
                                { name: "Nhoque", quantity: 500, unit: "g", total: 2500, sauces: ["Molho Bolonhesa"] },
                            ],
                            subtotal: 6000,
                            deliveryFee: 500,
                            total: 6500,
                            observations: "Sem cebola",
                            paymentMethod: "PIX",
                        }}
                    />
                </CardContent>
            </Card>
        </div>
    );
}
