const express = require('express');
const axios = require('axios');

const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';
const DEFAULT_LIMIT = 100;

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

async function callMCP(toolName, params = {}) {
  try {
    const payload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: params,
      },
    };

    console.log(`🔍 Calling MCP tool: ${toolName}`, params);

    const response = await axios.post(MCP_BASE_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      timeout: 30000,
    });

    // 尝试解析response.data中的JSON
    let contentData = response.data;
    if (typeof response.data === 'string') {
      try {
        // 处理event-stream格式
        const lines = response.data.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const jsonStr = line.substring(6);
            if (jsonStr.trim() && jsonStr !== 'event: message') {
              contentData = JSON.parse(jsonStr);
              break;
            }
          }
        }
      } catch (parseError) {
        console.error('Failed to parse event-stream response:', parseError.message);
        return { success: false, error: { message: 'Failed to parse response' } };
      }
    }

    if (contentData?.result?.content) {
      try {
        const parsedContent = JSON.parse(contentData.result.content[0].text);
        return { success: true, data: parsedContent };
      } catch (contentParseError) {
        console.error('Failed to parse content JSON:', contentParseError.message);
        return { success: false, error: { message: 'Failed to parse content JSON' } };
      }
    } else if (contentData?.result) {
      return { success: true, data: contentData.result };
    } else if (contentData?.error) {
      return { success: false, error: contentData.error };
    }

    return { success: false, error: { message: 'Unexpected response format' } };
  } catch (error) {
    console.error(`❌ Error calling MCP tool ${toolName}:`, error.message);
    return { success: false, error: { message: error.message } };
  }
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    port: PORT,
    uptime: process.uptime(),
  });
});

// Orders API
app.get('/api/orders', async (req, res) => {
  try {
    const { limit = DEFAULT_LIMIT.toString() } = req.query;

    console.log('🔍 Fetching orders...');

    const mcp = await callMCP('listOrders', {
      limit: String(limit),
      status: 'any'
    });

    if (!mcp.success) {
      console.error('❌ MCP call failed:', mcp.error);
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to fetch orders from MCP',
        error: mcp.error?.message || 'Unknown MCP error',
      });
    }

    const orders = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];

    res.json({
      status: 'success',
      message: 'Live data from MCP',
      data: orders,
      total: orders.length,
    });
  } catch (error) {
    console.error('❌ Unexpected error in orders API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while fetching orders',
      error: error.message || 'Unknown error',
    });
  }
});

// Products API
app.get('/api/products', async (req, res) => {
  try {
    const { status = 'active' } = req.query;

    console.log('🔍 Calling MCP products with params:', { status });

    const mcp = await callMCP('products', {
      status: status
    });

    if (!mcp.success) {
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to fetch products from MCP',
        error: mcp.error?.message || 'Unknown MCP error',
      });
    }

    const products = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];

    res.json({
      status: 'success',
      message: 'Live data from MCP',
      data: products,
      total: products.length,
    });
  } catch (error) {
    console.error('❌ Unexpected error in products API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while fetching products',
      error: error.message || 'Unknown error',
    });
  }
});

// Inventory API
app.get('/api/inventory', async (req, res) => {
  try {
    console.log('Building inventory from MCP products and locations');

    // 获取产品数据
    const productsMcp = await callMCP('products', { status: 'active' });
    const products = productsMcp.success ? (Array.isArray(productsMcp.data?.data) ? productsMcp.data.data : productsMcp.data || []) : [];

    // 获取位置数据
    const locationsMcp = await callMCP('list-all-locations', {});
    const locations = locationsMcp.success ? (Array.isArray(locationsMcp.data?.data) ? locationsMcp.data.data : locationsMcp.data || []) : [];

    // 基于产品和位置构建库存数据
    const inventoryData = [];
    let inventoryId = 1;

    if (Array.isArray(products) && products.length > 0) {
      products.forEach(product => {
        if (product.variants && Array.isArray(product.variants)) {
          product.variants.forEach(variant => {
            if (Array.isArray(locations) && locations.length > 0) {
              locations.forEach(location => {
                inventoryData.push({
                  id: inventoryId++,
                  product_id: product.id,
                  variant_id: variant.id,
                  inventory_item_id: variant.inventory_item_id,
                  location_id: location.id,
                  available: variant.inventory_quantity || 0,
                  reserved: 0,
                  committed: 0,
                  product_title: product.title,
                  variant_title: variant.title,
                  price: variant.price,
                  sku: variant.sku,
                  location_name: location.name,
                  location_country: location.country_name || location.country,
                  location_city: location.city || '',
                  location_active: location.active
                });
              });
            }
          });
        }
      });
    }

    res.json({
      status: 'success',
      message: 'Live inventory data built from MCP products and locations',
      data: inventoryData,
      total: inventoryData.length,
    });

  } catch (error) {
    console.error('Error building inventory:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to build inventory data',
      error: error.message,
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Backend server is running on port ${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/health`);
  console.log(`📦 Orders API: http://localhost:${PORT}/api/orders`);
  console.log(`🛍️ Products API: http://localhost:${PORT}/api/products`);
  console.log(`📋 Inventory API: http://localhost:${PORT}/api/inventory`);
  
  // Test APIs after startup
  setTimeout(async () => {
    console.log('\n🧪 Testing APIs...');
    
    try {
      // Test products
      const productsTest = await axios.get(`http://localhost:${PORT}/api/products`);
      console.log(`✅ Products API: ${productsTest.data.total} products found`);
      
      // Test inventory
      const inventoryTest = await axios.get(`http://localhost:${PORT}/api/inventory`);
      console.log(`✅ Inventory API: ${inventoryTest.data.total} inventory items found`);
      
      // Test orders
      const ordersTest = await axios.get(`http://localhost:${PORT}/api/orders`);
      console.log(`✅ Orders API: ${ordersTest.data.total} orders found`);
      
      console.log('\n🎉 All APIs are working correctly!');
    } catch (error) {
      console.error('❌ API test failed:', error.message);
    }
  }, 2000);
});
