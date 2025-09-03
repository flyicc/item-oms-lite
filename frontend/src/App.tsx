/**
 * 主应用组件
 */

import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';

import { store } from '@/store';
import AppLayout from '@/components/Layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import OrderList from '@/pages/orders/OrderList';
import OrderDetail from '@/pages/orders/OrderDetail';
import ProductList from '@/pages/products/ProductList';
import ProductDetail from '@/pages/products/ProductDetail';
import InventoryList from '@/pages/inventory/InventoryList';

import 'antd/dist/reset.css';

const App: React.FC = () => {
  return (
    <Provider store={store}>
      <ConfigProvider locale={enUS}>
        <Router>
          <AppLayout>
            <Routes>
              <Route path="/" element={<Navigate to="/orders" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/orders" element={<OrderList />} />
              <Route path="/orders/:id" element={<OrderDetail />} />
              <Route path="/products" element={<ProductList />} />
              <Route path="/products/:id" element={<ProductDetail />} />
              <Route path="/inventory" element={<InventoryList />} />
            </Routes>
          </AppLayout>
        </Router>
      </ConfigProvider>
    </Provider>
  );
};

export default App;