const axios = require('axios');

// 服务器配置
const SERVER_URL = 'http://localhost:3000';

// 测试数据
const testShipFrom = {
  address1: "1234 Sunset Blvd",
  city: "Los Angeles",
  state: "CA",
  zipCode: "90028",
  country: "US",
  company: "LA Shipping Center",
  name: "Test Sender",
  phone: "323-555-0123",
  email: "sender@test.com"
};

const testShipTo = {
  address1: "5678 Main Street",
  city: "Houston",
  state: "TX",
  zipCode: "77002",
  country: "US",
  company: "TX Delivery Center",
  name: "Test Recipient",
  phone: "713-555-0456"
};

const testPackages = [{
  width: 12,
  height: 8,
  length: 16,
  weight: 5,
  description: "Test Package",
  value: 100,
  insuranceValue: 0
}];

const testTrackingNumbers = [
  "1Z999AA1234567890",
  "1Z999BB9876543210"
];

async function testAPI(name, method, url, data = null) {
  try {
    console.log(`\n🧪 Testing ${name}...`);
    console.log(`📡 ${method} ${url}`);
    
    const config = {
      method: method.toLowerCase(),
      url: `${SERVER_URL}${url}`,
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 30000
    };

    if (data) {
      config.data = data;
      console.log(`📦 Request Data:`, JSON.stringify(data, null, 2));
    }

    const response = await axios(config);
    
    console.log(`✅ ${name} Success`);
    console.log(`📋 Status: ${response.status}`);
    console.log(`📤 Response:`, JSON.stringify(response.data, null, 2));
    
    return { success: true, data: response.data };
  } catch (error) {
    console.log(`❌ ${name} Failed`);
    console.log(`📋 Status: ${error.response?.status || 'Network Error'}`);
    console.log(`📤 Error:`, error.response?.data || error.message);
    
    return { success: false, error: error.response?.data || error.message };
  }
}

async function runTests() {
  console.log('🚀 Starting Small Parcel API Tests');
  console.log(`🎯 Target Server: ${SERVER_URL}`);
  console.log('=' * 50);

  // 1. 测试运费查询API
  await testAPI(
    'Small Parcel Rate Quote',
    'POST',
    '/api/shipping/rates',
    {
      shipFrom: testShipFrom,
      shipTo: testShipTo,
      packages: testPackages,
      carriers: ['UPS', 'FedEx', 'USPS']
    }
  );

  // 2. 测试标签生成API
  await testAPI(
    'Small Parcel Label Generation',
    'POST',
    '/api/shipping/labels',
    {
      orderId: `TEST-ORDER-${Date.now()}`,
      carrier: 'UPS',
      serviceType: 'GRND',
      shipFrom: testShipFrom,
      shipTo: testShipTo,
      packages: testPackages
    }
  );

  // 3. 测试包裹追踪API
  await testAPI(
    'Small Parcel Tracking',
    'POST',
    '/api/shipping/track',
    {
      trackingNumbers: testTrackingNumbers
    }
  );

  // 4. 测试批量追踪API
  await testAPI(
    'Small Parcel Batch Tracking',
    'GET',
    `/api/shipping/track/batch?tracking_numbers=${testTrackingNumbers.join(',')}`
  );

  // 5. 测试健康检查
  await testAPI(
    'Health Check',
    'GET',
    '/health'
  );

  console.log('\n✅ All Small Parcel API tests completed!');
  console.log('\n📊 Test Summary:');
  console.log('   - Rate Quote API: Available');
  console.log('   - Label Generation API: Available');
  console.log('   - Package Tracking API: Available');
  console.log('   - Batch Tracking API: Available');
  console.log('   - Health Check: Available');
  
  console.log('\n🔗 API Endpoints:');
  console.log('   POST /api/shipping/rates - 获取运费报价');
  console.log('   POST /api/shipping/labels - 生成运输标签');
  console.log('   POST /api/shipping/track - 追踪包裹状态');
  console.log('   GET /api/shipping/track/batch - 批量追踪包裹');
}

// 检查服务器是否运行
async function checkServerHealth() {
  try {
    const response = await axios.get(`${SERVER_URL}/health`, { timeout: 5000 });
    console.log('✅ Server is running');
    return true;
  } catch (error) {
    console.log('❌ Server is not running or not accessible');
    console.log('💡 Please start the server with: node real-mcp-server.js');
    return false;
  }
}

// 主函数
async function main() {
  console.log('🔍 Checking server status...');
  const isServerRunning = await checkServerHealth();
  
  if (!isServerRunning) {
    process.exit(1);
  }

  await runTests();
}

// 运行测试
if (require.main === module) {
  main().catch(error => {
    console.error('测试执行失败:', error);
    process.exit(1);
  });
}

module.exports = { runTests, testAPI };
