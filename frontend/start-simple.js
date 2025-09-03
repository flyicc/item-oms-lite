// Simple frontend starter script
const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting OMS Lite Frontend...');
console.log('📍 Working Directory:', process.cwd());
console.log('📡 Frontend URL: http://localhost:4000');
console.log('🔗 Backend Proxy: http://localhost:3000');
console.log('=' * 50);

// Start vite development server
const vite = spawn('npx', ['vite', '--host', '--port', '4000'], {
  stdio: 'inherit',
  shell: true,
  cwd: process.cwd()
});

vite.on('error', (error) => {
  console.error('❌ Failed to start frontend:', error);
});

vite.on('close', (code) => {
  console.log(`👋 Frontend process exited with code ${code}`);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n🛑 Stopping frontend...');
  vite.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Stopping frontend...');
  vite.kill('SIGTERM');
  process.exit(0);
});
