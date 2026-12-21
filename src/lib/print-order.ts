import type { Order } from "@/domains";
import { columnsForPaperWidth, createMeatTicket, createReceipt, hexToBytes } from "@/lib/esc-pos";
import { orderToMeatTicketData, orderToTicketData } from "@/lib/order-ticket";
import { getGrantedPort, printToPort } from "@/lib/web-serial";
import { usePrinterStore } from "@/stores/printer-store";

export async function printOrderReceipt(order: Order, meatProductIds: Set<string>): Promise<void> {
    const port = await getGrantedPort();
    if (!port) {
        throw new Error("Nenhuma impressora autorizada. Autorize em Configurações → Impressoras.");
    }

    const config = usePrinterStore.getState().config;
    const layout = {
        cutPaper: config.cutPaper,
        width: columnsForPaperWidth(config.paperWidth),
        commandSet: config.commandSet,
        leftMargin: config.leftMargin,
        codepage: config.codepage,
    };
    const receipt = hexToBytes(
        createReceipt({
            storeName: "LaBuonapasta",
            ...orderToTicketData(order),
            ...layout,
            openDrawer: config.openDrawer,
        })
    );

    for (let i = 0; i < config.copies; i++) {
        await printToPort(port, receipt);
    }

    const meatTicket = orderToMeatTicketData(order, meatProductIds);
    if (meatTicket) {
        await printToPort(port, hexToBytes(createMeatTicket({ ...meatTicket, ...layout })));
    }
}
