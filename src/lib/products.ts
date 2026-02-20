import { createServerFn } from "@tanstack/react-start";
import { db } from "@/db";
import {
    products,
    productOptions,
    productOptionValues,
    productVariants,
    variantOptionValues,
} from "@/db/schema";
import { eq, count, inArray } from "drizzle-orm";
import { zodValidator } from "@tanstack/zod-adapter";
import { z } from "zod";

const ProductOptionValueSchema = z.object({
    id: z.string().optional(), // Can be real UUID or temp string
    value: z.string().min(1),
});

const ProductOptionSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1),
    position: z.number().int().default(0),
    values: z.array(ProductOptionValueSchema),
});

const ProductVariantSchema = z.object({
    id: z.string().uuid().optional(),
    sku: z.string().min(1),
    price: z.string(),
    compareAtPrice: z.string().optional().nullable(),
    inventoryQuantity: z.number().int().default(0),
    barcode: z.string().optional().nullable(),
    weight: z.string().optional().nullable(),
    imageUrl: z.string().optional().nullable(),
    optionValueIds: z.array(z.string()), // Can be real UUIDs or temp strings
});

const UpsertProductSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1),
    description: z.string().optional().nullable(),
    basePrice: z.string(),
    baseSku: z.string().min(1),
    status: z.enum(["draft", "active"]).default("draft"),
    images: z.array(z.string()).optional(),
    options: z.array(ProductOptionSchema),
    variants: z.array(ProductVariantSchema),
});

export const getProducts = createServerFn({ method: "GET" }).handler(async () => {
    const results = await db
        .select({
            id: products.id,
            name: products.name,
            status: products.status,
            basePrice: products.basePrice,
            variantCount: count(productVariants.id),
        })
        .from(products)
        .leftJoin(productVariants, eq(products.id, productVariants.productId))
        .groupBy(products.id);

    return results;
});

export const getProductById = createServerFn({ method: "GET" })
    .inputValidator(zodValidator(z.string()))
    .handler(async ({ data }: { data: string }) => {
        const product = await db.query.products.findFirst({
            where: eq(products.id, data),
            with: {
                options: {
                    with: {
                        values: true,
                    },
                },
                variants: {
                    with: {
                        optionValues: {
                            with: {
                                optionValue: true,
                            },
                        },
                    },
                },
            },
        });

        return product;
    });

export const upsertProduct = createServerFn({ method: "POST" })
    .inputValidator(zodValidator(UpsertProductSchema))
    .handler(async ({ data }: { data: z.infer<typeof UpsertProductSchema> }) => {
        const { id, options, variants, ...productData } = data;

        return await db.transaction(async (tx) => {
            let productId = id;

            if (id) {
                await tx.update(products).set(productData).where(eq(products.id, id));
            } else {
                const [newProduct] = await tx
                    .insert(products)
                    .values(productData as any)
                    .returning({ id: products.id });
                productId = newProduct.id;
            }

            if (!productId) throw new Error("Product ID not found");

            // Map to store temp-to-real ID mapping for option values
            const valueIdMap = new Map<string, string>();

            // Sync Options
            for (const opt of options) {
                let optId = opt.id;
                if (optId && !optId.startsWith("temp")) {
                    await tx
                        .update(productOptions)
                        .set({ name: opt.name, position: opt.position })
                        .where(eq(productOptions.id, optId));
                } else {
                    const [newOpt] = await tx
                        .insert(productOptions)
                        .values({
                            productId,
                            name: opt.name,
                            position: opt.position,
                        })
                        .returning({ id: productOptions.id });
                    optId = newOpt.id;
                }

                // Sync Option Values
                for (const val of opt.values) {
                    if (val.id && !val.id.startsWith("temp")) {
                        await tx
                            .update(productOptionValues)
                            .set({ value: val.value })
                            .where(eq(productOptionValues.id, val.id));
                        valueIdMap.set(val.id, val.id);
                    } else {
                        const [newVal] = await tx
                            .insert(productOptionValues)
                            .values({ optionId: optId!, value: val.value })
                            .returning({ id: productOptionValues.id });
                        if (val.id) valueIdMap.set(val.id, newVal.id);
                    }
                }
            }

            // Sync Variants
            const existingVariants = await tx.query.productVariants.findMany({
                where: eq(productVariants.productId, productId),
            });

            const variantIdsToKeep = variants
                .map((v) => v.id)
                .filter((id): id is string => !!id);

            if (existingVariants.length > 0) {
                const variantIdsToDelete = existingVariants
                    .map((v) => v.id)
                    .filter((id) => !variantIdsToKeep.includes(id));

                if (variantIdsToDelete.length > 0) {
                    await tx.delete(productVariants).where(inArray(productVariants.id, variantIdsToDelete));
                }
            }

            for (const variant of variants) {
                const { optionValueIds, id: variantId, ...variantData } = variant;
                let vId = variantId;

                if (vId) {
                    await tx.update(productVariants).set(variantData as any).where(eq(productVariants.id, vId));
                    await tx.delete(variantOptionValues).where(eq(variantOptionValues.variantId, vId));
                } else {
                    const [newVariant] = await tx
                        .insert(productVariants)
                        .values({ ...variantData, productId } as any)
                        .returning({ id: productVariants.id });
                    vId = newVariant.id;
                }

                if (optionValueIds.length > 0) {
                    const realValueIds = optionValueIds.map(id => valueIdMap.get(id) || id);
                    await tx.insert(variantOptionValues).values(
                        realValueIds.map((ovId) => ({
                            variantId: vId!,
                            optionValueId: ovId,
                        }))
                    );
                }
            }

            return { success: true, productId };
        });
    });

export const deleteProduct = createServerFn({ method: "POST" })
    .inputValidator(zodValidator(z.string().uuid()))
    .handler(async ({ data }: { data: string }) => {
        await db.delete(products).where(eq(products.id, data));
        return { success: true };
    });
