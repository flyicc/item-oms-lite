/**
 * 发货API路由
 */

import { Router, Request, Response } from 'express';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * POST /api/v1/fulfillments
 * 创建发货
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    logger.info('Create fulfillment requested');

    res.status(501).json({
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Create fulfillment endpoint not yet implemented'
      }
    });
  } catch (error) {
    logger.error('Failed to create fulfillment', { error: error.message });
    res.status(500).json({
      success: false,
      error: {
        code: 'FULFILLMENT_CREATE_FAILED',
        message: 'Failed to create fulfillment'
      }
    });
  }
});

/**
 * GET /api/v1/fulfillments/order/:orderId
 * 获取订单的发货列表
 */
router.get('/order/:orderId', async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    logger.info('Order fulfillments requested', { orderId });

    res.status(501).json({
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Order fulfillments endpoint not yet implemented'
      }
    });
  } catch (error) {
    logger.error('Failed to get order fulfillments', { error: error.message });
    res.status(500).json({
      success: false,
      error: {
        code: 'FULFILLMENTS_FETCH_FAILED',
        message: 'Failed to fetch fulfillments'
      }
    });
  }
});

export default router;