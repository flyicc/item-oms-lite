# OMS Lite 开发环境设置脚本
# PowerShell脚本用于设置本地开发环境

Write-Host "🚀 OMS Lite 开发环境设置" -ForegroundColor Green
Write-Host "=================================" -ForegroundColor Green

# 检查Node.js
Write-Host "📦 检查Node.js..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js已安装: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js未安装，请先安装Node.js 18+: https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# 检查npm
Write-Host "📦 检查npm..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "✅ npm已安装: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm未安装" -ForegroundColor Red
    exit 1
}

# 检查Docker
Write-Host "🐳 检查Docker..." -ForegroundColor Yellow
try {
    docker --version | Out-Null
    Write-Host "✅ Docker已安装" -ForegroundColor Green
    $dockerAvailable = $true
} catch {
    Write-Host "⚠️  Docker未安装，将使用本地PostgreSQL和Redis" -ForegroundColor Yellow
    Write-Host "   如需使用Docker，请安装Docker Desktop: https://www.docker.com/products/docker-desktop/" -ForegroundColor Yellow
    $dockerAvailable = $false
}

# 安装后端依赖
Write-Host "📦 安装后端依赖..." -ForegroundColor Yellow
Set-Location "backend"
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ 后端依赖安装失败" -ForegroundColor Red
    exit 1
}
Write-Host "✅ 后端依赖安装完成" -ForegroundColor Green

# 创建logs目录
if (!(Test-Path "logs")) {
    New-Item -ItemType Directory -Path "logs"
    Write-Host "✅ 创建logs目录" -ForegroundColor Green
}

Set-Location ".."

# 环境变量检查
Write-Host "🔧 检查环境配置..." -ForegroundColor Yellow
if (!(Test-Path ".env")) {
    Copy-Item "env.example" ".env"
    Write-Host "✅ 创建.env文件" -ForegroundColor Green
    Write-Host "⚠️  请编辑.env文件配置您的MCP和数据库设置" -ForegroundColor Yellow
} else {
    Write-Host "✅ .env文件已存在" -ForegroundColor Green
}

if ($dockerAvailable) {
    Write-Host ""
    Write-Host "🐳 Docker可用 - 启动数据库服务..." -ForegroundColor Green
    Write-Host "执行: docker compose -f docker-compose.dev.yml up -d" -ForegroundColor Cyan
    docker compose -f docker-compose.dev.yml up -d
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ 数据库服务已启动" -ForegroundColor Green
        Write-Host "   PostgreSQL: localhost:5432" -ForegroundColor Cyan
        Write-Host "   Redis: localhost:6379" -ForegroundColor Cyan
    } else {
        Write-Host "❌ 数据库服务启动失败" -ForegroundColor Red
    }
} else {
    Write-Host ""
    Write-Host "📝 手动数据库设置说明:" -ForegroundColor Yellow
    Write-Host "1. 安装PostgreSQL 15+: https://www.postgresql.org/download/" -ForegroundColor Cyan
    Write-Host "2. 创建数据库: oms_lite" -ForegroundColor Cyan
    Write-Host "3. 安装Redis: https://redis.io/download" -ForegroundColor Cyan
    Write-Host "4. 更新.env文件中的数据库连接字符串" -ForegroundColor Cyan
}

Write-Host ""
Write-Host "🎯 下一步操作:" -ForegroundColor Green
Write-Host "1. 编辑.env文件，配置您的MCP认证令牌" -ForegroundColor Cyan
Write-Host "2. 启动后端开发服务器:" -ForegroundColor Cyan
Write-Host "   cd backend && npm run dev" -ForegroundColor White
Write-Host "3. 访问API文档: http://localhost:3000/api" -ForegroundColor Cyan
Write-Host "4. 健康检查: http://localhost:3000/health" -ForegroundColor Cyan

Write-Host ""
Write-Host "✨ 设置完成！" -ForegroundColor Green