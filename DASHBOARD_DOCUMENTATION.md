# Role-Based Dashboards Documentation

This B2B e-commerce platform features three distinct, role-specific dashboards for Admin, Vendor, and Customer users.

## Dashboard Overview

### 1. Admin Dashboard (`/admin`)
**Purpose**: Complete platform oversight and management

**Features**:
- **Real-time Statistics**
  - Total Revenue across all transactions
  - Active Orders count
  - Total Products in the platform
  - Total Users registered
  - All stats with trend indicators

- **Recent Orders View**
  - Last 5 orders across all vendors
  - Order status tracking
  - Order amount display
  - Timestamp information

- **Vendor Verification Management**
  - Pending vendor verification requests
  - Quick review access
  - Vendor business details

- **Platform Health Metrics**
  - System uptime monitoring
  - Average order ratings
  - Monthly product sales statistics

**Access Control**: Admin role only
**Layout**: Includes Sidebar navigation with full admin menu

**API Endpoints Used**:
- `GET /api/orders` - All platform orders
- `GET /api/products` - All products (including pending)
- `GET /api/users` - All registered users

---

### 2. Vendor Dashboard (`/vendor`)
**Purpose**: Product and order management for vendors

**Features**:
- **Sales Analytics**
  - Total Sales revenue
  - New/Pending Orders count
  - Product inventory count
  - Conversion rate tracking

- **Recent Orders**
  - Vendor-specific orders only
  - Order status with color coding
  - Direct link to detailed orders page
  - Real-time order updates

- **Top Selling Products**
  - Products ranked by sales count
  - Price and sold count display
  - Quick product management access

- **Quick Actions**
  - Add new products button (prominent placement)
  - Access to wallet/earnings
  - Business growth prompts

**Access Control**: Vendor role only
**Layout**: Includes Sidebar navigation with vendor-specific menu

**API Endpoints Used**:
- `GET /api/orders/vendor` - Vendor-specific orders
- `GET /api/products/vendor` - Vendor's products only
- `GET /api/wallet` - Vendor's earnings and balance

---

### 3. Customer Dashboard (`/customer`)
**Purpose**: Order tracking and account management for customers

**Features**:
- **Order Statistics**
  - Total Orders placed
  - Pending Orders count
  - Completed Orders count
  - Total Amount Spent

- **Recent Orders Display**
  - Last 5 orders with full details
  - Order status tracking with color indicators
  - Order dates and amounts
  - Link to view all orders

- **Quick Actions Panel**
  - Browse Products (direct to shop)
  - View All Orders
  - Customer Support access

- **Account Information**
  - User email display
  - Role verification
  - Account details summary

**Access Control**: Customer role only
**Layout**: Uses Header navigation (simpler than admin/vendor)

**API Endpoints Used**:
- `GET /api/orders/my-orders` - Customer's orders only
- `GET /api/products` - Browse available products

---

## Technical Implementation

### Frontend Structure
```
frontend/src/app/
├── admin/
│   ├── layout.tsx          # Admin-specific layout with sidebar
│   ├── page.tsx            # Admin dashboard
│   ├── users/
│   ├── products/
│   ├── orders/
│   └── finance/
├── vendor/
│   ├── layout.tsx          # Vendor-specific layout with sidebar
│   ├── page.tsx            # Vendor dashboard
│   ├── products/
│   │   └── new/           # Add product page
│   ├── orders/
│   └── wallet/
└── customer/
    ├── layout.tsx          # Customer layout with header
    └── page.tsx            # Customer dashboard
```

### Backend API Structure
```
backend/src/
├── controllers/
│   ├── authController.js   # Authentication & user management
│   ├── userController.js   # User CRUD operations (Admin)
│   ├── orderController.js  # Order management with role-based filtering
│   ├── productController.js # Product CRUD with vendor filtering
│   └── walletController.js  # Vendor earnings management
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js       # Admin-only user management
│   ├── orderRoutes.js      # Role-specific order endpoints
│   ├── productRoutes.js    # Vendor and admin product routes
│   └── walletRoutes.js
└── middleware/
    └── authMiddleware.js   # protect & authorize functions
```

### Authentication & Authorization

**Role-Based Redirects** (in `AuthContext.tsx`):
- Admin → `/admin`
- Vendor → `/vendor`
- Customer → `/customer`

**Protected Routes**:
Each dashboard layout includes:
1. Authentication check
2. Role verification
3. Automatic redirect if unauthorized

**Middleware Protection**:
- `protect` - Verifies JWT token
- `authorize(roles)` - Checks user role matches allowed roles

---

## API Endpoints Summary

