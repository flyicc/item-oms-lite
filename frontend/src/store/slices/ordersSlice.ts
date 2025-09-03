/**
 * 订单相关状态管理
 */

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiService } from '@/services/api';
import type { ShopifyOrder, OrderFilters, OrderNoteForm } from '@/types';

export interface OrdersState {
  orders: ShopifyOrder[];
  currentOrder: ShopifyOrder | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: OrderFilters;
}

const initialState: OrdersState = {
  orders: [],
  currentOrder: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
  filters: {},
};

// 异步操作
export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async (filters: OrderFilters) => {
    const response = await apiService.getOrders(filters);
    return response;
  }
);

export const fetchOrderById = createAsyncThunk(
  'orders/fetchOrderById',
  async (id: number) => {
    const response = await apiService.getOrderById(id);
    return response;
  }
);

export const fetchOrderByNumber = createAsyncThunk(
  'orders/fetchOrderByNumber',
  async (orderNumber: string) => {
    const response = await apiService.getOrderByNumber(orderNumber);
    return response;
  }
);

export const updateOrderNotes = createAsyncThunk(
  'orders/updateOrderNotes',
  async ({ orderId, data }: { orderId: number; data: OrderNoteForm }) => {
    const response = await apiService.updateOrderNotes(orderId, data);
    return response;
  }
);

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<OrderFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearCurrentOrder: (state) => {
      state.currentOrder = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchOrders
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload.data || [];
        if (action.payload.pagination) {
          state.pagination = {
            ...action.payload.pagination,
            totalPages: Math.ceil((action.payload.pagination.total || 0) / (action.payload.pagination.limit || 20)),
          };
        }
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取订单列表失败';
      })
      // fetchOrderById
      .addCase(fetchOrderById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrderById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload.data || null;
      })
      .addCase(fetchOrderById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取订单详情失败';
      })
      // fetchOrderByNumber
      .addCase(fetchOrderByNumber.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrderByNumber.fulfilled, (state, action) => {
        state.loading = false;
        state.currentOrder = action.payload.data || null;
      })
      .addCase(fetchOrderByNumber.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取订单详情失败';
      })
      // updateOrderNotes
      .addCase(updateOrderNotes.fulfilled, (state, action) => {
        if (state.currentOrder && action.payload.data) {
          state.currentOrder = action.payload.data;
        }
        // 更新列表中的订单
        const index = state.orders.findIndex(order => order.id === action.payload.data?.id);
        if (index !== -1 && action.payload.data) {
          state.orders[index] = action.payload.data;
        }
      });
  },
});

export const { setFilters, clearCurrentOrder, clearError } = ordersSlice.actions;
export default ordersSlice.reducer;