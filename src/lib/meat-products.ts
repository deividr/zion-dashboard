import { isCategory, type Category, type Product } from "@/domains";
import type { FetchClient } from "@/lib/fetch-client";
import { categoryEndpoints } from "@/repository/categoryRepository";
import { productEndpoints } from "@/repository/productRepository";

export async function fetchMeatProductIds(fetch: FetchClient): Promise<Set<string>> {
    const [categories, catalog] = await Promise.all([
        fetch<Category[]>(categoryEndpoints.list()),
        fetch<{ products: Product[] }>(productEndpoints.listAll()),
    ]);
    if (!categories || !catalog) {
        throw new Error("Não foi possível carregar as categorias dos produtos.");
    }

    const meatCategoryIds = new Set(categories.filter((c) => isCategory(c, "meats")).map((c) => c.id));
    return new Set(catalog.products.filter((p) => p.id && meatCategoryIds.has(p.categoryId)).map((p) => p.id!));
}
