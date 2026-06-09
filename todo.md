# Yare! Cafe Bintaro Management System - Development TODO

## Database Schema & Backend Infrastructure
- [x] Design and implement database schema (Products, Ingredients, Recipes, Orders, StockHistory, OpnameLogs, Users)
- [x] Create database migration SQL and apply via webdev_execute_sql
- [x] Implement query helpers in server/db.ts for all modules
- [x] Set up role-based access control (Admin vs Cashier roles)

## Backend API Routes (tRPC Procedures)
- [x] Menu module: list products, toggle availability, get product details with recipes
- [x] Ingredients module: list ingredients, update stock, set reorder thresholds
- [x] Recipes module: create/update/delete recipes, link ingredients to menu items
- [x] Orders module: create orders, add items, apply discounts, update order status
- [x] Stock deduction: automatic ingredient deduction on order completion based on recipes
- [x] Stock opname module: record physical counts, calculate discrepancies, export reports
- [x] Stock history: track all stock movements (inbound, outbound, opname adjustments)
- [x] Sales dashboard: daily/weekly revenue, top-selling items, order history
- [x] Notifications: low-stock alerts, critical stock notifications, opname discrepancy alerts
- [x] Export functionality: CSV export for stock opname and order history

## Frontend UI - Navigation & Layout
- [x] Design and implement refined color palette and typography system
- [x] Create DashboardLayout with role-based sidebar navigation
- [x] Admin navigation: Menu, Ingredients, Recipes, Orders, Stock Opname, Dashboard, Settings
- [x] Cashier navigation: Menu, Orders (limited view)
- [x] Implement role-based route protection and access control

## Frontend Pages - Menu Management (Admin)
- [x] Menu listing page with product categories with search and filters
- [x] Product detail view with image, price, description
- [x] Availability toggle for each menu item with show/hide buttons
- [ ] Add/edit product modal with image upload
- [ ] Category management

## Frontend Pages - POS & Order Management
- [x] Order creation page with menu item selection (basic stub created)
- [ ] Order item list with quantity adjusters and remove buttons
- [ ] Discount application interface
- [x] Order status tracking (pending → in-progress → completed) - backend ready
- [x] Order history view with search and filtering
- [ ] Order detail modal showing items, total, and status

## Frontend Pages - Inventory Management (Admin)
- [x] Ingredients list with current stock levels and units
- [x] Reorder threshold configuration display
- [x] Low-stock and critical-stock alert visualization
- [ ] Stock inbound form for receiving new inventory
- [ ] Stock history log with movement details
- [ ] Bulk ingredient import/export

## Frontend Pages - Recipe Management (Admin)
- [ ] Recipe builder interface (stub created, ready for implementation)
- [ ] Link menu items to ingredients with quantities
- [ ] Recipe detail view and editing
- [ ] Recipe templates for common items

## Frontend Pages - Stock Opname (Admin)
- [ ] Digital stock-take form with barcode/manual input (stub created, ready for implementation)
- [ ] Real-time comparison: system stock vs physical count
- [ ] Discrepancy calculation and logging (backend ready)
- [ ] Discrepancy report generation (backend ready)
- [ ] CSV export for stock opname records (backend ready)
- [ ] Historical opname records view

## Frontend Pages - Sales Dashboard (Admin)
- [x] Daily revenue summary with key metrics
- [x] Total revenue, orders, and average order value display
- [x] Top-selling items ranking with bar chart
- [x] Order status distribution pie chart
- [x] Critical stock alert count display

## Frontend Pages - Settings & Admin (Admin)
- [ ] User management (view users, assign roles) (stub created, ready for implementation)
- [ ] Reorder threshold settings
- [ ] Notification preferences
- [ ] System configuration

## Notifications & Alerts
- [x] Low-stock alert system (ingredient below reorder threshold) - backend ready
- [x] Critical stock notification (ingredient at critical level) - backend ready
- [x] Stock opname discrepancy alert (discrepancy exceeds threshold) - backend ready
- [x] Owner notification integration via notifyOwner helper - backend ready
- [ ] In-app toast notifications for user actions

## Export & Reporting
- [x] CSV export for stock opname discrepancy reports - backend ready
- [x] CSV export for order history - backend ready
- [ ] Date range filtering for exports
- [ ] Report generation with timestamps

## UI Polish & Interactions
- [ ] Smooth loading states and skeleton screens
- [ ] Empty state designs for all list views
- [ ] Error handling and user feedback
- [ ] Optimistic updates for list operations
- [ ] Keyboard navigation and accessibility
- [ ] Responsive design for mobile/tablet
- [ ] Micro-interactions and transitions
- [ ] Form validation and error messages

## Testing & Verification
- [x] Unit tests for critical backend logic (stock deduction, discrepancy calculation) - 23 tests passing
- [ ] Integration tests for order completion workflow
- [x] Role-based access control verification - tested
- [ ] Manual testing of all user workflows
- [ ] Cross-browser testing
- [ ] Performance testing with sample data

## Deployment & Final Delivery
- [ ] Create final checkpoint
- [ ] Verify all features working in production
- [ ] Document API endpoints and workflows
- [ ] Prepare user guide for admin and cashier roles
