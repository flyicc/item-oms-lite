/**
 * Order List Page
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
  DatePicker,
  Pagination,
  message,
} from 'antd';
import { SearchOutlined, ReloadOutlined, EyeOutlined, PrinterOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import ShippingRateModal from '@/components/SimpleShippingRateModal';


import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchOrders, setFilters } from '@/store/slices/ordersSlice';
import { formatDate, formatCurrency, getOrderStatusColor, getFulfillmentStatusColor, formatStatusText } from '@/utils';
import type { ShopifyOrder, OrderFilters } from '@/types';

const { Title } = Typography;
const { RangePicker } = DatePicker;

const OrderList: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { orders, loading, pagination, filters } = useAppSelector(state => state.orders);
  
  const [form] = Form.useForm();
  const [searchForm, setSearchForm] = useState<OrderFilters>(filters);
  // Frontend pagination: 10 items per page by default
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  
  // Shipping modal state
  const [shippingModalVisible, setShippingModalVisible] = useState(false);
  const [selectedOrderForShipping, setSelectedOrderForShipping] = useState<ShopifyOrder | null>(null);

  useEffect(() => {
    // Delayed loading to give backend more startup time
    const timer = setTimeout(() => {
      console.log('🔍 Loading orders after startup delay...');
      handleSearch();
    }, 2000); // 2 second delay

    return () => clearTimeout(timer);
  }, []);

  const handleSearch = () => {
    const values = form.getFieldsValue();
    const searchFilters: OrderFilters = {
      ...values,
    };
    
    setSearchForm(searchFilters);
    dispatch(setFilters(searchFilters));
    dispatch(fetchOrders(searchFilters));
    setPage(1);
  };

  const handleReset = () => {
    form.resetFields();
    const resetFilters: OrderFilters = {};
    setSearchForm(resetFilters);
    dispatch(setFilters(resetFilters));
    dispatch(fetchOrders(resetFilters));
    setPage(1);
  };

  const handlePageChange = (nextPage: number, nextPageSize?: number) => {
    setPage(nextPage);
    if (nextPageSize && nextPageSize !== pageSize) {
      setPageSize(nextPageSize);
    }
  };

  const handleViewOrder = (order: ShopifyOrder) => {
    navigate(`/orders/${order.id}`, { state: { order } });
  };

  const handlePrintShippingLabel = (order: ShopifyOrder) => {
    setSelectedOrderForShipping(order);
    setShippingModalVisible(true);
  };

  const handleShippingSuccess = (label: any) => {
    setShippingModalVisible(false);
    setSelectedOrderForShipping(null);
    message.success('运输标签创建成功！');
    
    // 如果有label URL，在新窗口中打开标签
    if (label.label_url) {
      window.open(label.label_url, '_blank');
    }
    
    // 可以在这里更新订单状态、添加tracking号等
    console.log('Created shipping label:', label);
  };

  const columns = [
    {
      title: 'Order Number',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text: string, record: ShopifyOrder) => (
        <Button type="link" onClick={() => handleViewOrder(record)}>
          {text}
        </Button>
      ),
    },
    {
      title: 'Confirmation No.',
      dataIndex: 'confirmation_number',
      key: 'confirmation_number',
      width: 120,
      render: (text: string) => (
        <span style={{ fontFamily: 'monospace', fontSize: '12px' }}>{text}</span>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      width: 200,
      render: (_: any, record: ShopifyOrder) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>
            {record.customer?.first_name} {record.customer?.last_name}
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            {record.email}
          </div>
        </div>
      ),
    },
    {
      title: 'Items',
      key: 'line_items',
      width: 250,
      render: (_: any, record: ShopifyOrder) => (
        <div>
          {record.line_items?.slice(0, 2).map((item, index) => (
            <div key={index} style={{ fontSize: '12px', marginBottom: '2px' }}>
              <span style={{ fontWeight: 'bold' }}>{item.title}</span>
              <span style={{ color: '#666' }}> × {item.quantity}</span>
              <span style={{ color: '#1890ff', marginLeft: '8px' }}>
                ${item.price}
              </span>
            </div>
          ))}
          {record.line_items && record.line_items.length > 2 && (
            <div style={{ fontSize: '12px', color: '#999' }}>
              +{record.line_items.length - 2} more items
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Total',
      dataIndex: 'total_price',
      key: 'total_price',
      width: 100,
      render: (text: string, record: ShopifyOrder) => formatCurrency(text, record.currency),
    },
    {
      title: 'Payment',
      dataIndex: 'financial_status',
      key: 'financial_status',
      width: 120,
      render: (status: string) => (
        <Tag color={getOrderStatusColor(status)}>
          {formatStatusText(status)}
        </Tag>
      ),
    },
    {
      title: 'Fulfillment',
      dataIndex: 'fulfillment_status',
      key: 'fulfillment_status',
      width: 120,
      render: (status: string) => (
        <Tag color={getFulfillmentStatusColor(status)}>
          {formatStatusText(status)}
        </Tag>
      ),
    },
    {
      title: 'Created At',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 120,
      render: (text: string) => formatDate(text),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 150,
      render: (_: any, record: ShopifyOrder) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewOrder(record)}
          >
            View
          </Button>
          <Button
            size="small"
            icon={<PrinterOutlined />}
            onClick={() => handlePrintShippingLabel(record)}
            title="Print Shipping Label"
          >
            Print Label
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <Title level={2}>Orders</Title>
      
      <Card style={{ marginBottom: 16 }}>
        <Form
          form={form}
          layout="inline"
          initialValues={filters}
          onFinish={handleSearch}
        >
          <Form.Item name="orderNumber" label="Order Number">
            <Input placeholder="Enter order number" />
          </Form.Item>
          
          <Form.Item name="customerEmail" label="Customer Email">
            <Input placeholder="Enter customer email" />
          </Form.Item>
          
          <Form.Item name="financialStatus" label="Payment Status">
            <Select placeholder="Select payment status" allowClear style={{ width: 150 }}>
              <Select.Option value="paid">Paid</Select.Option>
              <Select.Option value="pending">Pending</Select.Option>
              <Select.Option value="refunded">Refunded</Select.Option>
              <Select.Option value="partially_refunded">Partially Refunded</Select.Option>
              <Select.Option value="voided">Voided</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item name="fulfillmentStatus" label="Fulfillment Status">
            <Select placeholder="Select fulfillment status" allowClear style={{ width: 150 }}>
              <Select.Option value="fulfilled">Fulfilled</Select.Option>
              <Select.Option value="partial">Partially Fulfilled</Select.Option>
              <Select.Option value="unfulfilled">Unfulfilled</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item name="dateRange" label="Created At">
            <RangePicker />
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
          dataSource={orders.slice((page - 1) * pageSize, page * pageSize)}
          rowKey="id"
          loading={loading}
          pagination={false}
          scroll={{ x: 1300 }}
        />
        
        <div style={{ textAlign: 'right', marginTop: 16 }}>
          <Pagination
            current={page}
            pageSize={pageSize}
            total={orders.length}
            showSizeChanger={false}
            showQuickJumper
            showTotal={(total, range) => `${range[0]}-${range[1]} of ${total}`}
            onChange={handlePageChange}
          />
        </div>
      </Card>

      {selectedOrderForShipping && (
        <ShippingRateModal
          visible={shippingModalVisible}
          onCancel={() => {
            setShippingModalVisible(false);
            setSelectedOrderForShipping(null);
          }}
          onSuccess={handleShippingSuccess}
          order={selectedOrderForShipping}
        />
      )}
    </div>
  );
};

export default OrderList;