const axios = require('axios');

const SERVER_URL = 'http://localhost:3000';
const SHOPIFY_MCP_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

async function testProductsAPI() {
  try {
    console.log('🧪 Testing Products API...');
    console.log(`📡 Target: ${SERVER_URL}/api/products`);

    const response = await axios.get(`${SERVER_URL}/api/products`, {
      timeout: 30000,
      headers: {
        'Accept': 'application/json'
      }
    });

    console.log('✅ Products API Response:');
    console.log(`📋 Status: ${response.status}`);
    console.log(`📤 Data:`, JSON.stringify(response.data, null, 2));

    if (response.data && response.data.data) {
      console.log(`📊 Products Count: ${response.data.data.length}`);
      if (response.data.data.length > 0) {
        console.log(`📦 Sample Product:`, response.data.data[0]);
      } else {
        console.log('⚠️ No products found in response');
      }
    }

    return response.data;
  } catch (error) {
    console.log('❌ Products API Test Failed');
    console.log(`📋 Error Status: ${error.response?.status || 'Network Error'}`);
    console.log(`📤 Error Data:`, error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Server may not be running. Please check if server is started.');
    }
    
    return null;
  }
}

async function testShopifyProductsMCPDirect() {
  try {
    console.log('\n🛒 Testing Shopify Products MCP Direct Connection...');
    
    const mcpPayload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: 'products',
        arguments: {
          status: 'active'
        }
      }
    };

    console.log(`📡 Calling Shopify MCP directly: ${SHOPIFY_MCP_URL}`);

    const response = await axios.post(SHOPIFY_MCP_URL, mcpPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream'
      },
      timeout: 20000
    });

    console.log('✅ Direct Shopify Products MCP Response:');
    console.log(`📋 Status: ${response.status}`);
    
    // 解析SSE格式响应
    let result = response.data;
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

    // 进一步解析内部的JSON字符串
    let finalData = result?.result;
    if (finalData?.content && Array.isArray(finalData.content)) {
      try {
        const textContent = finalData.content.find(item => item.type === 'text')?.text;
        if (textContent) {
          finalData = JSON.parse(textContent);
          console.log('📤 Final Parsed Data:', JSON.stringify(finalData, null, 2));
          
          if (finalData.data && Array.isArray(finalData.data)) {
            console.log(`📊 Products found: ${finalData.data.length}`);
            if (finalData.data.length > 0) {
              console.log(`📦 Sample Product:`, finalData.data[0]);
            }
          }
        }
      } catch (e) {
        console.error('Failed to parse content JSON:', e);
      }
    }

    return result;
  } catch (error) {
    console.log('❌ Direct Shopify Products MCP Test Failed');
    console.log(`📋 Error: ${error.message}`);
    if (error.response) {
      console.log(`📋 Response Status: ${error.response.status}`);
      console.log(`📤 Response Data:`, error.response.data);
    }
    return null;
  }
}

async function testHealthCheck() {
  try {
    console.log('🏥 Testing Health Check...');
    const response = await axios.get(`${SERVER_URL}/health`, { timeout: 5000 });
    console.log('✅ Health Check Success');
    return true;
  } catch (error) {
    console.log('❌ Health Check Failed');
    console.log(`📋 Error: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Starting Products API Debug Tests');
  console.log('='.repeat(50));

  // 1. 检查服务器健康状态
  const isHealthy = await testHealthCheck();
  
  if (!isHealthy) {
    console.log('\n❌ Server is not accessible. Testing direct MCP connection...');
    await testShopifyProductsMCPDirect();
    return;
  }

  // 2. 测试Products API
  const productsResult = await testProductsAPI();

  // 3. 如果Products API失败或返回空数据，直接测试Shopify MCP
  if (!productsResult || (productsResult.data && productsResult.data.length === 0)) {
    console.log('\n🔧 Products API returned no data. Testing Shopify Products MCP directly...');
    await testShopifyProductsMCPDirect();
  }

  console.log('\n📊 Debug Summary:');
  console.log(`   - Server Health: ${isHealthy ? '✅ OK' : '❌ Failed'}`);
  console.log(`   - Products API: ${productsResult ? '✅ Connected' : '❌ Failed'}`);
  
  if (productsResult && productsResult.data) {
    console.log(`   - Products Count: ${productsResult.data.length || 0}`);
  }
}

main().catch(console.error);
