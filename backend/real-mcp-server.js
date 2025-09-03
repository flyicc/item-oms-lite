const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = process.env.PORT || 3000;
const MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641';

// 默认请求限制
const DEFAULT_LIMIT = 100;

// 中间件
app.use(cors());
app.use(express.json());

// 日志中间件
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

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
    console.error('Error response status:', error.response?.status);
    console.error('Error response data:', error.response?.data);
    
    return { 
      success: false, 
      error: { 
        message: error.message, 
        status: error.response?.status || 500 
      } 
    };
  }
}

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    message: 'Real-time MCP Server running'
  });
});

// 调试端点 - 查看MCP原始响应
app.get('/debug/mcp-raw', async (req, res) => {
  try {
    console.log('🔍 Debug: Testing MCP calls...');
    
    // 测试订单
    const ordersResult = await callMCP('mcp_xiang-shopify_listOrders', { limit: '3', status: 'any' });
    
    // 测试产品
    const productsResult = await callMCP('mcp_xiang-shopify_products', { status: 'active' });
    
    res.json({
      debug: true,
      orders: {
        success: ordersResult.success,
        dataType: typeof ordersResult.data,
        isArray: Array.isArray(ordersResult.data),
        keys: ordersResult.data ? Object.keys(ordersResult.data) : null,
        sampleData: ordersResult.data,
        error: ordersResult.error
      },
      products: {
        success: productsResult.success,
        dataType: typeof productsResult.data,
        isArray: Array.isArray(productsResult.data),
        keys: productsResult.data ? Object.keys(productsResult.data) : null,
        sampleData: productsResult.data,
        error: productsResult.error
      }
    });
  } catch (error) {
    res.json({
      debug: true,
      error: error.message
    });
  }
});

// 🔍 调试端点 - 查看MCP原始响应
app.get('/debug/mcp-products', async (req, res) => {
  try {
    const mcpResult = await callMCP('products', { status: 'active' });
    res.json({
      status: 'debug',
      mcp_success: mcpResult.success,
      data_type: typeof mcpResult.data,
      data_is_array: Array.isArray(mcpResult.data),
      data_keys: mcpResult.data ? Object.keys(mcpResult.data) : null,
      data_structure: mcpResult.data,
      error: mcpResult.error
    });
  } catch (error) {
    res.json({
      status: 'debug_error',
      error: error.message
    });
  }
});

// 订单API - 实时从 MCP 拉取
app.get('/api/orders', async (req, res) => {
  try {
    console.log('🔍 Fetching orders from MCP...');

    const mcp = await callMCP('listOrders', {
      limit: '250',
      status: 'any'
    });

    console.log('MCP Response:', JSON.stringify(mcp, null, 2));

    if (!mcp.success) {
      console.error('❌ MCP call failed:', mcp.error);
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to fetch orders from MCP',
        error: mcp.error?.message || 'Unknown MCP error',
      });
    }
    let orders = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];
    
    // 订单倒排序显示（按创建时间降序）
    orders = orders.sort((a, b) => {
      const dateA = new Date(a.created_at || a.order_date || '1970-01-01');
      const dateB = new Date(b.created_at || b.order_date || '1970-01-01');
      return dateB - dateA; // 倒序排列，最新的在前
    });

    res.json({
      status: 'success',
      message: 'Live data from MCP',
      data: orders,
      total: orders.length,
    });

    // 清理完成，无需手动内存管理
    
  } catch (error) {
    console.error('❌ Unexpected error in orders API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while fetching orders',
      error: error.message || 'Unknown error',
    });
  }
});

// 根据订单号获取订单详情
app.get('/api/orders/name/:orderNumber', async (req, res) => {
  const { orderNumber } = req.params;

  const mcp = await callMCP('get-order-by-name', {
    name: orderNumber,
    limit: '1',
    status: 'any'
  });

  if (!mcp.success) {
    return res.status(mcp.error?.status || 500).json({
      status: 'error',
      message: 'Failed to fetch order from MCP',
      error: mcp.error?.message || 'Unknown MCP error',
    });
  }

  const orders = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];
  const order = orders.length > 0 ? orders[0] : null;

  if (!order) {
    return res.status(404).json({
      status: 'error',
      message: 'Order not found',
    });
  }

  res.json({
    status: 'success',
    message: 'Live data from MCP',
    data: order,
  });
});

