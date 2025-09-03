/**
 * Shipping Rate Selection Modal
 * 显示不同carrier的shipping rates供用户选择
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  Card,
  Radio,
  Space,
  Typography,
  Spin,
  Alert,
  Button,
  Descriptions,
  Row,
  Col,
  message,
} from 'antd';
import { TruckOutlined, DollarOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { apiService } from '@/services/api';
import type { ShopifyOrder, ShippingRate, ShippingRateRequest, ShippingLabelRequest } from '@/types';
import './ShippingRateModal.css';

const { Title, Text } = Typography;

interface ShippingRateModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: (label: any) => void;
  order: ShopifyOrder;
}

const ShippingRateModal: React.FC<ShippingRateModalProps> = ({
  visible,
  onCancel,
  onSuccess,
  order,
}) => {
  const [loading, setLoading] = useState(false);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [creatingLabel, setCreatingLabel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible && order) {
      fetchShippingRates();
    }
  }, [visible, order]);

  const buildShippingRateRequest = (): ShippingRateRequest => {
    // 计算包裹重量和尺寸（基于订单商品）
    const totalWeight = order.line_items?.reduce((total, item) => {
      // 假设每个商品重量为1磅，实际应该从商品数据中获取
      return total + (item.quantity * 1);
    }, 0) || 1;

    return {
      shipTo: {
        name: `${order.customer?.first_name || ''} ${order.customer?.last_name || ''}`.trim(),
        company: order.shipping_address?.company || '',
        address1: order.shipping_address?.address1 || '',
        address2: order.shipping_address?.address2 || '',
        city: order.shipping_address?.city || '',
        state: order.shipping_address?.province || '',
        zipCode: order.shipping_address?.zip || '',
        country: order.shipping_address?.country || 'US',
        phone: order.shipping_address?.phone || '',
        email: order.email || '',
      },
      shipFrom: {
        name: 'OMS Lite Store',
        company: 'OMS Lite Store',
        address1: '1200 Wilshire Blvd',
        address2: 'Suite 101',
        city: 'Los Angeles', 
        state: 'CA',
        zipCode: '90017',
        country: 'US',
        phone: '3231234567',
        email: 'support@omslite.com',
      },
      packages: [{
        packageWidth: 8,
        packageHeight: 8,
        packageLength: 8,
        packageWeight: totalWeight,
        packageLinearUom: 'INCH',
        packageWeightUom: 'LBS',
        packageType: 'CP',
        items: order.line_items?.map(item => ({
          itemDescription: item.title,
          unitPrice: parseFloat(item.price),
          unitValue: 1,
          netWeight: 1, // 默认重量
          qty: item.quantity,
        })) || [],
      }],
    };
  };

  const fetchShippingRates = async () => {
    setLoading(true);
    setError(null);
    setRates([]);
    setSelectedRate(null);

    try {
      const request = buildShippingRateRequest();
      console.log('🚛 Fetching shipping rates for order:', order.name, request);
      
      const response = await apiService.getShippingRates(request);
      
      if (response.status === 'success' && response.data) {
        console.log('✅ Received shipping rates:', response.data);
        
        // 从response.data.rates获取数组数据
        let ratesData = [];
        if (response.data.rates && Array.isArray(response.data.rates)) {
          ratesData = response.data.rates;
        } else if (Array.isArray(response.data)) {
          ratesData = response.data;
        } else if (response.data) {
          ratesData = [response.data];
        }
        
        setRates(ratesData);
        console.log('📊 Processed rates count:', ratesData.length);
        console.log('📋 Rates data:', ratesData);
        
        // 验证每个rate的数据结构
        ratesData.forEach((rate, index) => {
          console.log(`Rate ${index + 1}:`, {
            Carrier: rate.Carrier,
            ServiceType: rate.ServiceType,
            TotalCost: rate.TotalCost,
            TotalCostType: typeof rate.TotalCost,
            Currency: rate.Currency
          });
        });
      } else {
        throw new Error(response.message || 'Failed to fetch shipping rates');
      }
    } catch (error: any) {
      console.error('❌ Failed to fetch shipping rates:', error);
      setError(error.message || 'Failed to fetch shipping rates');
      message.error('Failed to fetch shipping rates');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLabel = async () => {
    if (!selectedRate) {
      message.warning('Please select a shipping rate first');
      return;
    }

    setCreatingLabel(true);
    try {
      const request = buildShippingRateRequest();
      
      // Map service types to compatible values for label creation
      let serviceType = selectedRate.ServiceType;
      if (selectedRate.Carrier === 'USPS' && selectedRate.ServiceType === 'PRIORITY') {
        serviceType = 'GRND'; // USPS Priority mail should use GRND for label creation
      }
      
      const labelRequest: ShippingLabelRequest = {
        ...request,
        carrier: selectedRate.Carrier,
        serviceType: serviceType,
        orderId: order.name,
      };

      console.log('📦 Creating shipping label:', labelRequest);
      const response = await apiService.createShippingLabel(labelRequest);
      
      if (response.status === 'success' && response.data) {
        console.log('✅ Shipping label created:', response.data);
        message.success('Shipping label created successfully!');
        onSuccess(response.data);
      } else {
        throw new Error(response.message || 'Failed to create shipping label');
      }
    } catch (error: any) {
      console.error('❌ Failed to create shipping label:', error);
      message.error('Failed to create shipping label: ' + (error.message || 'Unknown error'));
    } finally {
      setCreatingLabel(false);
    }
  };

  const renderRateCard = (rate: ShippingRate) => {
    try {
      console.log('🎨 Rendering rate card for:', rate.Carrier, rate.ServiceType);
      
      const isUnavailable = rate.success === false;
      const borderColor = selectedRate === rate 
        ? '#1890ff' 
        : isUnavailable 
          ? '#ff4d4f' 
          : '#d9d9d9';
    
      return (
      <Card
        key={`${rate.Carrier}-${rate.ServiceType}`}
        size="small"
        className={`shipping-rate-card ${selectedRate === rate ? 'selected-rate' : ''} ${isUnavailable ? 'unavailable-rate' : ''}`}
        style={{
          marginBottom: 12,
          border: `2px solid ${borderColor}`,
          opacity: isUnavailable ? 0.6 : 1,
          cursor: isUnavailable ? 'not-allowed' : 'pointer',
        }}
        onClick={() => !isUnavailable && setSelectedRate(rate)}
      >
      <Row gutter={16} align="middle">
        <Col span={4}>
          <div style={{ textAlign: 'center' }}>
            <TruckOutlined style={{ fontSize: 24, color: '#1890ff' }} />
            <div><strong>{rate.Carrier}</strong></div>
          </div>
        </Col>
        <Col span={12}>
          <div>
            <Text strong>{rate.ServiceName || rate.ServiceType}</Text>
            <br />
            <Text type="secondary">{rate.ServiceType}</Text>
            {rate.DeliveryDays && rate.DeliveryDays > 0 && (
              <div style={{ marginTop: 4 }}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                <Text type="secondary">{rate.DeliveryDays} business days</Text>
              </div>
            )}
            {rate.EstimatedDelivery && typeof rate.EstimatedDelivery === 'string' && rate.EstimatedDelivery.trim() && (
              <div>
                <Text type="secondary">Est. Delivery: {rate.EstimatedDelivery}</Text>
              </div>
            )}
            <div style={{ marginTop: 8, display: 'flex', gap: 16 }}>
              {rate.zone && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Zone: {rate.zone}
                </Text>
              )}
              {rate.billingWeight && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Billing Weight: {rate.billingWeight} lbs
                </Text>
              )}
            </div>
          </div>
        </Col>
        <Col span={8} style={{ textAlign: 'right' }}>
          <div>
            <DollarOutlined style={{ marginRight: 4 }} />
            <Text strong style={{ fontSize: 16, color: '#52c41a' }}>
              ${typeof rate.TotalCost === 'number' ? rate.TotalCost.toFixed(2) : parseFloat(rate.TotalCost || 0).toFixed(2)}
            </Text>
            <br />
            <Text type="secondary">{rate.Currency}</Text>
          </div>
        </Col>
      </Row>
      {isUnavailable && (
        <div style={{ marginTop: 8, padding: '4px 8px', background: '#fff2f0', border: '1px solid #ffccc7', borderRadius: 4 }}>
          <Text type="danger" style={{ fontSize: 12 }}>
            ⚠️ This shipping option is currently unavailable
          </Text>
        </div>
      )}
    </Card>
      );
    } catch (error) {
      console.error('❌ Error rendering rate card:', error, rate);
      return (
        <Card style={{ marginBottom: 12, border: '1px solid #ff4d4f' }}>
          <Text type="danger">Error rendering rate: {rate.Carrier} {rate.ServiceType}</Text>
        </Card>
      );
    }
  };

  return (
    <Modal
      title={
        <Space>
          <TruckOutlined />
          Select Shipping Rate - Order {order.name}
        </Space>
      }
      open={visible}
      onCancel={onCancel}
      width={800}
      className="shipping-modal"
      footer={[
        <Button key="cancel" onClick={onCancel}>
          Cancel
        </Button>,
        <Button key="refresh" onClick={fetchShippingRates} loading={loading}>
          Refresh Rates
        </Button>,
        <Button
          key="create"
          type="primary"
          loading={creatingLabel}
          disabled={!selectedRate}
          onClick={handleCreateLabel}
        >
          Create Shipping Label
        </Button>,
      ]}
    >
      <div style={{ marginBottom: 16 }}>
        <Descriptions size="small" column={2}>
          <Descriptions.Item label="Recipient">
            {order.customer?.first_name} {order.customer?.last_name}
          </Descriptions.Item>
          <Descriptions.Item label="Shipping Address">
            {order.shipping_address?.city}, {order.shipping_address?.province}
          </Descriptions.Item>
          <Descriptions.Item label="Order Amount">
            ${order.total_price} {order.currency}
          </Descriptions.Item>
          <Descriptions.Item label="Items Count">
            {order.line_items?.reduce((total, item) => total + item.quantity, 0) || 0} items
          </Descriptions.Item>
        </Descriptions>
      </div>

      {error && (
        <Alert
          message="Failed to fetch shipping rates"
          description={error}
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" onClick={fetchShippingRates}>
              Retry
            </Button>
          }
        />
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Spin size="large" />
          <div style={{ marginTop: 16 }}>
            <Text>Fetching shipping rates...</Text>
          </div>
        </div>
      ) : rates.length > 0 ? (
        <div className="rate-selection-area">
          <Title level={5} style={{ marginBottom: 16 }}>
            Available Shipping Options ({rates.length} options)
          </Title>
          <Radio.Group
            value={selectedRate}
            onChange={(e) => setSelectedRate(e.target.value)}
            style={{ width: '100%' }}
          >
            <Space direction="vertical" style={{ width: '100%' }}>
              {rates.map((rate) => (
                <Radio
                  key={`${rate.Carrier}-${rate.ServiceType}`}
                  value={rate}
                  style={{ width: '100%' }}
                >
                  {renderRateCard(rate)}
                </Radio>
              ))}
            </Space>
          </Radio.Group>
          
          {selectedRate && (
            <Alert
              message={`Selected: ${selectedRate.Carrier} - ${selectedRate.ServiceName || selectedRate.ServiceType}`}
              description={`Cost: $${typeof selectedRate.TotalCost === 'number' ? selectedRate.TotalCost.toFixed(2) : parseFloat(selectedRate.TotalCost || 0).toFixed(2)} ${selectedRate.Currency}`}
              type="info"
              showIcon
              style={{ marginTop: 16 }}
            />
          )}
        </div>
      ) : !loading && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Text type="secondary">No available shipping options</Text>
          <br />
          <Button type="link" onClick={fetchShippingRates}>
            Refresh Rates
          </Button>
        </div>
      )}
    </Modal>
  );
};

export default ShippingRateModal;
