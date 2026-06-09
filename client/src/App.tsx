import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { useAuth } from "./_core/hooks/useAuth";
import DashboardLayout from "./components/DashboardLayout";
import Home from "./pages/Home";
import Login from "./pages/Login";

// Admin Pages
import MenuManagement from "./pages/admin/MenuManagement";
import InventoryManagement from "./pages/admin/InventoryManagement";
import RecipeManagement from "./pages/admin/RecipeManagement";
import StockOpname from "./pages/admin/StockOpname";
import Dashboard from "./pages/admin/Dashboard";
import Settings from "./pages/admin/Settings";
import AdminOrders from "./pages/admin/Orders";

// Shared Pages
import Orders from "./pages/Orders";
import Menu from "./pages/Menu";

function AdminRouter() {
  return (
    <Switch>
      <Route path="/admin/menu" component={MenuManagement} />
      <Route path="/admin/inventory" component={InventoryManagement} />
      <Route path="/admin/recipes" component={RecipeManagement} />
      <Route path="/admin/opname" component={StockOpname} />
      <Route path="/admin/dashboard" component={Dashboard} />
      <Route path="/admin/orders" component={AdminOrders} />
      <Route path="/admin/settings" component={Settings} />
      <Route component={NotFound} />
    </Switch>
  );
}

function CashierRouter() {
  return (
    <Switch>
      <Route path="/menu" component={Menu} />
      <Route path="/orders" component={Orders} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppRouter() {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/login" component={Login} />
        <Route component={NotFound} />
      </Switch>
    );
  }

  // User is authenticated
  if (user?.role === "admin") {
    return (
      <DashboardLayout>
        <AdminRouter />
      </DashboardLayout>
    );
  }

  // Cashier role
  return (
    <DashboardLayout>
      <CashierRouter />
    </DashboardLayout>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <AppRouter />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
