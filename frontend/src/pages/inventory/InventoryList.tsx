/**
 * Inventory List Page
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
  Modal,
  InputNumber,
  message,
} from 'antd';
import { SearchOutlined, ReloadOutlined, EditOutlined, ExclamationCircleOutlined } from '@ant-design/icons';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchInventory, updateInventory, setFilters } from '@/store/slices/inventorySlice';
import { isLowStock } from '@/utils';
import type { InventoryLevel, InventoryFilters } from '@/types';

const { Title, Text } = Typography;

const InventoryList: React.FC = () => {
  const dispatch = useAppDispatch();
  const { inventory, loading, pagination, filters } = useAppSelector(state => state.inventory);
  
  const [form] = Form.useForm();
  const [updateForm] = Form.useForm();
  const [searchForm, setSearchForm] = useState<InventoryFilters>(filters);
  // Frontend pagination: 10 per page
  const [page, setPage] = useState<number>(1);
  const [pageSize] = useState<number>(10);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [currentInventory, setCurrentInventory] = useState<InventoryLevel | null>(null);

  // Extract unique locations from inventory data
  const getUniqueLocations = () => {
    const uniqueLocations = inventory.reduce((acc, item) => {
      if (item.location_name && !acc.find(loc => loc.id === item.location_id)) {
        acc.push({
          id: item.location_id || '',
          name: item.location_name || item.location_id || '',
          country: item.location_country || '',
          city: item.location_city || '',
          active: item.location_active !== false
        });
      }
      return acc;
    }, [] as Array<{id: string, name: string, country: string, city: string, active: boolean}>);
    return uniqueLocations;
  };

  const locations = getUniqueLocations();

  useEffect(() => {
    handleSearch();
  }, []);

  const handleSearch = () => {
    const values = form.getFieldsValue();
    const searchFilters: InventoryFilters = {
      ...filters,
      ...values,
      page: 1,
    };
    
    setSearchForm(searchFilters);
    dispatch(setFilters(searchFilters));
    // Fetch enough rows for client-side paging
    dispatch(fetchInventory({ ...searchFilters, limit: 50 }));
    setPage(1);
  };

  const handleReset = () => {
    form.resetFields();
    const resetFilters: InventoryFilters = {
      page: 1,
      limit: 50,
    };
    setSearchForm(resetFilters);
    dispatch(setFilters(resetFilters));
    dispatch(fetchInventory(resetFilters));
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
  };

  const handleUpdateInventory = (record: InventoryLevel) => {
    setCurrentInventory(record);
    updateForm.setFieldsValue({
      available: record.available,
    });
    setUpdateModalVisible(true);
  };

  const handleSaveInventory = async () => {
    try {
      const values = await updateForm.validateFields();
      if (currentInventory) {
        await dispatch(updateInventory({
          inventory_item_id: currentInventory.inventory_item_id,
          location_id: currentInventory.location_id,
          available: values.available,
        })).unwrap();
        
        message.success('Inventory updated successfully');
        setUpdateModalVisible(false);
        setCurrentInventory(null);
        
        // Refresh list
        dispatch(fetchInventory(searchForm));
      }
    } catch (error) {
      message.error('Failed to update inventory');
    }
  };

  const columns = [
    {
      title: 'Product',
      key: 'product_info',
      width: 300,
      render: (_, record: InventoryLevel) => (
        <div>
          <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
            {record.product_title || 'Unknown Product'}
          </div>
          <div style={{ fontSize: '12px', color: '#666', marginBottom: '2px' }}>
            Variant: {record.variant_title || 'Default Variant'}
          </div>
          <div style={{ fontSize: '11px', color: '#999' }}>
            Product ID: {record.product_id} | Variant ID: {record.variant_id}
          </div>
        </div>
      ),
    },
    {
      title: 'Price',
      key: 'price_info',
      width: 120,
      render: (_: any, record: InventoryLevel) => {
        const amount = typeof record.price === 'string' || typeof record.price === 'number'
          ? Number(record.price)
          : 0;
        const display = isNaN(amount) ? '$0.00' : `$${amount.toFixed(2)}`;
        return (
          <div>
            <div style={{ fontWeight: 'bold', color: '#1890ff' }}>
              {display}
            </div>
            <div style={{ fontSize: '11px', color: '#666' }}>
              Inventory Item ID: {record.inventory_item_id}
            </div>
          </div>
        );
      },
    },
    {
      title: 'SKU',
      dataIndex: 'sku',
      key: 'sku',
      render: (text: string) => text || '-',
    },
    {
      title: 'Location',
      dataIndex: 'location_id',
      key: 'location_id',
      render: (locationId: string, record: InventoryLevel) => {
        return record.location_name || locationId;
      },
    },
    {
      title: 'Inventory',
      key: 'inventory_status',
      width: 200,
      render: (_, record: InventoryLevel) => (
        <div>
          <div style={{ marginBottom: '4px' }}>
            <span style={{ fontWeight: 'bold', fontSize: '14px' }}>
              Available: 
            </span>
            <span style={{ 
              fontWeight: 'bold', 
              fontSize: '16px', 
              color: isLowStock(record.available) ? '#ff4d4f' : '#52c41a',
              marginLeft: '4px'
            }}>
              {record.available}
            </span>
            {isLowStock(record.available) && (
              <Tag color="error" size="small" style={{ marginLeft: '8px' }}>
                Low Stock
              </Tag>
            )}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            <span>Reserved: {record.reserved || 0}</span>
            <span style={{ marginLeft: '12px' }}>Committed: {record.committed || 0}</span>
          </div>
          <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
            Total: {(record.available || 0) + (record.reserved || 0) + (record.committed || 0)}
          </div>
        </div>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: InventoryLevel) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleUpdateInventory(record)}
          >
            Update
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>Inventory</Title>
      
      <Card style={{ marginBottom: 16 }}>
        <Form
          form={form}
          layout="inline"
          initialValues={filters}
          onFinish={handleSearch}
        >
          <Form.Item name="productTitle" label="Product Name">
            <Input placeholder="Enter product name" />
          </Form.Item>
          
          <Form.Item name="sku" label="SKU">
            <Input placeholder="Enter SKU" />
          </Form.Item>
          
          <Form.Item name="locationId" label="Location">
            <Select placeholder="Select location" allowClear style={{ width: 200 }}>
              {locations.map(location => (
                <Select.Option key={location.id} value={location.id.toString()}>
                  {location.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          
          <Form.Item name="lowStock" label="Stock Status">
            <Select placeholder="Select stock status" allowClear style={{ width: 150 }}>
              <Select.Option value={true}>Low Stock</Select.Option>
              <Select.Option value={false}>Normal Stock</Select.Option>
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
        <div style={{ marginBottom: 16 }}>
          <Space>
            <Text strong>Inventory Overview:</Text>
            <Tag color="error">
              Low Stock Items: {inventory.filter(item => isLowStock(item.available)).length}
            </Tag>
            <Tag color="success">
              Total Items: {inventory.length}
            </Tag>
          </Space>
        </div>
        
         <Table
          columns={columns}
          dataSource={inventory.slice((page - 1) * pageSize, page * pageSize)}
          rowKey={(record) => `${record.inventory_item_id}-${record.location_id}`}
          loading={loading}
          pagination={false}
          scroll={{ x: 1000 }}
          rowClassName={(record) => isLowStock(record.available) ? 'low-stock-row' : ''}
        />
        
        <div style={{ textAlign: 'right', marginTop: 16 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={inventory.length}
            showSizeChanger={false}
            showQuickJumper
            showTotal={(total, range) => `${range[0]}-${range[1]} of ${total}`}
            onChange={handlePageChange}
          />
        </div>
      </Card>

      <Modal
        title="Update Inventory Quantity"
        open={updateModalVisible}
        onOk={handleSaveInventory}
        onCancel={() => setUpdateModalVisible(false)}
        okText="Save"
        cancelText="Cancel"
      >
        {currentInventory && (
          <div>
            <div style={{ marginBottom: 16 }}>
              <Text strong>Product:</Text> {currentInventory.product_title || '-'}<br/>
              <Text strong>Variant:</Text> {currentInventory.variant_title || '-'}<br/>
              <Text strong>SKU:</Text> {currentInventory.sku || '-'}<br/>
              <Text strong>Location:</Text> {
                currentInventory.location_name || currentInventory.location_id
              }
            </div>
            
            <Form form={updateForm} layout="vertical">
              <Form.Item
                name="available"
                label="Available Quantity"
                rules={[
                  { required: true, message: 'Please enter inventory quantity' },
                  { type: 'number', min: 0, message: 'Inventory quantity cannot be less than 0' },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  placeholder="Enter inventory quantity"
                  min={0}
                />
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>

      <style>
        {`
          .low-stock-row {
            background-color: #fff2f0;
          }
        `}
      </style>
    </div>
  );
};

export default InventoryList;