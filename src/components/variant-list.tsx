import * as React from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trash2 } from "lucide-react";

interface Variant {
    id?: string;
    sku: string;
    price: string;
    inventoryQuantity: number;
    _displayValues?: string[]; // Combinations text
}

interface VariantListProps {
    variants: Variant[];
    onChange: (variants: Variant[]) => void;
    optionsCount: number;
}

export function VariantList({ variants, onChange, optionsCount }: VariantListProps) {
    const [view, setView] = React.useState<"table" | "grid">(
        optionsCount === 2 && variants.length <= 50 ? "grid" : "table"
    );

    const updateVariant = (index: number, updates: Partial<Variant>) => {
        const updated = [...variants];
        updated[index] = { ...updated[index], ...updates };
        onChange(updated);
    };

    const removeVariant = (index: number) => {
        const updated = variants.filter((_, i) => i !== index);
        onChange(updated);
    };

    if (variants.length === 0) {
        return (
            <div className="text-center p-12 border border-dashed rounded-lg bg-muted/20">
                <p className="text-muted-foreground">No variants generated yet.</p>
            </div>
        );
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle>Manage Variants ({variants.length})</CardTitle>
                <div className="flex bg-muted rounded-md p-1 gap-1">
                    <Button
                        variant={view === "table" ? "secondary" : "ghost"}
                        size="sm"
                        onClick={() => setView("table")}
                        className="h-8 text-xs"
                    >
                        Table
                    </Button>
                    <Button
                        variant={view === "grid" ? "secondary" : "ghost"}
                        size="sm"
                        onClick={() => setView("grid")}
                        className="h-8 text-xs"
                        disabled={optionsCount !== 2}
                    >
                        Grid
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {view === "table" ? (
                    <div className="rounded-md border overflow-hidden">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Combination</TableHead>
                                    <TableHead>SKU</TableHead>
                                    <TableHead>Price</TableHead>
                                    <TableHead>Inventory</TableHead>
                                    <TableHead className="w-[50px]"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {variants.map((v, i) => (
                                    <TableRow key={i}>
                                        <TableCell className="font-medium outline-hidden">
                                            {v._displayValues?.join(" / ") || "Base"}
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                value={v.sku}
                                                onChange={(e) => updateVariant(i, { sku: e.target.value })}
                                                className="h-8 text-xs"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                value={v.price}
                                                onChange={(e) => updateVariant(i, { price: e.target.value })}
                                                className="h-8 text-xs"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Input
                                                type="number"
                                                value={v.inventoryQuantity}
                                                onChange={(e) => updateVariant(i, { inventoryQuantity: parseInt(e.target.value) || 0 })}
                                                className="h-8 text-xs"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeVariant(i)}
                                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                ) : (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                        Grid view implementation in progress (Phase 5)...
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
