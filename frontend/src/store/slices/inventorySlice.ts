/**
 * 库存相关状态管理
 */

import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiService } from '@/services/api';
import type { InventoryLevel, InventoryFilters, InventoryUpdateForm } from '@/types';

export interface InventoryState {
  inventory: InventoryLevel[];
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: InventoryFilters;
}

const initialState: InventoryState = {
  inventory: [],
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
  filters: {
    page: 1,
    limit: 20,
  },
};

// 异步操作
export const fetchInventory = createAsyncThunk(
  'inventory/fetchInventory',
  async (filters: InventoryFilters) => {
    const response = await apiService.getInventory(filters);
    return response;
  }
);

export const updateInventory = createAsyncThunk(
  'inventory/updateInventory',
  async (data: InventoryUpdateForm) => {
    const response = await apiService.updateInventory(data);
    return response;
  }
);

const inventorySlice = createSlice({
  name: 'inventory',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<InventoryFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchInventory
      .addCase(fetchInventory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInventory.fulfilled, (state, action) => {
        state.loading = false;
        state.inventory = action.payload.data || [];
        if (action.payload.pagination) {
          state.pagination = {
            ...action.payload.pagination,
            totalPages: Math.ceil((action.payload.pagination.total || 0) / (action.payload.pagination.limit || 20)),
          };
        }
      })
      .addCase(fetchInventory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || '获取库存列表失败';
      })
      // updateInventory
      .addCase(updateInventory.fulfilled, (state, action) => {
        if (action.payload.data) {
          const index = state.inventory.findIndex(
            item => item.inventory_item_id === action.payload.data?.inventory_item_id &&
                   item.location_id === action.payload.data?.location_id
          );
          if (index !== -1) {
            state.inventory[index] = action.payload.data;
          }
        }
      });
  },
});

export const { setFilters, clearError } = inventorySlice.actions;
export default inventorySlice.reducer;