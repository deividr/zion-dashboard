import type { FetchClient } from "@/lib/fetch-client";
import { productEndpoints } from "@/repository/productRepository";

interface PreSignedUrlResponse {
    signedUrl: string;
    publicUrl: string;
    key?: string;
}

async function uploadToBucket(signedUrl: string, file: File): Promise<void> {
    try {
        const response = await fetch(signedUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type },
            body: file,
            mode: "cors",
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erro ao fazer upload: ${response.status} ${response.statusText}. ${errorText}`);
        }
    } catch (error) {
        if (
            error instanceof TypeError &&
            (error.message.includes("CORS") || error.message.includes("Failed to fetch"))
        ) {
            throw new Error(
                "Erro de CORS: o bucket do Tigris precisa aceitar PUT vindo da origem do dashboard (Origins, Methods PUT/OPTIONS, Header Content-Type)."
            );
        }
        throw error;
    }
}

export async function uploadImageToBucket(file: File, fetchClient: FetchClient): Promise<string> {
    const extension = file.name.split(".").pop() || "jpg";
    const filename = `products/${Date.now()}-${Math.random().toString(36).substring(2, 15)}.${extension}`;
    const params = new URLSearchParams({ filename, contentType: file.type });

    const preSigned = await fetchClient<PreSignedUrlResponse>(`${productEndpoints.preSignedUrl()}?${params}`);
    if (!preSigned?.signedUrl || !preSigned.publicUrl) {
        throw new Error("O backend não retornou a URL de upload da imagem.");
    }

    await uploadToBucket(preSigned.signedUrl, file);
    return preSigned.publicUrl;
}
