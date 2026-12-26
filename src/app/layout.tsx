import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toaster";
import { PrintQueueRunner } from "@/components/printer/print-queue-runner";
import { AppSidebar } from "@/components/sidebar";
import { SiteHeader } from "@/components/site-header";
import { THEME_COOKIE } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { ClerkProvider } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { cookies } from "next/headers";

const geistSans = localFont({
    src: "./fonts/GeistVF.woff",
    variable: "--font-geist-sans",
    weight: "100 900",
    display: "swap",
});

const geistMono = localFont({
    src: "./fonts/GeistMonoVF.woff",
    variable: "--font-geist-mono",
    weight: "100 900",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Zion | LaBuonapasta",
    description: "Gestão de pedidos, clientes e produtos da LaBuonapasta",
};

export default async function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const { sessionId } = await auth();
    const cookieStore = await cookies();
    const defaultOpen = cookieStore.get("sidebar_state")?.value === "true";
    const isDark = cookieStore.get(THEME_COOKIE)?.value === "dark";

    return (
        <ClerkProvider dynamic={true}>
            <html lang="pt-BR" className={cn(geistSans.variable, geistMono.variable, isDark && "dark")}>
                <body className="font-sans antialiased">
                    {sessionId ? (
                        <SidebarProvider defaultOpen={defaultOpen}>
                            <AppSidebar />
                            <main className="w-full">
                                <SiteHeader />
                                <div className="container p-4 md:p-6 xl:p-10">{children}</div>
                                <Toaster />
                                <PrintQueueRunner />
                            </main>
                        </SidebarProvider>
                    ) : (
                        <>{children}</>
                    )}
                </body>
            </html>
        </ClerkProvider>
    );
}
