# ShopEasy — Full-Stack Ecommerce App

React + ASP.NET Core Web API + PostgreSQL

## Quick Start

### 1. Backend
```bash
cd backend/EcommerceAPI
dotnet run
```
API runs at: http://localhost:5000  
Swagger UI: http://localhost:5000 (auto-opens in Development)

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
App runs at: http://localhost:5173

---

## Create Admin User
Register normally, then run this SQL to promote:
```sql
UPDATE "Users" SET "Role" = 'Admin' WHERE "Email" = 'your@email.com';
```

---

## Features
- Browse & search products by category
- Product detail page with quantity selector
- Shopping cart (add / update / remove)
- Checkout with shipping address
- Order history & order detail
- JWT authentication (register / login)
- Admin: manage products (CRUD)
- Admin: view & update order statuses
