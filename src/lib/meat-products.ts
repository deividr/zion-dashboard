import type { Category, Product } from "@/domains";
import { categoryEndpoints } from "@/repository/categoryRepository";
import { productEndpoints } from "@/repository/productRepository";

type FetchClient = <T>(url: string, options?: RequestInit) => Promise<T | null>;

const MEAT_CATEGORY_NAMES = ["carne", "carnes"];

export async function fetchMeatProductIds(fetch: FetchClient): Promise<Set<string>> {
    const [categories, catalog] = await Promise.all([
        fetch<Category[]>(categoryEndpoints.list()),
        fetch<{ products: Product[] }>(productEndpoints.list(1, "")),
    ]);
    if (!categories || !catalog) {
        throw new Error("Não foi possível carregar as categorias dos produtos.");
    }

    const meatCategoryIds = new Set(
        categories.filter((c) => MEAT_CATEGORY_NAMES.includes(c.name.trim().toLowerCase())).map((c) => c.id)
    );
    return new Set(catalog.products.filter((p) => p.id && meatCategoryIds.has(p.categoryId)).map((p) => p.id!));
}
