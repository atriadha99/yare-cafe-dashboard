import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Plus } from "lucide-react";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Menu() {
  const { user } = useAuth();
  const { data: products, isLoading } = trpc.products.list.useQuery();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedItems, setSelectedItems] = useState<Map<number, number>>(new Map());

  const categories = ["All", "Coffee", "Non-Coffee", "Food"];

  const filteredProducts = products?.filter((p: any) => {
    const matchesCategory = selectedCategory === "All" || p.category === selectedCategory;
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch && p.isAvailable;
  }) || [];

  const handleAddToOrder = (productId: number) => {
    const current = selectedItems.get(productId) || 0;
    const newMap = new Map(selectedItems);
    newMap.set(productId, current + 1);
    setSelectedItems(newMap);
  };

  const handleRemoveFromOrder = (productId: number) => {
    const current = selectedItems.get(productId) || 0;
    const newMap = new Map(selectedItems);
    if (current > 1) {
      newMap.set(productId, current - 1);
    } else {
      newMap.delete(productId);
    }
    setSelectedItems(newMap);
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
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Menu</h1>
        <p className="text-slate-600 mt-1">Browse and select items for your order</p>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input
            placeholder="Search menu items..."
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
            <div className="w-full h-48 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-slate-400 text-sm">No image</div>
              )}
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
                {selectedItems.has(product.id) && (
                  <Badge className="bg-primary">
                    {selectedItems.get(product.id)}
                  </Badge>
                )}
              </div>

              {/* Add to Order Button */}
              <Button
                onClick={() => handleAddToOrder(product.id)}
                className="w-full"
                size="sm"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add to Order
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-600">No items found matching your search.</p>
        </div>
      )}
    </div>
  );
}