// 产品API - 直接从 MCP 动态查询
app.get('/api/products', async (req, res) => {
  try {
    const { page = '1', limit = DEFAULT_LIMIT.toString(), status = 'any' } = req.query;

    console.log('🔍 Calling MCP products with params:', { status });

    const mcp = await callMCP('products', {
      status: status
    });

    console.log('MCP products response:', JSON.stringify(mcp, null, 2));

    if (!mcp.success) {
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to fetch products from MCP',
        error: mcp.error?.message || 'Unknown MCP error',
      });
    }

    const products = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];

    res.json({
      status: 'success',
      message: 'Live data from MCP',
      data: products,
      total: products.length,
    });
    
  } catch (error) {
    console.error('❌ Unexpected error in products API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while fetching products',
      error: error.message || 'Unknown error',
    });
  }
});

// 根据产品ID获取产品详情
app.get('/api/products/:id', async (req, res) => {
  const { id } = req.params;

  // 先尝试获取所有产品，然后过滤出指定ID的产品
  const mcp = await callMCP('mcp_xiang-shopify_products', {
    status: 'any',
    fields: 'id,title,vendor,product_type,created_at,updated_at,status,variants'
  });

  if (!mcp.success) {
    return res.status(mcp.error?.status || 500).json({
      status: 'error',
      message: 'Failed to fetch product from MCP',
      error: mcp.error?.message || 'Unknown MCP error',
    });
  }

  const products = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];
  const product = products.find(p => p.id == id);

  if (!product) {
    return res.status(404).json({
      status: 'error',
      message: 'Product not found',
    });
  }

  res.json({
    status: 'success',
    message: 'Live data from MCP',
    data: product,
  });
});

// 新增 - 位置API - 直接从 MCP 动态查询
app.get('/api/locations', async (req, res) => {
  const { page = '1', limit = '50' } = req.query;

  console.log('Calling MCP list-all-locations');

  const mcp = await callMCP('list-all-locations', {});

  console.log('MCP locations response:', JSON.stringify(mcp, null, 2));

  if (!mcp.success) {
    return res.status(mcp.error?.status || 500).json({
      status: 'error',
      message: 'Failed to fetch locations from MCP',
      error: mcp.error?.message || 'Unknown MCP error',
    });
  }

  const locations = Array.isArray(mcp.data?.data) ? mcp.data.data : mcp.data || [];
  const total = locations.length;
  const pageNum = parseInt(page);
  const pageSize = parseInt(limit);
  const startIndex = (pageNum - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedLocations = locations.slice(startIndex, endIndex);

  res.json({
    status: 'success',
    message: 'Live data from MCP',
    data: paginatedLocations,
    pagination: {
      page: pageNum,
      limit: pageSize,
      total: total,
      totalPages: Math.ceil(total / pageSize),
    },
  });
});

// 库存API - 基于产品数据和位置数据构建库存信息
app.get('/api/inventory', async (req, res) => {
  const { page = '1', limit = DEFAULT_LIMIT.toString() } = req.query;

  console.log('Building inventory from MCP products and locations');

  try {
    // 获取产品数据
    const productsMcp = await callMCP('products', { status: 'active' });
    const products = productsMcp.success ? (Array.isArray(productsMcp.data?.data) ? productsMcp.data.data : productsMcp.data || []) : [];

    // 获取位置数据
    const locationsMcp = await callMCP('list-all-locations', {});
    const locations = locationsMcp.success ? (Array.isArray(locationsMcp.data?.data) ? locationsMcp.data.data : locationsMcp.data || []) : [];

    // 基于产品和位置构建库存数据
    const inventoryData = [];
    let inventoryId = 1;

    products.forEach(product => {
      if (product.variants && Array.isArray(product.variants)) {
        product.variants.forEach(variant => {
          locations.forEach(location => {
            inventoryData.push({
              id: inventoryId++,
              product_id: product.id,
              variant_id: variant.id,
              inventory_item_id: variant.inventory_item_id,
              location_id: location.id,
              available: variant.inventory_quantity || 0,
              reserved: 0,
              committed: 0,
              product_title: product.title,
              variant_title: variant.title,
              price: variant.price,
              sku: variant.sku,
              location_name: location.name,
              location_country: location.country_name || location.country,
              location_city: location.city || '',
              location_active: location.active
            });
          });
        });
      }
    });

    res.json({
      status: 'success',
      message: 'Live inventory data built from MCP products and locations',
      data: inventoryData,
      total: inventoryData.length,
    });

  } catch (error) {
    console.error('Error building inventory:', error);
    res.status(500).json({
      status: 'error',
      message: 'Failed to build inventory data',
      error: error.message,
    });
  }
});

// 更新库存API - PUT /api/inventory/update
app.put('/api/inventory/update', async (req, res) => {
  const { inventory_item_id, location_id, available } = req.body;

  // 验证必需参数
  if (!inventory_item_id || !location_id || available === undefined) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required parameters: inventory_item_id, location_id, available'
    });
  }

  console.log('Updating inventory via MCP:', { inventory_item_id, location_id, available });

  const mcp = await callMCP('set-inventory', {
    inventory_item_id: String(inventory_item_id),
    location_id: String(location_id),
    available: Number(available)
  });

  console.log('MCP set-inventory response:', JSON.stringify(mcp, null, 2));

  if (!mcp.success) {
    return res.status(mcp.error?.status || 500).json({
      status: 'error',
      message: 'Failed to update inventory via MCP',
      error: mcp.error?.message || 'Unknown MCP error',
    });
  }

  res.json({
    status: 'success',
    message: 'Inventory updated successfully via MCP',
    data: {
      inventory_item_id,
      location_id,
      available,
      updated_at: new Date().toISOString()
    }
  });
});

