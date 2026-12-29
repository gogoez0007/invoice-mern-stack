import { useEffect, useMemo, useState } from 'react';
import { Card, Select, Space, Button } from 'antd';
import { useDispatch } from 'react-redux';
import { erp } from '@/redux/erp/actions';
import useLanguage from '@/locale/useLanguage';
import { leaveApprovalService } from '@/request/leaveApprovalService';

import { useMoney, useDate } from '@/settings';
import KpiDataTableModule from '@/modules/KpiModule/KPIDataTableModule';

const BULAN_OPTIONS = [
  { value: '1', label: 'Januari' }, { value: '2', label: 'Februari' }, { value: '3', label: 'Maret' },
  { value: '4', label: 'April' }, { value: '5', label: 'Mei' }, { value: '6', label: 'Juni' },
  { value: '7', label: 'Juli' }, { value: '8', label: 'Agustus' }, { value: '9', label: 'September' },
  { value: '10', label: 'Oktober' }, { value: '11', label: 'November' }, { value: '12', label: 'Desember' },
];

export default function bongkar() {
  const translate = useLanguage();
  const dispatch = useDispatch();
  const entity = 'kpi';

  const [filterOpts, setFilterOpts] = useState({ work_units: [], entitas: [] });
  const [workUnitIds, setWorkUnitIds] = useState([]);
  const [entitasIds, setEntitasIds] = useState([]);
  const [bulan, setBulan] = useState(undefined);
  const [tahun, setTahun] = useState(undefined);
  const [doneScorring, setDoneScorring] = useState(undefined);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const params = {};
        if (workUnitIds.length) params.work_unit_ids = workUnitIds.join(',');
        const res = await leaveApprovalService.getFilterOptions(params);
        if (mounted && res?.success && res.result) {
          const r = res.result;
          setFilterOpts({
            work_units: r.work_units || [],
            entitas: r.entitas || [],
          });
          const validEnt = new Set((r.entitas || []).map((e) => Number(e.id)));
          setEntitasIds((prev) => {
            const next = prev.filter((id) => validEnt.has(Number(id)));
            return next.length === prev.length ? prev : next;
          });
        }
      } catch (_) {}
    })();
    return () => { mounted = false; };
  }, [workUnitIds]);

  const extraQueryParams = useMemo(() => {
    const p = {};
    if (workUnitIds.length) p.work_unit_ids = workUnitIds.join(',');
    if (entitasIds.length) p.entitas_ids = entitasIds.join(',');
    if (bulan) p.bulan = bulan;
    if (tahun) p.tahun = tahun;
    if (doneScorring !== undefined) p.done_scorring = doneScorring;
    return p;
  }, [workUnitIds, entitasIds, bulan, tahun, doneScorring]);

  useEffect(() => {
    dispatch(erp.list({ entity: 'kpi', options: { page: 1, items: 10, ...extraQueryParams } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraQueryParams]);

  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 6 }, (_, i) => {
    const y = String(currentYear - i);
    return { value: y, label: y };
  });

  const filterBar = (
    <Card size="small" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10 }}>
      <Space wrap size={8}>
        <Select
          mode="multiple"
          allowClear
          showSearch
          maxTagCount="responsive"
          optionFilterProp="label"
          placeholder="Filter Work Unit"
          value={workUnitIds}
          onChange={setWorkUnitIds}
          options={filterOpts.work_units.map((w) => ({ value: w.id, label: w.name }))}
          style={{ minWidth: 180 }}
        />
        <Select
          mode="multiple"
          allowClear
          showSearch
          maxTagCount="responsive"
          optionFilterProp="label"
          placeholder="Filter Entitas"
          value={entitasIds}
          onChange={setEntitasIds}
          options={filterOpts.entitas.map((e) => ({ value: e.id, label: e.name }))}
          style={{ minWidth: 170 }}
        />
        <Select
          allowClear
          placeholder="Bulan"
          value={bulan}
          onChange={setBulan}
          options={BULAN_OPTIONS}
          style={{ width: 130 }}
        />
        <Select
          allowClear
          placeholder="Tahun"
          value={tahun}
          onChange={setTahun}
          options={yearOptions}
          style={{ width: 110 }}
        />
        <Select
          allowClear
          placeholder="Status Penilaian"
          value={doneScorring}
          onChange={setDoneScorring}
          options={[
            { value: '1', label: 'Sudah Dinilai' },
            { value: '0', label: 'Belum Dinilai' },
          ]}
          style={{ width: 150 }}
        />
        <Button
          onClick={() => {
            setWorkUnitIds([]);
            setEntitasIds([]);
            setBulan(undefined);
            setTahun(undefined);
            setDoneScorring(undefined);
          }}
        >
          Reset
        </Button>
      </Space>
    </Card>
  );

  const searchConfig = {
    entity: 'kpi',
    displayLabels: ['name'],
    searchFields: 'name',
  };

  const deleteModalLabels = ['number', 'tambak.name'];
  const dataTableColumns = [
    {
      title: translate('Nama'),
      dataIndex: 'name',
    },
    {
      title: translate('Bulan'),
      dataIndex: 'bulan',
    },
    {
      title: translate('Tahun'),
      dataIndex: 'tahun',
    },
    {
      title: translate('Sudah Dinilai'),
      dataIndex: 'done_scorring',
    },
    {
      title: translate('Feedback'),
      dataIndex: 'feed_back',
    },
  ];

  const Labels = {
    PANEL_TITLE: translate('Daftar KPI Karyawan'),
    DATATABLE_TITLE: translate('Daftar KPI'),
    ADD_NEW_ENTITY: translate('add_new_kpi'),
    ENTITY_NAME: translate('kpi'),

    RECORD_ENTITY: translate('detail_kpi'),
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

  return <KpiDataTableModule config={config} />;
}
