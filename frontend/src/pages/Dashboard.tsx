/**
 * 仪表板页面
 */

import React from 'react';
import { Card, Row, Col, Statistic, Typography } from 'antd';
import {
  ShoppingCartOutlined,
  ProductOutlined,
  DatabaseOutlined,
  DollarOutlined,
} from '@ant-design/icons';

const { Title } = Typography;

const Dashboard: React.FC = () => {
  return (
    <div>
      <Title level={2}>Dashboard</Title>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Orders"
              value={1128}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Products"
              value={256}
              prefix={<ProductOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Inventory Items"
              value={512}
              prefix={<DatabaseOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Total Sales"
              value={112893}
              prefix={<DollarOutlined />}
              suffix="USD"
              precision={2}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="Recent Orders" extra={<a href="/orders">View All</a>}>
            <p>Recent order data will be displayed here...</p>
          </Card>
        </Col>
        
        <Col xs={24} lg={12}>
          <Card title="Low Stock Alert" extra={<a href="/inventory">View Details</a>}>
            <p>Low stock items will be displayed here...</p>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;