### Orders
- `POST /api/orders` - Create order (Customer)
- `GET /api/orders/my-orders` - Get user's orders (All roles, filtered by role)
- `GET /api/orders/vendor` - Get vendor's orders (Vendor)
- `GET /api/orders` - Get all orders (Admin)
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id/status` - Update order status (Vendor/Admin)

### Products
- `GET /api/products` - Get products (Public: approved only, Admin: all)
- `GET /api/products/vendor` - Get vendor's products (Vendor)
- `POST /api/products` - Create product (Vendor)
- `PUT /api/products/:id/status` - Approve/reject product (Admin)

### Users
- `GET /api/users` - Get all users (Admin)
- `GET /api/users/:id` - Get user by ID (Admin)
- `PUT /api/users/:id/verify` - Verify vendor (Admin)
- `DELETE /api/users/:id` - Delete user (Admin)

### Wallet
- `GET /api/wallet` - Get wallet balance (Vendor)
- `GET /api/wallet/transactions` - Get transaction history (Vendor)
- `POST /api/wallet/withdraw` - Request withdrawal (Vendor)

---

## Features by Role

| Feature | Admin | Vendor | Customer |
|---------|-------|--------|----------|
| View all orders | ✅ | ❌ | ❌ |
| View own orders | ✅ | ✅ | ✅ |
| Manage all products | ✅ | ❌ | ❌ |
| Manage own products | ❌ | ✅ | ❌ |
| Verify vendors | ✅ | ❌ | ❌ |
| View earnings | ❌ | ✅ | ❌ |
| Place orders | ❌ | ❌ | ✅ |
| Track order status | ✅ | ✅ | ✅ |
| Platform analytics | ✅ | ❌ | ❌ |
| Sales analytics | ❌ | ✅ | ❌ |
| Spending analytics | ❌ | ❌ | ✅ |

---

## Dashboard States
### Loading State
All dashboards show:
- Skeleton loaders for stat cards
- Animated placeholders for lists
- Spinner for main content

### Empty State
- **Admin**: "No data yet" with system setup prompts
- **Vendor**: "No orders/products yet" with call-to-action buttons
- **Customer**: "Start shopping" with link to product catalog

### Error State
- Graceful error handling with retry options
- Console logging for debugging
- User-friendly error messages

---

## Design Consistency

### Color Scheme
- Primary: Amber/Orange (`#f59e0b`, `#ea580c`)
- Background: Slate (`#f8fafc` light, `#0f172a` dark)
- Success: Green
- Warning: Yellow
- Error: Red
- Info: Blue

### Components
- Consistent card styling across all dashboards
- Unified stat card component
- Matching order list items
- Responsive grid layouts (1 → 2 → 4 columns)

### Icons (Lucide React)
- DollarSign - Revenue/Sales
- ShoppingCart - Orders
- Package - Products
- Users - Customers/Vendors
- TrendingUp - Growth metrics
- AlertCircle - Alerts/Warnings

---

## Future Enhancements

### Planned Features
1. **Real-time updates** using WebSockets
2. **Advanced analytics** with charts (Chart.js/Recharts)
3. **Export functionality** for reports (CSV/PDF)
4. **Notifications system** for order updates
5. **Search and filters** for orders/products
6. **Bulk actions** for admin operations
7. **Dashboard customization** (widgets, layout)
8. **Mobile app** versions

### Performance Optimizations
- Implement pagination for large datasets
- Add caching for frequently accessed data
- Optimize API calls with React Query
- Lazy loading for dashboard sections

---

## Development Guide

### Running the Project

**Backend**:
```bash
cd backend
npm install
npm start
```

**Frontend**:
```bash
cd frontend
npm install
npm run dev
```

### Testing Different Roles

Create test accounts:
```bash
# Admin
POST /api/auth/register
{ "name": "Admin User", "email": "admin@test.com", "password": "password", "role": "admin" }

# Vendor
POST /api/auth/register
{ "name": "Vendor Inc", "email": "vendor@test.com", "password": "password", "role": "vendor", "businessDetails": {...} }

# Customer
POST /api/auth/register
{ "name": "Customer Name", "email": "customer@test.com", "password": "password", "role": "customer" }
```

### Environment Variables
```env
# Backend (.env)
PORT=5000
MONGO_URI=mongodb://localhost:27017/b2b_platform
JWT_SECRET=your_jwt_secret_key_here
NODE_ENV=development
```

---

## Support & Documentation

For questions or issues:
1. Check the API documentation
2. Review authentication flow in `AuthContext.tsx`
3. Verify middleware in `authMiddleware.js`
4. Check console logs for errors

**Last Updated**: November 30, 2025