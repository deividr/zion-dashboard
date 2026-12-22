import { useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@clerk/nextjs";

export type FetchClient = <T>(url: string, options?: RequestInit) => Promise<T | null>;

export function useFetchClient() {
    const { getToken } = useAuth();
    const { toast } = useToast();

    const fetchClient = useCallback(
        async <T>(url: string, options: RequestInit = {}) => {
            const token = await getToken();

            if (!token) {
                return null;
            }

            const defaultOptions: RequestInit = {
                ...options,
                headers: {
                    ...options.headers,
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            };

            const response = await fetch(url, defaultOptions);
            if (response.status === 204) {
                return null;
            }
            const data = await response.json();

            if (!response.ok) {
                toast({
                    variant: "destructive",
                    description: data.message || data.error || response.statusText,
                });
                throw new Error(response.statusText);
            }

            return data as T;
        },
        [getToken, toast]
    );

    return { fetch: fetchClient };
}
