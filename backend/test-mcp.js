const axios = require('axios');

const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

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

    console.log('🔍 Calling MCP with:', { name, params });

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
      // 解析SSE格式: "event: message\r\ndata: {...}\r\n\r\n"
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

    // 进一步解析内部的JSON字符串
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

async function testMCP() {
  console.log('🧪 Testing MCP calls...\n');
  
  // 测试订单
  console.log('📦 Testing Orders...');
  const ordersResult = await callMCP('mcp_xiang-shopify_listOrders', { limit: '3', status: 'any' });
  console.log('Orders Success:', ordersResult.success);
  console.log('Orders Data Type:', typeof ordersResult.data);
  console.log('Orders Is Array:', Array.isArray(ordersResult.data));
  if (ordersResult.data) {
    console.log('Orders Keys:', Object.keys(ordersResult.data));
    console.log('Orders Sample:', JSON.stringify(ordersResult.data, null, 2).substring(0, 500) + '...');
  }
  console.log('Orders Error:', ordersResult.error);
  console.log('\n');
  
  // 测试产品
  console.log('🛍️ Testing Products...');
  const productsResult = await callMCP('mcp_xiang-shopify_products', { status: 'active' });
  console.log('Products Success:', productsResult.success);
  console.log('Products Data Type:', typeof productsResult.data);
  console.log('Products Is Array:', Array.isArray(productsResult.data));
  if (productsResult.data) {
    console.log('Products Keys:', Object.keys(productsResult.data));
    console.log('Products Sample:', JSON.stringify(productsResult.data, null, 2).substring(0, 500) + '...');
  }
  console.log('Products Error:', productsResult.error);
}

testMCP().catch(console.error);