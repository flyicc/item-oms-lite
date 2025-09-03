/**
 * 健康检查路由
 */

import { Request, Response, Router } from 'express';
import { logger } from '@/utils/logger';
import { metrics } from '@/utils/metrics';

const router = Router();

// 健康检查接口
router.get('/', async (req: Request, res: Response) => {
  const startTime = Date.now();
  const errors: string[] = [];
  const checks: Record<string, any> = {};

  try {
    // 数据库健康检查
    try {
      const dbService = req.app.locals['dbService'];
      if (dbService) {
        const dbHealth = await dbService.healthCheck();
        checks.database = {
          status: 'healthy',
          responseTime: dbHealth.responseTime,
          version: dbHealth.version
        };
      } else {
        errors.push('Database service not available');
        checks.database = { status: 'unavailable' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown database error';
      errors.push(`Database error: ${errorMessage}`);
      checks.database = { status: 'unhealthy', error: errorMessage };
    }

    // 缓存健康检查
    try {
      const cacheService = req.app.locals['cacheService'];
      if (cacheService) {
        const cacheHealth = await cacheService.healthCheck();
        checks.cache = {
          status: 'healthy',
          responseTime: cacheHealth.responseTime,
          memory: cacheHealth.memory
        };
      } else {
        errors.push('Cache service not available');
        checks.cache = { status: 'unavailable' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown cache error';
      errors.push(`Cache error: ${errorMessage}`);
      checks.cache = { status: 'unhealthy', error: errorMessage };
    }

    // MCP客户端健康检查
    try {
      const mcpClient = req.app.locals['mcpClient'];
      if (mcpClient) {
        const mcpHealth = await mcpClient.healthCheck();
        checks.mcp = {
          status: 'healthy',
          responseTime: mcpHealth.responseTime,
          endpoint: mcpHealth.endpoint
        };
      } else {
        errors.push('MCP client not available');
        checks.mcp = { status: 'unavailable' };
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown MCP error';
      errors.push(`MCP error: ${errorMessage}`);
      checks.mcp = { status: 'unhealthy', error: errorMessage };
    }

    // 系统信息
    const systemInfo = {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version,
      platform: process.platform,
      arch: process.arch
    };

    const responseTime = Date.now() - startTime;
    const isHealthy = errors.length === 0;

    // 记录指标
    metrics.recordHealthCheck(isHealthy, responseTime);

    const response = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      responseTime,
      checks,
      system: systemInfo,
      errors: errors.length > 0 ? errors : undefined
    };

    const statusCode = isHealthy ? 200 : 503;
    res.status(statusCode).json(response);

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown health check error';
    logger.error('Health check error', { error: errorMessage });
    
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: errorMessage,
      checks: {},
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage()
      }
    });
  }
});

// 详细健康检查
router.get('/detailed', async (req: Request, res: Response) => {
  try {
    const cacheService = req.app.locals['cacheService'];
    const dbService = req.app.locals['dbService'];
    
    const detailedChecks = {
      cache: cacheService ? await cacheService.getStats() : null,
      database: dbService ? await dbService.getStats() : null,
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage()
      }
    };

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: detailedChecks
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown detailed health check error';
    logger.error('Detailed health check failed', { error: errorMessage });
    
    res.status(500).json({
      status: 'error',
      timestamp: new Date().toISOString(),
      error: errorMessage
    });
  }
});

// 存活检查（轻量级）
router.get('/liveness', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString()
  });
});

export default router;