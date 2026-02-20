import * as React from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
    Field,
    FieldLabel,
    FieldDescription,
    FieldError,
    FieldGroup,
    FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, X } from "lucide-react";
import { upsertProduct } from "@/lib/products";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { VariantGenerator } from "./variant-generator";
import { VariantList } from "./variant-list";

const ProductOptionValueSchema = z.object({
    id: z.string().optional(),
    value: z.string().min(1, "Value is required"),
});

const ProductOptionSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1, "Option name is required"),
    position: z.number().int(),
    values: z.array(ProductOptionValueSchema).min(1, "At least one value is required"),
});

const ProductFormSchema = z.object({
    id: z.string().uuid().optional(),
    name: z.string().min(1, "Name is required"),
    description: z.string().optional().nullable(),
    basePrice: z.string().min(1, "Price is required"),
    baseSku: z.string().min(1, "SKU is required"),
    status: z.enum(["draft", "active"]),
    options: z.array(ProductOptionSchema).max(4, "Maximum 4 options allowed"),
    variants: z.array(z.any()),
});

type ProductFormValues = z.infer<typeof ProductFormSchema>;

interface ProductFormProps {
    initialData?: any;
}

export function ProductForm({ initialData }: ProductFormProps) {
    const router = useRouter();
    const form = useForm<ProductFormValues>({
        resolver: zodResolver(ProductFormSchema),
        defaultValues: initialData ? {
            ...initialData,
            basePrice: initialData.basePrice.toString(),
            options: initialData.options.map((o: any) => ({
                ...o,
                values: o.values.map((v: any) => ({ ...v }))
            })),
            variants: initialData.variants.map((v: any) => ({
                ...v,
                price: v.price.toString(),
                _displayValues: v.optionValues?.map((ov: any) => ov.optionValue.value)
            }))
        } : {
            name: "",
            description: "",
            basePrice: "0.00",
            baseSku: "",
            status: "draft",
            options: [],
            variants: [],
        },
    });

    const { fields: options, append: appendOption, remove: removeOption } = useFieldArray({
        control: form.control,
        name: "options",
    });

    const { fields: variants, replace: replaceVariants } = useFieldArray({
        control: form.control,
        name: "variants",
    });

    const handleGenerateVariants = (newVariants: any[]) => {
        const currentOptions = form.getValues("options");

        const variantsWithIds = newVariants.map(v => {
            const optionValueIds = v._displayValues.map((displayVal: string) => {
                for (const opt of currentOptions) {
                    const found = opt.values.find(ov => ov.value === displayVal);
                    if (found) return found.id;
                }
                return null;
            }).filter(Boolean);

            return { ...v, optionValueIds };
        });

        replaceVariants(variantsWithIds);
    };

    async function onSubmit(values: ProductFormValues) {
        try {
            const result = await upsertProduct({ data: values as any });
            // @ts-ignore
            if (result.success) {
                toast.success("Product saved successfully");
                router.navigate({ to: "/products" });
            }
        } catch (error) {
            toast.error("Failed to save product");
            console.error(error);
        }
    }

    const { formState: { errors } } = form;

    return (
        <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-8 pb-20">
            <div className="grid gap-6 md:grid-cols-3">
                <div className="md:col-span-2 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Basic Information</CardTitle>
                            <CardDescription>Main product details.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Field>
                                <FieldLabel htmlFor="name">Product Name</FieldLabel>
                                <Input
                                    id="name"
                                    placeholder="e.g. Classic T-Shirt"
                                    {...form.register("name")}
                                    aria-invalid={!!errors.name}
                                />
                                <FieldError errors={[errors.name]} />
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="description">Description</FieldLabel>
                                <Textarea
                                    id="description"
                                    placeholder="Describe your product..."
                                    className="min-h-[120px]"
                                    {...form.register("description")}
                                    aria-invalid={!!errors.description}
                                />
                                <FieldError errors={[errors.description]} />
                            </Field>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Variant Options</CardTitle>
                            <CardDescription>
                                Define options like Size, Color, or Material. (Max 4)
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <FieldGroup>
                                {options.map((option, index) => (
                                    <FieldSet key={option.id} className="p-4 border rounded-lg relative bg-muted/5">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="absolute right-2 top-2 text-muted-foreground hover:text-destructive"
                                            onClick={() => removeOption(index)}
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>

                                        <Field>
                                            <FieldLabel htmlFor={`options.${index}.name`}>Option Name</FieldLabel>
                                            <Input
                                                id={`options.${index}.name`}
                                                placeholder="e.g. Color"
                                                {...form.register(`options.${index}.name`)}
                                                aria-invalid={!!errors.options?.[index]?.name}
                                            />
                                            <FieldError errors={[errors.options?.[index]?.name]} />
                                        </Field>

                                        <Field className="mt-4">
                                            <FieldLabel>Option Values</FieldLabel>
                                            <OptionValuesField index={index} control={form.control} errors={errors} />
                                        </Field>
                                    </FieldSet>
                                ))}
                            </FieldGroup>

                            {options.length < 4 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full border-dashed"
                                    onClick={() => appendOption({ name: "", position: options.length, values: [] })}
                                >
                                    <Plus className="mr-2 h-4 w-4" /> Add Option
                                </Button>
                            )}
                        </CardContent>
                    </Card>

                    {options.length > 0 && (
                        <VariantGenerator
                            options={options}
                            onGenerate={handleGenerateVariants}
                            basePrice={form.watch("basePrice")}
                            baseSku={form.watch("baseSku")}
                        />
                    )}

                    <VariantList
                        variants={variants as any}
                        onChange={(newVariants) => replaceVariants(newVariants)}
                        optionsCount={options.length}
                    />
                </div>

                <div className="space-y-6">
                    <Card className="sticky top-4">
                        <CardHeader>
                            <CardTitle>Pricing & Identity</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <Field>
                                <FieldLabel htmlFor="basePrice">Base Price ($)</FieldLabel>
                                <Input
                                    id="basePrice"
                                    type="number"
                                    step="0.01"
                                    {...form.register("basePrice")}
                                    aria-invalid={!!errors.basePrice}
                                />
                                <FieldError errors={[errors.basePrice]} />
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="baseSku">Base SKU</FieldLabel>
                                <Input
                                    id="baseSku"
                                    placeholder="TSHIRT-001"
                                    {...form.register("baseSku")}
                                    aria-invalid={!!errors.baseSku}
                                />
                                <FieldDescription>Used as prefix for variants.</FieldDescription>
                                <FieldError errors={[errors.baseSku]} />
                            </Field>
                        </CardContent>
                        <div className="p-6 pt-0 space-y-2">
                            <Button type="submit" className="w-full">Save Product</Button>
                            <Button variant="outline" type="button" className="w-full" onClick={() => router.navigate({ to: "/products" })}>
                                Cancel
                            </Button>
                        </div>
                    </Card>
                </div>
            </div>
        </form>
    );
}

