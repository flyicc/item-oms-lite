/**
 * 监控指标工具
 */

import { register, Counter, Histogram, Gauge, collectDefaultMetrics } from 'prom-client';
import { logger } from './logger';

// 启用默认指标收集
collectDefaultMetrics();

// HTTP请求指标
export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_ms',
  help: 'Duration of HTTP requests in milliseconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [1, 5, 15, 50, 100, 300, 500, 1000, 3000, 5000]
});

// MCP调用指标
export const mcpRequestsTotal = new Counter({
  name: 'mcp_requests_total',
  help: 'Total number of MCP requests',
  labelNames: ['method', 'status']
});

export const mcpRequestDuration = new Histogram({
  name: 'mcp_request_duration_ms',
  help: 'Duration of MCP requests in milliseconds',
  labelNames: ['method', 'status'],
  buckets: [100, 300, 500, 1000, 2000, 5000, 10000, 30000]
});

export const mcpRequestErrors = new Counter({
  name: 'mcp_request_errors_total',
  help: 'Total number of MCP request errors',
  labelNames: ['method', 'error_code']
});

// 数据库指标
export const dbConnectionsActive = new Gauge({
  name: 'db_connections_active',
  help: 'Number of active database connections'
});

export const dbQueryDuration = new Histogram({
  name: 'db_query_duration_ms',
  help: 'Duration of database queries in milliseconds',
  labelNames: ['operation'],
  buckets: [1, 5, 10, 25, 50, 100, 250, 500, 1000]
});

export const dbQueryErrors = new Counter({
  name: 'db_query_errors_total',
  help: 'Total number of database query errors',
  labelNames: ['operation', 'error_type']
});

// 缓存指标
export const cacheHitsTotal = new Counter({
  name: 'cache_hits_total',
  help: 'Total number of cache hits',
  labelNames: ['cache_name']
});

export const cacheMissesTotal = new Counter({
  name: 'cache_misses_total',
  help: 'Total number of cache misses',
  labelNames: ['cache_name']
});

export const cacheOperationDuration = new Histogram({
  name: 'cache_operation_duration_ms',
  help: 'Duration of cache operations in milliseconds',
  labelNames: ['operation', 'cache_name'],
  buckets: [1, 2, 5, 10, 25, 50, 100]
});

// 业务指标
export const ordersProcessedTotal = new Counter({
  name: 'orders_processed_total',
  help: 'Total number of orders processed',
  labelNames: ['status']
});

export const orderSyncDuration = new Histogram({
  name: 'order_sync_duration_ms',
  help: 'Duration of order synchronization in milliseconds',
  buckets: [100, 500, 1000, 5000, 10000, 30000]
});

export const productsSyncedTotal = new Counter({
  name: 'products_synced_total',
  help: 'Total number of products synchronized'
});

export const fulfillmentsCreatedTotal = new Counter({
  name: 'fulfillments_created_total',
  help: 'Total number of fulfillments created',
  labelNames: ['status']
});

// 系统指标
export const memoryUsage = new Gauge({
  name: 'memory_usage_bytes',
  help: 'Memory usage in bytes',
  labelNames: ['type']
});

export const activeUsers = new Gauge({
  name: 'active_users',
  help: 'Number of active users'
});

// 错误指标
export const applicationErrors = new Counter({
  name: 'application_errors_total',
  help: 'Total number of application errors',
  labelNames: ['error_type', 'component']
});

// 工具类
export class Metrics {
  static counter(name: string, value = 1, labels?: Record<string, string>) {
    try {
      const metric = register.getSingleMetric(name) as Counter<string>;
      if (metric) {
        metric.inc(labels, value);
      }
    } catch (error) {
      logger.error('Error updating counter metric', { name, error: error.message });
    }
  }

  static histogram(name: string, value: number, labels?: Record<string, string>) {
    try {
      const metric = register.getSingleMetric(name) as Histogram<string>;
      if (metric) {
        metric.observe(labels, value);
      }
    } catch (error) {
      logger.error('Error updating histogram metric', { name, error: error.message });
    }
  }

  static gauge(name: string, value: number, labels?: Record<string, string>) {
    try {
      const metric = register.getSingleMetric(name) as Gauge<string>;
      if (metric) {
        metric.set(labels, value);
      }
    } catch (error) {
      logger.error('Error updating gauge metric', { name, error: error.message });
    }
  }

  static async getMetrics(): Promise<string> {
    return register.metrics();
  }

  static clear() {
    register.clear();
  }
}

// 定期更新系统指标
setInterval(() => {
  const usage = process.memoryUsage();
  memoryUsage.set({ type: 'rss' }, usage.rss);
  memoryUsage.set({ type: 'heapTotal' }, usage.heapTotal);
  memoryUsage.set({ type: 'heapUsed' }, usage.heapUsed);
  memoryUsage.set({ type: 'external' }, usage.external);
}, 5000);

export { register as metricsRegistry };
export const metrics = Metrics;