/**
 * 缓存服务
 * 基于Redis的缓存抽象层
 */

import { createClient, RedisClientType } from 'redis';
import { logger } from '@/utils/logger';

export interface CacheStats {
  keys: number;
  memory: string;
  connected: boolean;
  responseTime: number;
}

export interface CacheHealth {
  status: 'healthy' | 'unhealthy';
  responseTime: number;
  memory: string;
  error?: string;
}

export class CacheService {
  private client: RedisClientType;
  private isConnected = false;

  constructor() {
    this.client = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        connectTimeout: 10000,
        lazyConnect: true
      }
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      logger.info('Redis client connected');
      this.isConnected = true;
    });

    this.client.on('ready', () => {
      logger.info('Redis client ready');
    });

    this.client.on('error', (error) => {
      const errorMessage = error instanceof Error ? error.message : 'Unknown Redis error';
      logger.error('Redis client error', { error: errorMessage });
      this.isConnected = false;
    });

    this.client.on('end', () => {
      logger.info('Redis client disconnected');
      this.isConnected = false;
    });
  }

  async connect(): Promise<void> {
    try {
      await this.client.connect();
      logger.info('Cache service connected successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown connection error';
      logger.error('Failed to connect to Redis', { error: errorMessage });
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.client.quit();
      logger.info('Cache service disconnected successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown disconnection error';
      logger.error('Failed to disconnect from Redis', { error: errorMessage });
      throw error;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.client.get(key);
      if (value === null) {
        return null;
      }
      return JSON.parse(value) as T;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown get error';
      logger.error('Cache get operation failed', { key, error: errorMessage });
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<boolean> {
    try {
      const serializedValue = JSON.stringify(value);
      if (ttlSeconds) {
        await this.client.setEx(key, ttlSeconds, serializedValue);
      } else {
        await this.client.set(key, serializedValue);
      }
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown set error';
      logger.error('Cache set operation failed', { key, error: errorMessage });
      return false;
    }
  }

  async delete(key: string): Promise<boolean> {
    try {
      const result = await this.client.del(key);
      return result > 0;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown delete error';
      logger.error('Cache delete operation failed', { key, error: errorMessage });
      return false;
    }
  }

  async deletePattern(pattern: string): Promise<number> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length === 0) {
        return 0;
      }
      const result = await this.client.del(keys);
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown delete pattern error';
      logger.error('Cache delete pattern operation failed', { pattern, error: errorMessage });
      return 0;
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown exists error';
      logger.error('Cache exists operation failed', { key, error: errorMessage });
      return false;
    }
  }

  async expire(key: string, ttlSeconds: number): Promise<boolean> {
    try {
      const result = await this.client.expire(key, ttlSeconds);
      return result === 1;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown expire error';
      logger.error('Cache expire operation failed', { key, ttlSeconds, error: errorMessage });
      return false;
    }
  }

  async ttl(key: string): Promise<number> {
    try {
      return await this.client.ttl(key);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown TTL error';
      logger.error('Cache TTL operation failed', { key, error: errorMessage });
      return -1;
    }
  }

  async increment(key: string, value: number = 1): Promise<number> {
    try {
      return await this.client.incrBy(key, value);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown increment error';
      logger.error('Cache increment operation failed', { key, value, error: errorMessage });
      return 0;
    }
  }

  async decrement(key: string, value: number = 1): Promise<number> {
    try {
      return await this.client.decrBy(key, value);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown decrement error';
      logger.error('Cache decrement operation failed', { key, value, error: errorMessage });
      return 0;
    }
  }

  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      const values = await this.client.mGet(keys);
      return values.map(value => value ? JSON.parse(value) as T : null);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown mget error';
      logger.error('Cache mget operation failed', { keys, error: errorMessage });
      return keys.map(() => null);
    }
  }

  async mset<T>(keyValuePairs: Record<string, T>): Promise<boolean> {
    try {
      const serializedPairs: Record<string, string> = {};
      for (const [key, value] of Object.entries(keyValuePairs)) {
        serializedPairs[key] = JSON.stringify(value);
      }
      await this.client.mSet(serializedPairs);
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown mset error';
      logger.error('Cache mset operation failed', { error: errorMessage });
      return false;
    }
  }

  async flush(): Promise<boolean> {
    try {
      await this.client.flushDb();
      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown flush error';
      logger.error('Cache flush operation failed', { error: errorMessage });
      return false;
    }
  }

  async getStats(): Promise<CacheStats> {
    try {
      const info = await this.client.info('memory');
      const keys = await this.client.dbSize();
      
      // 解析内存信息
      const memoryMatch = info.match(/used_memory_human:(\S+)/);
      const memory = memoryMatch ? memoryMatch[1] : 'unknown';

      return {
        keys,
        memory,
        connected: this.isConnected,
        responseTime: 0 // 可以添加实际响应时间测量
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown stats error';
      logger.error('Failed to get cache stats', { error: errorMessage });
      return {
        keys: 0,
        memory: 'unknown',
        connected: this.isConnected,
        responseTime: 0
      };
    }
  }

  async healthCheck(): Promise<CacheHealth> {
    const startTime = Date.now();
    
    try {
      await this.client.ping();
      const responseTime = Date.now() - startTime;
      const stats = await this.getStats();
      
      return {
        status: 'healthy',
        responseTime,
        memory: stats.memory
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown health check error';
      logger.error('Cache health check failed', { error: errorMessage });
      
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        memory: 'unknown',
        error: errorMessage
      };
    }
  }
}