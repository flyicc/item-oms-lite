/**
 * 订单服务层
 * 处理订单相关的业务逻辑和数据转换
 */

import { MCPClient } from './mcp-client';
import { DatabaseService } from './database-service';
import { CacheService } from './cache-service';
import { logger } from '../utils/logger';
import { 
  ShopifyOrder, 
  Order, 
  OrderFilters, 
  OrderStats,
  OrderNote
} from '@/types';

export interface OrderListResult {
  orders: ShopifyOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface OrderServiceResult<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export class OrderService {
  constructor(
    private mcpClient: MCPClient,
    private dbService: DatabaseService,
    private cacheService: CacheService
  ) {}

  /**
   * 获取订单列表
   */
  async getOrders(filters: OrderFilters): Promise<OrderListResult> {
    try {
      logger.info('Fetching orders from MCP', { filters });

      const mcpResponse = await this.mcpClient.listOrders({
        limit: filters.limit?.toString() || '20',
        status: filters.status,
        financial_status: filters.financialStatus,
        fulfillment_status: filters.fulfillmentStatus,
        created_at_min: filters.dateFrom,
        updated_at_max: filters.dateTo
      });

      logger.info('MCP Response received', { 
        success: mcpResponse.success, 
        hasData: !!mcpResponse.data,
        ordersCount: mcpResponse.data?.orders?.length || 0,
        error: mcpResponse.error?.message
      });

      if (!mcpResponse.success) {
        logger.error('MCP request failed', { error: mcpResponse.error });
        // 返回空数据而不是抛错，避免阻塞前端
        return {
          orders: [],
          pagination: {
            page: filters.page || 1,
            limit: filters.limit || 20,
            total: 0
          }
        };
      }

      const orders = mcpResponse.data?.orders || [];
      const total = mcpResponse.data?.total || orders.length;

      logger.info('Processing MCP data', { 
        ordersReturned: orders.length,
        totalCount: total
      });

      // 缓存结果
      const cacheKey = `orders:${JSON.stringify(filters)}`;
      await this.cacheService.set(cacheKey, { orders, total }, 300); // 5分钟缓存

      return {
        orders,
        pagination: {
          page: filters.page || 1,
          limit: filters.limit || 20,
          total
        }
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to get orders', { filters, error: errorMessage });
      
      throw {
        code: 'FETCH_ORDERS_ERROR',
        message: 'Failed to fetch orders',
        details: errorMessage
      };
    }
  }

  /**
   * 根据订单号获取订单
   */
  async getOrderByNumber(orderNumber: string): Promise<OrderServiceResult<ShopifyOrder>> {
    try {
      logger.info('Fetching order by number', { orderNumber });

      const mcpResponse = await this.mcpClient.getOrderByName(orderNumber, '1', 'any');

      if (!mcpResponse.success) {
        return {
          success: false,
          error: {
            code: 'ORDER_NOT_FOUND',
            message: mcpResponse.error?.message || 'Order not found'
          }
        };
      }

      const orders = mcpResponse.data?.orders || [];
      if (orders.length === 0) {
        return {
          success: false,
          error: {
            code: 'ORDER_NOT_FOUND',
            message: `Order ${orderNumber} not found`
          }
        };
      }

      const order = this.transformShopifyOrderToInternal(orders[0]);
      
      // 缓存结果
      const cacheKey = `order:${orderNumber}`;
      await this.cacheService.set(cacheKey, order, 600); // 10分钟缓存

      return {
        success: true,
        data: order as any
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to get order by number', { orderNumber, error: errorMessage });
      
      return {
        success: false,
        error: {
          code: 'FETCH_ORDER_ERROR',
          message: 'Failed to fetch order',
          details: errorMessage
        }
      };
    }
  }

  /**
   * 更新订单备注
   */
  async updateOrderNotes(orderId: number, note: string): Promise<OrderServiceResult> {
    try {
      logger.info('Updating order notes', { orderId, note });

      const mcpResponse = await this.mcpClient.updateOrderNoteAttributes(orderId, {
        order: {
          id: orderId,
          note_attributes: [
            {
              name: 'oms_note',
              value: note
            }
          ]
        }
      });

      if (!mcpResponse.success) {
        return {
          success: false,
          error: {
            code: 'UPDATE_NOTES_ERROR',
            message: mcpResponse.error?.message || 'Failed to update order notes'
          }
        };
      }

      // 清除相关缓存
      await this.cacheService.deletePattern(`order:*`);

      return {
        success: true,
        data: mcpResponse.data
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to update order notes', { orderId, error: errorMessage });
      
      return {
        success: false,
        error: {
          code: 'UPDATE_NOTES_ERROR',
          message: 'Failed to update order notes',
          details: errorMessage
        }
      };
    }
  }

  /**
   * 获取已取消的订单
   */
  async getCancelledOrders(filters: Partial<OrderFilters>): Promise<OrderListResult> {
    try {
      logger.info('Fetching cancelled orders', { filters });

      const mcpResponse = await this.mcpClient.listCancelledOrders(
        filters.limit?.toString(),
        filters.dateFrom,
        filters.dateTo
      );

      if (!mcpResponse.success) {
        throw new Error(mcpResponse.error?.message || 'Failed to fetch cancelled orders');
      }

      const orders = mcpResponse.data?.orders || [];
      const total = mcpResponse.data?.total || 0;

      return {
        orders,
        pagination: {
          page: filters.page || 1,
          limit: filters.limit || 20,
          total
        }
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to get cancelled orders', { error: errorMessage });
      
      throw {
        code: 'FETCH_CANCELLED_ORDERS_ERROR',
        message: 'Failed to fetch cancelled orders',
        details: errorMessage
      };
    }
  }

  /**
   * 同步订单到数据库
   */
  async syncOrdersToDatabase(): Promise<{ synced: number; errors: string[] }> {
    try {
      logger.info('Starting order sync to database');

      const mcpResponse = await this.mcpClient.listOrders({ limit: '250' });
      
      if (!mcpResponse.success) {
        throw new Error(mcpResponse.error?.message || 'Failed to fetch orders for sync');
      }

      const orders = mcpResponse.data?.orders || [];
      const errors: string[] = [];
      let synced = 0;

      for (const shopifyOrder of orders) {
        try {
          const internalOrder = this.transformShopifyOrderToInternal(shopifyOrder);
          await this.dbService.upsertOrder(internalOrder);
          synced++;
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown sync error';
          errors.push(`Order ${shopifyOrder.order_number}: ${errorMessage}`);
        }
      }

      logger.info('Order sync completed', { synced, errors: errors.length });

      return { synced, errors };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to sync orders to database', { error: errorMessage });
      throw error;
    }
  }

  /**
   * 获取订单统计信息
   */
  async getOrderStats(): Promise<OrderStats> {
    try {
      // 这里可以实现更复杂的统计逻辑
      // 暂时返回基础统计
      const stats: OrderStats = {
        total: 0,
        pending: 0,
        paid: 0,
        fulfilled: 0,
        cancelled: 0,
        todayOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0
      };

      return stats;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to get order stats', { error: errorMessage });
      throw error;
    }
  }

  /**
   * 将Shopify订单转换为内部订单格式
   */
  private transformShopifyOrderToInternal(shopifyOrder: ShopifyOrder): Order {
    return {
      id: 0, // 数据库会自动生成
      shopifyOrderId: shopifyOrder.id,
      orderNumber: shopifyOrder.order_number,
      email: shopifyOrder.email,
      phone: shopifyOrder.phone,
      totalPrice: parseFloat(shopifyOrder.total_price),
      subtotalPrice: parseFloat(shopifyOrder.subtotal_price),
      totalTax: parseFloat(shopifyOrder.total_tax),
      currency: shopifyOrder.currency,
      financialStatus: shopifyOrder.financial_status,
      fulfillmentStatus: shopifyOrder.fulfillment_status,
      orderStatus: shopifyOrder.order_status_url,
      customer: {
        id: shopifyOrder.customer?.id || 0,
        email: shopifyOrder.customer?.email || '',
        firstName: shopifyOrder.customer?.first_name || '',
        lastName: shopifyOrder.customer?.last_name || ''
      },
      billingAddress: shopifyOrder.billing_address ? {
        firstName: shopifyOrder.billing_address.first_name || '',
        lastName: shopifyOrder.billing_address.last_name || '',
        company: shopifyOrder.billing_address.company || '',
        address1: shopifyOrder.billing_address.address1 || '',
        address2: shopifyOrder.billing_address.address2 || '',
        city: shopifyOrder.billing_address.city || '',
        province: shopifyOrder.billing_address.province || '',
        country: shopifyOrder.billing_address.country || '',
        zip: shopifyOrder.billing_address.zip || '',
        phone: shopifyOrder.billing_address.phone || ''
      } : null,
      shippingAddress: shopifyOrder.shipping_address ? {
        firstName: shopifyOrder.shipping_address.first_name || '',
        lastName: shopifyOrder.shipping_address.last_name || '',
        company: shopifyOrder.shipping_address.company || '',
        address1: shopifyOrder.shipping_address.address1 || '',
        address2: shopifyOrder.shipping_address.address2 || '',
        city: shopifyOrder.shipping_address.city || '',
        province: shopifyOrder.shipping_address.province || '',
        country: shopifyOrder.shipping_address.country || '',
        zip: shopifyOrder.shipping_address.zip || '',
        phone: shopifyOrder.shipping_address.phone || ''
      } : null,
      lineItems: shopifyOrder.line_items?.map(item => ({
        id: item.id,
        productId: item.product_id,
        variantId: item.variant_id,
        title: item.title,
        quantity: item.quantity,
        price: parseFloat(item.price),
        totalDiscount: parseFloat(item.total_discount || '0')
      })) || [],
      tags: shopifyOrder.tags || '',
      note: shopifyOrder.note || '',
      createdAt: new Date(shopifyOrder.created_at),
      updatedAt: new Date(shopifyOrder.updated_at),
      processedAt: shopifyOrder.processed_at ? new Date(shopifyOrder.processed_at) : null
    };
  }
}