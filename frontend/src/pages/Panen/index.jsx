import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { Card, DatePicker, Input, Space, Button } from 'antd';
import { useDispatch } from 'react-redux';
import { erp } from '@/redux/erp/actions';
import useLanguage from '@/locale/useLanguage';
import { tagColor } from '@/utils/statusTagColor';

import { useMoney, useDate } from '@/settings';
import PanenDataTableModule from '@/modules/PanenModule/PanenDataTableModule';

export default function Panen() {
  const translate = useLanguage();
  const dispatch = useDispatch();
  const { dateFormat } = useDate();
  const entity = 'panen';
  const { moneyFormatter } = useMoney();

  const [dateRange, setDateRange] = useState(null);
  const [nopol, setNopol] = useState('');
  const [driver, setDriver] = useState('');

  const extraQueryParams = useMemo(() => {
    const p = {};
    if (dateRange?.[0]) p.start_date = dateRange[0].format('YYYY-MM-DD');
    if (dateRange?.[1]) p.end_date = dateRange[1].format('YYYY-MM-DD');
    if (nopol.trim()) p.nopol = nopol.trim();
    if (driver.trim()) p.driver = driver.trim();
    return p;
  }, [dateRange, nopol, driver]);

  useEffect(() => {
    dispatch(erp.list({ entity: 'panen', options: { page: 1, items: 10, ...extraQueryParams } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraQueryParams]);

  const filterBar = (
    <Card size="small" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10 }}>
      <Space wrap size={8}>
        <DatePicker.RangePicker
          value={dateRange}
          onChange={setDateRange}
          format="DD/MM/YYYY"
          placeholder={['Tgl Angkut Awal', 'Tgl Angkut Akhir']}
        />
        <Input
          allowClear
          placeholder="Filter Nopol..."
          value={nopol}
          onChange={(e) => setNopol(e.target.value)}
          style={{ width: 150 }}
        />
        <Input
          allowClear
          placeholder="Filter Driver..."
          value={driver}
          onChange={(e) => setDriver(e.target.value)}
          style={{ width: 165 }}
        />
        <Button onClick={() => { setDateRange(null); setNopol(''); setDriver(''); }}>
          Reset
        </Button>
      </Space>
    </Card>
  );

  const searchConfig = {
    entity: 'panen',
    displayLabels: ['receipt_number', 'nopol', 'driver'],
    searchFields: 'receipt_number,nopol,driver',
  };
  const deleteModalLabels = ['number', 'tambak.name'];
  const dataTableColumns = [
    {
      title: translate('Receipt Number'),
      dataIndex: 'receipt_number',
    },
    {
      title: translate('Tambak'),
      dataIndex: 'tambak',
    },
    {
      title: translate('Driver'),
      dataIndex: 'driver',
    },
    {
      title: translate('Staff'),
      dataIndex: 'staff',
    },
    {
      title: translate('Nopol'),
      dataIndex: 'nopol',
    },
    {
      title: translate('Tanggal'),
      dataIndex: 'tanggal_angkut',
      render: (date) => {
        return dayjs(date).format(dateFormat);
      },
    },
  ];

  const Labels = {
    PANEL_TITLE: translate('panen'),
    DATATABLE_TITLE: translate('panen_list'),
    ADD_NEW_ENTITY: translate('add_new_panen'),
    ENTITY_NAME: translate('panen'),

    RECORD_ENTITY: translate('detail_panen'),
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

  return <PanenDataTableModule config={config} />;
}
