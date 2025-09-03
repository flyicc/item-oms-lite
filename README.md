# OMS Lite - 基于MCP协议的Shopify订单管理系统

## 📋 项目简介

OMS Lite是一个基于MCP (Model Context Protocol) 协议构建的专业Shopify订单管理系统。通过标准化的API接口，提供完整的电商业务管理解决方案，支持订单、产品、发货、库存和配置的全生命周期管理。

## 🎯 基于MCP OpenAPI Schema的功能架构

系统基于16个标准化的MCP API端点构建，涵盖5大业务领域：

### 🛒 订单管理 (Orders)
- **listOrders**: 订单列表查询与筛选
- **get-order-by-name**: 按订单号精确查询
- **list-cancelled-orders**: 取消订单管理
- **update-order-note-attributes**: 订单备注管理
- **get-note-attributes-by-order-id**: 订单属性查询

### 📦 产品管理 (Products)
- **products**: 产品目录管理
- 支持产品状态控制 (active/archived/draft)
- 产品变体 (variants) 管理

### 🚚 发货管理 (Fulfillments)
- **create-fulfillment**: 创建发货单
- **list-fulfillment-orders-by-id**: 发货订单查询
- **list-fulfillments-by-order-id**: 发货状态跟踪
- **cancel-fulfillment**: 发货取消处理
- **list-all-fulfillment-services**: 发货服务管理

### 📊 库存管理 (Inventory)
- **set-inventory**: 库存数量设置
- 多仓库位置支持
- 实时库存同步

### ⚙️ 配置管理 (Configuration)
- **list-all-locations**: 仓库位置管理
- **list-all-countries**: 国家地区配置
- **shop-configuration**: 店铺基础配置
- **currencies**: 多币种支持

## ✨ 核心特性

- 🔗 **MCP协议集成**: 基于标准化MCP协议，确保API一致性和可扩展性
- 📊 **完整数据模型**: 支持ShopifyOrder、LineItem、Product、Location等完整schema
- 🔄 **实时同步**: 与Shopify平台实时数据同步
- 🛡️ **类型安全**: 基于OpenAPI 3.0 schema提供完整的TypeScript类型支持
- 📈 **状态管理**: 完整的订单状态流转 (pending→paid→fulfilled)
- 🌐 **多币种**: 支持多种货币和汇率管理
- 📍 **多仓库**: 支持多个发货地点和库存管理

## 🏗️ 技术架构

### 前端技术栈
- **React 18+**: 现代化UI框架
- **TypeScript 5+**: 类型安全
- **Ant Design 5+**: 企业级UI组件库
- **Redux Toolkit**: 状态管理
- **React Router 6+**: 路由管理
- **Axios**: HTTP客户端

### 后端技术栈
- **Node.js 18+**: 运行时环境
- **Express.js 5+**: Web框架
- **TypeScript 5+**: 类型安全
- **MCP协议**: 标准化的Model Context Protocol集成
- **OpenAPI 3.0**: API文档和类型生成
- **PostgreSQL 15+**: 主数据库
- **Redis 7+**: 缓存数据库
- **Axios**: MCP API客户端
- **Zod**: 数据验证和OpenAPI schema转换

### 部署技术栈
- **Docker 24+**: 容器化
- **Docker Compose**: 编排工具
- **Nginx**: 反向代理
- **PM2**: 进程管理

## 🚀 快速开始

### 环境要求
- Node.js 18+
- Docker 24+
- Docker Compose

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd oms-lite
```

2. **安装依赖**
```bash
npm install
```

3. **环境配置**
```bash
# 复制环境配置文件
cp .env.example .env

# 编辑环境配置
# 配置数据库、Redis、Shopify API等信息
```

4. **启动开发环境**
```bash
# 启动所有服务
npm run dev

# 或分别启动
npm run dev:backend  # 后端服务 (端口: 3000)
npm run dev:frontend # 前端服务 (端口: 3001)
```

5. **Docker部署**
```bash
# 构建镜像
npm run docker:build

