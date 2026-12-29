import { useEffect, useMemo, useState } from 'react';
import { Switch, Tag, message, Popconfirm, Space, Select, Button, Card } from 'antd';
import CrudModule from '@/modules/CrudModule/CrudModule';
import DynamicForm from '@/forms/DynamicForm';
import { fields } from './config';
import useLanguage from '@/locale/useLanguage';
import { useDispatch } from 'react-redux';
import { crud } from '@/redux/crud/actions';
import axios from 'axios';
import { API_BASE_URL } from '@/config/serverApiConfig';
import { leaveApprovalService } from '@/request/leaveApprovalService';

export default function Karyawan() {
  const translate = useLanguage();
  const dispatch = useDispatch();
  const entity = 'employees';

  const [filterOpts, setFilterOpts] = useState({
    work_units: [],
    entitas: [],
    departments: [],
    positions: [],
    locations: [],
    shifts: [],
  });
  const [workUnitIds, setWorkUnitIds] = useState([]);
  const [entitasIds, setEntitasIds] = useState([]);
  const [isActiveFilter, setIsActiveFilter] = useState(undefined);
  const [locationId, setLocationId] = useState(undefined);
  const [shiftId, setShiftId] = useState(undefined);
  const [department, setDepartment] = useState(undefined);
  const [position, setPosition] = useState(undefined);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const params = {};
        if (workUnitIds.length) params.work_unit_ids = workUnitIds.join(',');
        if (entitasIds.length) params.entitas_ids = entitasIds.join(',');
        if (department) params.department = department;
        const res = await leaveApprovalService.getFilterOptions(params);
        if (mounted && res?.success && res.result) {
          const r = res.result;
          setFilterOpts({
            work_units: r.work_units || [],
            entitas: r.entitas || [],
            departments: r.departments || [],
            positions: r.positions || [],
            locations: r.locations || [],
            shifts: r.shifts || [],
          });
          const validEnt = new Set((r.entitas || []).map((e) => Number(e.id)));
          setEntitasIds((prev) => {
            const next = prev.filter((id) => validEnt.has(Number(id)));
            return next.length === prev.length ? prev : next;
          });
          const validDept = new Set(r.departments || []);
          setDepartment((prev) => (prev && !validDept.has(prev) ? undefined : prev));
          const validPos = new Set(r.positions || []);
          setPosition((prev) => (prev && !validPos.has(prev) ? undefined : prev));
          const validLoc = new Set((r.locations || []).map((l) => Number(l.id)));
          setLocationId((prev) => (prev && !validLoc.has(Number(prev)) ? undefined : prev));
          const validShift = new Set((r.shifts || []).map((s) => Number(s.id)));
          setShiftId((prev) => (prev && !validShift.has(Number(prev)) ? undefined : prev));
        }
      } catch (err) {
        console.warn('Gagal memuat opsi filter karyawan:', err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [workUnitIds, entitasIds, department]);

  const extraQueryParams = useMemo(() => {
    const p = {};
    if (workUnitIds.length) p.work_unit_ids = workUnitIds.join(',');
    if (entitasIds.length) p.entitas_ids = entitasIds.join(',');
    if (isActiveFilter !== undefined) p.is_active = isActiveFilter;
    if (locationId) p.location_id = locationId;
    if (shiftId) p.shift_id = shiftId;
    if (department) p.department = department;
    if (position) p.position = position;
    return p;
  }, [workUnitIds, entitasIds, isActiveFilter, locationId, shiftId, department, position]);

  useEffect(() => {
    dispatch(crud.list({ entity: 'employees', options: { page: 1, items: 10, ...extraQueryParams } }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraQueryParams]);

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
          options={filterOpts.work_units.map((w) => ({ label: w.name, value: w.id }))}
          style={{ minWidth: 185 }}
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
          options={filterOpts.entitas.map((e) => ({ label: e.name, value: e.id }))}
          style={{ minWidth: 170 }}
        />
        <Select
          allowClear
          placeholder="Status Karyawan"
          value={isActiveFilter}
          onChange={setIsActiveFilter}
          options={[
            { label: 'Aktif Bekerja', value: '1' },
            { label: 'Non-Aktif / OFF', value: '0' },
          ]}
          style={{ width: 150 }}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="Lokasi"
          value={locationId}
          onChange={setLocationId}
          options={filterOpts.locations.map((l) => ({ label: l.name, value: l.id }))}
          style={{ width: 155 }}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="Shift"
          value={shiftId}
          onChange={setShiftId}
          options={filterOpts.shifts.map((s) => ({ label: s.name, value: s.id }))}
          style={{ width: 155 }}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="Departemen"
          value={department}
          onChange={setDepartment}
          options={filterOpts.departments.map((d) => ({ label: d, value: d }))}
          style={{ width: 160 }}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder="Posisi"
          value={position}
          onChange={setPosition}
          options={filterOpts.positions.map((p) => ({ label: p, value: p }))}
          style={{ width: 165 }}
        />
        <Button
          onClick={() => {
            setWorkUnitIds([]);
            setEntitasIds([]);
            setIsActiveFilter(undefined);
            setLocationId(undefined);
            setShiftId(undefined);
            setDepartment(undefined);
            setPosition(undefined);
          }}
        >
          Reset
        </Button>
      </Space>
    </Card>
  );

  const searchConfig = {
    displayLabels: ['name', 'username', 'position'],
    searchFields: 'name,username,position,department',
  };
  const deleteModalLabels = ['name'];

  const handleToggleActive = async (record, checked) => {
    try {
      const res = await axios.patch(`${API_BASE_URL}employees/${record.id}/toggle-status`, {
        is_active: checked ? 1 : 0,
      });
      if (res.data?.success) {
        message.success(
          res.data.message ||
            `Status karyawan ${record.name} berhasil diubah menjadi ${checked ? 'Aktif' : 'Non-Aktif'}.`
        );
        dispatch(crud.list({ entity: 'employees', options: { page: 1, items: 10, ...extraQueryParams } }));
      }
    } catch (err) {
      message.error(
        'Gagal mengubah status karyawan: ' + (err.response?.data?.message || err.message)
      );
    }
  };

  const dataTableColumns = [
    {
      title: 'Nama Karyawan',
      dataIndex: 'name',
      render: (text, record) => (
        <Space>
          <span style={{ fontWeight: 600 }}>{text}</span>
          {(record.is_active === 0 || record.is_active === false) && (
            <Tag color="error">OFF</Tag>
          )}
        </Space>
      ),
    },
    {
      title: 'Posisi / Jabatan',
      dataIndex: 'position',
    },
    {
      title: 'Entitas',
      dataIndex: 'nama_entitas',
      render: (val) => (val ? <Tag color="geekblue">{val}</Tag> : '-'),
    },
    {
      title: 'Work Unit',
      dataIndex: 'work_unit_name',
      render: (val) => (val ? <Tag color={val === 'Other' ? 'orange' : 'cyan'}>{val}</Tag> : '-'),
    },
    {
      title: 'Lokasi',
      dataIndex: 'lokasi',
    },
    {
      title: 'Shift',
      dataIndex: 'shift',
    },
    {
      title: 'Status Karyawan',
      dataIndex: 'is_active',
      align: 'center',
      render: (status, record) => {
        const isActive = status === 1 || status === true || status === '1' || status === undefined || status === null;
        return (
          <Popconfirm
            title={isActive ? 'Non-aktifkan Karyawan?' : 'Aktifkan Karyawan Kembali?'}
            description={
              isActive
                ? 'Karyawan ini tidak akan lagi muncul di monitoring dashboard absensi & absen harian.'
                : 'Karyawan ini akan aktif kembali di sistem absensi harian.'
            }
            onConfirm={() => handleToggleActive(record, !isActive)}
            okText="Ya, Ubah"
            cancelText="Batal"
          >
            <Space direction="vertical" size={2} align="center">
              <Switch
                checked={isActive}
                checkedChildren="ON"
                unCheckedChildren="OFF"
                style={{ backgroundColor: isActive ? '#52c41a' : '#ff4d4f' }}
              />
              <Tag color={isActive ? 'success' : 'error'} style={{ margin: 0, fontSize: 11 }}>
                {isActive ? 'Aktif Bekerja' : 'Non-Aktif / OFF'}
              </Tag>
            </Space>
          </Popconfirm>
        );
      },
    },
  ];

  const Labels = {
    PANEL_TITLE: translate('karyawan'),
    DATATABLE_TITLE: translate('karyawan_list'),
    ADD_NEW_ENTITY: translate('add_new_karyawan'),
    ENTITY_NAME: translate('karyawan'),
  };
  const configPage = {
    entity,
    ...Labels,
  };
  const readColumns = [
    { title: 'Nama Karyawan', dataIndex: 'name' },
    { title: 'Posisi', dataIndex: 'position' },
    { title: 'Entitas', dataIndex: 'nama_entitas' },
    { title: 'Work Unit', dataIndex: 'work_unit_name' },
    { title: 'Lokasi', dataIndex: 'lokasi' },
    { title: 'Shift', dataIndex: 'shift' },
  ];

  const config = {
    ...configPage,
    dataTableColumns,
    readColumns,
    fields: null, // Mengarahkan DataTable menggunakan kolom kustom berfitur switch status ON/OFF
    searchConfig,
    deleteModalLabels,
    filterBar,
    extraQueryParams,
  };

  return (
    <CrudModule
      createForm={<DynamicForm fields={fields} />}
      updateForm={<DynamicForm fields={fields} />}
      config={config}
    />
  );
}
