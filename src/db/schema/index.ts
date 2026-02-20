import { relations } from "drizzle-orm";
import {
    integer,
    numeric,
    pgEnum,
    pgTable,
    primaryKey,
    text,
    timestamp,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";

export const productStatusEnum = pgEnum("product_status", ["draft", "active"]);

export const products = pgTable("products", {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    basePrice: numeric("base_price", { precision: 12, scale: 2 }).notNull(),
    baseSku: varchar("base_sku", { length: 100 }).notNull(),
    status: productStatusEnum("status").default("draft").notNull(),
    images: text("images").array(), // Array of image URLs/IDs
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull()
        .$onUpdate(() => new Date()),
});

export const productsRelations = relations(products, ({ many }) => ({
    options: many(productOptions),
    variants: many(productVariants),
}));

export const productOptions = pgTable("product_options", {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
        .references(() => products.id, { onDelete: "cascade" })
        .notNull(),
    name: varchar("name", { length: 100 }).notNull(), // e.g., "Color"
    position: integer("position").notNull().default(0),
});

export const productOptionsRelations = relations(
    productOptions,
    ({ one, many }) => ({
        product: one(products, {
            fields: [productOptions.productId],
            references: [products.id],
        }),
        values: many(productOptionValues),
    })
);

export const productOptionValues = pgTable("product_option_values", {
    id: uuid("id").primaryKey().defaultRandom(),
    optionId: uuid("option_id")
        .references(() => productOptions.id, { onDelete: "cascade" })
        .notNull(),
    value: varchar("value", { length: 100 }).notNull(), // e.g., "Red"
});

export const productOptionValuesRelations = relations(
    productOptionValues,
    ({ one, many }) => ({
        option: one(productOptions, {
            fields: [productOptionValues.optionId],
            references: [productOptions.id],
        }),
        variantAssignments: many(variantOptionValues),
    })
);

export const productVariants = pgTable("product_variants", {
    id: uuid("id").primaryKey().defaultRandom(),
    productId: uuid("product_id")
        .references(() => products.id, { onDelete: "cascade" })
        .notNull(),
    sku: varchar("sku", { length: 100 }).notNull().unique(),
    price: numeric("price", { precision: 12, scale: 2 }).notNull(),
    compareAtPrice: numeric("compare_at_price", { precision: 12, scale: 2 }),
    inventoryQuantity: integer("inventory_quantity").notNull().default(0),
    barcode: varchar("barcode", { length: 100 }),
    weight: numeric("weight", { precision: 10, scale: 3 }), // in grams/kg
    imageUrl: text("image_url"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
        .defaultNow()
        .notNull()
        .$onUpdate(() => new Date()),
});

export const productVariantsRelations = relations(
    productVariants,
    ({ one, many }) => ({
        product: one(products, {
            fields: [productVariants.productId],
            references: [products.id],
        }),
        optionValues: many(variantOptionValues),
    })
);

export const variantOptionValues = pgTable(
    "variant_option_values",
    {
        variantId: uuid("variant_id")
            .references(() => productVariants.id, { onDelete: "cascade" })
            .notNull(),
        optionValueId: uuid("option_value_id")
            .references(() => productOptionValues.id, { onDelete: "cascade" })
            .notNull(),
    },
    (t) => ({
        pk: primaryKey({ columns: [t.variantId, t.optionValueId] }),
    })
);

export const variantOptionValuesRelations = relations(
    variantOptionValues,
    ({ one }) => ({
        variant: one(productVariants, {
            fields: [variantOptionValues.variantId],
            references: [productVariants.id],
        }),
        optionValue: one(productOptionValues, {
            fields: [variantOptionValues.optionValueId],
            references: [productOptionValues.id],
        }),
    })
);
