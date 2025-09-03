/**
 * Product List Page
 */

import React, { useEffect, useState } from 'react';
import {
  Table,
  Card,
  Form,
  Input,
  Select,
  Button,
  Space,
  Tag,
  Typography,
  Pagination,

} from 'antd';
import { SearchOutlined, ReloadOutlined, EyeOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchProducts, setFilters } from '@/store/slices/productsSlice';
import { getProductStatusColor, formatStatusText } from '@/utils';
import type { ShopifyProduct, ProductFilters } from '@/types';

const { Title } = Typography;

const ProductList: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { products, loading, pagination, filters } = useAppSelector(state => state.products);
  
  const [form] = Form.useForm();
  const [searchForm, setSearchForm] = useState<ProductFilters>(filters);
  // Frontend pagination: 10 items per page
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  useEffect(() => {
    handleSearch();
  }, []);

  const handleSearch = () => {
    const values = form.getFieldsValue();
    const searchFilters: ProductFilters = {
      ...filters,
      ...values,
      page: 1,
    };
    
    setSearchForm(searchFilters);
    dispatch(setFilters(searchFilters));
    // Fetch enough items to paginate on the client
    dispatch(fetchProducts({ ...searchFilters, limit: 50 }));
    setPage(1);
  };

  const handleReset = () => {
    form.resetFields();
    const resetFilters: ProductFilters = {
      page: 1,
      limit: 50,
      status: 'active',
      sortBy: 'title',
      sortOrder: 'asc',
    };
    setSearchForm(resetFilters);
    dispatch(setFilters(resetFilters));
    dispatch(fetchProducts(resetFilters));
    setPage(1);
  };

  const handlePageChange = (nextPage: number, nextPageSize?: number) => {
    setPage(nextPage);
    if (nextPageSize && nextPageSize !== pageSize) {
      setPageSize(nextPageSize);
    }
  };

  const handleViewProduct = (product: ShopifyProduct) => {
    navigate(`/products/${product.id}`, { state: { product } });
  };

  const columns = [
    {
      title: 'Product ID',
      dataIndex: 'id',
      key: 'id',
      width: 120,
      render: (id: number) => (
        <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{id}</span>
      ),
    },
    {
      title: 'Product',
      key: 'product_info',
      width: 300,
      render: (_, record: ShopifyProduct) => (
        <div>
          <div>
            <Button type="link" onClick={() => handleViewProduct(record)} style={{ padding: 0, fontWeight: 'bold' }}>
              {record.title}
            </Button>
          </div>
          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
            <span>Type: {record.product_type || 'Uncategorized'}</span>
            <span style={{ marginLeft: '12px' }}>Handle: {record.handle}</span>
          </div>
        </div>
      ),
    },
    {
      title: 'Vendor',
      dataIndex: 'vendor',
      key: 'vendor',
      width: 100,
      render: (text: string) => text || '-',
    },
    {
      title: 'Variants',
      key: 'variants_info',
      width: 250,
      render: (_, record: ShopifyProduct) => (
        <div>
          <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '4px' }}>
            {record.variants?.length || 0} variants
          </div>
          {record.variants?.slice(0, 3).map((variant, index) => (
            <div key={index} style={{ fontSize: '11px', color: '#666', marginBottom: '2px' }}>
              <span style={{ fontWeight: 'bold' }}>{variant.title}</span>
              <span style={{ marginLeft: '8px', color: '#1890ff' }}>${variant.price}</span>
              <span style={{ marginLeft: '8px' }}>Inventory: {variant.inventory_quantity || 0}</span>
            </div>
          ))}
          {record.variants && record.variants.length > 3 && (
            <div style={{ fontSize: '11px', color: '#999' }}>
              +{record.variants.length - 3} more variants
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getProductStatusColor(status)}>
          {formatStatusText(status)}
        </Tag>
      ),
    },
    {
      title: 'Variant Count',
      key: 'variantCount',
      render: (_: any, record: ShopifyProduct) => record.variants?.length || 0,
    },
    {
      title: 'Price Range',
      key: 'priceRange',
      render: (_: any, record: ShopifyProduct) => {
        if (!record.variants || record.variants.length === 0) return '-';
        
        const prices = record.variants.map(v => parseFloat(v.price));
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        
        if (minPrice === maxPrice) {
          return `$${minPrice.toFixed(2)}`;
        }
        return `$${minPrice.toFixed(2)} - $${maxPrice.toFixed(2)}`;
      },
    },
    {
      title: 'Total Inventory',
      key: 'totalInventory',
      render: (_: any, record: ShopifyProduct) => {
        if (!record.variants || record.variants.length === 0) return 0;
        return record.variants.reduce((sum, variant) => sum + (variant.inventory_quantity || 0), 0);
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: ShopifyProduct) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewProduct(record)}
          >
            View
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>Products</Title>
      
      <Card style={{ marginBottom: 16 }}>
        <Form
          form={form}
          layout="inline"
          initialValues={filters}
          onFinish={handleSearch}
        >
          <Form.Item name="title" label="Product Name">
            <Input placeholder="Enter product name" />
          </Form.Item>
          
          <Form.Item name="vendor" label="Vendor">
            <Input placeholder="Enter vendor" />
          </Form.Item>
          
          <Form.Item name="status" label="Status">
            <Select placeholder="Select status" allowClear style={{ width: 120 }}>
              <Select.Option value="active">Active</Select.Option>
              <Select.Option value="archived">Archived</Select.Option>
              <Select.Option value="draft">Draft</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />} loading={loading}>
                Search
              </Button>
              <Button onClick={handleReset} icon={<ReloadOutlined />}>
                Reset
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={products.slice((page - 1) * pageSize, page * pageSize)}
          rowKey="id"
          loading={loading}
          pagination={false}
          scroll={{ x: 1000 }}
        />
        
        <div style={{ textAlign: 'right', marginTop: 16 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={products.length}
            showSizeChanger={false}
            showQuickJumper
            showTotal={(total, range) => `${range[0]}-${range[1]} of ${total}`}
            onChange={handlePageChange}
          />
        </div>
      </Card>
    </div>
  );
};

export default ProductList;