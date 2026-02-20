import { createFileRoute } from "@tanstack/react-router"
import { ProductForm } from "@/components/product-form"

export const Route = createFileRoute("/products/new")({
  component: NewProductPage,
})

function NewProductPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">New Product</h1>
        <p className="text-muted-foreground">
          Create a new product by defining its details and options.
        </p>
      </div>

      <ProductForm />
    </div>
  )
}
