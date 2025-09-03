/**
 * Simple Shipping Rate Modal for Testing
 */

import React, { useState, useEffect } from 'react';
import { Modal, Card, Button, Typography, Spin, Alert, Descriptions, Divider, Row, Col, message } from 'antd';
import { TruckOutlined, EnvironmentOutlined, InboxOutlined, UserOutlined } from '@ant-design/icons';
import { apiService } from '@/services/api';
import type { ShopifyOrder, ShippingRate, ShippingRateRequest, ShippingLabelRequest } from '@/types';

const { Title, Text } = Typography;

interface SimpleShippingRateModalProps {
  visible: boolean;
  onCancel: () => void;
  onSuccess: (label: any) => void;
  order: ShopifyOrder;
}

const SimpleShippingRateModal: React.FC<SimpleShippingRateModalProps> = ({
  visible,
  onCancel,
  onSuccess,
  order,
}) => {
  const [loading, setLoading] = useState(false);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [shippingRequest, setShippingRequest] = useState<ShippingRateRequest | null>(null);
  const [selectedRate, setSelectedRate] = useState<ShippingRate | null>(null);
  const [creatingLabel, setCreatingLabel] = useState(false);

  useEffect(() => {
    if (visible && order) {
      fetchRates();
    }
  }, [visible, order]);

  const fetchRates = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // 计算包裹总重量
      const totalWeight = order.line_items?.reduce((total, item) => {
        return total + (item.quantity * 1); // 假设每个商品1磅
      }, 0) || 1;

      const request: ShippingRateRequest = {
        shipTo: {
          name: `${order.customer?.first_name || ''} ${order.customer?.last_name || ''}`.trim(),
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
            netWeight: 1,
            qty: item.quantity,
          })) || [],
        }],
      };

      setShippingRequest(request);

      console.log('🚛 Request:', request);
      const response = await apiService.getShippingRates(request);
      console.log('📦 Response:', response);

      if (response.status === 'success' && response.data) {
        let ratesData = [];
        if (response.data.rates && Array.isArray(response.data.rates)) {
          ratesData = response.data.rates;
        }
        
        console.log('📊 Rates:', ratesData);
        setRates(ratesData);
      }
    } catch (error: any) {
      console.error('❌ Error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLabel = async () => {
    if (!selectedRate) {
      message.warning('Please select a shipping rate first');
      return;
    }

    if (!shippingRequest) {
      message.error('Shipping request data is missing');
      return;
    }

    setCreatingLabel(true);
    try {
      // Map service types to compatible values for label creation
      let serviceType = selectedRate.ServiceType;
      if (selectedRate.Carrier === 'USPS' && selectedRate.ServiceType === 'PRIORITY') {
        serviceType = 'GRND'; // USPS Priority mail should use GRND for label creation
      }

      const labelRequest: ShippingLabelRequest = {
        ...shippingRequest,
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
      console.error('❌ Error creating shipping label:', error);
      message.error(error.message || 'Failed to create shipping label');
    } finally {
      setCreatingLabel(false);
    }
  };

  return (
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <TruckOutlined />
          <span>Shipping Rates - Order {order.name}</span>
        </div>
      }
      open={visible}
      onCancel={onCancel}
      width={800}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          Cancel
        </Button>,
        <Button 
          key="create" 
          type="primary" 
          loading={creatingLabel}
          disabled={!selectedRate || loading}
          onClick={handleCreateLabel}
        >
          Create Shipping Label
        </Button>,
      ]}
    >
      {loading ? (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin size="large" />
          <div style={{ marginTop: 16 }}>
            <Text>Loading rates...</Text>
          </div>
        </div>
      ) : error ? (
        <Alert message="Error" description={error} type="error" />
      ) : (
        <>
          {/* Simplified Shipping Info */}
          {shippingRequest && (
            <div style={{ marginBottom: 16 }}>
              <Text type="secondary">
                Shipping to: {shippingRequest.shipTo.city}, {shippingRequest.shipTo.state} {shippingRequest.shipTo.zipCode} | 
                Weight: {shippingRequest.packages[0].packageWeight} {shippingRequest.packages[0].packageWeightUom || 'LBS'}
              </Text>
              <Divider />
            </div>
          )}

          {rates.length > 0 ? (
            <div>
              <Title level={5}>Available Rates ({rates.length})</Title>
              {rates.map((rate, index) => (
                <Card 
                  key={index} 
                  style={{ 
                    marginBottom: 12,
                    border: selectedRate === rate ? '2px solid #1890ff' : 
                           (rate.success === false ? '1px solid #ff4d4f' : '1px solid #d9d9d9'),
                    opacity: rate.success === false ? 0.6 : 1,
                    cursor: rate.success !== false ? 'pointer' : 'not-allowed'
                  }}
                  onClick={() => {
                    if (rate.success !== false) {
                      setSelectedRate(rate);
                    }
                  }}
                >
                  <Row gutter={16} align="middle">
                    <Col span={6}>
                      <div style={{ textAlign: 'center' }}>
                        <TruckOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                        <div><Text strong>{rate.Carrier}</Text></div>
                      </div>
                    </Col>
                    
                    <Col span={10}>
                      <div>
                        <Text strong>{rate.ServiceName || rate.ServiceType}</Text>
                        {rate.DeliveryDays && rate.DeliveryDays > 0 && (
                          <div style={{ marginTop: 4 }}>
                            <Text type="secondary" style={{ fontSize: 12 }}>⏰ {rate.DeliveryDays} days</Text>
                          </div>
                        )}
                      </div>
                    </Col>
                    
                    <Col span={8} style={{ textAlign: 'right' }}>
                      <div>
                        <Text strong style={{ fontSize: 16, color: '#52c41a' }}>
                          ${typeof rate.TotalCost === 'number' ? rate.TotalCost.toFixed(2) : parseFloat(rate.TotalCost || 0).toFixed(2)}
                        </Text>
                        
                        {selectedRate === rate && (
                          <div style={{ marginTop: 2 }}>
                            <Text type="primary" style={{ fontSize: 12 }}>
                              ✓ Selected
                            </Text>
                          </div>
                        )}
                        
                        {rate.success === false && (
                          <div style={{ marginTop: 2 }}>
                            <Text type="danger" style={{ fontSize: 12 }}>
                              ⚠️ Unavailable
                            </Text>
                          </div>
                        )}
                      </div>
                    </Col>
                  </Row>
                </Card>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: 40 }}>
              <Text type="secondary">No rates available</Text>
            </div>
          )}
        </>
      )}
    </Modal>
  );
};

export default SimpleShippingRateModal;