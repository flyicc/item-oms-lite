console.log('🔍 Starting debug server...');
console.log('📋 Node.js version:', process.version);
console.log('📋 Platform:', process.platform);
console.log('📋 Current directory:', process.cwd());

// 检查依赖项
console.log('\n📦 Checking dependencies...');
try {
  const express = require('express');
  console.log('✅ Express loaded successfully');
} catch (e) {
  console.error('❌ Express failed to load:', e.message);
  process.exit(1);
}

try {
  const cors = require('cors');
  console.log('✅ CORS loaded successfully');
} catch (e) {
  console.error('❌ CORS failed to load:', e.message);
  process.exit(1);
}

try {
  const axios = require('axios');
  console.log('✅ Axios loaded successfully');
} catch (e) {
  console.error('❌ Axios failed to load:', e.message);
  process.exit(1);
}

console.log('\n🚀 All dependencies loaded. Starting simplified server...');

const express = require('express');
const cors = require('cors');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// 简单的健康检查
app.get('/health', (req, res) => {
  console.log('📋 Health check requested');
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    message: 'Debug server running'
  });
});

// 简单的测试端点
app.get('/test', (req, res) => {
  console.log('📋 Test endpoint requested');
  res.json({
    message: 'Test endpoint working',
    timestamp: new Date().toISOString()
  });
});

// 错误处理
app.use((error, req, res, next) => {
  console.error('❌ Server error:', error);
  res.status(500).json({
    status: 'error',
    message: 'Internal server error'
  });
});

// 启动服务器
console.log('🔄 Attempting to start server on port', PORT);

const server = app.listen(PORT, () => {
  console.log('✅ Debug server started successfully!');
  console.log(`📡 Server running on http://localhost:${PORT}`);
  console.log('🔗 Test endpoints:');
  console.log(`   - Health: http://localhost:${PORT}/health`);
  console.log(`   - Test: http://localhost:${PORT}/test`);
});

server.on('error', (error) => {
  console.error('❌ Server failed to start:', error);
  if (error.code === 'EADDRINUSE') {
    console.error(`💡 Port ${PORT} is already in use. Try a different port.`);
  }
  process.exit(1);
});

// 优雅关闭
process.on('SIGINT', () => {
  console.log('\n🔄 Shutting down debug server...');
  server.close(() => {
    console.log('✅ Debug server shut down gracefully');
    process.exit(0);
  });
});

console.log('📋 Debug server setup complete. Waiting for connections...');
