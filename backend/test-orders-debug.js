const axios = require('axios');

const SERVER_URL = 'http://localhost:3000';

async function testOrdersAPI() {
  try {
    console.log('🔍 Testing Orders API...');
    console.log(`📡 Target: ${SERVER_URL}/api/orders`);

    const response = await axios.get(`${SERVER_URL}/api/orders`, {
      timeout: 30000,
      headers: {
        'Accept': 'application/json'
      }
    });

    console.log('✅ Orders API Response:');
    console.log(`📋 Status: ${response.status}`);
    console.log(`📤 Data:`, JSON.stringify(response.data, null, 2));

    if (response.data && response.data.data) {
      console.log(`📊 Orders Count: ${response.data.data.length}`);
      if (response.data.data.length > 0) {
        console.log(`📦 Sample Order:`, response.data.data[0]);
      }
    }

    return response.data;
  } catch (error) {
    console.log('❌ Orders API Test Failed');
    console.log(`📋 Error Status: ${error.response?.status || 'Network Error'}`);
    console.log(`📤 Error Data:`, error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Server may not be running. Please check if server is started.');
    }
    
    return null;
  }
}

async function testHealthCheck() {
  try {
    console.log('\n🏥 Testing Health Check...');
    const response = await axios.get(`${SERVER_URL}/health`, { timeout: 5000 });
    console.log('✅ Health Check Success');
    console.log(`📋 Status: ${response.status}`);
    console.log(`📤 Data:`, response.data);
    return true;
  } catch (error) {
    console.log('❌ Health Check Failed');
    console.log(`📋 Error: ${error.message}`);
    return false;
  }
}

async function testShopifyMCPDirect() {
  try {
    console.log('\n🛒 Testing Shopify MCP Direct Connection...');
    
    const mcpPayload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: 'listOrders',
        arguments: {
          limit: '5',
          status: 'any'
        }
      }
    };

    const shopifyMcpUrl = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';
    
    console.log(`📡 Calling Shopify MCP directly: ${shopifyMcpUrl}`);
    console.log(`📤 Payload:`, JSON.stringify(mcpPayload, null, 2));

    const response = await axios.post(shopifyMcpUrl, mcpPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream'
      },
      timeout: 20000
    });

    console.log('✅ Direct Shopify MCP Response:');
    console.log(`📋 Status: ${response.status}`);
    console.log(`📤 Data:`, JSON.stringify(response.data, null, 2));

    return response.data;
  } catch (error) {
    console.log('❌ Direct Shopify MCP Test Failed');
    console.log(`📋 Error: ${error.message}`);
    if (error.response) {
      console.log(`📋 Response Status: ${error.response.status}`);
      console.log(`📤 Response Data:`, error.response.data);
    }
    return null;
  }
}

async function main() {
  console.log('🚀 Starting Orders API Debug Tests');
  console.log('=' * 50);

  // 1. 检查服务器健康状态
  const isHealthy = await testHealthCheck();
  
  if (!isHealthy) {
    console.log('\n❌ Server is not accessible. Please ensure the server is running.');
    return;
  }

  // 2. 测试订单API
  const ordersResult = await testOrdersAPI();

  // 3. 如果订单API失败，直接测试Shopify MCP
  if (!ordersResult || (ordersResult.data && ordersResult.data.length === 0)) {
    console.log('\n🔧 Orders API may have issues. Testing Shopify MCP directly...');
    await testShopifyMCPDirect();
  }

  console.log('\n📊 Debug Summary:');
  console.log(`   - Server Health: ${isHealthy ? '✅ OK' : '❌ Failed'}`);
  console.log(`   - Orders API: ${ordersResult ? '✅ Connected' : '❌ Failed'}`);
  
  if (ordersResult && ordersResult.data) {
    console.log(`   - Orders Count: ${ordersResult.data.length || 0}`);
  }
}

main().catch(console.error);
