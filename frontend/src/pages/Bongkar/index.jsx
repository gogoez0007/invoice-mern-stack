import { useEffect, useMemo, useState } from 'react';
import { Card, DatePicker, Input, Space, Button } from 'antd';
import { useDispatch } from 'react-redux';
import { erp } from '@/redux/erp/actions';
import useLanguage from '@/locale/useLanguage';

import { useMoney, useDate } from '@/settings';
import BongkarDataTableModule from '@/modules/BongkarModule/BongkarDataTableModule';

export default function bongkar() {
  const translate = useLanguage();
  const dispatch = useDispatch();
  const entity = 'bongkar';

  const [dateRange, setDateRange] = useState(null);
  const [pabrik, setPabrik] = useState('');
  const [lokasi, setLokasi] = useState('');

  const extraQueryParams = useMemo(() => {
    const p = {};
    if (dateRange?.[0]) p.start_date = dateRange[0].format('YYYY-MM-DD');
    if (dateRange?.[1]) p.end_date = dateRange[1].format('YYYY-MM-DD');
    if (pabrik.trim()) p.nama_pabrik = pabrik.trim();
    if (lokasi.trim()) p.lokasi = lokasi.trim();
    return p;
  }, [dateRange, pabrik, lokasi]);

  useEffect(() => {
    dispatch(erp.list({ entity: 'bongkar', options: { page: 1, items: 10, ...extraQueryParams } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraQueryParams]);

  const filterBar = (
    <Card size="small" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10 }}>
      <Space wrap size={8}>
        <DatePicker.RangePicker
          value={dateRange}
          onChange={setDateRange}
          format="DD/MM/YYYY"
          placeholder={['Tgl Bongkar Awal', 'Tgl Bongkar Akhir']}
        />
        <Input
          allowClear
          placeholder="Filter Pabrik..."
          value={pabrik}
          onChange={(e) => setPabrik(e.target.value)}
          style={{ width: 170 }}
        />
        <Input
          allowClear
          placeholder="Filter Lokasi Panen..."
          value={lokasi}
          onChange={(e) => setLokasi(e.target.value)}
          style={{ width: 170 }}
        />
        <Button onClick={() => { setDateRange(null); setPabrik(''); setLokasi(''); }}>
          Reset
        </Button>
      </Space>
    </Card>
  );

  const searchConfig = {
    entity: 'bongkar',
    displayLabels: ['nama_pabrik', 'nopol', 'tanggal_bongkar'],
    searchFields: ['nama_pabrik', 'nopol', 'tambak', 'lokasi'],
  };

  const deleteModalLabels = ['number', 'tambak.name'];
  const dataTableColumns = [
    {
      title: translate('Tanggal Bongkar'),
      dataIndex: 'tanggal_bongkar',
    },
    {
      title: translate('Pabrik'),
      dataIndex: 'nama_pabrik',
    },
    {
      title: translate('Tambak'),
      dataIndex: 'tambak',
    },
    {
      title: translate('Lokasi Panen'),
      dataIndex: 'lokasi',
    },
    {
      title: translate('Nopol'),
      dataIndex: 'nopol',
    },
  ];

  const Labels = {
    PANEL_TITLE: translate('bongkar'),
    DATATABLE_TITLE: translate('bongkar_list'),
    ADD_NEW_ENTITY: translate('add_new_bongkar'),
    ENTITY_NAME: translate('bongkar'),

    RECORD_ENTITY: translate('detail_bongkar'),
  };

  const configPage = {
    entity,
    ...Labels,
  };
  const config = {
    ...configPage,
    dataTableColumns,
    searchConfig,
    deleteModalLabels,
    filterBar,
    extraQueryParams,
  };

  return <BongkarDataTableModule config={config} />;
}
