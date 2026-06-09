import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default function RecipeManagement() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Recipe Management</h1>
          <p className="text-slate-600 mt-1">Define recipes for menu items</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Recipe
        </Button>
      </div>
      <div className="bg-white rounded-lg border border-slate-200 p-8 text-center">
        <p className="text-slate-600">Recipe management interface coming soon</p>
      </div>
    </div>
  );
}
