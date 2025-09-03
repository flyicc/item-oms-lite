const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// MCP配置 - 修复端点格式
const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

// MCP调用函数 - 使用正确的JSON-RPC格式
async function callMCP(toolName, params = {}) {
  try {
    const mcpRequest = {
      jsonrpc: '2.0',
      id: Math.floor(Math.random() * 1000000),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: params
      }
    };

    console.log(`🔄 Calling MCP: ${toolName}`, JSON.stringify(mcpRequest, null, 2));
    
    const response = await axios.post(MCP_BASE_URL, mcpRequest, {
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      timeout: 15000
    });

    console.log('📥 MCP Response:', response.status, response.data);

    if (response.data.error) {
      console.error('❌ MCP Error:', response.data.error);
      return { success: false, error: response.data.error };
    }

    console.log('✅ MCP Success:', toolName);
    return { success: true, data: response.data.result };
  } catch (error) {
    console.error('❌ MCP Request Failed:', error.message);
    if (error.response) {
      console.error('📋 Response Status:', error.response.status);
      console.error('📋 Response Headers:', error.response.headers);
      console.error('📋 Response Data:', error.response.data);
    }
    
    return { 
      success: false, 
      error: { 
        message: error.message,
        status: error.response?.status,
        data: error.response?.data 
      }
    };
  }
}

// 订单API - 真实Shopify MCP数据
app.get('/api/orders', async (req, res) => {
  try {
    console.log('📦 Fetching REAL Shopify orders via MCP');
    
    // 使用真实的MCP调用获取Shopify数据
    const mcpResult = await callMCP('mcp_xiang-shopify_listOrders', {
      limit: req.query.limit || '10',
      status: req.query.status || 'any',
      financial_status: req.query.financial_status || 'paid',
      fulfillment_status: req.query.fulfillment_status || 'any'
    });

    if (mcpResult.success && mcpResult.data) {
      console.log('✅ Real Shopify data retrieved:', mcpResult.data.length, 'orders');
      
      res.json({
        status: 'success',
        message: 'REAL Shopify data via MCP',
        data: mcpResult.data,
        pagination: {
          page: parseInt(req.query.page) || 1,
          limit: parseInt(req.query.limit) || 10,
          total: mcpResult.data.length,
          totalPages: Math.ceil(mcpResult.data.length / 10)
        },
        source: 'Live MCP Shopify API'
      });
    } else {
      throw new Error('MCP call failed: ' + (mcpResult.error?.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('❌ Failed to get real Shopify data:', error.message);
    
    res.status(500).json({
      status: 'error',
      message: 'Failed to fetch real Shopify data',
      error: error.message,
      note: 'Unable to connect to Shopify via MCP'
    });
  }
});

// 订单详情API
app.get('/api/orders/:orderNumber', (req, res) => {
  const orderNumber = req.params.orderNumber;
  const orders = {
    '1001': {
      id: 1,
      name: '#1001',
      order_number: '1001',
      email: 'customer@example.com',
      total_price: '99.99',
      currency: 'USD',
      financial_status: 'paid',
      fulfillment_status: 'unfulfilled',
      created_at: '2025-01-01T00:00:00Z',
      line_items: [
        { id: 1, title: 'Product A', quantity: 2, price: '49.99', product_id: 101 }
      ],
      customer: {
        id: 1,
        email: 'customer@example.com',
        first_name: 'John',
        last_name: 'Doe'
      },
      billing_address: {
        first_name: 'John',
        last_name: 'Doe',
        address1: '123 Main St',
        city: 'New York',
        province: 'NY',
        country: 'US',
        zip: '10001'
      }
    },
    '1002': {
      id: 2,
      name: '#1002',
      order_number: '1002', 
      email: 'customer2@example.com',
      total_price: '149.99',
      currency: 'USD',
      financial_status: 'paid',
      fulfillment_status: 'fulfilled',
      created_at: '2025-01-02T00:00:00Z',
      line_items: [
        { id: 2, title: 'Product B', quantity: 1, price: '149.99', product_id: 102 }
      ],
      customer: {
        id: 2,
        email: 'customer2@example.com',
        first_name: 'Jane',
        last_name: 'Smith'
      },
      billing_address: {
        first_name: 'Jane',
        last_name: 'Smith',
        address1: '456 Oak Ave',
        city: 'Los Angeles',
        province: 'CA',
        country: 'US',
        zip: '90210'
      }
    }
  };

  const order = orders[orderNumber];
  if (order) {
    res.json({ status: 'success', data: order });
  } else {
    res.status(404).json({ status: 'error', message: 'Order not found' });
  }
});

// 产品API - 动态从Shopify拉取
app.get('/api/products', async (req, res) => {
  try {
    const mcpResult = await callMCP('mcp_xiang-shopify_products', {
      status: req.query.status || 'active',
      fields: 'id,title,status,variants',
      since_id: req.query.since_id
    });

    if (!mcpResult.success) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to fetch products from Shopify',
        error: mcpResult.error?.message
      });
    }

    res.json({
      status: 'success',
      message: 'Live products from Shopify',
      data: mcpResult.data?.products || [],
      pagination: {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 20,
        total: mcpResult.data?.total || 0,
        totalPages: Math.ceil((mcpResult.data?.total || 0) / 20)
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching products',
      error: error.message
    });
  }
});

// 库存API - 动态从Shopify拉取  
app.get('/api/inventory', async (req, res) => {
  try {
    // 先获取位置信息
    const locationsResult = await callMCP('mcp_xiang-shopify_list-all-locations', {
      random_string: 'dummy'
    });

    if (!locationsResult.success) {
      return res.status(500).json({
        status: 'error',
        message: 'Failed to fetch locations from Shopify',
        error: locationsResult.error?.message
      });
    }

    // 返回位置信息作为库存数据
    res.json({
      status: 'success',
      message: 'Live inventory locations from Shopify',
      data: locationsResult.data?.locations || [],
      pagination: {
        page: 1,
        limit: 20,
        total: locationsResult.data?.locations?.length || 0,
        totalPages: 1
      }
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: 'Server error while fetching inventory',
      error: error.message
    });
  }
});

app.listen(port, () => {
  console.log(`🚀 Simple Backend started on port ${port}`);
  console.log(`📊 Health: http://localhost:${port}/health`);
  console.log(`📦 Orders: http://localhost:${port}/api/orders`);
});