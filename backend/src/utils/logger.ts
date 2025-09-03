/**
 * 日志工具
 */

import winston from 'winston';
import { config } from './config';

// 日志格式
const logFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// 开发环境格式
const devFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    return `${timestamp} [${level}]: ${message} ${metaStr}`;
  })
);

// 创建logger实例
export const logger = winston.createLogger({
  level: config.app.logLevel,
  format: config.app.nodeEnv === 'development' ? devFormat : logFormat,
  defaultMeta: { service: 'oms-lite-backend' },
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 10
    })
  ]
});

// 生产环境添加更多transports
if (config.app.nodeEnv === 'production') {
  // 可以添加外部日志服务，如ELK Stack, Datadog等
  // logger.add(new winston.transports.Http({
  //   host: 'localhost',
  //   port: 9200,
  //   path: '/logs'
  // }));
}

// 创建特定用途的logger
export const requestLogger = logger.child({ component: 'request' });
export const mcpLogger = logger.child({ component: 'mcp' });
export const dbLogger = logger.child({ component: 'database' });
export const cacheLogger = logger.child({ component: 'cache' });
export const authLogger = logger.child({ component: 'auth' });

// 日志工具函数
export function logRequest(req: any, res: any, next: any) {
  const start = Date.now();
  const requestId = req.headers['x-request-id'] || require('uuid').v4();
  
  req.requestId = requestId;
  req.startTime = start;

  requestLogger.info('Request started', {
    requestId,
    method: req.method,
    url: req.url,
    userAgent: req.headers['user-agent'],
    ip: req.ip
  });

  // 记录响应
  const originalSend = res.send;
  res.send = function(body: any) {
    const duration = Date.now() - start;
    
    requestLogger.info('Request completed', {
      requestId,
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration,
      responseSize: Buffer.byteLength(body, 'utf8')
    });

    return originalSend.call(this, body);
  };

  next();
}

export function logError(error: Error, context?: any) {
  logger.error('Application error', {
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack
    },
    context
  });
}

export function logMCPCall(method: string, params: any, duration: number, success: boolean) {
  mcpLogger.info('MCP call', {
    method,
    params,
    duration,
    success
  });
}

export function logDBQuery(query: string, params: any[], duration: number) {
  dbLogger.debug('Database query', {
    query,
    params,
    duration
  });
}

export function logCacheOperation(operation: string, key: string, hit: boolean, duration?: number) {
  cacheLogger.debug('Cache operation', {
    operation,
    key,
    hit,
    duration
  });
}

export function logAuth(action: string, userId?: number, email?: string, success = true) {
  authLogger.info('Auth operation', {
    action,
    userId,
    email,
    success
  });
}