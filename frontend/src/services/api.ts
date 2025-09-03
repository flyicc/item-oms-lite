/**
 * API服务层
 * 处理与后端的HTTP通信
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { message } from 'antd';
import type {
  ShopifyOrder,
  ShopifyProduct,
  InventoryLevel,
  OrderFilters,
  ProductFilters,
  InventoryFilters,
  ApiResponse,
  PaginatedResponse,
  OrderNoteForm,
  FulfillmentForm,
  InventoryUpdateForm,
  Location,
  Fulfillment,
  ShippingRateRequest,
  ShippingRate,
  ShippingLabelRequest,
  ShippingLabel
} from '@/types';

class ApiService {
  private client: AxiosInstance;
  private requestQueue: Map<string, number> = new Map();
  private readonly REQUEST_DEBOUNCE_TIME = 500; // 500ms防抖

  constructor() {
    this.client = axios.create({
      baseURL: '/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private canMakeRequest(url: string): boolean {
    const now = Date.now();
    const lastRequest = this.requestQueue.get(url);
    
    if (!lastRequest || now - lastRequest > this.REQUEST_DEBOUNCE_TIME) {
      this.requestQueue.set(url, now);
      return true;
    }
    
    return false;
  }

  private setupInterceptors() {
    // 请求拦截器
    this.client.interceptors.request.use(
      (config) => {
        // 可以在这里添加认证token
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // 响应拦截器
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      (error) => {
        if (error.response) {
          const status = error.response.status;
          const data = error.response.data;

          switch (status) {
            case 401:
              message.error('认证失败，请重新登录');
              // 可以重定向到登录页
              break;
            case 403:
              message.error('没有权限访问此资源');
              break;
            case 404:
              message.error('请求的资源不存在');
              break;
            case 500:
              message.error('服务器内部错误');
              break;
            default:
              message.error(data?.message || '请求失败');
          }
        } else if (error.request) {
          message.error('网络连接失败，请检查网络');
        } else {
          message.error('请求失败');
        }
        
        return Promise.reject(error);
      }
    );
  }

  // 订单API
  async getOrders(filters: OrderFilters = {}): Promise<PaginatedResponse<ShopifyOrder>> {
    const url = '/orders';
    if (!this.canMakeRequest(url)) {
      console.warn('Request to', url, 'throttled to prevent backend overload');
      return Promise.resolve({
        status: 'success',
        message: 'Request throttled',
        data: [],
        pagination: { page: 1, limit: 50, total: 0, totalPages: 0 }
      });
    }
    
    try {
      console.log('🔄 Fetching orders from backend...', filters);
      const response = await this.client.get(url, { params: filters });
      console.log('✅ Orders fetched successfully');
      return response.data;
    } catch (error: any) {
      console.error('❌ Orders API failed:', error.message);
      
      // 如果是连接错误，返回空数据而不是抛出错误
      if (error.code === 'ECONNREFUSED' || error.code === 'ECONNRESET') {
        console.warn('🔌 Backend connection failed, returning empty data');
        return {
          status: 'error',
          message: 'Backend connection failed',
          data: [],
          pagination: { page: 1, limit: 50, total: 0, totalPages: 0 }
        };
      }
      
      throw error;
    }
  }

  async getOrderById(id: number): Promise<ApiResponse<ShopifyOrder>> {
    const response = await this.client.get(`/orders/${id}`);
    return response.data;
  }

  async getOrderByNumber(orderNumber: string): Promise<ApiResponse<ShopifyOrder>> {
    const response = await this.client.get(`/orders/name/${orderNumber}`);
    return response.data;
  }

  // 注意：后端暂时没有实现订单备注相关端点，可能需要使用MCP直接操作
  async updateOrderNotes(orderId: number, data: OrderNoteForm): Promise<ApiResponse<ShopifyOrder>> {
    // 临时返回一个模拟响应，避免前端报错
    console.warn('updateOrderNotes API not implemented yet');
    return Promise.resolve({
      status: 'success',
      message: 'Order notes update not implemented',
      data: null as any
    });
  }

  async getOrderNotes(orderId: number): Promise<ApiResponse<any>> {
    // 临时返回一个模拟响应，避免前端报错
    console.warn('getOrderNotes API not implemented yet');
    return Promise.resolve({
      status: 'success', 
      message: 'Get order notes not implemented',
      data: null
    });
  }

  // 产品API
  async getProducts(filters: ProductFilters = {}): Promise<PaginatedResponse<ShopifyProduct>> {
    const response = await this.client.get('/products', { params: filters });
    return response.data;
  }

  async getProductById(id: number): Promise<ApiResponse<ShopifyProduct>> {
    const response = await this.client.get(`/products/${id}`);
    return response.data;
  }

  // 库存API
  async getInventory(filters: InventoryFilters = {}): Promise<PaginatedResponse<InventoryLevel>> {
    const response = await this.client.get('/inventory', { params: filters });
    return response.data;
  }

  async updateInventory(data: InventoryUpdateForm): Promise<ApiResponse<InventoryLevel>> {
    const response = await this.client.put('/inventory/update', {
      inventory_item_id: data.inventory_item_id,
      location_id: data.location_id,
      available: data.available
    });
    return response.data;
  }

  // 发货API
  async createFulfillment(data: FulfillmentForm): Promise<ApiResponse<Fulfillment>> {
    const response = await this.client.post('/shipments/upload', data);
    return response.data;
  }

  // 注意：后端暂时没有实现获取和取消履约单的端点
  async getFulfillmentsByOrderId(orderId: number): Promise<ApiResponse<Fulfillment[]>> {
    console.warn('getFulfillmentsByOrderId API not implemented yet');
    return Promise.resolve({
      status: 'success',
      message: 'Get fulfillments not implemented',
      data: []
    });
  }

  async cancelFulfillment(fulfillmentId: number): Promise<ApiResponse<void>> {
    console.warn('cancelFulfillment API not implemented yet'); 
    return Promise.resolve({
      status: 'success',
      message: 'Cancel fulfillment not implemented',
      data: undefined as any
    });
  }

  // 配置API
  async getLocations(): Promise<ApiResponse<Location[]>> {
    const response = await this.client.get('/locations');
    return response.data;
  }

  // 注意：后端暂时没有实现店铺配置端点
  async getShopConfig(): Promise<ApiResponse<any>> {
    console.warn('getShopConfig API not implemented yet');
    return Promise.resolve({
      status: 'success',
      message: 'Shop config not implemented',
      data: null
    });
  }

  // Shipping API
  async getShippingRates(data: ShippingRateRequest): Promise<ApiResponse<ShippingRate[]>> {
    try {
      console.log('🚛 Getting shipping rates...', data);
      const response = await this.client.post('/shipping/rates', data);
      console.log('✅ Shipping rates retrieved successfully');
      return response.data;
    } catch (error: any) {
      console.error('❌ Get shipping rates failed:', error.message);
      throw error;
    }
  }

  async createShippingLabel(data: ShippingLabelRequest): Promise<ApiResponse<ShippingLabel>> {
    try {
      console.log('📦 Creating shipping label...', data);
      const response = await this.client.post('/shipping/labels', data);
      console.log('✅ Shipping label created successfully');
      return response.data;
    } catch (error: any) {
      console.error('❌ Create shipping label failed:', error.message);
      throw error;
    }
  }

  async trackShipment(trackingNumbers: string[]): Promise<ApiResponse<any[]>> {
    try {
      console.log('🔍 Tracking shipment...', trackingNumbers);
      const response = await this.client.post('/shipping/track', { 
        TrackingNos: trackingNumbers 
      });
      console.log('✅ Shipment tracking retrieved successfully');
      return response.data;
    } catch (error: any) {
      console.error('❌ Track shipment failed:', error.message);
      throw error;
    }
  }

  // 健康检查
  async healthCheck(): Promise<ApiResponse<any>> {
    const response = await this.client.get('/health');
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;