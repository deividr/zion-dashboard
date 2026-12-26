"use client";

import "./globals.css";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <html lang="pt-BR">
            <body className="font-sans antialiased">
                <div className="flex h-screen flex-col items-center justify-center gap-4 p-4 text-center">
                    <h1 className="text-lg font-semibold">O sistema encontrou um erro</h1>
                    <button
                        type="button"
                        onClick={reset}
                        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                    >
                        Tentar novamente
                    </button>
                </div>
            </body>
        </html>
    );
}
