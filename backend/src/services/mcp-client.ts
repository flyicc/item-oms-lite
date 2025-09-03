/**
 * MCP Shopify客户端实现
 * 基于OpenAPI Schema的类型安全MCP调用
 */

import axios, { AxiosInstance } from 'axios';
import { logger } from '../utils/logger';
import { 
  MCPRequest, 
  MCPResponse, 
  MCPToolCall, 
  MCPToolResult,
  MCPHealthCheck
} from '@/types/mcp';

export class MCPClient {
  private client: AxiosInstance;
  private baseURL: string;
  private authToken: string;
  private timeout: number;

  constructor() {
    this.baseURL = process.env.MCP_SHOPIFY_URL || 'http://localhost:3001';
    this.authToken = process.env.MCP_SHOPIFY_AUTH_TOKEN || '';
    this.timeout = parseInt(process.env.MCP_REQUEST_TIMEOUT || '30000');

    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: this.timeout,
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': this.authToken ? `Bearer ${this.authToken}` : ''
      }
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // 请求拦截器
    this.client.interceptors.request.use(
      (config) => {
        const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        (config as any).metadata = { requestId, startTime: Date.now() };
        
        logger.debug('MCP request started', {
          requestId,
          method: config.method?.toUpperCase(),
          url: config.url,
          baseURL: config.baseURL
        });
        
        return config;
      },
      (error) => {
        logger.error('MCP request interceptor error', { error: error.message });
        return Promise.reject(error);
      }
    );

    // 响应拦截器
    this.client.interceptors.response.use(
      (response) => {
        const { requestId, startTime } = (response.config as any).metadata || {};
        const duration = Date.now() - startTime;
        
        logger.debug('MCP request completed', {
          requestId,
          status: response.status,
          duration: `${duration}ms`
        });
        
        return response;
      },
      (error) => {
        const { requestId, startTime } = (error.config as any)?.metadata || {};
        const duration = startTime ? Date.now() - startTime : 0;
        
        logger.error('MCP request failed', {
          requestId,
          status: error.response?.status,
          duration: `${duration}ms`,
          error: error.message
        });
        
        return Promise.reject(error);
      }
    );
  }

  /**
   * 调用MCP工具
   */
  async callTool(toolName: string, parameters: Record<string, any> = {}): Promise<MCPToolResult> {
    const request: MCPRequest = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: parameters
      }
    };

    try {
      logger.info('Calling MCP tool', { toolName, parameters });
      
      const response = await this.client.post<MCPResponse>('', request);
      
      if (response.data.error) {
        logger.error('MCP tool call failed', {
          toolName,
          error: response.data.error
        });
        
        return {
          success: false,
          error: {
            code: String(response.data.error.code) || 'MCP_ERROR',
            message: response.data.error.message || 'Unknown MCP error',
            details: response.data.error.data
          }
        };
      }

      const result = response.data.result;
      logger.info('MCP tool call successful', { toolName, resultType: typeof result });
      
      return {
        success: true,
        data: result
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('MCP tool call exception', {
        toolName,
        error: errorMessage
      });
      
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: `Unexpected error for method ${toolName}: ${errorMessage}`,
          details: error instanceof Error ? error.stack : undefined
        }
      };
    }
  }

  /**
   * 获取订单列表
   */
  async listOrders(filters: {
    limit?: string;
    status?: string;
    since_id?: string;
    page_info?: string;
    created_at_min?: string;
    updated_at_max?: string;
    updated_at_min?: string;
    financial_status?: string;
    fulfillment_status?: string;
  } = {}): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_listOrders', filters);
  }

  /**
   * 根据订单名称获取订单
   */
  async getOrderByName(name: string, limit: string = '1', status: string = 'any'): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_get-order-by-name', { name, limit, status });
  }

  /**
   * 获取产品列表
   */
  async listProducts(fields: string = 'id,status,variants', status: string = 'any', since_id?: string): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_products', { fields, status, since_id });
  }

  /**
   * 创建履行记录
   */
  async createFulfillment(body: {
    fulfillment: {
      message: string;
      tracking_info: {
        company: string;
        number: string;
      };
      notify_customer?: boolean;
      line_items_by_fulfillment_order: Array<{
        id: number;
        quantity: number;
      }>;
    };
  }): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_create-fulfillment', { body });
  }

  /**
   * 获取履行订单列表
   */
  async listFulfillmentOrders(orderId: string, include_financial_summaries?: boolean, include_order_reference_fields?: boolean): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_list-fulfillment-orders-by-id', {
      order_id: orderId,
      include_financial_summaries,
      include_order_reference_fields
    });
  }

  /**
   * 获取履行记录列表
   */
  async listFulfillments(orderId: string, limit: number = 50, fields?: string): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_list-fulfillments-by-order-id', {
      order_id: orderId,
      limit,
      fields
    });
  }

  /**
   * 取消履行
   */
  async cancelFulfillment(fulfillmentId: string): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_cancel-fulfillment', { fulfillment_id: fulfillmentId });
  }

  /**
   * 获取所有履行服务
   */
  async listAllFulfillmentServices(): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_list-all-fulfillment-services', { random_string: 'dummy' });
  }

  /**
   * 获取所有位置
   */
  async listAllLocations(): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_list-all-locations', { random_string: 'dummy' });
  }

  /**
   * 获取所有国家
   */
  async listAllCountries(): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_list-all-countries', { random_string: 'dummy' });
  }

  /**
   * 获取商店配置
   */
  async getShopConfiguration(): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_shop-configuration', { random_string: 'dummy' });
  }

  /**
   * 更新订单备注属性
   */
  async updateOrderNoteAttributes(orderId: number, body: {
    order: {
      id: number;
      note_attributes: Array<{
        name: string;
        value: string;
      }>;
    };
  }): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_update-order-note-attributes', {
      order_id: orderId,
      body
    });
  }

  /**
   * 获取订单备注属性
   */
  async getNoteAttributesByOrderId(orderId: string): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_get-note-attributes-by-order-id', { order_id: orderId });
  }

  /**
   * 设置库存
   */
  async setInventory(available: number, locationId: string, inventoryItemId: string): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_set-inventory', {
      available,
      location_id: locationId,
      inventory_item_id: inventoryItemId
    });
  }

  /**
   * 获取已取消订单列表
   */
  async listCancelledOrders(limit?: string, created_at_min?: string, updated_at_max?: string, updated_at_min?: string): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_list-cancelled-orders', {
      limit,
      created_at_min,
      updated_at_max,
      updated_at_min
    });
  }

  /**
   * 获取货币列表
   */
  async getCurrencies(): Promise<MCPToolResult> {
    return this.callTool('mcp_xiang-shopify_currencies', { random_string: 'dummy' });
  }

  /**
   * 健康检查
   */
  async healthCheck(): Promise<MCPHealthCheck> {
    const startTime = Date.now();
    
    try {
      // 尝试调用一个简单的工具来检查连接
      const result = await this.getCurrencies();
      const responseTime = Date.now() - startTime;
      
      if (result.success) {
        return {
          status: 'healthy',
          responseTime,
          endpoint: this.baseURL,
          lastCheck: new Date().toISOString()
        };
      } else {
        return {
          status: 'unhealthy',
          responseTime,
          endpoint: this.baseURL,
          error: result.error?.message || 'Unknown error',
          lastCheck: new Date().toISOString()
        };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown health check error';
      logger.error('MCP Health Check Failed', { error: errorMessage });
      
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        endpoint: this.baseURL,
        error: errorMessage,
        lastCheck: new Date().toISOString()
      };
    }
  }
}