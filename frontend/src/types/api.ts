// ── Auth ──────────────────────────────────────────────────────────────────────

export interface UserDto {
  id: number;
  name: string;
  email: string;
  role: string; // "Admin" | "Customer"
}

export interface AuthResponse {
  accessToken: string;
  user: UserDto;
}

export interface CustomerDto {
  id: number;
  name: string;
  email: string;
  createdAt: string;
  orderCount: number;
  totalSpent: number;
  isBanned: boolean;
}

// ── Profile ───────────────────────────────────────────────────────────────────

export interface ProfileDto {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  address: string | null;
  role: string;
  createdAt: string;
}

export interface AddressLogDto {
  id: number;
  oldAddress: string | null;
  newAddress: string | null;
  oldPhone: string | null;
  newPhone: string | null;
  changeType: string;
  changedByIp: string | null;
  changedAt: string;
}

// ── Category ──────────────────────────────────────────────────────────────────

export interface CategoryDto {
  id: number;
  name: string;
  description: string;
}

// ── Product ───────────────────────────────────────────────────────────────────

export interface ProductImageDto {
  id: number;
  url: string;
  displayOrder: number;
}

export interface ProductDto {
  id: number;
  name: string;
  description: string;
  price: number;
  costPrice: number | null;
  stock: number;
  imageUrl: string;
  isActive: boolean;
  inactiveReason: string | null;
  categoryId: number;
  categoryName: string;
  createdAt: string;
  discountPercentage: number | null;
  discountEndsAt: string | null;
  images: ProductImageDto[];
}

export interface ProductListResponse {
  items: ProductDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

// ── Cart ──────────────────────────────────────────────────────────────────────

export interface CartItemDto {
  id: number;
  productId: number;
  productName: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface CartDto {
  id: number;
  items: CartItemDto[];
  totalAmount: number;
}

// ── Order ─────────────────────────────────────────────────────────────────────

export interface OrderItemDto {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface PaymentDto {
  id: number;
  method: string; // "COD" | "Card" | "Bkash" | "Nagad" | "Rocket"
  status: string; // "Pending" | "Completed" | "Failed" | "Refunded"
  amount: number;
  transactionId: string | null;
  payerReference: string | null;
  createdAt: string;
  completedAt: string | null;
}

export interface OrderDto {
  id: number;
  status: string; // "Pending" | "Processing" | "Shipped" | "Delivered" | "Cancelled"
  totalAmount: number;
  shippingAddress: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  items: OrderItemDto[];
  payment: PaymentDto | null;
}

// ── Payment ──────────────────────────────────────────────────────────────────

export interface PaymentMethodDto {
  method: string;
  displayName: string;
}

// ── Reports ──────────────────────────────────────────────────────────────────

export interface ProfitLossBucketDto {
  period: string;
  revenue: number;
  cost: number;
  profit: number;
  margin: number;
  orderCount: number;
  itemsSold: number;
  itemsWithCost: number;
}

export interface ProfitLossSummaryDto {
  from: string;
  to: string;
  groupBy: string;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  averageMargin: number;
  totalOrders: number;
  totalItemsSold: number;
  itemsMissingCost: number;
  buckets: ProfitLossBucketDto[];
}