function OptionValuesField({ index, control, errors }: { index: number; control: any; errors: any }) {
    const [inputValue, setInputValue] = React.useState("");
    const { fields: values, append, remove } = useFieldArray({
        control,
        name: `options.${index}.values`,
    });

    const handleKeydown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && inputValue.trim()) {
            e.preventDefault();
            append({ id: `temp-${Date.now()}-${Math.random()}`, value: inputValue.trim() });
            setInputValue("");
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex flex-wrap gap-2 min-h-[40px] p-2 border rounded-md bg-background">
                {values.map((val, vIndex) => (
                    <Badge key={val.id} variant="secondary" className="pl-2 pr-1 py-1 gap-1">
                        {(val as any).value}
                        <button
                            type="button"
                            onClick={() => remove(vIndex)}
                            className="hover:bg-muted-foreground/20 rounded-full p-0.5"
                        >
                            <X className="h-3 w-3" />
                        </button>
                    </Badge>
                ))}
                {values.length === 0 && <span className="text-xs text-muted-foreground py-1">No values added yet</span>}
            </div>
            <Input
                placeholder="Type a value and press Enter..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeydown}
                aria-invalid={!!errors.options?.[index]?.values}
            />
            <FieldError errors={[errors.options?.[index]?.values]} />
        </div>
    );
}
