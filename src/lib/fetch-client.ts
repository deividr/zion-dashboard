import { useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@clerk/nextjs";

interface FetchClientOptions extends RequestInit {
    isBackground?: boolean;
}

export type FetchClient = <T>(url: string, options?: FetchClientOptions) => Promise<T | null>;

export function useFetchClient() {
    const { getToken } = useAuth();
    const { toast } = useToast();

    const fetchClient = useCallback(
        async <T>(url: string, { isBackground = false, ...options }: FetchClientOptions = {}) => {
            const token = await getToken();

            if (!token) {
                return null;
            }

            const response = await fetch(url, {
                ...options,
                headers: {
                    ...options.headers,
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            }).catch((error) => {
                if (!isBackground) {
                    toast({
                        variant: "destructive",
                        description: "Sem conexão com o servidor. Verifique a internet e tente novamente.",
                    });
                }
                throw error;
            });

            if (response.status === 204) {
                return null;
            }

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                toast({
                    variant: "destructive",
                    description: data?.message || data?.error || "Erro inesperado no servidor. Tente novamente.",
                });
                throw new Error(response.statusText || `HTTP ${response.status}`);
            }

            return (await response.json()) as T;
        },
        [getToken, toast]
    );

    return { fetch: fetchClient };
}