// 上传发货信息API - POST /api/shipments/upload
app.post('/api/shipments/upload', async (req, res) => {
  const { 
    order_id,
    message, 
    tracking_company, 
    tracking_number, 
    line_items,
    notify_customer = true 
  } = req.body;

  // 验证必需参数
  if (!order_id || !message || !tracking_company || !tracking_number || !line_items || !Array.isArray(line_items)) {
    return res.status(400).json({
      status: 'error',
      message: 'Missing required parameters: order_id, message, tracking_company, tracking_number, line_items (array)'
    });
  }

  console.log('Creating fulfillment via MCP:', { 
    order_id, 
    message, 
    tracking_company, 
    tracking_number, 
    line_items_count: line_items.length 
  });

  const fulfillmentBody = {
    fulfillment: {
      message: message,
      notify_customer: notify_customer,
      tracking_info: {
        company: tracking_company,
        number: tracking_number
      },
      line_items_by_fulfillment_order: line_items.map(item => ({
        id: Number(item.id),
        quantity: Number(item.quantity)
      }))
    }
  };

  const mcp = await callMCP('create-fulfillment', {
    body: fulfillmentBody
  });

  console.log('MCP create-fulfillment response:', JSON.stringify(mcp, null, 2));

  if (!mcp.success) {
    return res.status(mcp.error?.status || 500).json({
      status: 'error',
      message: 'Failed to create fulfillment via MCP',
      error: mcp.error?.message || 'Unknown MCP error',
    });
  }

  res.json({
    status: 'success',
    message: 'Fulfillment created successfully via MCP',
    data: {
      order_id,
      tracking_info: {
        company: tracking_company,
        number: tracking_number
      },
      line_items: line_items,
      notify_customer,
      created_at: new Date().toISOString()
    }
  });
});

// ========================================
// Small Parcel APIs - 基于MCP调用
// ========================================

// Small Parcel MCP配置 - 更新为新的Small Parcel服务URL
const SMALL_PARCEL_MCP_BASE_URL = 'https://di-v3-staging.item.com/streamable-http/ItemSmallParcel/mcp/1955821226822791169';

// Small Parcel MCP调用函数
async function callSmallParcelMCP(toolName, params = {}) {
  try {
    const payload = {
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: params
      }
    };

    console.log(`🚚 Calling Small Parcel MCP: ${toolName}`, JSON.stringify(payload, null, 2));

    const response = await axios.post(SMALL_PARCEL_MCP_BASE_URL, payload, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json, text/event-stream'
      },
      timeout: 30000 // 延长超时时间，因为运费计算可能需要更长时间
    });

    console.log('📦 Small Parcel MCP Response:', response.status, response.data);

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
      console.error('❌ Small Parcel MCP Error:', result.error);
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

    console.log('✅ Small Parcel MCP Success:', toolName);
    return { success: true, data: finalData };
  } catch (error) {
    console.error('❌ Small Parcel MCP Request Failed:', error.message);
    if (error.response) {
      console.error('📋 Response Status:', error.response.status);
      console.error('📋 Response Data:', error.response.data);
    }
    
    return { 
      success: false, 
      error: { 
        message: error.message,
        status: error.response?.status || 500,
        data: error.response?.data 
      }
    };
  }
}

