const axios = require('axios');

const SERVER_URL = 'http://localhost:3000';

// 测试数据
const testData = {
  rates: {
    shipFrom: {
      address1: "1234 Sunset Blvd",
      city: "Los Angeles",
      state: "CA",
      zipCode: "90028",
      country: "US",
      company: "LA Shipping Center",
      name: "Test Sender",
      phone: "323-555-0123"
    },
    shipTo: {
      address1: "5678 Main Street",
      city: "Houston",
      state: "TX",
      zipCode: "77002",
      country: "US",
      company: "TX Delivery Center",
      name: "Test Recipient",
      phone: "713-555-0456"
    },
    packages: [{
      width: 12,
      height: 8,
      length: 16,
      weight: 5,
      description: "Test Package",
      value: 100
    }],
    carriers: ["UPS", "FedEx", "USPS"]
  }
};

async function testRatesAPI() {
  try {
    console.log('🧪 Testing Fixed Rate Quote API...');
    
    const response = await axios.post(`${SERVER_URL}/api/shipping/rates`, testData.rates, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });

    console.log('✅ Rate Quote API Test Success');
    console.log('📋 Status:', response.status);
    console.log('📤 Response:', JSON.stringify(response.data, null, 2));
    
    return response.data;
  } catch (error) {
    console.log('❌ Rate Quote API Test Failed');
    console.log('📋 Error:', error.response?.data || error.message);
    return null;
  }
}

async function testTrackingAPI() {
  try {
    console.log('\n🧪 Testing Fixed Tracking API...');
    
    const response = await axios.post(`${SERVER_URL}/api/shipping/track`, {
      trackingNumbers: ["1Z999AA1234567890"]
    }, {
      headers: { 'Content-Type': 'application/json' },
      timeout: 30000
    });

    console.log('✅ Tracking API Test Success');
    console.log('📋 Status:', response.status);
    console.log('📤 Response:', JSON.stringify(response.data, null, 2));
    
    return response.data;
  } catch (error) {
    console.log('❌ Tracking API Test Failed');
    console.log('📋 Error:', error.response?.data || error.message);
    return null;
  }
}

async function main() {
  console.log('🚀 Testing Fixed Small Parcel APIs');
  console.log('🎯 Target Server:', SERVER_URL);
  console.log('=' * 50);

  // 测试运费查询
  const ratesResult = await testRatesAPI();
  
  // 测试包裹追踪
  const trackingResult = await testTrackingAPI();

  console.log('\n📊 Test Summary:');
  console.log(`   - Rates API: ${ratesResult ? '✅ Working' : '❌ Failed'}`);
  console.log(`   - Tracking API: ${trackingResult ? '✅ Working' : '❌ Failed'}`);
  
  if (ratesResult && ratesResult.data && ratesResult.data.rates) {
    console.log(`   - Rate Options Found: ${ratesResult.data.rates.length}`);
  }
}

main().catch(console.error);
