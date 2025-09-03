/**
 * 配置API路由
 */

import { Router, Request, Response } from 'express';
import { logger } from '@/utils/logger';

const router = Router();

/**
 * GET /api/v1/config/shop
 * 获取店铺配置
 */
router.get('/shop', async (req: Request, res: Response) => {
  try {
    logger.info('Shop config requested');

    res.status(501).json({
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Shop config endpoint not yet implemented'
      }
    });
  } catch (error) {
    logger.error('Failed to get shop config', { error: error.message });
    res.status(500).json({
      success: false,
      error: {
        code: 'CONFIG_FETCH_FAILED',
        message: 'Failed to fetch shop config'
      }
    });
  }
});

/**
 * GET /api/v1/config/currencies
 * 获取货币列表
 */
router.get('/currencies', async (req: Request, res: Response) => {
  try {
    logger.info('Currencies requested');

    res.status(501).json({
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'Currencies endpoint not yet implemented'
      }
    });
  } catch (error) {
    logger.error('Failed to get currencies', { error: error.message });
    res.status(500).json({
      success: false,
      error: {
        code: 'CURRENCIES_FETCH_FAILED',
        message: 'Failed to fetch currencies'
      }
    });
  }
});

export default router;