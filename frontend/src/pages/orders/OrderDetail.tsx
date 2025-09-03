/**
 * Order Detail Page
 */

import React, { useEffect, useState } from 'react';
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
  Modal,
  Form,
  Input,
  message,

} from 'antd';
import { ArrowLeftOutlined, EditOutlined, PrinterOutlined } from '@ant-design/icons';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import ShippingRateModal from '@/components/SimpleShippingRateModal';

import { useAppDispatch, useAppSelector } from '@/hooks/redux';
import { fetchOrderById, updateOrderNotes } from '@/store/slices/ordersSlice';
import {
  formatDate,
  formatCurrency,
  getOrderStatusColor,
  getFulfillmentStatusColor,
  formatStatusText,
} from '@/utils';
import type { LineItem, ShopifyOrder } from '@/types';

const { Title, Text } = Typography;
const { TextArea } = Input;

const OrderDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { currentOrder, loading, error } = useAppSelector(state => state.orders);
  
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [shippingModalVisible, setShippingModalVisible] = useState(false);
  const [noteForm] = Form.useForm();

  // Prefer order data passed from list page
  const passedOrder = location.state?.order as ShopifyOrder | undefined;
  const orderToDisplay = passedOrder || currentOrder;

  useEffect(() => {
    // Only call API if no order data was passed
    if (id && !passedOrder) {
      dispatch(fetchOrderById(parseInt(id)));
    }
  }, [id, dispatch, passedOrder]);

  const handleBack = () => {
    navigate('/orders');
  };

  const handlePrintShippingLabel = () => {
    if (!orderToDisplay) return;
    setShippingModalVisible(true);
  };

  const handleShippingSuccess = (label: any) => {
    setShippingModalVisible(false);
    message.success('运输标签创建成功！');
    
    // 如果有label URL，在新窗口中打开标签
    if (label.label_url) {
      window.open(label.label_url, '_blank');
    }
    
    // 可以在这里更新订单状态、添加tracking号等
    console.log('Created shipping label:', label);
  };

  const handleEditNotes = () => {
    noteForm.setFieldsValue({
      note: orderToDisplay?.note || '',
    });
    setNoteModalVisible(true);
  };

  const handleSaveNotes = async () => {
    try {
      const values = await noteForm.validateFields();
      if (orderToDisplay) {
        await dispatch(updateOrderNotes({
          orderId: orderToDisplay.id,
          data: {
            note: values.note,
            attributes: [],
          },
        })).unwrap();
        message.success('Order notes updated successfully');
        setNoteModalVisible(false);
      }
    } catch (error) {
      message.error('Failed to update order notes');
    }
  };

  const lineItemColumns = [
    {
      title: 'Item',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: LineItem) => (
        <div>
          <div style={{ fontWeight: 'bold' }}>{text}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            Product ID: {record.product_id} | Variant ID: {record.variant_id}
          </div>
        </div>
      ),
    },
    {
      title: 'Qty',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 80,
      align: 'center' as const,
    },
    {
      title: 'Price',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (text: string) => (
        <span style={{ fontWeight: 'bold', color: '#1890ff' }}>
          {formatCurrency(text, orderToDisplay?.currency)}
        </span>
      ),
    },
    {
      title: 'Weight',
      dataIndex: 'grams',
      key: 'grams',
      width: 80,
      render: (grams: number) => (
        <span style={{ fontSize: '12px' }}>
          {grams ? `${grams}g` : '-'}
        </span>
      ),
    },
    {
      title: 'Total',
      key: 'total',
      render: (_: any, record: LineItem) => {
        const total = parseFloat(record.price) * record.quantity;
        return formatCurrency(total.toString(), orderToDisplay?.currency);
      },
    },
  ];

  if (loading && !passedOrder) {
    return (
      <div style={{ textAlign: 'center', padding: 50 }}>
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
          <Button size="small" onClick={() => id && dispatch(fetchOrderById(parseInt(id)))}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!orderToDisplay) {
    return (
      <Alert
        message="Order Not Found"
        description="Please check if the order ID is correct"
        type="warning"
        showIcon
      />
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={handleBack}>
            Back to Orders
          </Button>
          <Title level={2} style={{ margin: 0 }}>
            Order Detail - {orderToDisplay.name}
          </Title>
          <Button 
            type="primary" 
            icon={<PrinterOutlined />} 
            onClick={handlePrintShippingLabel}
          >
            Print Shipping Label
          </Button>
        </Space>
      </div>

      <Card title="Basic Info" style={{ marginBottom: 16 }}>
        <Descriptions column={2} bordered>
          <Descriptions.Item label="Order No.">{orderToDisplay.name}</Descriptions.Item>
          <Descriptions.Item label="Order ID">{orderToDisplay.id}</Descriptions.Item>
          <Descriptions.Item label="Email">{orderToDisplay.email}</Descriptions.Item>
          <Descriptions.Item label="Phone">{orderToDisplay.phone || '-'}</Descriptions.Item>
          <Descriptions.Item label="Total">
            {formatCurrency(orderToDisplay.total_price, orderToDisplay.currency)}
          </Descriptions.Item>
          <Descriptions.Item label="Currency">{orderToDisplay.currency}</Descriptions.Item>
          <Descriptions.Item label="Payment">
            <Tag color={getOrderStatusColor(orderToDisplay.financial_status)}>
              {formatStatusText(orderToDisplay.financial_status)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Fulfillment">
            <Tag color={getFulfillmentStatusColor(orderToDisplay.fulfillment_status)}>
              {formatStatusText(orderToDisplay.fulfillment_status)}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Created At">
            {formatDate(orderToDisplay.created_at)}
          </Descriptions.Item>
          <Descriptions.Item label="Updated At">
            {formatDate(orderToDisplay.updated_at)}
          </Descriptions.Item>
        </Descriptions>
      </Card>

      {orderToDisplay.customer && (
        <Card title="Customer" style={{ marginBottom: 16 }}>
          <Descriptions column={2} bordered>
            <Descriptions.Item label="Customer ID">{orderToDisplay.customer.id}</Descriptions.Item>
            <Descriptions.Item label="Name">
              {orderToDisplay.customer.first_name} {orderToDisplay.customer.last_name}
            </Descriptions.Item>
            <Descriptions.Item label="Email">{orderToDisplay.customer.email}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}

      {orderToDisplay.shipping_address && (
        <Card title="Shipping Address" style={{ marginBottom: 16 }}>
          <Descriptions column={1} bordered>
            <Descriptions.Item label="Recipient">
              {orderToDisplay.shipping_address.first_name} {orderToDisplay.shipping_address.last_name}
            </Descriptions.Item>
            <Descriptions.Item label="Company">{orderToDisplay.shipping_address.company || '-'}</Descriptions.Item>
            <Descriptions.Item label="Address">
              {orderToDisplay.shipping_address.address1}
              {orderToDisplay.shipping_address.address2 && `, ${orderToDisplay.shipping_address.address2}`}
            </Descriptions.Item>
            <Descriptions.Item label="City/Province/Country">
              {orderToDisplay.shipping_address.city}, {orderToDisplay.shipping_address.province}, {orderToDisplay.shipping_address.country}
            </Descriptions.Item>
            <Descriptions.Item label="Zip">{orderToDisplay.shipping_address.zip}</Descriptions.Item>
            <Descriptions.Item label="Phone">{orderToDisplay.shipping_address.phone || '-'}</Descriptions.Item>
          </Descriptions>
        </Card>
      )}

      <Card 
        title="Items" 
        style={{ marginBottom: 16 }}
        extra={
          <Text strong>
            Items: {orderToDisplay.line_items?.reduce((sum, item) => sum + item.quantity, 0) || 0}
          </Text>
        }
      >
        <Table
          columns={lineItemColumns}
          dataSource={orderToDisplay.line_items || []}
          rowKey="id"
          pagination={false}
          size="small"
        />
      </Card>

      <Card 
        title="Order Notes" 
        style={{ marginBottom: 16 }}
        extra={
          <Button type="primary" icon={<EditOutlined />} onClick={handleEditNotes}>
            Edit
          </Button>
        }
      >
        <Text>{orderToDisplay.note || 'No notes'}</Text>
      </Card>

      <Modal
        title="Edit Order Notes"
        open={noteModalVisible}
        onOk={handleSaveNotes}
        onCancel={() => setNoteModalVisible(false)}
        okText="Save"
        cancelText="Cancel"
      >
        <Form form={noteForm} layout="vertical">
          <Form.Item name="note" label="Notes">
            <TextArea rows={4} placeholder="Enter notes" />
          </Form.Item>
        </Form>
      </Modal>

      {orderToDisplay && (
        <ShippingRateModal
          visible={shippingModalVisible}
          onCancel={() => setShippingModalVisible(false)}
          onSuccess={handleShippingSuccess}
          order={orderToDisplay}
        />
      )}
    </div>
  );
};

export default OrderDetail;