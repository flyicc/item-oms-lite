/**
 * MCP (Model Context Protocol) 类型定义
 * 基于 OpenAPI Schema 自动生成
 */

// MCP协议相关类型定义

export interface MCPRequest {
  jsonrpc: '2.0';
  id: number;
  method: string;
  params?: any;
}

export interface MCPResponse<T = any> {
  jsonrpc: '2.0';
  id: number;
  result?: T;
  error?: {
    code: number | string;
    message: string;
    data?: any;
  };
}

export interface MCPToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface MCPToolResult<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface MCPHealthCheck {
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  endpoint: string;
  error?: string;
  lastCheck: string;
}

// Shopify数据类型定义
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
  billing_address?: {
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
  };
  shipping_address?: {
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
  };
  line_items?: LineItem[];
  tags?: string;
  note?: string;
  created_at: string;
  updated_at: string;
  processed_at?: string;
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

export interface ShopifyProduct {
  id: number;
  title: string;
  status: string;
  variants: ProductVariant[];
}

export interface ProductVariant {
  id: number;
  product_id: number;
  title: string;
  price: string;
  sku: string;
  inventory_quantity: number;
}

export interface Location {
  id: number;
  name: string;
  address1: string;
  city: string;
  province: string;
  country: string;
  zip: string;
}

export interface Currency {
  currency: string;
  rate_updated_at: string;
  enabled: boolean;
}

export interface Fulfillment {
  id: number;
  order_id: number;
  status: string;
  tracking_number?: string;
  tracking_company?: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryLevel {
  inventory_item_id: string;
  location_id: string;
  available: number;
}

export interface ShopConfig {
  id: number;
  name: string;
  email: string;
  currency: string;
  timezone: string;
}

// MCP方法参数类型
export interface ListOrdersParams {
  created_at_min?: string;
  financial_status?: string;
  fulfillment_status?: string;
  limit?: string;
  page_info?: string;
  since_id?: string;
  status?: string;
  updated_at_max?: string;
  updated_at_min?: string;
}

export interface GetOrderByNameParams {
  name: string;
  limit?: string;
  status?: string;
}

export interface ProductsParams {
  fields?: string;
  since_id?: string;
  status: string;
}

export interface CreateFulfillmentParams {
  body: {
    fulfillment: {
      order_id: number;
      location_id?: number;
      tracking_number?: string;
      tracking_company?: string;
      line_items?: Array<{
        id: number;
        quantity: number;
      }>;
      message?: string;
      notify_customer?: boolean;
    };
  };
}

export interface SetInventoryParams {
  inventory_item_id: string;
  location_id: string;
  available: number;
}

export interface UpdateOrderNoteAttributesParams {
  order_id: number;
  body: {
    order: {
      id: number;
      note_attributes: Array<{
        name: string;
        value: string;
      }>;
    };
  };
}

// MCP响应类型
export interface ListOrdersResponse {
  orders: ShopifyOrder[];
}

export interface GetOrderByNameResponse {
  orders: ShopifyOrder[];
}

export interface ProductsResponse {
  products: ShopifyProduct[];
}

export interface ListLocationsResponse {
  locations: Location[];
}

export interface CurrenciesResponse {
  currencies: Currency[];
}

export interface ShopConfigResponse {
  shop: ShopConfig;
}

export interface CreateFulfillmentResponse {
  fulfillment: Fulfillment;
}

export interface SetInventoryResponse {
  inventory_level: InventoryLevel;
}

// MCP客户端接口
export interface MCPShopifyClient {
  // 订单相关
  listOrders(params?: ListOrdersParams): Promise<ListOrdersResponse>;
  getOrderByName(params: GetOrderByNameParams): Promise<GetOrderByNameResponse>;
  listCancelledOrders(params?: Partial<ListOrdersParams>): Promise<ListOrdersResponse>;
  updateOrderNoteAttributes(params: UpdateOrderNoteAttributesParams): Promise<MCPResponse>;
  getNoteAttributesByOrderId(orderId: string): Promise<MCPResponse>;

  // 产品相关
  products(params: ProductsParams): Promise<ProductsResponse>;

  // 发货相关
  createFulfillment(params: CreateFulfillmentParams): Promise<CreateFulfillmentResponse>;
  listFulfillmentOrdersById(orderId: string, includeFinancial?: boolean): Promise<MCPResponse>;
  listFulfillmentsByOrderId(orderId: string, limit?: number): Promise<MCPResponse>;
  cancelFulfillment(fulfillmentId: string): Promise<MCPResponse>;
  listAllFulfillmentServices(): Promise<MCPResponse>;

  // 库存相关
  setInventory(params: SetInventoryParams): Promise<SetInventoryResponse>;

  // 配置相关
  listAllLocations(): Promise<ListLocationsResponse>;
  listAllCountries(): Promise<MCPResponse>;
  shopConfiguration(): Promise<ShopConfigResponse>;
  currencies(): Promise<CurrenciesResponse>;
}

// 错误类型
export enum MCPErrorCode {
  PARSE_ERROR = -32700,
  INVALID_REQUEST = -32600,
  METHOD_NOT_FOUND = -32601,
  INVALID_PARAMS = -32602,
  INTERNAL_ERROR = -32603,
}

export class MCPClientError extends Error {
  constructor(
    public code: MCPErrorCode,
    message: string,
    public data?: any
  ) {
    super(message);
    this.name = 'MCPClientError';
  }
}

export class MCPNetworkError extends Error {
  constructor(message: string, public originalError?: Error) {
    super(message);
    this.name = 'MCPNetworkError';
  }
}

export class MCPTimeoutError extends Error {
  constructor(message: string = 'MCP request timeout') {
    super(message);
    this.name = 'MCPTimeoutError';
  }
}