import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, AlertTriangle, AlertCircle } from "lucide-react";

export default function InventoryManagement() {
  const { data: ingredients, isLoading } = trpc.ingredients.list.useQuery();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredIngredients = ingredients?.filter((ing: any) =>
    ing.name.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const getStockStatus = (current: number, reorder: number, critical: number) => {
    if (current <= critical) return "critical";
    if (current <= reorder) return "low";
    return "normal";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Loading inventory...</p>
        </div>
      </div>
    );
  }

  const criticalCount = filteredIngredients.filter(
    (ing: any) => getStockStatus(ing.currentStock, ing.reorderThreshold, ing.criticalThreshold) === "critical"
  ).length;

  const lowCount = filteredIngredients.filter(
    (ing: any) => getStockStatus(ing.currentStock, ing.reorderThreshold, ing.criticalThreshold) === "low"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Inventory Management</h1>
          <p className="text-slate-600 mt-1">Track and manage ingredients</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Ingredient
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {criticalCount > 0 && (
          <Card className="p-4 border-red-200 bg-red-50">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <div>
                <p className="font-semibold text-red-900">{criticalCount} Critical</p>
                <p className="text-sm text-red-700">Items at critical stock level</p>
              </div>
            </div>
          </Card>
        )}
        {lowCount > 0 && (
          <Card className="p-4 border-yellow-200 bg-yellow-50">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-600" />
              <div>
                <p className="font-semibold text-yellow-900">{lowCount} Low Stock</p>
                <p className="text-sm text-yellow-700">Items below reorder threshold</p>
              </div>
            </div>
          </Card>
        )}
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input
          placeholder="Search ingredients..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200">
              <th className="text-left py-3 px-4 font-semibold text-slate-900">Ingredient</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-900">Current Stock</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-900">Reorder Level</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-900">Status</th>
              <th className="text-left py-3 px-4 font-semibold text-slate-900">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredIngredients.map((ing: any) => {
              const status = getStockStatus(ing.currentStock, ing.reorderThreshold, ing.criticalThreshold);
              return (
                <tr key={ing.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-medium text-slate-900">{ing.name}</p>
                      <p className="text-sm text-slate-600">{ing.unit}</p>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-slate-900">
                      {ing.currentStock} {ing.unit}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {ing.reorderThreshold} {ing.unit}
                  </td>
                  <td className="py-3 px-4">
                    {status === "critical" && (
                      <Badge className="bg-red-100 text-red-800">Critical</Badge>
                    )}
                    {status === "low" && (
                      <Badge className="bg-yellow-100 text-yellow-800">Low Stock</Badge>
                    )}
                    {status === "normal" && (
                      <Badge className="bg-green-100 text-green-800">Normal</Badge>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <Button variant="outline" size="sm">
                      Adjust Stock
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {filteredIngredients.length === 0 && (
        <div className="text-center py-12">
          <p className="text-slate-600">No ingredients found.</p>
        </div>
      )}
    </div>
  );
}
