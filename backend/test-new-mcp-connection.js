const axios = require('axios');

// MCP服务配置
const SHOPIFY_MCP_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';
const SMALL_PARCEL_MCP_URL = 'https://di-v3-staging.item.com/streamable-http/ItemSmallParcel/mcp/1955821226822791169';

// 测试MCP连接
async function testMCPConnection(name, mcpUrl, testTool = null) {
  try {
    console.log(`\n🔍 Testing ${name} MCP Connection...`);
    console.log(`📡 MCP URL: ${mcpUrl}`);

    // 首先测试tools/list
    const listPayload = {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list'
    };

    console.log(`📤 Requesting tools list...`);
    const listResponse = await axios.post(mcpUrl, listPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream'
      },
      timeout: 15000
    });

    console.log(`✅ ${name} MCP Response Status: ${listResponse.status}`);
    
    // 处理SSE格式的响应
    let result = listResponse.data;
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

    if (result?.error) {
      console.error(`❌ ${name} MCP Error:`, result.error);
      return { success: false, error: result.error };
    }

    // 解析工具列表
    let toolsList = result?.result?.tools || result?.tools || [];
    
    // 进一步解析内部的JSON字符串
    if (result?.result?.content && Array.isArray(result.result.content)) {
      try {
        const textContent = result.result.content.find(item => item.type === 'text')?.text;
        if (textContent) {
          const parsedContent = JSON.parse(textContent);
          toolsList = parsedContent?.tools || toolsList;
        }
      } catch (e) {
        console.error('Failed to parse content JSON:', e);
      }
    }

    console.log(`📋 Available Tools Count: ${toolsList.length}`);
    
    if (toolsList.length > 0) {
      console.log(`🔧 Sample Tools:`, toolsList.slice(0, 3).map(t => t.name || t));
      
      // 如果提供了测试工具，尝试调用
      if (testTool && toolsList.some(t => (t.name || t) === testTool)) {
        console.log(`\n🧪 Testing tool: ${testTool}`);
        
        const testPayload = {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: testTool,
            arguments: {}
          }
        };

        try {
          const testResponse = await axios.post(mcpUrl, testPayload, {
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json, text/event-stream'
            },
            timeout: 20000
          });

          console.log(`✅ Tool ${testTool} test successful (Status: ${testResponse.status})`);
        } catch (toolError) {
          console.log(`⚠️ Tool ${testTool} test failed: ${toolError.message}`);
        }
      }
    }

    return { 
      success: true, 
      toolsCount: toolsList.length,
      tools: toolsList.slice(0, 5) // 只返回前5个工具作为示例
    };

  } catch (error) {
    console.error(`❌ ${name} MCP Connection Failed:`, error.message);
    if (error.response) {
      console.error(`📋 Response Status: ${error.response.status}`);
      console.error(`📋 Response Data:`, error.response.data);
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

async function runMCPTests() {
  console.log('🚀 Starting MCP Connection Tests');
  console.log('=' * 50);

  // 测试Shopify MCP
  const shopifyResult = await testMCPConnection(
    'Shopify', 
    SHOPIFY_MCP_URL, 
    'listOrders'
  );

  // 测试Small Parcel MCP
  const smallParcelResult = await testMCPConnection(
    'Small Parcel', 
    SMALL_PARCEL_MCP_URL,
    'sp-rate'
  );

  // 总结报告
  console.log('\n📊 MCP Connection Test Summary:');
  console.log('=' * 50);
  
  console.log(`\n🛒 Shopify MCP:`);
  console.log(`   Status: ${shopifyResult.success ? '✅ Connected' : '❌ Failed'}`);
  console.log(`   Tools: ${shopifyResult.toolsCount || 0} available`);
  if (shopifyResult.error) {
    console.log(`   Error: ${shopifyResult.error.message}`);
  }

  console.log(`\n🚚 Small Parcel MCP:`);
  console.log(`   Status: ${smallParcelResult.success ? '✅ Connected' : '❌ Failed'}`);
  console.log(`   Tools: ${smallParcelResult.toolsCount || 0} available`);
  if (smallParcelResult.error) {
    console.log(`   Error: ${smallParcelResult.error.message}`);
  }

  console.log(`\n🔗 Configuration:`);
  console.log(`   Shopify MCP URL: ${SHOPIFY_MCP_URL}`);
  console.log(`   Small Parcel MCP URL: ${SMALL_PARCEL_MCP_URL}`);

  return {
    shopify: shopifyResult,
    smallParcel: smallParcelResult
  };
}

// 主函数
async function main() {
  try {
    const results = await runMCPTests();
    
    if (results.shopify.success && results.smallParcel.success) {
      console.log('\n🎉 Both MCP services are working correctly!');
      console.log('✅ Ready to start the OMS server with dual MCP support');
    } else {
      console.log('\n⚠️ Some MCP connections failed. Check the errors above.');
    }
    
  } catch (error) {
    console.error('测试执行失败:', error);
    process.exit(1);
  }
}

// 运行测试
if (require.main === module) {
  main();
}

module.exports = { testMCPConnection, runMCPTests };
