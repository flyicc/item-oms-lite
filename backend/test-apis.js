const axios = require('axios');

const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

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

    console.log(`📦 Raw response for ${toolName}:`, response.data);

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

async function testAPIs() {
  console.log('🧪 Testing Products API...');
  const productsResult = await callMCP('products', { status: 'active' });
  console.log('Products result:', {
    success: productsResult.success,
    dataType: typeof productsResult.data,
    isArray: Array.isArray(productsResult.data),
    keys: productsResult.data ? Object.keys(productsResult.data) : null,
    sampleData: productsResult.data ? (Array.isArray(productsResult.data) ? productsResult.data.slice(0, 1) : productsResult.data) : null,
    error: productsResult.error
  });

  console.log('\n🧪 Testing Locations API...');
  const locationsResult = await callMCP('list-all-locations', {});
  console.log('Locations result:', {
    success: locationsResult.success,
    dataType: typeof locationsResult.data,
    isArray: Array.isArray(locationsResult.data),
    keys: locationsResult.data ? Object.keys(locationsResult.data) : null,
    sampleData: locationsResult.data ? (Array.isArray(locationsResult.data) ? locationsResult.data.slice(0, 1) : locationsResult.data) : null,
    error: locationsResult.error
  });
}

testAPIs();