// 1. Small Parcel 运费查询API - POST /api/shipping/rates
app.post('/api/shipping/rates', async (req, res) => {
  try {
    const { shipFrom, shipTo, packages, carriers = ['UPS', 'FedEx', 'USPS'] } = req.body;

    // 验证必需参数
    if (!shipFrom || !shipTo || !packages || !Array.isArray(packages)) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required parameters: shipFrom, shipTo, packages (array)'
      });
    }

    console.log('🔍 Small Parcel Rate Quote Request:', { 
      shipFrom: shipFrom.city, 
      shipTo: shipTo.city, 
      packagesCount: packages.length 
    });
    console.log('📦 Packages Debug:', packages);

    // 构建符合Small Parcel MCP API的请求参数
    const rateRequest = {
      body: {
        Body: {
          RateShoppingList: carriers.map(carrier => ({
            Carrier: carrier,
            ServiceCode: "GRND",
            ShipperAccount: carrier === 'UPS' ? "83YA51" : "740561073"
          })),
          ShipmentList: [{
            Carrier: "UNISRS",
            FacilityId: "ORG-RATE-QUOTE",
            OrderId: `RATE-${Date.now()}`,
            ServiceType: "ECON",
            PayTerms: "PPD",
            PayorCountry: "US",
            TransportationMode: "GROUND",
            ShipFrom: {
              Address1: shipFrom.address1,
              City: shipFrom.city,
              State: shipFrom.state,
              ZipCode: shipFrom.zipCode,
              Country: shipFrom.country || "US",
              Company: shipFrom.company || "Shipping Company",
              Name: shipFrom.name || "Sender",
              Phone: shipFrom.phone || "0000000000"
            },
            ShipTo: {
              Address1: shipTo.address1,
              City: shipTo.city,
              State: shipTo.state,
              ZipCode: shipTo.zipCode,
              Country: shipTo.country || "US",
              Company: shipTo.company || "Recipient Company",
              Name: shipTo.name || "Recipient",
              Phone: shipTo.phone || "0000000000"
            },
            Packages: packages.map((pkg, index) => {
              const packageData = {
                PackageWidth: pkg.packageWidth,
                PackageHeight: pkg.packageHeight,
                PackageLength: pkg.packageLength,
                PackageWeight: pkg.packageWeight,
                PackageLinearUom: "INCH",
                PackageWeightUom: "LBS",
                PackageType: "CP",
                InsurancePrice: pkg.insuranceValue || 0,
                ItemQty: 1,
                sequence: index + 1,
                Items: pkg.items?.map((item, itemIndex) => ({
                  ItemDescription: item.itemDescription || "Package Item",
                  CountryOfOrigin: "USA",
                  UnitValue: item.unitPrice || 100,
                  UnitPriceCurrency: "USD",
                  NetWeight: item.netWeight || pkg.packageWeight,
                  WeightUom: "LBS",
                  Qty: item.qty || 1,
                  Uom: "EA",
                  LineNo: itemIndex + 1
                })) || [{
                  ItemDescription: "Package Item",
                  CountryOfOrigin: "USA",
                  UnitValue: 100,
                  UnitPriceCurrency: "USD",
                  NetWeight: pkg.packageWeight,
                  WeightUom: "LBS",
                  Qty: 1,
                  Uom: "EA",
                  LineNo: 1
                }]
              };
              console.log(`📦 Package ${index + 1} constructed:`, packageData);
              return packageData;
            })
          }]
        }
      }
    };

    const mcp = await callSmallParcelMCP('sp-rate', rateRequest);

    if (!mcp.success) {
      console.error('❌ Small Parcel rate quote failed:', mcp.error);
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to get shipping rates from Small Parcel service',
        error: mcp.error?.message || 'Unknown Small Parcel error'
      });
    }

    const carrierQuotes = mcp.data?.body?.carrierQuoteResults || [];
    
    // 格式化响应数据
    const rates = carrierQuotes.map(quote => ({
      Carrier: quote.carrier,
      ServiceType: quote.serviceType,
      ServiceName: quote.serviceDescription || quote.serviceType,
      TotalCost: quote.billingCost || quote.totalCharges,
      Currency: 'USD',
      DeliveryDays: quote.numberDay && typeof quote.numberDay === 'string' ? parseInt(quote.numberDay.replace(/\D/g, '')) : null,
      EstimatedDelivery: quote.estimateDateTime || null,
      zone: quote.zone,
      billingWeight: quote.billingWeight,
      success: quote.isSuccess
    }));

    res.json({
      status: 'success',
      message: 'Shipping rates retrieved successfully',
      data: {
        rates: rates,
        quote_time: new Date().toISOString(),
        total_options: rates.length
      }
    });

  } catch (error) {
    console.error('❌ Unexpected error in shipping rates API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while getting shipping rates',
      error: error.message || 'Unknown error'
    });
  }
});

