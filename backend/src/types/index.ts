/**
 * 系统内部数据类型定义
 */

export * from './mcp';

// 内部数据模型 (对应数据库)
export interface Order {
  id: number;
  shopifyOrderId: number;
  orderNumber: string;
  customerEmail: string;
  totalAmount: number;
  currency: string;
  financialStatus: string;
  fulfillmentStatus: string;
  createdAt: Date;
  updatedAt: Date;
  syncedAt: Date;
  items: OrderItem[];
  notes?: OrderNote[];
}

export interface OrderItem {
  id: number;
  orderId: number;
  shopifyLineItemId: number;
  productId: number;
  variantId: number;
  title: string;
  quantity: number;
  price: number;
  totalPrice: number;
}

export interface OrderNote {
  id: number;
  orderId: number;
  name: string;
  value: string;
  createdAt: Date;
}

export interface Product {
  id: number;
  shopifyProductId: number;
  title: string;
  vendor: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  syncedAt: Date;
  variants: ProductVariant[];
}

export interface ProductVariant {
  id: number;
  productId: number;
  shopifyVariantId: number;
  title: string;
  price: number;
  inventoryQuantity: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryLocation {
  id: number;
  shopifyLocationId: number;
  name: string;
  address: string;
  city: string;
  country: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface FulfillmentRecord {
  id: number;
  orderId: number;
  shopifyFulfillmentId: number;
  status: string;
  trackingNumber?: string;
  trackingCompany?: string;
  createdAt: Date;
  updatedAt: Date;
}

// API请求/响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface OrderFilters extends PaginationParams {
  status?: string;
  financialStatus?: string;
  fulfillmentStatus?: string;
  customerEmail?: string;
  orderNumber?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ProductFilters extends PaginationParams {
  status?: string;
  vendor?: string;
  title?: string;
}

export interface OrderStats {
  total: number;
  pending: number;
  paid: number;
  fulfilled: number;
  cancelled: number;
  todayOrders: number;
  totalRevenue: number;
  averageOrderValue: number;
}

// 认证相关类型
export interface User {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  ADMIN = 'admin',
  MANAGER = 'manager',
  OPERATOR = 'operator',
  VIEWER = 'viewer'
}

export interface AuthPayload {
  userId: number;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: Omit<User, 'id'>;
  expiresIn: number;
}

// 配置类型
export interface AppConfig {
  database: {
    url: string;
  };
  redis: {
    url: string;
  };
  jwt: {
    secret: string;
    expiresIn: string;
  };
  mcp: {
    shopifyUrl: string;
    authToken: string;
    timeout: number;
    maxRetries: number;
  };
  cache: {
    ttlOrders: number;
    ttlProducts: number;
    ttlLocations: number;
  };
  app: {
    port: number;
    nodeEnv: string;
    logLevel: string;
  };
}

// 错误类型
export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends Error {
  constructor(message: string = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends Error {
  constructor(message: string = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends Error {
  constructor(message: string = 'Conflict') {
    super(message);
    this.name = 'ConflictError';
  }
}

export class ExternalServiceError extends Error {
  constructor(message: string, public service?: string) {
    super(message);
    this.name = 'ExternalServiceError';
  }
}

// 事件类型
export interface OrderEvent {
  type: 'order.created' | 'order.updated' | 'order.fulfilled' | 'order.cancelled';
  orderId: number;
  data: any;
  timestamp: Date;
}

export interface ProductEvent {
  type: 'product.created' | 'product.updated' | 'product.deleted';
  productId: number;
  data: any;
  timestamp: Date;
}

export interface InventoryEvent {
  type: 'inventory.updated' | 'inventory.low_stock';
  variantId: number;
  locationId: number;
  data: any;
  timestamp: Date;
}