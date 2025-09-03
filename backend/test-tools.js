const axios = require('axios');

const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

async function listMCPTools() {
  try {
    const payload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/list',
      params: {},
    };

    console.log('🔍 Listing available MCP tools...');

    const response = await axios.post(MCP_BASE_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      timeout: 20000,
    });

    console.log('Raw response:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('Error listing tools:', error.message);
    return null;
  }
}

listMCPTools();
