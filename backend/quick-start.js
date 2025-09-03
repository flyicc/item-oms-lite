const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors());
app.use(express.json());

// MCP URLs
const SHOPIFY_MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

// MCP调用函数
async function callMCP(toolName, params = {}) {
  try {
    console.log(`📞 Calling MCP tool: ${toolName}`);
    console.log(`📤 Parameters:`, JSON.stringify(params, null, 2));

    const mcpPayload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: params
      }
    };

    const response = await axios.post(SHOPIFY_MCP_BASE_URL, mcpPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream'
      },
      timeout: 15000
    });

    let result = response.data;
    
    // 解析SSE格式响应
    if (typeof result === 'string' && result.includes('data: ')) {
      const dataMatch = result.match(/data: ({.*})/);
      if (dataMatch) {
        try {
          result = JSON.parse(dataMatch[1]);
        } catch (e) {
          console.error('Failed to parse SSE data:', e);
        }
      }
    }

    // 提取实际数据
    if (result?.result?.content && Array.isArray(result.result.content)) {
      const textContent = result.result.content.find(item => item.type === 'text')?.text;
      if (textContent) {
        try {
          return JSON.parse(textContent);
        } catch (e) {
          console.error('Failed to parse content JSON:', e);
          return { error: 'Failed to parse response', raw: result };
        }
      }
    }

    return result;
  } catch (error) {
    console.error(`❌ MCP call failed:`, error.message);
    throw error;
  }
}

// 健康检查
app.get('/health', (req, res) => {
  console.log('🏥 Health check requested');
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    server: 'OMS Lite Quick Start',
    shopify_mcp: 'connected'
  });
});

// Products API
app.get('/api/products', async (req, res) => {
  try {
    console.log('📦 Products API called');
    
    const params = {
      status: req.query.status || 'active'
    };

    const result = await callMCP('products', params);
    
    console.log(`✅ Products retrieved: ${result.data?.length || 0} items`);
    res.json(result);
  } catch (error) {
    console.error('❌ Products API error:', error.message);
    res.status(500).json({
      error: 'Failed to fetch products',
      message: error.message
    });
  }
});

// Orders API
app.get('/api/orders', async (req, res) => {
  try {
    console.log('📋 Orders API called');
    
    const params = {
      status: req.query.status || 'any',
      limit: req.query.limit || '50'
    };

    const result = await callMCP('listOrders', params);
    
    console.log(`✅ Orders retrieved: ${result.data?.length || 0} items`);
    res.json(result);
  } catch (error) {
    console.error('❌ Orders API error:', error.message);
    res.status(500).json({
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
});

// 启动服务器
const server = app.listen(PORT, () => {
  console.log('🚀 OMS Lite Quick Start Server');
  console.log('=' * 40);
  console.log(`📡 Server running at: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`📦 Products API: http://localhost:${PORT}/api/products`);
  console.log(`📋 Orders API: http://localhost:${PORT}/api/orders`);
  console.log('=' * 40);
  console.log('✅ Server started successfully!');
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down server...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Received SIGTERM, shutting down...');
  server.close(() => {
    console.log('✅ Server closed');
    process.exit(0);
  });
});

module.exports = app;