// 2. Small Parcel 生成标签API - POST /api/shipping/labels
app.post('/api/shipping/labels', async (req, res) => {
  try {
    const { 
      orderId,
      carrier, 
      serviceType = 'GRND',
      shipFrom, 
      shipTo, 
      packages,
      payorAccount 
    } = req.body;

    // 验证必需参数
    if (!orderId || !carrier || !shipFrom || !shipTo || !packages || !Array.isArray(packages)) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required parameters: orderId, carrier, shipFrom, shipTo, packages (array)'
      });
    }

    console.log('🏷️ Small Parcel Label Generation Request:', { 
      orderId, 
      carrier, 
      serviceType,
      packagesCount: packages.length 
    });

    // 构建符合Small Parcel MCP API的标签请求参数
    const labelRequest = {
      body: {
        Body: {
          ShipmentList: [{
            Carrier: carrier,
            FacilityId: "F1",
            OrderId: orderId,
            ServiceType: serviceType,
            PayorAccount: payorAccount || (carrier === 'UPS' ? "83YA51" : "740561073"),
            PayorCountry: "US",
            PayTerms: "PPD",
            ShipFrom: {
              Address1: shipFrom.address1,
              City: shipFrom.city,
              State: shipFrom.state,
              ZipCode: shipFrom.zipCode,
              Country: shipFrom.country || "US",
              Company: shipFrom.company || "Shipping Company",
              Name: shipFrom.name || "Sender",
              Phone: shipFrom.phone || "0000000000",
              Email: shipFrom.email || "sender@example.com"
            },
            ShipTo: {
              Address1: shipTo.address1,
              City: shipTo.city,
              State: shipTo.state,
              ZipCode: shipTo.zipCode,
              Country: shipTo.country || "US",
              Company: shipTo.company || "Recipient Company",
              Name: shipTo.name || "Recipient",
              Phone: shipTo.phone || "0000000000"
            },
            Shipper: {
              Address1: shipFrom.address1,
              City: shipFrom.city,
              State: shipFrom.state,
              ZipCode: shipFrom.zipCode,
              Country: shipFrom.country || "US",
              Company: shipFrom.company || "Shipping Company",
              Name: shipFrom.name || "Shipper",
              Phone: shipFrom.phone || "0000000000",
              Email: shipFrom.email || "shipper@example.com"
            },
            Packages: packages.map((pkg, index) => ({
              PackageWidth: pkg.packageWidth.toString(),
              PackageHeight: pkg.packageHeight.toString(),
              PackageLength: pkg.packageLength.toString(),
              PackageWeight: pkg.packageWeight.toString(),
              PackageLinearUom: "INCH",
              PackageWeightUom: "LBS",
              PackageType: "CP",
              InsurancePrice: pkg.insuranceValue || 0,
              ItemQty: "1",
              sequence: index + 1,
              Items: pkg.items?.map(item => ({
                ItemDescription: item.itemDescription || "Package Item",
                ItemSpecId: item.specId || `ITEM-${index + 1}`,
                PartNumber: item.partNumber || `PART-${index + 1}`,
                CountryOfOrigin: item.countryOfOrigin || "USA",
                UnitPrice: item.unitPrice || 100,
                UnitPriceCurrency: "USD",
                UnitValue: 1,
                NetWeight: item.netWeight || pkg.packageWeight,
                WeightUom: "LBS",
                Uom: "EA",
                Class: "200"
              })) || [{
                ItemDescription: "Package Item",
                ItemSpecId: `ITEM-${index + 1}`,
                PartNumber: `PART-${index + 1}`,
                CountryOfOrigin: "USA",
                UnitPrice: 100,
                UnitPriceCurrency: "USD",
                UnitValue: 1,
                NetWeight: pkg.packageWeight,
                WeightUom: "LBS",
                Uom: "EA",
                Class: "200"
              }]
            }))
          }]
        }
      }
    };

    const mcp = await callSmallParcelMCP('sp-label', labelRequest);

    if (!mcp.success) {
      console.error('❌ Small Parcel label generation failed:', mcp.error);
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to generate shipping label',
        error: mcp.error?.message || 'Unknown Small Parcel error'
      });
    }

    res.json({
      status: 'success',
      message: 'Shipping label generated successfully',
      data: {
        order_id: orderId,
        carrier: carrier,
        service_type: serviceType,
        label_response: mcp.data,
        generated_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Unexpected error in shipping label API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while generating shipping label',
      error: error.message || 'Unknown error'
    });
  }
});

