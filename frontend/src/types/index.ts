/**
 * 前端类型定义
 * 基于后端MCP类型映射
 */

// 订单相关类型
export interface ShopifyOrder {
  id: number;
  name: string;
  order_number: string;
  email: string;
  phone?: string;
  total_price: string;
  subtotal_price?: string;
  total_tax?: string;
  currency: string;
  financial_status: string;
  fulfillment_status: string;
  order_status_url?: string;
  customer?: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
  };
  billing_address?: Address;
  shipping_address?: Address;
  line_items?: LineItem[];
  tags?: string;
  note?: string;
  created_at: string;
  updated_at: string;
  processed_at?: string;
}

export interface Address {
  first_name: string;
  last_name: string;
  company: string;
  address1: string;
  address2: string;
  city: string;
  province: string;
  country: string;
  zip: string;
  phone: string;
}

export interface LineItem {
  id: number;
  product_id: number;
  variant_id: number;
  title: string;
  quantity: number;
  price: string;
  total_discount?: string;
}

// 产品相关类型
export interface ShopifyProduct {
  id: number;
  title: string;
  vendor?: string;
  status: string;
  variants: ProductVariant[];
  created_at?: string;
  updated_at?: string;
  handle?: string;
  product_type?: string;
  body_html?: string;
  published_at?: string;
  admin_graphql_api_id?: string;
  options?: any[];
  images?: any[];
}

export interface ProductVariant {
  id: number;
  product_id: number;
  title: string;
  price: string;
  sku: string;
  inventory_quantity: number;
  weight?: number;
  requires_shipping?: boolean;
}

// 库存相关类型
export interface InventoryLevel {
  inventory_item_id: string;
  location_id: string;
  available: number;
  product_id?: number;
  variant_id?: number;
  product_title?: string;
  variant_title?: string;
  sku?: string;
}

export interface Location {
  id: number;
  name: string;
  address1: string;
  city: string;
  province: string;
  country: string;
  zip: string;
  active?: boolean;
}

// 发货相关类型
export interface Fulfillment {
  id: number;
  order_id: number;
  status: string;
  tracking_number?: string;
  tracking_company?: string;
  created_at: string;
  updated_at: string;
  line_items?: FulfillmentLineItem[];
}

export interface FulfillmentLineItem {
  id: number;
  quantity: number;
  line_item_id: number;
}

// API响应类型
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  message?: string;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages?: number;
  };
}

// 查询过滤器类型
export interface OrderFilters {
  page?: number;
  limit?: number;
  status?: string;
  financialStatus?: string;
  fulfillmentStatus?: string;
  customerEmail?: string;
  orderNumber?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  status?: string;
  title?: string;
  vendor?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface InventoryFilters {
  page?: number;
  limit?: number;
  locationId?: string;
  productTitle?: string;
  sku?: string;
  lowStock?: boolean;
  threshold?: number;
}

// 表单数据类型
export interface OrderNoteForm {
  note: string;
  attributes: Array<{
    name: string;
    value: string;
  }>;
}

export interface FulfillmentForm {
  order_id: number;
  tracking_number?: string;
  tracking_company?: string;
  line_items: Array<{
    id: number;
    quantity: number;
  }>;
  notify_customer?: boolean;
  message?: string;
}

export interface InventoryUpdateForm {
  inventory_item_id: string;
  location_id: string;
  available: number;
}

// Shipping相关类型
export interface ShippingAddress {
  name: string;
  company?: string;
  address1: string;
  address2?: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  phone?: string;
  email?: string;
}

export interface ShippingPackage {
  packageWidth: number;
  packageHeight: number;
  packageLength: number;
  packageWeight: number;
  packageLinearUom?: string;
  packageWeightUom?: string;
  packageType?: string;
  items?: Array<{
    itemDescription: string;
    unitPrice: number;
    unitValue: number;
    netWeight: number;
    qty: number;
  }>;
}

export interface ShippingRateRequest {
  shipTo: ShippingAddress;
  shipFrom: ShippingAddress;
  packages: ShippingPackage[];
  serviceType?: string;
  carrier?: string;
}

export interface ShippingRate {
  Carrier: string;
  ServiceType: string;
  ServiceName: string;
  TotalCost: number;
  Currency: string;
  DeliveryDays?: number | null;
  EstimatedDelivery?: any;
  zone?: string;
  billingWeight?: string;
  success?: boolean;
}

export interface ShippingLabelRequest extends ShippingRateRequest {
  carrier: string;
  serviceType: string;
  orderId: string;
  trackingInfo?: {
    company: string;
    number: string;
  };
}

export interface ShippingLabel {
  tracking_number: string;
  label_url: string;
  tracking_url?: string;
  carrier: string;
  service_type: string;
  cost: number;
  currency: string;
}