/**
 * 数据库服务
 * 数据库连接和基础操作的抽象层
 */

import { Pool, Client } from 'pg';
import { config } from '@/utils/config';
import { logger, logDBQuery } from '@/utils/logger';
import { metrics } from '@/utils/metrics';
import { Order, Product, FulfillmentRecord } from '@/types';

export class DatabaseService {
  private pool: Pool;
  private isConnected = false;

  constructor() {
    this.pool = new Pool({
      connectionString: config.database.url,
      max: 20, // 最大连接数
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
      ssl: config.app.nodeEnv === 'production' ? { rejectUnauthorized: false } : false
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.pool.on('connect', (client) => {
      logger.debug('Database client connected');
      metrics.gauge('db_connections_active', this.pool.totalCount);
    });

    this.pool.on('remove', (client) => {
      logger.debug('Database client removed');
      metrics.gauge('db_connections_active', this.pool.totalCount);
    });

    this.pool.on('error', (error, client) => {
      logger.error('Database pool error', { error: error.message });
      metrics.counter('db_query_errors_total', 1, { 
        operation: 'pool_error',
        error_type: error.name 
      });
    });
  }

  async connect(): Promise<void> {
    try {
      // 测试连接
      const client = await this.pool.connect();
      await client.query('SELECT NOW()');
      client.release();
      
      this.isConnected = true;
      logger.info('Database service connected');
      
      // 初始化数据库结构
      await this.initializeSchema();
    } catch (error) {
      logger.error('Failed to connect to database', { error: error.message });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.pool.end();
      this.isConnected = false;
      logger.info('Database service disconnected');
    } catch (error) {
      logger.error('Failed to disconnect from database', { error: error.message });
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      const startTime = Date.now();
      const result = await this.pool.query('SELECT 1 as health_check');
      const duration = Date.now() - startTime;
      
      logDBQuery('SELECT 1 as health_check', [], duration);
      return result.rows.length > 0;
    } catch (error) {
      logger.error('Database health check failed', { error: error.message });
      return false;
    }
  }

  /**
   * 初始化数据库Schema
   */
  private async initializeSchema(): Promise<void> {
    const schema = `
      -- 订单表
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        shopify_order_id BIGINT UNIQUE NOT NULL,
        order_number VARCHAR(50) NOT NULL,
        customer_email VARCHAR(255),
        total_amount DECIMAL(10,2) NOT NULL,
        currency VARCHAR(3) NOT NULL,
        financial_status VARCHAR(50) NOT NULL,
        fulfillment_status VARCHAR(50) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
        synced_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(shopify_order_id),
        INDEX(order_number),
        INDEX(customer_email),
        INDEX(created_at),
        INDEX(financial_status),
        INDEX(fulfillment_status)
      );

      -- 订单商品表
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        shopify_line_item_id BIGINT NOT NULL,
        product_id BIGINT NOT NULL,
        variant_id BIGINT NOT NULL,
        title VARCHAR(255) NOT NULL,
        quantity INTEGER NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        total_price DECIMAL(10,2) NOT NULL,
        INDEX(order_id),
        INDEX(product_id),
        INDEX(variant_id)
      );

      -- 订单备注表
      CREATE TABLE IF NOT EXISTS order_notes (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        name VARCHAR(100) NOT NULL,
        value TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(order_id),
        INDEX(name)
      );

      -- 产品表
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        shopify_product_id BIGINT UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        vendor VARCHAR(255),
        status VARCHAR(50) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
        synced_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(shopify_product_id),
        INDEX(vendor),
        INDEX(status)
      );

      -- 产品变体表
      CREATE TABLE IF NOT EXISTS product_variants (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        shopify_variant_id BIGINT UNIQUE NOT NULL,
        title VARCHAR(255) NOT NULL,
        price DECIMAL(10,2) NOT NULL,
        inventory_quantity INTEGER DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(product_id),
        INDEX(shopify_variant_id)
      );

      -- 库存位置表
      CREATE TABLE IF NOT EXISTS inventory_locations (
        id SERIAL PRIMARY KEY,
        shopify_location_id BIGINT UNIQUE NOT NULL,
        name VARCHAR(255) NOT NULL,
        address TEXT,
        city VARCHAR(100),
        country VARCHAR(100),
        active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(shopify_location_id),
        INDEX(active)
      );

      -- 发货记录表
      CREATE TABLE IF NOT EXISTS fulfillment_records (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        shopify_fulfillment_id BIGINT UNIQUE NOT NULL,
        status VARCHAR(50) NOT NULL,
        tracking_number VARCHAR(100),
        tracking_company VARCHAR(100),
        created_at TIMESTAMP WITH TIME ZONE NOT NULL,
        updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
        INDEX(order_id),
        INDEX(shopify_fulfillment_id),
        INDEX(status)
      );

      -- 用户表
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'viewer',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(email),
        INDEX(role)
      );

      -- 系统配置表
      CREATE TABLE IF NOT EXISTS system_config (
        id SERIAL PRIMARY KEY,
        key VARCHAR(100) UNIQUE NOT NULL,
        value TEXT NOT NULL,
        description TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        INDEX(key)
      );
    `;

    try {
      await this.pool.query(schema);
      logger.info('Database schema initialized');
    } catch (error) {
      logger.error('Failed to initialize database schema', { error: error.message });
      throw error;
    }
  }

  /**
   * 插入或更新订单
   */
  async upsertOrder(order: Order): Promise<Order> {
    const startTime = Date.now();
    const client = await this.pool.connect();
    
    try {
      await client.query('BEGIN');

      // 插入或更新订单
      const orderQuery = `
        INSERT INTO orders (
          shopify_order_id, order_number, customer_email, total_amount, 
          currency, financial_status, fulfillment_status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (shopify_order_id) 
        DO UPDATE SET 
          order_number = EXCLUDED.order_number,
          customer_email = EXCLUDED.customer_email,
          total_amount = EXCLUDED.total_amount,
          currency = EXCLUDED.currency,
          financial_status = EXCLUDED.financial_status,
          fulfillment_status = EXCLUDED.fulfillment_status,
          updated_at = EXCLUDED.updated_at,
          synced_at = CURRENT_TIMESTAMP
        RETURNING id
      `;

      const orderResult = await client.query(orderQuery, [
        order.shopifyOrderId,
        order.orderNumber,
        order.customerEmail,
        order.totalAmount,
        order.currency,
        order.financialStatus,
        order.fulfillmentStatus,
        order.createdAt,
        order.updatedAt
      ]);

      const orderId = orderResult.rows[0].id;

      // 删除现有的订单商品
      await client.query('DELETE FROM order_items WHERE order_id = $1', [orderId]);

      // 插入订单商品
      for (const item of order.items) {
        const itemQuery = `
          INSERT INTO order_items (
            order_id, shopify_line_item_id, product_id, variant_id,
            title, quantity, price, total_price
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `;

        await client.query(itemQuery, [
          orderId,
          item.shopifyLineItemId,
          item.productId,
          item.variantId,
          item.title,
          item.quantity,
          item.price,
          item.totalPrice
        ]);
      }

      await client.query('COMMIT');

      const duration = Date.now() - startTime;
      logDBQuery('upsertOrder', [order.shopifyOrderId], duration);
      metrics.histogram('db_query_duration_ms', duration, { operation: 'upsert_order' });

      return { ...order, id: orderId };
    } catch (error) {
      await client.query('ROLLBACK');
      logger.error('Failed to upsert order', { orderId: order.shopifyOrderId, error: error.message });
      metrics.counter('db_query_errors_total', 1, { 
        operation: 'upsert_order',
        error_type: error.name 
      });
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * 根据订单号查询订单
   */
  async findOrderByNumber(orderNumber: string): Promise<Order | null> {
    const startTime = Date.now();
    
    try {
      const query = `
        SELECT 
          o.*,
          json_agg(
            json_build_object(
              'id', oi.id,
              'shopifyLineItemId', oi.shopify_line_item_id,
              'productId', oi.product_id,
              'variantId', oi.variant_id,
              'title', oi.title,
              'quantity', oi.quantity,
              'price', oi.price,
              'totalPrice', oi.total_price
            )
          ) as items
        FROM orders o
        LEFT JOIN order_items oi ON o.id = oi.order_id
        WHERE o.order_number = $1
        GROUP BY o.id
      `;

      const result = await this.pool.query(query, [orderNumber]);
      const duration = Date.now() - startTime;
      
      logDBQuery('findOrderByNumber', [orderNumber], duration);
      metrics.histogram('db_query_duration_ms', duration, { operation: 'find_order' });

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return this.mapRowToOrder(row);
    } catch (error) {
      logger.error('Failed to find order by number', { orderNumber, error: error.message });
      metrics.counter('db_query_errors_total', 1, { 
        operation: 'find_order',
        error_type: error.name 
      });
      throw error;
    }
  }

  /**
   * 将数据库行映射为Order对象
   */
  private mapRowToOrder(row: any): Order {
    return {
      id: row.id,
      shopifyOrderId: row.shopify_order_id,
      orderNumber: row.order_number,
      customerEmail: row.customer_email,
      totalAmount: parseFloat(row.total_amount),
      currency: row.currency,
      financialStatus: row.financial_status,
      fulfillmentStatus: row.fulfillment_status,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
      syncedAt: new Date(row.synced_at),
      items: row.items || []
    };
  }

  /**
   * 执行原始SQL查询
   */
  async query(text: string, params: any[] = []): Promise<any> {
    const startTime = Date.now();
    
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - startTime;
      
      logDBQuery(text, params, duration);
      metrics.histogram('db_query_duration_ms', duration, { operation: 'raw_query' });
      
      return result;
    } catch (error) {
      logger.error('Database query failed', { query: text, params, error: error.message });
      metrics.counter('db_query_errors_total', 1, { 
        operation: 'raw_query',
        error_type: error.name 
      });
      throw error;
    }
  }

  /**
   * 获取数据库统计信息
   */
  async getStats(): Promise<any> {
    try {
      const stats = {
        totalConnections: this.pool.totalCount,
        idleConnections: this.pool.idleCount,
        waitingConnections: this.pool.waitingCount,
        isConnected: this.isConnected
      };

      return stats;
    } catch (error) {
      logger.error('Failed to get database stats', { error: error.message });
      return null;
    }
  }
}