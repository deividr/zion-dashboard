import { API_URL } from "@/env";

export const productEndpoints = {
    get: (id: string) => `${API_URL}/products/${id}`,
    listAll: () => `${API_URL}/products`,
    create: () => `${API_URL}/products`,
    update: (id: string) => `${API_URL}/products/${id}`,
    delete: (id: string) => `${API_URL}/products/${id}`,
    preSignedUrl: () => `${API_URL}/pre-signed-url`,
};
