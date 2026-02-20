import * as React from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Info } from "lucide-react";

interface Option {
    id?: string;
    name: string;
    values: { id?: string; value: string }[];
}

interface VariantGeneratorProps {
    options: Option[];
    onGenerate: (variants: any[]) => void;
    basePrice: string;
    baseSku: string;
}

export function VariantGenerator({ options, onGenerate, basePrice, baseSku }: VariantGeneratorProps) {
    const [selectedValues, setSelectedValues] = React.useState<Record<number, string[]>>({});

    const combinationsCount = React.useMemo(() => {
        const counts = Object.values(selectedValues).map(v => v.length);
        if (counts.length === 0) return 0;
        return counts.reduce((acc, curr) => acc * curr, 1);
    }, [selectedValues]);

    const handleToggleValue = (optIndex: number, value: string) => {
        setSelectedValues(prev => {
            const current = prev[optIndex] || [];
            const updated = current.includes(value)
                ? current.filter(v => v !== value)
                : [...current, value];
            return { ...prev, [optIndex]: updated };
        });
    };

    const generate = () => {
        if (combinationsCount === 0) {
            toast.error("Please select at least one value for each option");
            return;
        }

        if (combinationsCount > 50) {
            toast.warning("Generating " + combinationsCount + " variants. This might take a moment.");
        }

        const optValues = options.map((_, i) => selectedValues[i] || []);
        const cartesian = (...a: any[][]) => a.reduce((a, b) => a.flatMap(d => b.map(e => [d, e].flat())));

        // @ts-ignore
        const combinations = optValues.length > 1 ? cartesian(...optValues) : optValues[0].map(v => [v]);

        const newVariants = combinations.map((combo: string[]) => {
            const skuSuffix = combo.map(v => v.substring(0, 1).toUpperCase()).join("-");
            return {
                sku: `${baseSku}-${skuSuffix}`,
                price: basePrice,
                inventoryQuantity: 0,
                optionValueIds: [], // This will be tricky, we need to map names back to IDs or handle it on save
                _displayValues: combo, // For preview
            };
        });

        onGenerate(newVariants);
        toast.success(`Generated ${combinationsCount} variants`);
    };

    return (
        <Card className="border-dashed">
            <CardHeader>
                <CardTitle>Bulk Variant Generator</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4">
                    {options.map((opt, i) => (
                        <div key={i} className="space-y-2">
                            <Label className="font-bold">{opt.name || `Option ${i + 1}`}</Label>
                            <div className="flex flex-wrap gap-4">
                                {opt.values.map((val, vi) => (
                                    <div key={vi} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`opt-${i}-val-${vi}`}
                                            checked={(selectedValues[i] || []).includes(val.value)}
                                            onCheckedChange={() => handleToggleValue(i, val.value)}
                                        />
                                        <label htmlFor={`opt-${i}-val-${vi}`} className="text-sm cursor-pointer">
                                            {val.value}
                                        </label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>

                {combinationsCount > 0 && (
                    <Alert>
                        <Info className="h-4 w-4" />
                        <AlertTitle>Preview</AlertTitle>
                        <AlertDescription>
                            You are about to create <strong>{combinationsCount}</strong> variants.
                            {combinationsCount > 50 && " Consider splitting this into multiple products if possible."}
                        </AlertDescription>
                    </Alert>
                )}

                <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={generate}
                    disabled={combinationsCount === 0}
                >
                    Generate {combinationsCount > 0 ? combinationsCount : ""} Combinations
                </Button>
            </CardContent>
        </Card>
    );
}
