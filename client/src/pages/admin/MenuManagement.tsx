import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Search, Edit2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function MenuManagement() {
  const { data: products, isLoading, refetch } = trpc.products.list.useQuery();
  const toggleAvailability = trpc.products.toggleAvailability.useMutation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const categories = ["All", "Coffee", "Non-Coffee", "Food"];

  const filteredProducts = products?.filter((p: any) => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  }) || [];

  const handleToggleAvailability = async (productId: number, currentStatus: boolean) => {
    try {
      await toggleAvailability.mutateAsync({
        id: productId,
        isAvailable: !currentStatus,
      });
      await refetch();
      toast.success("Product availability updated");
    } catch (error) {
      toast.error("Failed to update product");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Loading menu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Menu Management</h1>
          <p className="text-slate-600 mt-1">Create and manage menu items</p>
        </div>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Product</DialogTitle>
              <DialogDescription>
                Create a new menu item
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Input placeholder="Product name" />
              <Input placeholder="Description" />
              <Input placeholder="Price" type="number" />
              <select className="w-full px-3 py-2 border border-slate-200 rounded-lg">
                <option>Coffee</option>
                <option>Non-Coffee</option>
                <option>Food</option>
              </select>
              <Button className="w-full">Create Product</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search products..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Products Grid */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product: any) => (
          <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            {/* Product Image Placeholder */}
            <div className="w-full h-48 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center relative">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-slate-400 text-sm">No image</div>
              )}
              <div className="absolute top-2 right-2">
                <Badge
                  variant={product.isAvailable ? "default" : "secondary"}

                  className="flex items-center gap-1"
                >
                  {product.isAvailable ? (
                    <>
                      <Eye className="w-3 h-3" /> Available
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3 h-3" /> Hidden
                    </>
                  )}
                </Badge>
              </div>
            </div>

            {/* Product Info */}
            <div className="p-4 space-y-4">
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-slate-900">{product.name}</h3>
                  <Badge variant="secondary" className="text-xs">
                    {product.category}
                  </Badge>
                </div>
                {product.description && (
                  <p className="text-sm text-slate-600 line-clamp-2">
                    {product.description}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-primary">
                  Rp {parseFloat(product.price).toLocaleString("id-ID")}
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleToggleAvailability(product.id, product.isAvailable)}
                >
                  {product.isAvailable ? (
                    <>
                      <EyeOff className="w-4 h-4 mr-2" />
                      Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-4 h-4 mr-2" />
                      Show
                    </>
                  )}
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  <Edit2 className="w-4 h-4 mr-2" />
                  Edit
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-600">No products found.</p>
        </div>
      )}
    </div>
  );
}