# 启动服务
npm run docker:up

# 查看日志
npm run docker:logs
```

## 📁 项目结构

```
oms-lite/
├── backend/                 # 后端项目
│   ├── src/
│   │   ├── controllers/     # 控制器
│   │   ├── services/        # 业务服务
│   │   ├── models/          # 数据模型
│   │   ├── middleware/      # 中间件
│   │   ├── routes/          # 路由
│   │   ├── utils/           # 工具函数
│   │   └── app.ts           # 应用入口
│   ├── package.json
│   └── tsconfig.json
├── frontend/                # 前端项目
│   ├── src/
│   │   ├── components/      # 组件
│   │   ├── pages/           # 页面
│   │   ├── services/        # API服务
│   │   ├── store/           # 状态管理
│   │   ├── utils/           # 工具函数
│   │   └── App.tsx          # 应用入口
│   ├── package.json
│   └── tsconfig.json
├── docker-compose.yml       # Docker编排
├── nginx/                   # Nginx配置
└── scripts/                 # 部署脚本
```

## 🔧 配置说明

### 环境变量配置

```bash
# 数据库配置
DATABASE_URL=postgresql://user:password@localhost:5432/oms_lite
REDIS_URL=redis://localhost:6379

# JWT配置
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=24h

# MCP Shopify配置
MCP_SHOPIFY_URL=https://di-v3-staging.item.com/streamable-http/ShopifyV3/mcp/1952572270026096641
MCP_SHOPIFY_AUTH_TOKEN=your-mcp-auth-token
MCP_REQUEST_TIMEOUT=30000

# OpenAPI配置
OPENAPI_SCHEMA_PATH=../tools/mcp-tools/schemas/mcp-tools-openapi.json
API_VALIDATION_ENABLED=true

# 应用配置
NODE_ENV=development
PORT=3000
```

### MCP Shopify集成配置

基于标准化的MCP协议集成：

1. **MCP服务端点配置**
   - 配置MCP Shopify服务URL
   - 设置认证令牌 (Bearer Token 或 API Key)
   - 配置请求超时和重试策略

2. **OpenAPI Schema集成**
   - 系统自动加载OpenAPI 3.0 schema
   - 生成类型安全的TypeScript客户端
   - 启用请求/响应验证

3. **数据模型映射**
   ```typescript
   // 基于OpenAPI schema的数据模型
   interface ShopifyOrder {
     id: number;
     name: string; // e.g., "#1001"
     email: string;
     total_price: string;
     currency: string;
     financial_status: 'pending' | 'paid' | 'refunded' | ...;
     fulfillment_status: 'fulfilled' | 'partial' | 'unfulfilled';
     line_items: LineItem[];
   }
   ```

## 📊 API文档

### 系统API架构

OMS Lite采用双层API架构：
- **内部REST API**: 提供前端调用的标准REST接口
- **MCP集成层**: 基于OpenAPI schema的MCP协议调用

### 内部REST API

#### 认证API
- `POST /api/v1/auth/login` - 用户登录
- `POST /api/v1/auth/logout` - 用户登出
- `GET /api/v1/auth/me` - 获取当前用户信息

#### 订单API (基于MCP Orders模块)
- `GET /api/v1/orders` - 订单列表 → `listOrders`
- `GET /api/v1/orders/name/:name` - 按订单号查询 → `get-order-by-name`
- `GET /api/v1/orders/cancelled` - 取消订单列表 → `list-cancelled-orders`
- `PUT /api/v1/orders/:id/notes` - 更新订单备注 → `update-order-note-attributes`
- `GET /api/v1/orders/:id/notes` - 获取订单属性 → `get-note-attributes-by-order-id`

#### 产品API (基于MCP Products模块)
- `GET /api/v1/products` - 产品列表 → `products`
- `GET /api/v1/products/:id` - 产品详情
- `PUT /api/v1/products/:id/status` - 更新产品状态

#### 发货API (基于MCP Fulfillments模块)
- `POST /api/v1/fulfillments` - 创建发货 → `create-fulfillment`
- `GET /api/v1/fulfillments/order/:id` - 订单发货列表 → `list-fulfillments-by-order-id`
- `DELETE /api/v1/fulfillments/:id` - 取消发货 → `cancel-fulfillment`
- `GET /api/v1/fulfillment-services` - 发货服务列表 → `list-all-fulfillment-services`

#### 库存API (基于MCP Inventory模块)
- `PUT /api/v1/inventory/:itemId/locations/:locationId` - 设置库存 → `set-inventory`
- `GET /api/v1/locations` - 仓库位置列表 → `list-all-locations`

#### 配置API (基于MCP Configuration模块)
- `GET /api/v1/shop/config` - 店铺配置 → `shop-configuration`
- `GET /api/v1/currencies` - 货币列表 → `currencies`
- `GET /api/v1/countries` - 国家列表 → `list-all-countries`

### MCP集成层

基于OpenAPI 3.0 schema，系统自动生成：
- **TypeScript类型定义**: 完整的数据模型类型
- **MCP客户端**: 类型安全的API调用客户端
- **请求/响应验证**: 基于schema的数据验证

## 🧪 测试

```bash
# 运行所有测试
npm test

