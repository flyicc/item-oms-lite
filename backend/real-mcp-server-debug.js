console.log('🔍 Starting real-mcp-server with debug logging...');

const express = require('express');
const cors = require('cors');
const axios = require('axios');

console.log('✅ Dependencies loaded successfully');

const app = express();
const PORT = process.env.PORT || 3000;
const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';
const SMALL_PARCEL_MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ItemSmallParcel/mcp/1955821226822791169';

console.log('📋 Configuration loaded:');
console.log(`   - PORT: ${PORT}`);
console.log(`   - Shopify MCP: ${MCP_BASE_URL}`);
console.log(`   - Small Parcel MCP: ${SMALL_PARCEL_MCP_BASE_URL}`);

// 默认请求限制
const DEFAULT_LIMIT = 100;

console.log('🔄 Setting up middleware...');
// 中间件
app.use(cors());
app.use(express.json());

// 日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

console.log('✅ Middleware setup complete');

// MCP调用函数
async function callMCP(name, params = {}) {
  try {
    const payload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: name,
        arguments: params,
      },
    };

    console.log(`🔄 MCP Call: ${name}`);
    const response = await axios.post(MCP_BASE_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      timeout: 20000,
    });

    // 处理Server-Sent Events格式的响应
    let result = response.data;
    if (typeof result === 'string' && result.includes('data: ')) {
      const dataMatch = result.match(/data: ({.*})/);
      if (dataMatch) {
        try {
          result = JSON.parse(dataMatch[1]);
        } catch (e) {
          console.error('Failed to parse SSE data:', e);
          return { success: false, error: 'Invalid SSE response format' };
        }
      }
    }

    if (result?.error) {
      return { success: false, error: result.error };
    }

    let finalData = result?.result;
    if (finalData?.content && Array.isArray(finalData.content)) {
      try {
        const textContent = finalData.content.find(item => item.type === 'text')?.text;
        if (textContent) {
          finalData = JSON.parse(textContent);
        }
      } catch (e) {
        console.error('Failed to parse content JSON:', e);
      }
    }

    return { success: true, data: finalData };
  } catch (error) {
    console.error('MCP call error:', error.message);
    return { 
      success: false, 
      error: { 
        message: error.message, 
        status: error.response?.status || 500 
      } 
    };
  }
}

console.log('🔄 Setting up routes...');

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    message: 'Real-time MCP Server running (Debug Mode)'
  });
});

// 简化的订单API
app.get('/api/orders', async (req, res) => {
  try {
    console.log('🔍 Orders API called');
    const { limit = '10' } = req.query;

    console.log('🔄 Calling Shopify MCP for orders...');
    const mcp = await callMCP('listOrders', {
      limit: String(limit),
      status: 'any'
    });

    console.log('📤 MCP Response received:', mcp.success ? 'Success' : 'Failed');

    if (!mcp.success) {
      console.error('❌ MCP call failed:', mcp.error);
      return res.status(500).json({
        status: 'error',
        message: 'Failed to fetch orders from MCP',
        error: mcp.error?.message || 'Unknown MCP error',
      });
    }

    const orders = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];
    console.log(`📊 Found ${orders.length} orders`);

    res.json({
      status: 'success',
      message: 'Live data from MCP (Debug Mode)',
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

// 测试端点
app.get('/test', (req, res) => {
  res.json({
    message: 'Test endpoint working',
    timestamp: new Date().toISOString(),
    mode: 'debug'
  });
});

console.log('✅ Routes setup complete');

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('Server error:', error);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  });
});

// 404处理
app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: 'Endpoint not found',
  });
});

console.log('🔄 Starting server...');

// 启动服务器
const server = app.listen(PORT, () => {
  console.log(`🚀 Real-time MCP Server (Debug Mode) running on http://localhost:${PORT}`);
  console.log(`📡 Connected to Shopify MCP: ${MCP_BASE_URL}`);
  console.log(`🚚 Connected to Small Parcel MCP: ${SMALL_PARCEL_MCP_BASE_URL}`);
  console.log(`🕐 Started at: ${new Date().toISOString()}`);
  console.log(`\n📋 Available APIs:`);
  console.log(`   - Health Check: GET /health`);
  console.log(`   - Test: GET /test`);
  console.log(`   - Orders: GET /api/orders`);
});

server.on('error', (error) => {
  console.error('❌ Server failed to start:', error);
  if (error.code === 'EADDRINUSE') {
    console.error(`💡 Port ${PORT} is already in use.`);
  }
});

console.log('📋 Server setup complete. Listening for connections...');
