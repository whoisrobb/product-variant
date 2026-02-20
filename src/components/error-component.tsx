import { Button } from "@/components/ui/button"
import { useRouter } from "@tanstack/react-router"
import { AlertCircle, RotateCcw } from "lucide-react"

export function ErrorComponent({ error }: { error: Error }) {
    const router = useRouter()

    return (
        <div className="flex h-[400px] flex-col items-center justify-center space-y-4 rounded-md border border-dashed p-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
                <AlertCircle className="h-6 w-6 text-destructive" />
            </div>
            <div className="space-y-2">
                <h3 className="text-xl font-bold">Something went wrong</h3>
                <p className="text-sm text-muted-foreground max-w-[400px]">
                    {error.message || "An unexpected error occurred while loading this page."}
                </p>
            </div>
            <Button
                variant="outline"
                onClick={() => router.invalidate()}
                className="mt-4"
            >
                <RotateCcw className="mr-2 h-4 w-4" /> Try again
            </Button>
        </div>
    )
}
