import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export default function Dashboard() {
  const { data: orders } = trpc.orders.list.useQuery({});
  const { data: ingredients } = trpc.ingredients.list.useQuery();

  const totalRevenue = orders?.reduce((sum: number, order: any) => sum + parseFloat(order.finalAmount || 0), 0) || 0;
  const totalOrders = orders?.length || 0;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  const topItems = orders?.reduce((acc: any, order: any) => {
    order.items?.forEach((item: any) => {
      const existing = acc.find((i: any) => i.name === item.productName);
      if (existing) {
        existing.quantity += item.quantity;
      } else {
        acc.push({ name: item.productName, quantity: item.quantity });
      }
    });
    return acc;
  }, [])?.sort((a: any, b: any) => b.quantity - a.quantity).slice(0, 5) || [];

  const criticalCount = ingredients?.filter((ing: any) => ing.currentStock <= ing.criticalThreshold).length || 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-1">Sales analytics and key metrics</p>
      </div>

      {/* Key Metrics */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card className="p-6">
          <p className="text-sm text-slate-600 font-medium">Total Revenue</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            Rp {totalRevenue.toLocaleString("id-ID")}
          </p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-slate-600 font-medium">Total Orders</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">{totalOrders}</p>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-slate-600 font-medium">Avg Order Value</p>
          <p className="text-3xl font-bold text-slate-900 mt-2">
            Rp {avgOrderValue.toLocaleString("id-ID", { maximumFractionDigits: 0 })}
          </p>
        </Card>
        <Card className="p-6 border-red-200 bg-red-50">
          <p className="text-sm text-red-600 font-medium">Critical Stock</p>
          <p className="text-3xl font-bold text-red-900 mt-2">{criticalCount}</p>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card className="p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Top Selling Items</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topItems}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="quantity" fill="#8b5a3c" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6">
          <h3 className="font-semibold text-slate-900 mb-4">Order Status Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={[
                  { name: "Pending", value: orders?.filter((o: any) => o.status === "pending").length || 0 },
                  { name: "In Progress", value: orders?.filter((o: any) => o.status === "in-progress").length || 0 },
                  { name: "Completed", value: orders?.filter((o: any) => o.status === "completed").length || 0 },
                ]}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
                fill="#8b5a3c"
                dataKey="value"
              >
                <Cell fill="#8b5a3c" />
                <Cell fill="#d4a574" />
                <Cell fill="#c9a961" />
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
