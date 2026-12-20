import type { Order } from "@/domains";
import { columnsForPaperWidth, createReceipt, hexToBytes } from "@/lib/esc-pos";
import { orderToTicketData } from "@/lib/order-ticket";
import { getGrantedPort, printToPort } from "@/lib/web-serial";
import { usePrinterStore } from "@/stores/printer-store";

export async function printOrderReceipt(order: Order): Promise<void> {
    const port = await getGrantedPort();
    if (!port) {
        throw new Error("Nenhuma impressora autorizada. Autorize em Configurações → Impressoras.");
    }

    const config = usePrinterStore.getState().config;
    const receipt = createReceipt({
        storeName: "LaBuonapasta",
        ...orderToTicketData(order),
        cutPaper: config.cutPaper,
        openDrawer: config.openDrawer,
        width: columnsForPaperWidth(config.paperWidth),
        commandSet: config.commandSet,
        leftMargin: config.leftMargin,
        codepage: config.codepage,
    });
    const bytes = hexToBytes(receipt);

    for (let i = 0; i < config.copies; i++) {
        await printToPort(port, bytes);
    }
}
