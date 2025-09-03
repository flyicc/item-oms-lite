/**
 * 应用配置管理
 */

import dotenv from 'dotenv';
import { AppConfig } from '@/types';

// 加载环境变量
dotenv.config();

function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${name} is required`);
  }
  return value;
}

function getEnvNumber(name: string, defaultValue?: number): number {
  const value = process.env[name];
  if (!value) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${name} is required`);
  }
  
  const num = parseInt(value, 10);
  if (isNaN(num)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }
  return num;
}

function getEnvBoolean(name: string, defaultValue = false): boolean {
  const value = process.env[name];
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true';
}

export const config: AppConfig = {
  database: {
    url: getEnvVar('DATABASE_URL')
  },
  
  redis: {
    url: getEnvVar('REDIS_URL')
  },
  
  jwt: {
    secret: getEnvVar('JWT_SECRET'),
    expiresIn: getEnvVar('JWT_EXPIRES_IN', '24h')
  },
  
  mcp: {
    shopifyUrl: getEnvVar('MCP_SHOPIFY_URL'),
    authToken: getEnvVar('MCP_SHOPIFY_AUTH_TOKEN'),
    timeout: getEnvNumber('MCP_REQUEST_TIMEOUT', 30000),
    maxRetries: getEnvNumber('MCP_MAX_RETRIES', 3)
  },
  
  cache: {
    ttlOrders: getEnvNumber('CACHE_TTL_ORDERS', 300),
    ttlProducts: getEnvNumber('CACHE_TTL_PRODUCTS', 600),
    ttlLocations: getEnvNumber('CACHE_TTL_LOCATIONS', 3600)
  },
  
  app: {
    port: getEnvNumber('PORT', 3000),
    nodeEnv: getEnvVar('NODE_ENV', 'development'),
    logLevel: getEnvVar('LOG_LEVEL', 'info')
  }
};

// 验证配置
export function validateConfig(): void {
  const requiredEnvVars = [
    'DATABASE_URL',
    'REDIS_URL',
    'JWT_SECRET',
    'MCP_SHOPIFY_URL',
    'MCP_SHOPIFY_AUTH_TOKEN'
  ];

  const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // 验证URL格式
  try {
    new URL(config.mcp.shopifyUrl);
  } catch {
    throw new Error('MCP_SHOPIFY_URL must be a valid URL');
  }

  // 验证数据库URL
  if (!config.database.url.startsWith('postgresql://')) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection string');
  }

  // 验证Redis URL
  if (!config.redis.url.startsWith('redis://')) {
    throw new Error('REDIS_URL must be a Redis connection string');
  }

  // 验证超时时间
  if (config.mcp.timeout <= 0) {
    throw new Error('MCP_REQUEST_TIMEOUT must be greater than 0');
  }

  // 验证重试次数
  if (config.mcp.maxRetries < 0) {
    throw new Error('MCP_MAX_RETRIES must be greater than or equal to 0');
  }
}

// 开发环境检查
export function isDevelopment(): boolean {
  return config.app.nodeEnv === 'development';
}

export function isProduction(): boolean {
  return config.app.nodeEnv === 'production';
}

export function isTest(): boolean {
  return config.app.nodeEnv === 'test';
}