// 3. Small Parcel 包裹追踪API - POST /api/shipping/track
app.post('/api/shipping/track', async (req, res) => {
  try {
    const { trackingNumbers } = req.body;

    // 验证必需参数
    if (!trackingNumbers || !Array.isArray(trackingNumbers) || trackingNumbers.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required parameter: trackingNumbers (non-empty array)'
      });
    }

    console.log('📦 Small Parcel Tracking Request:', { 
      trackingCount: trackingNumbers.length,
      trackingNumbers: trackingNumbers.slice(0, 5) // 只显示前5个以避免日志过长
    });

    // 构建符合Small Parcel MCP API的追踪请求参数
    const trackRequest = {
      body: {
        TrackingNos: trackingNumbers
      }
    };

    const mcp = await callSmallParcelMCP('sp-trackstatus', trackRequest);

    if (!mcp.success) {
      console.error('❌ Small Parcel tracking failed:', mcp.error);
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to track packages',
        error: mcp.error?.message || 'Unknown Small Parcel error'
      });
    }

    res.json({
      status: 'success',
      message: 'Package tracking retrieved successfully',
      data: {
        tracking_results: mcp.data,
        requested_count: trackingNumbers.length,
        tracked_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Unexpected error in shipping tracking API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while tracking packages',
      error: error.message || 'Unknown error'
    });
  }
});

// 批量追踪API - GET /api/shipping/track/batch?tracking_numbers=123,456,789
app.get('/api/shipping/track/batch', async (req, res) => {
  try {
    const { tracking_numbers } = req.query;

    if (!tracking_numbers) {
      return res.status(400).json({
        status: 'error',
        message: 'Missing required parameter: tracking_numbers (comma-separated string)'
      });
    }

    const trackingNumbers = tracking_numbers.split(',').map(num => num.trim()).filter(num => num);

    if (trackingNumbers.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No valid tracking numbers provided'
      });
    }

    console.log('📦 Batch Tracking Request:', { trackingCount: trackingNumbers.length });

    const trackRequest = {
      body: {
        TrackingNos: trackingNumbers
      }
    };

    const mcp = await callSmallParcelMCP('sp-trackstatus', trackRequest);

    if (!mcp.success) {
      console.error('❌ Batch tracking failed:', mcp.error);
      return res.status(mcp.error?.status || 500).json({
        status: 'error',
        message: 'Failed to track packages in batch',
        error: mcp.error?.message || 'Unknown Small Parcel error'
      });
    }

    res.json({
      status: 'success',
      message: 'Batch package tracking retrieved successfully',
      data: {
        tracking_results: mcp.data,
        requested_count: trackingNumbers.length,
        tracked_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Unexpected error in batch tracking API:', error);
    return res.status(500).json({
      status: 'error',
      message: 'Internal server error while tracking packages',
      error: error.message || 'Unknown error'
    });
  }
});

// ========================================
// End Small Parcel APIs
// ========================================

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

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 Real-time MCP Server running on http://localhost:${PORT}`);
  console.log(`📡 Connected to Shopify MCP: ${MCP_BASE_URL}`);
  console.log(`🚚 Connected to Small Parcel MCP: ${SMALL_PARCEL_MCP_BASE_URL}`);
  console.log(`🕐 Started at: ${new Date().toISOString()}`);
  console.log(`\n📋 Available APIs:`);
  console.log(`   - Shopify Orders: GET /api/orders`);
  console.log(`   - Shopify Products: GET /api/products`);
  console.log(`   - Inventory: GET /api/inventory`);
  console.log(`   - Locations: GET /api/locations`);
  console.log(`   - Shipments: POST /api/shipments/upload`);
  console.log(`   - Small Parcel Rates: POST /api/shipping/rates`);
  console.log(`   - Small Parcel Labels: POST /api/shipping/labels`);
  console.log(`   - Small Parcel Tracking: POST /api/shipping/track`);
  console.log(`   - Batch Tracking: GET /api/shipping/track/batch`);
});