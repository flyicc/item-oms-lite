/**
 * 工具函数
 */

import dayjs from 'dayjs';

// 格式化日期
export const formatDate = (date: string | Date, format = 'YYYY-MM-DD HH:mm:ss'): string => {
  return dayjs(date).format(format);
};

// 格式化货币
export const formatCurrency = (amount: string | number, currency = 'USD'): string => {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(num);
};

// 获取订单状态的颜色
export const getOrderStatusColor = (status: string): string => {
  const statusColors: Record<string, string> = {
    paid: 'success',
    pending: 'warning',
    refunded: 'error',
    partially_refunded: 'warning',
    voided: 'error',
    authorized: 'processing',
    partially_paid: 'warning',
  };
  return statusColors[status] || 'default';
};

// 获取发货状态的颜色
export const getFulfillmentStatusColor = (status: string): string => {
  const statusColors: Record<string, string> = {
    fulfilled: 'success',
    partial: 'warning',
    unfulfilled: 'error',
    restocked: 'default',
  };
  return statusColors[status] || 'default';
};

// 获取产品状态的颜色
export const getProductStatusColor = (status: string): string => {
  const statusColors: Record<string, string> = {
    active: 'success',
    archived: 'warning',
    draft: 'default',
  };
  return statusColors[status] || 'default';
};

// 格式化状态显示文本
export const formatStatusText = (status: string): string => {
  const statusTexts: Record<string, string> = {
    // Order Status
    paid: 'Paid',
    pending: 'Pending',
    refunded: 'Refunded',
    partially_refunded: 'Partially Refunded',
    voided: 'Voided',
    authorized: 'Authorized',
    partially_paid: 'Partially Paid',
    
    // Fulfillment Status
    fulfilled: 'Fulfilled',
    partial: 'Partially Fulfilled',
    unfulfilled: 'Unfulfilled',
    restocked: 'Restocked',
    
    // Product Status
    active: 'Active',
    archived: 'Archived',
    draft: 'Draft',
  };
  return statusTexts[status] || status;
};

// 检查是否为低库存
export const isLowStock = (quantity: number, threshold = 10): boolean => {
  return quantity <= threshold;
};

// 生成唯一ID
export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// 截断文本
export const truncateText = (text: string, maxLength = 50): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

// 深拷贝对象
export const deepClone = <T>(obj: T): T => {
  return JSON.parse(JSON.stringify(obj));
};

// 防抖函数
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void => {
  let timeout: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), wait);
  };
};

// 节流函数
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void => {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};