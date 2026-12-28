import React, { useState, useEffect } from 'react';
import {
  Card,
  Form,
  Input,
  InputNumber,
  Select,
  Button,
  Switch,
  Typography,
  message,
  Alert,
  Space,
  Row,
  Col,
  Divider,
  Tag,
  Tooltip,
} from 'antd';
import {
  MailOutlined,
  SaveOutlined,
  SendOutlined,
  CheckCircleOutlined,
  ThunderboltOutlined,
  ApiOutlined,
  ReloadOutlined,
  InfoCircleOutlined,
  LockOutlined,
} from '@ant-design/icons';
import { leaveApprovalService } from '@/request/leaveApprovalService';
import useResponsive from '@/hooks/useResponsive';
import PageHeaderBanner from '@/components/PageHeaderBanner';

const { Text } = Typography;

export default function LeaveEmailConfigPage() {
  const { isMobile } = useResponsive();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Test Email State
  const [testing, setTesting] = useState(false);
  const [testEmailInput, setTestEmailInput] = useState('');
  const [testResult, setTestResult] = useState(null);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await leaveApprovalService.getEmailConfig();
      if (res.success && res.data) {
        form.setFieldsValue({
          smtp_host: res.data.smtp_host || 'mailinbox.delmargroup.co.id',
          smtp_port: parseInt(res.data.smtp_port || '1081', 10),
          smtp_secure: res.data.smtp_secure || 'ssl',
          smtp_user: res.data.smtp_user || '',
          smtp_pass: res.data.smtp_has_pass ? '••••••••' : '',
          from_name: res.data.from_name || 'HRD Hermes360 - Izin Karyawan',
          from_email: res.data.from_email || 'recruitment@delmargroup.id',
        });
        if (!testEmailInput) {
          setTestEmailInput(res.data.from_email || 'recruitment@delmargroup.id');
        }
      }
    } catch (err) {
      console.error(err);
      message.error('Gagal mengambil konfigurasi email dari server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async (values) => {
    setSaving(true);
    try {
      const res = await leaveApprovalService.updateEmailConfig(values);
      if (res.success) {
        message.success('Konfigurasi server email berhasil disimpan!');
        fetchConfig();
      } else {
        message.error(res.message || 'Gagal menyimpan konfigurasi.');
      }
    } catch (err) {
      console.error(err);
      message.error(err.response?.data?.message || err.message || 'Gagal menyimpan konfigurasi.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    if (!testEmailInput || !testEmailInput.includes('@')) {
      message.warning('Masukkan alamat email tujuan pengujian yang valid.');
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const values = form.getFieldsValue();
      const payload = {
        ...values,
        target_email: testEmailInput.trim(),
      };

      const res = await leaveApprovalService.testEmailConfig(payload);
      if (res.success) {
        setTestResult({
          status: 'success',
          message: res.message || 'Koneksi TCP socket dan pengiriman email berhasil!',
          details: res.result,
        });
        message.success('Uji coba koneksi SMTP sukses!');
      } else {
        setTestResult({
          status: 'error',
          message: res.message || 'Gagal terhubung ke server SMTP.',
        });
        message.error(res.message || 'Pengujian gagal.');
      }
    } catch (err) {
      console.error(err);
      const errMsg = err.response?.data?.message || err.message || 'Terjadi kesalahan saat pengujian SMTP.';
      setTestResult({
        status: 'error',
        message: errMsg,
      });
      message.error(errMsg);
    } finally {
      setTesting(false);
    }
  };

  return (
    <div style={{ padding: isMobile ? 12 : 20, maxWidth: 1100, margin: '0 auto' }}>
      <PageHeaderBanner
        icon={<MailOutlined />}
        title="Konfigurasi Email Approval"
        extra={
          <Button icon={<ReloadOutlined />} onClick={fetchConfig} loading={loading}>
            Muat Ulang
          </Button>
        }
      />

      <Row gutter={[16, 16]}>
        {/* Form Configuration Column */}
        <Col xs={24} lg={15}>
          <Card
            title={
              <Space size={8}>
                <ApiOutlined style={{ color: '#339393' }} />
                <span>Parameter Server SMTP</span>
              </Space>
            }
          >
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSave}
              initialValues={{
                smtp_port: 1081,
                smtp_secure: 'ssl',
              }}
            >
              <Row gutter={16}>
                <Col xs={24} sm={16}>
                  <Form.Item
                    name="smtp_host"
                    label="SMTP Host"
                    rules={[{ required: true, message: 'SMTP Host wajib diisi' }]}
                  >
                    <Input placeholder="mailinbox.delmargroup.co.id" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={8}>
                  <Form.Item
                    name="smtp_port"
                    label="Port SMTP"
                    tooltip="Mendukung port standar maupun kustom, misal 1081, 465, 587, 25, 2525"
                    rules={[{ required: true, message: 'Port wajib diisi' }]}
                  >
                    <InputNumber min={1} max={65535} style={{ width: '100%' }} placeholder="1081" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="smtp_secure"
                    label="Protokol Keamanan"
                    rules={[{ required: true }]}
                  >
                    <Select>
                      <Select.Option value="ssl">SSL / TLS</Select.Option>
                      <Select.Option value="starttls">STARTTLS</Select.Option>
                      <Select.Option value="tls">TLS Standard</Select.Option>
                      <Select.Option value="none">Tanpa Enkripsi</Select.Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="smtp_user"
                    label="Username SMTP"
                    rules={[{ required: true, message: 'Username SMTP wajib diisi' }]}
                  >
                    <Input placeholder="info@nuseafood.com" />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col xs={24} sm={24}>
                  <Form.Item
                    name="smtp_pass"
                    label="Password SMTP"
                    tooltip="Biarkan tidak berubah bila tidak ingin mengganti password tersimpan."
                  >
                    <Input.Password
                      placeholder="Masukkan password akun SMTP"
                      prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Divider style={{ margin: '12px 0 16px' }} />

              <div style={{ fontSize: 14, fontWeight: 600, color: '#0f172a', marginBottom: 12 }}>
                Identitas Pengirim
              </div>

              <Row gutter={16}>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="from_name"
                    label="Nama Pengirim"
                    rules={[{ required: true, message: 'Nama pengirim wajib diisi' }]}
                  >
                    <Input placeholder="HRD Hermes360 - Izin Karyawan" />
                  </Form.Item>
                </Col>
                <Col xs={24} sm={12}>
                  <Form.Item
                    name="from_email"
                    label="Email Pengirim"
                    rules={[{ required: true, type: 'email', message: 'Email pengirim tidak valid' }]}
                  >
                    <Input placeholder="recruitment@delmargroup.id" />
                  </Form.Item>
                </Col>
              </Row>

              <div style={{ marginTop: 8 }}>
                <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={saving}>
                  Simpan Konfigurasi Email
                </Button>
              </div>
            </Form>
          </Card>
        </Col>

        {/* Diagnostics & Testing Column */}
        <Col xs={24} lg={9}>
          <Card
            title={
              <Space size={8}>
                <ThunderboltOutlined style={{ color: '#339393' }} />
                <span>Uji Koneksi</span>
              </Space>
            }
            style={{ marginBottom: 16 }}
          >
            <Form.Item label="Email Tujuan Pengujian" style={{ marginBottom: 12 }}>
              <Input
                placeholder="nama@delmargroup.id"
                value={testEmailInput}
                onChange={(e) => setTestEmailInput(e.target.value)}
              />
            </Form.Item>

            <Button
              icon={<SendOutlined />}
              onClick={handleTestConnection}
              loading={testing}
              block
              style={{
                borderColor: '#339393',
                color: '#287878',
              }}
            >
              Uji Koneksi & Kirim Email Test
            </Button>

            {testResult && (
              <div style={{ marginTop: 14 }}>
                <Alert
                  type={testResult.status === 'success' ? 'success' : 'error'}
                  message={
                    <Text strong style={{ fontSize: 13 }}>
                      {testResult.status === 'success' ? 'Pengujian Sukses' : 'Pengujian Gagal'}
                    </Text>
                  }
                  description={
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      <p style={{ margin: '0 0 6px' }}>{testResult.message}</p>
                      {testResult.details && (
                        <div style={{ background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                          <div><strong>Host:</strong> {testResult.details.host}:{testResult.details.port}</div>
                          <div><strong>Penerima:</strong> {testResult.details.recipient}</div>
                        </div>
                      )}
                    </div>
                  }
                  showIcon
                />
              </div>
            )}
          </Card>

          <Card size="small" style={{ background: '#f8fafc', borderColor: '#e2e8f0' }}>
            <Space align="start" size={8}>
              <InfoCircleOutlined style={{ color: '#339393', fontSize: 16, marginTop: 2 }} />
              <Text style={{ fontSize: 12, color: '#64748b', lineHeight: 1.5 }}>
                Port internal Delta Marine: <strong>1081</strong> (SSL/TLS). Penyedia eksternal umumnya memakai port 587 atau 465.
              </Text>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

