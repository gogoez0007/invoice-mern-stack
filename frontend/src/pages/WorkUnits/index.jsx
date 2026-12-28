import { useEffect, useMemo, useState } from 'react';
import {
  Card,
  Table,
  Button,
  Space,
  Input,
  Modal,
  Form,
  Select,
  Switch,
  Popconfirm,
  Typography,
  Tag,
  message,
  Tooltip,
  Row,
  Col,
  Statistic,
} from 'antd';
import {
  ClusterOutlined,
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  ReloadOutlined,
  SearchOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import axios from 'axios';
import { API_BASE_URL } from '@/config/serverApiConfig';
import storePersist from '@/redux/storePersist';
import useResponsive from '@/hooks/useResponsive';
import PageHeaderBanner from '@/components/PageHeaderBanner';

const { Text } = Typography;

const UNIT_TYPE_OPTIONS = [
  { value: 'HEAD_OFFICE', label: 'Head Office', color: 'geekblue' },
  { value: 'BRANCH', label: 'Branch / Cabang', color: 'gold' },
  { value: 'FACTORY', label: 'Factory / Pabrik', color: 'purple' },
  { value: 'FARM', label: 'Farm / Tambak', color: 'green' },
  { value: 'MOBILE', label: 'Mobile / Lapangan', color: 'cyan' },
  { value: 'OTHER', label: 'Other', color: 'default' },
];

const UNIT_TYPE_MAP = Object.fromEntries(UNIT_TYPE_OPTIONS.map((o) => [o.value, o]));

function includeToken() {
  axios.defaults.baseURL = API_BASE_URL;
  axios.defaults.withCredentials = true;
  const auth = storePersist.get('auth');
  const token = auth?.current?.token;
  const username = auth?.current?.username || auth?.current?.name;
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
  if (username) {
    axios.defaults.headers.common['x-auth-user'] = username;
  }
}

export default function WorkUnitsPage() {
  const { isMobile } = useResponsive();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState([]);
  const [locations, setLocations] = useState([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();

  const fetchAll = async () => {
    setLoading(true);
    includeToken();
    try {
      const [wuRes, locRes] = await Promise.allSettled([
        axios.get('/work-units', { params: { include_inactive: 1 } }),
        axios.get('/lokasi/list'),
      ]);

      if (wuRes.status === 'fulfilled') {
        setData(wuRes.value.data?.result || []);
      } else {
        message.error('Gagal mengambil data work units');
        setData([]);
      }
      if (locRes.status === 'fulfilled') {
        const list = Array.isArray(locRes.value.data) ? locRes.value.data : (locRes.value.data?.result || []);
        setLocations(list);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchType = !typeFilter || item.unit_type === typeFilter;
      if (!matchType) return false;
      if (statusFilter === '1' && Number(item.is_active) !== 1) return false;
      if (statusFilter === '0' && Number(item.is_active) === 1) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase().trim();
      return (
        (item.name && item.name.toLowerCase().includes(q)) ||
        (item.code && item.code.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q))
      );
    });
  }, [data, search, typeFilter, statusFilter]);

  const totalActiveUnits = useMemo(() => data.filter((d) => Number(d.is_active) === 1).length, [data]);
  const totalActiveUsers = useMemo(
    () => data.reduce((acc, d) => acc + Number(d.active_users || 0), 0),
    [data]
  );

  const handleOpenCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ unit_type: 'OTHER', is_active: true });
    setModalVisible(true);
  };

  const handleOpenEdit = (record) => {
    setEditingItem(record);
    form.setFieldsValue({
      code: record.code,
      name: record.name,
      unit_type: record.unit_type || 'OTHER',
      default_location_id: record.default_location_id || null,
      description: record.description || '',
      is_active: Number(record.is_active) === 1,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    includeToken();
    try {
      const payload = {
        ...values,
        is_active: values.is_active ? 1 : 0,
      };
      if (editingItem) {
        const res = await axios.put(`/work-units/${editingItem.id}`, payload);
        message.success(res.data?.message || 'Work unit berhasil diperbarui');
      } else {
        const res = await axios.post('/work-units', payload);
        message.success(res.data?.message || 'Work unit baru berhasil ditambahkan');
      }
      setModalVisible(false);
      fetchAll();
    } catch (err) {
      message.error(err.response?.data?.message || err.message || 'Gagal menyimpan work unit');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    includeToken();
    try {
      const res = await axios.delete(`/work-units/${id}`);
      message.success(res.data?.message || `Work unit ${name} berhasil dihapus`);
      fetchAll();
    } catch (err) {
      message.error(err.response?.data?.message || err.message || 'Gagal menghapus work unit');
    }
  };

  const columns = [
    {
      title: 'No',
      width: 55,
      align: 'center',
      render: (_, __, i) => i + 1,
    },
    {
      title: 'Kode & Nama Work Unit',
      key: 'name',
      render: (_, record) => (
        <div>
          <Space wrap size={6}>
            <ClusterOutlined style={{ color: '#339393' }} />
            <Text strong style={{ color: '#0f172a', fontSize: 13.5 }}>
              {record.name}
            </Text>
            <Tag color="blue" style={{ fontWeight: 600 }}>{record.code}</Tag>
            {record.code === 'WU_OTHER' && (
              <Tag color="orange">Default Onboarding</Tag>
            )}
          </Space>
          {record.description && (
            <div style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>
              {record.description}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Tipe',
      dataIndex: 'unit_type',
      key: 'unit_type',
      width: 155,
      render: (val) => {
        const meta = UNIT_TYPE_MAP[val] || { label: val, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Karyawan',
      key: 'users',
      width: 150,
      align: 'center',
      render: (_, record) => (
        <Space direction="vertical" size={2}>
          <Tag icon={<TeamOutlined />} color="processing" style={{ margin: 0 }}>
            {record.active_users || 0} Aktif
          </Tag>
          {Number(record.total_users || 0) > Number(record.active_users || 0) && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Total: {record.total_users} termasuk nonaktif
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Default Lokasi',
      key: 'defaults',
      width: 180,
      render: (_, record) => (
        <Text style={{ fontSize: 12, color: '#475569' }}>
          {record.default_location_name || '-'}
        </Text>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      key: 'is_active',
      width: 100,
      align: 'center',
      render: (val) => (
        Number(val) === 1
          ? <Tag color="success">Aktif</Tag>
          : <Tag color="default">Nonaktif</Tag>
      ),
    },
    {
      title: 'Aksi',
      key: 'action',
      width: 120,
      align: 'center',
      render: (_, record) => (
        <Space size={6}>
          <Tooltip title="Edit Work Unit">
            <Button size="small" icon={<EditOutlined />} onClick={() => handleOpenEdit(record)} />
          </Tooltip>
          <Tooltip title={record.code === 'WU_OTHER' ? 'Default onboarding tidak dapat dihapus' : 'Hapus Work Unit'}>
            <Popconfirm
              title="Hapus Work Unit?"
              description={`Yakin ingin menghapus "${record.name}"? Work unit yang masih memiliki karyawan atau role tidak dapat dihapus.`}
              onConfirm={() => handleDelete(record.id, record.name)}
              okText="Hapus"
              okType="danger"
              cancelText="Batal"
              disabled={record.code === 'WU_OTHER'}
            >
              <Button size="small" danger icon={<DeleteOutlined />} disabled={record.code === 'WU_OTHER'} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div style={{ padding: isMobile ? 12 : 20 }}>
      <PageHeaderBanner
        icon={<ClusterOutlined />}
        title="Master Work Unit"
        tooltip="Unit kerja untuk hak akses role, filter operasional, dan alur approval cuti"
        extra={
          <Space size={16}>
            <Statistic
              title="Unit Aktif"
              value={totalActiveUnits}
              valueStyle={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}
            />
            <Statistic
              title="Karyawan Aktif"
              value={totalActiveUsers}
              valueStyle={{ fontSize: 20, fontWeight: 700, color: '#339393' }}
            />
          </Space>
        }
      />

      <Card>
        <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 16 }}>
          <Space wrap size={10}>
            <Input.Search
              placeholder="Cari kode, nama, atau deskripsi..."
              allowClear
              prefix={<SearchOutlined />}
              style={{ width: isMobile ? '100%' : 280 }}
              onSearch={setSearch}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              allowClear
              placeholder="Filter Tipe"
              style={{ width: 180 }}
              value={typeFilter}
              onChange={setTypeFilter}
              options={UNIT_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            />
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              style={{ width: 145 }}
              options={[
                { value: 'all', label: 'Semua Status' },
                { value: '1', label: 'Aktif' },
                { value: '0', label: 'Nonaktif' },
              ]}
            />
            <Button icon={<ReloadOutlined />} onClick={fetchAll}>
              Refresh
            </Button>
          </Space>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleOpenCreate}>
            Tambah Work Unit
          </Button>
        </Space>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={filteredData}
          loading={loading}
          size="middle"
          scroll={{ x: 860 }}
          pagination={{
            pageSize: 15,
            showSizeChanger: true,
            showTotal: (total) => `Total ${total} work unit`,
          }}
        />
      </Card>

      <Modal
        title={
          <Space>
            <ClusterOutlined style={{ color: '#339393' }} />
            <span>{editingItem ? `Edit Work Unit: ${editingItem.name}` : 'Tambah Work Unit Baru'}</span>
          </Space>
        }
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        onOk={() => form.submit()}
        confirmLoading={submitting}
        okText="Simpan"
        cancelText="Batal"
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 12 }}>
          <Row gutter={12}>
            <Col span={10}>
              <Form.Item
                name="code"
                label="Kode Work Unit"
                rules={[{ required: true, message: 'Kode wajib diisi' }]}
                tooltip="Huruf kapital & underscore, misal: WU_LAMPUNG"
              >
                <Input
                  placeholder="WU_CABANG_BARU"
                  style={{ textTransform: 'uppercase' }}
                  disabled={editingItem?.code === 'WU_OTHER'}
                />
              </Form.Item>
            </Col>
            <Col span={14}>
              <Form.Item
                name="name"
                label="Nama Work Unit"
                rules={[{ required: true, message: 'Nama wajib diisi' }]}
              >
                <Input placeholder="Contoh: Tambak Lampung" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="unit_type" label="Tipe Unit" rules={[{ required: true }]}>
                <Select options={UNIT_TYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="is_active" label="Status Aktif" valuePropName="checked">
                <Switch
                  checkedChildren="Aktif"
                  unCheckedChildren="Nonaktif"
                  disabled={editingItem?.code === 'WU_OTHER'}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="default_location_id" label="Default Lokasi">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              placeholder="Pilih lokasi..."
              options={locations.map((l) => ({ value: l.id, label: l.name }))}
            />
          </Form.Item>

          <Form.Item name="description" label="Deskripsi">
            <Input.TextArea rows={2} placeholder="Penjelasan singkat cakupan operasional unit kerja ini..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
