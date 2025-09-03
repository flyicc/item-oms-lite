#!/usr/bin/env node

const { spawn } = require('child_process');
const axios = require('axios');

console.log('🚀 OMS Backend Launcher');
console.log('=' * 30);

async function checkPort(port) {
  try {
    await axios.get(`http://localhost:${port}/health`, { timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}

async function startServer() {
  console.log('🔍 Checking if server is already running...');
  
  const isRunning = await checkPort(3000);
  if (isRunning) {
    console.log('⚠️ Server already running on port 3000');
    console.log('💡 Visit: http://localhost:3000/health');
    return;
  }

  console.log('🔄 Starting OMS backend server...');
  
  const serverProcess = spawn('node', ['real-mcp-server.js'], {
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: true
  });

  let startupComplete = false;
  let startupTimeout;

  // 监听服务器输出
  serverProcess.stdout.on('data', (data) => {
    const output = data.toString();
    console.log(output.trim());
    
    // 检查是否启动完成
    if (output.includes('Real-time MCP Server running')) {
      startupComplete = true;
      if (startupTimeout) clearTimeout(startupTimeout);
      console.log('\n✅ Server started successfully!');
      console.log('🔗 Available endpoints:');
      console.log('   - Health: http://localhost:3000/health');
      console.log('   - Orders: http://localhost:3000/api/orders');
      console.log('   - Products: http://localhost:3000/api/products');
    }
  });

  serverProcess.stderr.on('data', (data) => {
    console.error('❌ Error:', data.toString().trim());
  });

  serverProcess.on('exit', (code) => {
    if (code !== 0) {
      console.error(`❌ Server exited with code ${code}`);
    } else {
      console.log('✅ Server shut down gracefully');
    }
  });

  // 启动超时检查
  startupTimeout = setTimeout(() => {
    if (!startupComplete) {
      console.log('⚠️ Server startup taking longer than expected...');
      console.log('💡 This might be normal for first startup');
      console.log('🔄 Please wait for startup completion message');
    }
  }, 10000);

  // 优雅关闭处理
  process.on('SIGINT', () => {
    console.log('\n🔄 Shutting down server...');
    serverProcess.kill('SIGINT');
    process.exit(0);
  });
}

startServer().catch(error => {
  console.error('❌ Failed to start server:', error.message);
  process.exit(1);
});
