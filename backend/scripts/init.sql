-- OMS Lite数据库初始化脚本
-- 创建必要的扩展和初始数据

-- 创建扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 创建序列
CREATE SEQUENCE IF NOT EXISTS orders_id_seq;
CREATE SEQUENCE IF NOT EXISTS order_items_id_seq;
CREATE SEQUENCE IF NOT EXISTS order_notes_id_seq;
CREATE SEQUENCE IF NOT EXISTS products_id_seq;
CREATE SEQUENCE IF NOT EXISTS product_variants_id_seq;
CREATE SEQUENCE IF NOT EXISTS inventory_locations_id_seq;
CREATE SEQUENCE IF NOT EXISTS fulfillment_records_id_seq;
CREATE SEQUENCE IF NOT EXISTS users_id_seq;
CREATE SEQUENCE IF NOT EXISTS system_config_id_seq;

-- 初始化系统配置
INSERT INTO system_config (key, value, description) VALUES
('app_version', '1.0.0', 'Application version'),
('timezone', 'UTC', 'System timezone'),
('currency_default', 'USD', 'Default currency'),
('page_size_default', '20', 'Default page size for pagination'),
('cache_ttl_orders', '300', 'Cache TTL for orders in seconds'),
('cache_ttl_products', '600', 'Cache TTL for products in seconds')
ON CONFLICT (key) DO NOTHING;

-- 创建默认管理员用户（密码: admin123）
INSERT INTO users (email, password_hash, name, role) VALUES
('admin@oms-lite.com', '$2b$10$rOlXMEXrFYzH3yOCvZQSd.KHwdqN5Y5gLJ8aB1ZCpH7tG6kF3O8Im', 'System Administrator', 'admin')
ON CONFLICT (email) DO NOTHING;

-- 创建索引
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_financial_status ON orders(financial_status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_fulfillment_status ON orders(fulfillment_status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_order_notes_order_id ON order_notes(order_id);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_product_variants_product_id ON product_variants(product_id);

-- 设置数据库配置
ALTER DATABASE oms_lite SET timezone = 'UTC';
ALTER DATABASE oms_lite SET log_statement = 'mod';

-- 完成初始化
SELECT 'OMS Lite database initialized successfully' as status;