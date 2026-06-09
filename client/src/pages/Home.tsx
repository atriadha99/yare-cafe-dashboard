import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { Coffee, BarChart3, Package, Zap } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-white to-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-50">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Coffee className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold text-slate-900">Yare! Cafe</h1>
          </div>
          <Button asChild>
            <a href={getLoginUrl()}>Sign In</a>
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container py-20 md:py-32">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-5xl md:text-6xl font-bold text-slate-900 mb-6 leading-tight">
            Elegant Cafe Management
          </h2>
          <p className="text-xl text-slate-600 mb-8 leading-relaxed">
            From digital menus to inventory tracking, manage your entire cafe operation with a refined, 
            intuitive platform built for modern cafes.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" asChild>
              <a href={getLoginUrl()}>Get Started</a>
            </Button>
            <Button size="lg" variant="outline">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="container py-20">
        <div className="max-w-5xl mx-auto">
          <h3 className="text-3xl font-bold text-center text-slate-900 mb-16">
            Powerful Features
          </h3>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Feature 1 */}
            <div className="bg-white rounded-lg border border-slate-200 p-8 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Coffee className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-2">
                    Digital Menu Management
                  </h4>
                  <p className="text-slate-600">
                    Create and manage your menu with categories, pricing, and real-time availability toggles.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="bg-white rounded-lg border border-slate-200 p-8 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Zap className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-2">
                    Smart POS & Orders
                  </h4>
                  <p className="text-slate-600">
                    Fast order creation with discount management and real-time status tracking.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="bg-white rounded-lg border border-slate-200 p-8 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Package className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-2">
                    Inventory Management
                  </h4>
                  <p className="text-slate-600">
                    Track ingredients, set reorder thresholds, and receive low-stock alerts automatically.
                  </p>
                </div>
              </div>
            </div>

            {/* Feature 4 */}
            <div className="bg-white rounded-lg border border-slate-200 p-8 hover:shadow-lg transition-shadow">
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-lg font-semibold text-slate-900 mb-2">
                    Sales Dashboard
                  </h4>
                  <p className="text-slate-600">
                    Monitor daily revenue, top-selling items, and comprehensive order history.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary text-primary-foreground py-16 md:py-24">
        <div className="container text-center max-w-2xl mx-auto">
          <h3 className="text-3xl md:text-4xl font-bold mb-4">
            Ready to transform your cafe?
          </h3>
          <p className="text-lg opacity-90 mb-8">
            Join Yare! Cafe and streamline your operations with our elegant management system.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <a href={getLoginUrl()}>Sign In Now</a>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="container text-center text-slate-600 text-sm">
          <p>© 2026 Yare! Cafe Bintaro. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
