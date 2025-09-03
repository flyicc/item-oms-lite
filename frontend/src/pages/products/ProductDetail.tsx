/**
 * Product Detail Page
 */

import React, { useEffect } from 'react';
import {
  Card,
  Descriptions,
  Table,
  Tag,
  Button,
  Space,
  Typography,
  Spin,
  Alert,
  Row,
  Col,
  Statistic,
} from 'antd';
import { ArrowLeftOutlined, EditOutlined } from '@ant-design/icons';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchProductById } from '@/store/slices/productsSlice';
import {
  formatDate,
  getProductStatusColor,
  formatStatusText,
} from '@/utils';
import type { ShopifyProduct } from '@/types';

const { Title } = Typography;

const ProductDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { currentProduct, loading, error } = useAppSelector(state => state.products);

  // Prefer product data passed from list page
  const passedProduct = location.state?.product as ShopifyProduct | undefined;
  const productToDisplay = passedProduct || currentProduct;

  useEffect(() => {
    // Only call API if no product data was passed
    if (id && !passedProduct) {
      dispatch(fetchProductById(parseInt(id)));
    }
  }, [id, dispatch, passedProduct]);

  const handleBack = () => {
    navigate('/products');
  };

  const variantColumns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 120,
      render: (id: number) => (
        <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{id}</span>
      ),
    },
    {
      title: 'Variant Name',
      dataIndex: 'title',
      key: 'title',
      render: (text: string) => (
        <span style={{ fontWeight: 'bold' }}>{text}</span>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (price: string) => (
        <span style={{ fontWeight: 'bold', color: '#1890ff' }}>
          ¥{price}
        </span>
      ),
    },
    {
      title: 'Stock Quantity',
      dataIndex: 'inventory_quantity',
      key: 'inventory_quantity',
      width: 100,
      align: 'center' as const,
      render: (quantity: number) => (
        <span style={{ 
          fontWeight: 'bold',
          color: quantity <= 10 ? '#ff4d4f' : '#52c41a'
        }}>
          {quantity || 0}
        </span>
      ),
    },
    {
      title: 'Weight',
      dataIndex: 'weight',
      key: 'weight',
      width: 80,
      render: (weight: number) => (
        <span style={{ fontSize: '12px' }}>
          {weight ? `${weight}g` : '-'}
        </span>
      ),
    },
    {
      title: 'Inventory Management',
      dataIndex: 'inventory_management',
      key: 'inventory_management',
      width: 120,
      render: (management: string) => (
        <Tag color={management === 'shopify' ? 'blue' : 'default'}>
          {management || 'Not Managed'}
        </Tag>
      ),
    },
  ];

  if (loading && !passedProduct) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert
        message="Loading Failed"
        description={error}
        type="error"
        showIcon
        action={
          <Button size="small" danger onClick={() => window.location.reload()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!productToDisplay) {
    return (
      <Alert
        message="Product Not Found"
        description="The specified product was not found"
        type="warning"
        showIcon
      />
    );
  }

  const totalInventory = productToDisplay.variants?.reduce(
    (sum, variant) => sum + (variant.inventory_quantity || 0), 
    0
  ) || 0;

  const priceRange = productToDisplay.variants ? (() => {
    const prices = productToDisplay.variants.map(v => parseFloat(v.price));
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    
    if (minPrice === maxPrice) {
      return `¥${minPrice.toFixed(2)}`;
    }
    return `¥${minPrice.toFixed(2)} - ¥${maxPrice.toFixed(2)}`;
  })() : '-';

  return (
    <div>
      <Card>
        <Space style={{ marginBottom: 16 }}>
          <Button icon={<ArrowLeftOutlined />} onClick={handleBack}>
            Back to Products
          </Button>
          <Button type="primary" icon={<EditOutlined />}>
            Edit Product
          </Button>
        </Space>

        <Title level={2}>{productToDisplay.title}</Title>

        <Row gutter={24} style={{ marginBottom: 24 }}>
          <Col span={6}>
            <Statistic title="Variants" value={productToDisplay.variants?.length || 0} />
          </Col>
          <Col span={6}>
            <Statistic title="Total Inventory" value={totalInventory} />
          </Col>
          <Col span={6}>
            <Statistic title="Price Range" value={priceRange} />
          </Col>
          <Col span={6}>
            <div>
              <div style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>Status</div>
              <Tag color={getProductStatusColor(productToDisplay.status)} style={{ fontSize: '14px' }}>
                {formatStatusText(productToDisplay.status)}
              </Tag>
            </div>
          </Col>
        </Row>
      </Card>

      <Card title="Basic Information" style={{ marginTop: 16 }}>
        <Descriptions column={2}>
          <Descriptions.Item label="Product ID">{productToDisplay.id}</Descriptions.Item>
          <Descriptions.Item label="Handle">{productToDisplay.handle}</Descriptions.Item>
          <Descriptions.Item label="Vendor">{productToDisplay.vendor || '-'}</Descriptions.Item>
          <Descriptions.Item label="Product Type">{productToDisplay.product_type || '-'}</Descriptions.Item>
          <Descriptions.Item label="Created At">
            {productToDisplay.created_at ? formatDate(productToDisplay.created_at) : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="Updated At">
            {productToDisplay.updated_at ? formatDate(productToDisplay.updated_at) : '-'}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      <Card title="Product Variants" style={{ marginTop: 16 }}>
        <Table
          columns={variantColumns}
          dataSource={productToDisplay.variants}
          rowKey="id"
          pagination={false}
          size="middle"
        />
      </Card>
    </div>
  );
};

export default ProductDetail;