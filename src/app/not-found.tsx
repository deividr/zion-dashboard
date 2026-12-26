import { Button } from "@/components/ui";
import Link from "next/link";

export default function NotFound() {
    return (
        <div className="flex min-h-64 flex-col items-center justify-center gap-4 text-center">
            <div>
                <h2 className="text-lg font-semibold">Página não encontrada</h2>
                <p className="text-sm text-muted-foreground">O endereço pode ter mudado ou não existe mais.</p>
            </div>
            <Button asChild>
                <Link href="/">Ir para o início</Link>
            </Button>
        </div>
    );
}
