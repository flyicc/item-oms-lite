/**
 * 订单API路由
 * 基于MCP协议的订单管理接口
 */

import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { logger } from '../utils/logger';

const router = Router();

// 验证错误处理中间件
const handleValidationErrors = (req: Request, res: Response, next: any) => {
  // 简化错误处理，移除validationErrors依赖
  next();
};

// 获取订单服务实例
const getOrderService = (req: Request) => {
  return req.app.locals['orderService'];
};

/**
 * GET /orders
 * 获取订单列表
 */
router.get('/', handleValidationErrors, async (req: Request, res: Response) => {
  try {
    const orderService = getOrderService(req);
    const filters = {
      page: parseInt(req.query['page'] as string) || 1,
      
      limit: parseInt(req.query['limit'] as string) || 20,
      status: req.query['status'] as string,
      financialStatus: req.query['financialStatus'] as string,
      fulfillmentStatus: req.query['fulfillmentStatus'] as string,
      customerEmail: req.query['customerEmail'] as string,
      orderNumber: req.query['orderNumber'] as string,
      dateFrom: req.query['dateFrom'] as string,
      dateTo: req.query['dateTo'] as string,
      sortBy: req.query['sortBy'] as string || 'createdAt',
      sortOrder: req.query['sortOrder'] as 'asc' | 'desc' || 'desc'
    };

    const result = await orderService.getOrders(filters);

    res.json({
      status: 'success',
      data: result.orders,
      pagination: {
        page: result.pagination.page,
        limit: result.pagination.limit,
        total: result.pagination.total,
        totalPages: Math.ceil(result.pagination.total / result.pagination.limit)
      }
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to fetch orders', { error: errorMessage });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch orders',
      error: errorMessage
    });
  }
});

/**
 * GET /orders/name/:orderNumber  
 * 根据订单名称获取订单详情（支持前端API兼容性）
 */
router.get('/name/:orderNumber', async (req: Request, res: Response) => {
  try {
    const orderService = getOrderService(req);
    const orderNumber = req.params.orderNumber;
    
    if (!orderNumber) {
      return res.status(400).json({
        status: 'error',
        message: 'Order number is required'
      });
    }

    const result = await orderService.getOrderByNumber(orderNumber);

    if (!result.success) {
      return res.status(404).json({
        status: 'error',
        message: 'Order not found',
        orderNumber: req.params.orderNumber,
        error: result.error?.message
      });
    }

    res.json({
      status: 'success',
      data: result.data
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to fetch order by name', { 
      orderNumber: req.params.orderNumber,
      error: errorMessage
    });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch order',
      orderNumber: req.params.orderNumber,
      error: errorMessage
    });
  }
});

/**
 * GET /orders/:orderNumber
 * 根据订单号获取订单详情
 */
router.get('/:orderNumber', async (req: Request, res: Response) => {
  try {
    const orderService = getOrderService(req);
    const orderNumber = req.params.orderNumber;
    
    if (!orderNumber) {
      return res.status(400).json({
        status: 'error',
        message: 'Order number is required'
      });
    }

    const result = await orderService.getOrderByNumber(orderNumber);

    if (!result.success) {
      return res.status(404).json({
        status: 'error',
        message: 'Order not found',
        orderNumber: req.params.orderNumber,
        error: result.error?.message
      });
    }

    res.json({
      status: 'success',
      data: result.data
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to fetch order', { 
      orderNumber: req.params.orderNumber,
      error: errorMessage
    });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch order',
      orderNumber: req.params.orderNumber,
      error: errorMessage
    });
  }
});

/**
 * GET /orders/cancelled
 * 获取已取消的订单列表
 */
router.get('/cancelled/list', async (req: Request, res: Response) => {
  try {
    const orderService = getOrderService(req);
    const filters = {
      page: parseInt(req.query['page'] as string) || 1,
      limit: parseInt(req.query['limit'] as string) || 20,
      dateFrom: req.query['dateFrom'] as string,
      dateTo: req.query['dateTo'] as string
    };

    const result = await orderService.getCancelledOrders(filters);

    res.json({
      status: 'success',
      data: result.orders,
      pagination: {
        page: result.pagination.page,
        limit: result.pagination.limit,
        total: result.pagination.total,
        totalPages: Math.ceil(result.pagination.total / result.pagination.limit)
      }
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to fetch cancelled orders', { error: errorMessage });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch cancelled orders',
      error: errorMessage
    });
  }
});

/**
 * PUT /orders/:orderId/notes
 * 更新订单备注
 */
router.put('/:orderId/notes', async (req: Request, res: Response) => {
  try {
    const orderService = getOrderService(req);
    const orderId = parseInt(req.params['orderId']);
    
    if (!orderId || isNaN(orderId)) {
      return res.status(400).json({
        status: 'error',
        message: 'Valid order ID is required'
      });
    }

    const { note } = req.body;
    if (!note) {
      return res.status(400).json({
        status: 'error',
        message: 'Note content is required'
      });
    }

    const result = await orderService.updateOrderNotes(orderId, note);

    if (!result.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Failed to update order notes',
        orderId: req.params['orderId'],
        error: result.error?.message
      });
    }

    res.json({
      status: 'success',
      message: 'Order notes updated successfully',
      data: result.data
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to update order notes', { 
      orderId: req.params['orderId'],
      error: errorMessage
    });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to update order notes',
      orderId: req.params['orderId'],
      error: errorMessage
    });
  }
});

/**
 * POST /orders/sync
 * 同步订单到数据库
 */
router.post('/sync', async (_req: Request, res: Response) => {
  try {
    const orderService = getOrderService(_req);
    const result = await orderService.syncOrdersToDatabase();

    res.json({
      status: 'success',
      message: 'Orders sync completed',
      data: {
        synced: result.synced,
        errors: result.errors
      }
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to sync orders', { error: errorMessage });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to sync orders',
      error: errorMessage
    });
  }
});

/**
 * GET /orders/stats
 * 获取订单统计信息
 */
router.get('/stats/overview', async (_req: Request, res: Response) => {
  try {
    const orderService = getOrderService(_req);
    const stats = await orderService.getOrderStats();

    res.json({
      status: 'success',
      data: stats
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    logger.error('Failed to get order stats', { error: errorMessage });
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to get order stats',
      error: errorMessage
    });
  }
});

export default router;