"use client";

import { useEffect, useState } from "react";
import { FileText, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Order } from "@/domains";
import { usePrintTicket } from "@/hooks/usePrintTicket";
import { isWebSerialSupported } from "@/lib/web-serial";

interface PrintOrderButtonProps {
    order: Order;
}

export function PrintOrderButton({ order }: PrintOrderButtonProps) {
    const { printOrder, isPrinting } = usePrintTicket();
    const [isSupported, setIsSupported] = useState(true);

    useEffect(() => {
        setIsSupported(isWebSerialSupported());
    }, []);

    return (
        <Button variant="outline" onClick={() => printOrder(order)} disabled={isPrinting || !isSupported}>
            {isPrinting ? (
                <>
                    <FileText className="h-4 w-4 animate-pulse" />
                    Imprimindo...
                </>
            ) : (
                <>
                    <Printer className="h-4 w-4" />
                    Imprimir cupom
                </>
            )}
        </Button>
    );
}
