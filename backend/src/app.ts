import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import ordersRouter from './routes/orders';
import { MCPClient } from './services/mcp-client';
import { DatabaseService } from './services/database-service';
import { CacheService } from './services/cache-service';
import { OrderService } from './services/order-service';

const app = express();
const port = process.env.PORT || 3000;

// 基础中间件
app.use(helmet());
app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// 根路径
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'OMS Lite API',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString(),
    message: 'OMS Lite Backend is running successfully!'
  });
});

// API信息
app.get('/api', (req: Request, res: Response) => {
  res.json({
    name: 'OMS Lite API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      root: '/',
      api: '/api'
    },
    message: 'API is ready for development'
  });
});

// 初始化服务
const mcpClient = new MCPClient();
const dbService = new DatabaseService();
const cacheService = new CacheService();
const orderService = new OrderService(mcpClient, dbService, cacheService);

// 将服务添加到app.locals以便路由访问
app.locals.orderService = orderService;

// 注册路由
app.use('/api/orders', ordersRouter);

// 产品路由（简化版）
app.get('/api/products', (req: Request, res: Response) => {
  res.json({
    status: 'success',
    message: 'Products endpoint - MCP integration coming soon',
    data: []
  });
});

// 404处理
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: ['GET /', 'GET /health', 'GET /api', 'GET /api/orders', 'GET /api/products']
  });
});

// 错误处理
app.use((error: Error, req: Request, res: Response, next: any) => {
  console.error('Error:', error.message);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'Something went wrong'
  });
});

// 启动服务器
app.listen(port, () => {
  console.log(`🚀 OMS Lite Backend started on port ${port}`);
  console.log(`📊 Health check: http://localhost:${port}/health`);
  console.log(`🌐 API info: http://localhost:${port}/api`);
  console.log(`📦 Orders: http://localhost:${port}/api/orders`);
  console.log(`🛍️  Products: http://localhost:${port}/api/products`);
});

export default app;