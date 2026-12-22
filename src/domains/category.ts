import { z } from "zod";

export const categorySchema = z.object({
    id: z.string().uuid(),
    name: z.string().min(5, { message: "Nome deve ter no mínimo 5 caracteres" }),
    description: z.string().optional(),
});

export type Category = z.infer<typeof categorySchema>;

const CATEGORY_NAMES = {
    sauces: ["molho", "molhos"],
    pastas: ["massa", "massas"],
    meats: ["carne", "carnes"],
} as const;

export type KnownCategory = keyof typeof CATEGORY_NAMES;

export function isCategory(category: Pick<Category, "name">, known: KnownCategory): boolean {
    const name = category.name.trim().toLowerCase();
    return CATEGORY_NAMES[known].some((knownName) => knownName === name);
}