# 运行后端测试
npm run test:backend

# 运行前端测试
npm run test:frontend

# 代码检查
npm run lint
```

## 📈 监控和日志

- 应用日志: `logs/app.log`
- 错误日志: `logs/error.log`
- 健康检查: `GET /health`
- 性能监控: 集成Prometheus指标

## 🤝 贡献指南

1. Fork项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开Pull Request

## 📄 许可证

本项目采用MIT许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 🆘 支持

如果您遇到问题或有建议，请：

1. 查看 [Issues](../../issues) 页面
2. 创建新的Issue
3. 联系开发团队

## 🚀 开发计划

### Phase 1: MCP集成基础 (4周)
- [x] MCP OpenAPI Schema分析和文档生成
- [ ] MCP客户端TypeScript代码生成
- [ ] 基础MCP连接和认证模块
- [ ] 核心数据模型定义

### Phase 2: 订单管理核心 (6周)
- [ ] 订单列表和查询功能 (`listOrders`, `get-order-by-name`)
- [ ] 订单状态管理和筛选
- [ ] 订单备注和属性管理 (`update-order-note-attributes`)
- [ ] 取消订单处理 (`list-cancelled-orders`)

### Phase 3: 产品和库存管理 (4周)
- [ ] 产品目录管理 (`products`)
- [ ] 库存设置和同步 (`set-inventory`)
- [ ] 多仓库位置支持 (`list-all-locations`)
- [ ] 产品变体管理

### Phase 4: 发货和履行 (5周)
- [ ] 发货单创建 (`create-fulfillment`)
- [ ] 发货状态跟踪 (`list-fulfillments-by-order-id`)
- [ ] 发货取消处理 (`cancel-fulfillment`)
- [ ] 发货服务集成 (`list-all-fulfillment-services`)

### Phase 5: 配置和扩展 (3周)
- [ ] 店铺配置管理 (`shop-configuration`)
- [ ] 多币种支持 (`currencies`)
- [ ] 国家地区配置 (`list-all-countries`)
- [ ] 系统监控和日志

### Phase 6: 前端界面 (6周)
- [ ] React组件库搭建
- [ ] 订单管理界面
- [ ] 产品管理界面
- [ ] 发货管理界面
- [ ] 库存管理界面
- [ ] 配置管理界面

## 📋 技术债务和优化

### 数据一致性
- 实现MCP数据与本地数据库的双向同步
- 处理网络异常和数据冲突
- 建立数据缓存和更新策略

### 性能优化
- MCP API调用的批量处理
- 分页查询优化
- 实时数据更新机制

### 扩展性设计
- 支持多个Shopify店铺
- 插件化的业务逻辑扩展
- API限流和错误重试机制

---

**OMS Lite Team** - 基于MCP协议的现代化电商订单管理解决方案！ 