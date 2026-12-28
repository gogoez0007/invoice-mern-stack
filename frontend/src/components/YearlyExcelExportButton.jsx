import React, { useEffect, useState } from 'react';
import { Button, Modal, Select, Space, Typography, message } from 'antd';
import { FileExcelOutlined } from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';
import storePersist from '@/redux/storePersist';

const { Text } = Typography;

function buildAuthHeaders() {
  const headers = {};
  try {
    const auth = storePersist.get('auth');
    if (auth?.current?.token) {
      headers.Authorization = `Bearer ${auth.current.token}`;
    }
    const username = auth?.current?.username || auth?.current?.name;
    if (username) {
      headers['x-auth-user'] = username;
    }
  } catch (_) {}
  return headers;
}

export default function YearlyExcelExportButton({
  baseUrl,
  endpoint,
  yearsEndpoint,
  filePrefix = 'Laporan_Yearly',
  modalTitle = 'Download Laporan Tahunan (Yearly Excel)',
  description = 'File Excel berisi Summary, KPI, breakdown bulanan Januari–Desember lengkap dengan grafik Excel native serta sheet detail.',
  defaultYear,
  buttonLabel = 'Export Excel Yearly',
  countLabel = 'transaksi',
  size = 'middle',
}) {
  const currentYear = dayjs().year();
  const [open, setOpen] = useState(false);
  const [exportYear, setExportYear] = useState(Number(defaultYear) || currentYear);
  const [exporting, setExporting] = useState(false);
  const [availableYears, setAvailableYears] = useState([]);

  useEffect(() => {
    if (!open || !yearsEndpoint) return;
    let active = true;
    const normalizedBase = String(baseUrl || '').endsWith('/') ? baseUrl : `${baseUrl}/`;
    axios
      .get(`${normalizedBase}${String(yearsEndpoint).replace(/^\/+/, '')}`, {
        headers: buildAuthHeaders(),
        withCredentials: true,
      })
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        setAvailableYears(rows);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [open, baseUrl, yearsEndpoint]);

  const yearMap = new Map();
  availableYears.forEach((item) => {
    if (item?.year) yearMap.set(Number(item.year), Number(item.count || 0));
  });
  for (let yr = currentYear; yr >= Math.min(2023, currentYear - 3); yr -= 1) {
    if (!yearMap.has(yr)) yearMap.set(yr, null);
  }
  const yearOptions = Array.from(yearMap.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([yr, cnt]) => ({
      value: yr,
      label: cnt !== null ? `${yr} (${new Intl.NumberFormat('id-ID').format(cnt)} ${countLabel})` : `${yr}`,
    }));

  const handleDownload = async () => {
    const year = Number(exportYear) || currentYear;
    const normalizedBase = String(baseUrl || '').endsWith('/') ? baseUrl : `${baseUrl}/`;
    const urlPath = `${normalizedBase}${String(endpoint).replace(/^\/+/, '')}`;
    setExporting(true);
    try {
      const response = await axios.get(urlPath, {
        params: { year },
        headers: buildAuthHeaders(),
        withCredentials: true,
        responseType: 'blob',
        timeout: 120000,
      });
      const blob = new Blob([response.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filePrefix}_${year}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setOpen(false);
      message.success(`Laporan Yearly ${year} berhasil diunduh`);
    } catch (err) {
      message.error('Gagal mengunduh laporan Excel Yearly');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <Button
        size={size}
        icon={<FileExcelOutlined />}
        onClick={() => {
          setExportYear(Number(defaultYear) || currentYear);
          setOpen(true);
        }}
        style={{ color: '#15803d', borderColor: '#86efac', fontWeight: 600 }}
      >
        {buttonLabel}
      </Button>

      <Modal
        title={modalTitle}
        open={open}
        onCancel={() => {
          if (!exporting) setOpen(false);
        }}
        okText={exporting ? 'Memproses Excel...' : 'Download Excel'}
        cancelText="Batal"
        confirmLoading={exporting}
        okButtonProps={{
          icon: <FileExcelOutlined />,
          style: { backgroundColor: '#15803d', borderColor: '#15803d' },
        }}
        onOk={handleDownload}
      >
        <Space direction="vertical" size="middle" style={{ width: '100%', paddingTop: 8 }}>
          <Text type="secondary">{description}</Text>
          <div>
            <Text strong style={{ display: 'block', marginBottom: 6 }}>
              Pilih Tahun Laporan:
            </Text>
            <Select
              value={exportYear}
              onChange={(val) => setExportYear(val)}
              options={yearOptions}
              style={{ width: '100%' }}
              size="large"
            />
          </div>
        </Space>
      </Modal>
    </>
  );
}
