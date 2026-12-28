import { useCallback, useEffect, useState } from 'react';

import {
  EyeOutlined,
  EditOutlined,
  DeleteOutlined,
  EllipsisOutlined,
  RedoOutlined,
  ArrowLeftOutlined,
  DownloadOutlined,
} from '@ant-design/icons';
import { Dropdown, Table, Button, Input } from 'antd';
import { PageHeader } from '@ant-design/pro-layout';

import { useSelector, useDispatch } from 'react-redux';
import { crud } from '@/redux/crud/actions';
import { selectListItems } from '@/redux/crud/selectors';
import useLanguage from '@/locale/useLanguage';
import { dataForTable } from '@/utils/dataStructure';
import { useMoney, useDate } from '@/settings';

import { generate as uniqueId } from 'shortid';

import { useCrudContext } from '@/context/crud';
import * as XLSX from 'xlsx';
import { FileExcelOutlined } from '@ant-design/icons';

import useResponsive from '@/hooks/useResponsive';

function AddNewItem({ config }) {
  const { crudContextAction } = useCrudContext();
  const { collapsedBox, panel } = crudContextAction;
  const { ADD_NEW_ENTITY } = config;

  const handelClick = () => {
    panel.open();
    collapsedBox.close();
  };

  return (
    <Button onClick={handelClick} type="primary">
      {ADD_NEW_ENTITY}
    </Button>
  );
}
export default function DataTable({ config, extra = [] }) {
  const { isMobile } = useResponsive();
  let { entity, dataTableColumns, DATATABLE_TITLE, fields, searchConfig, filterBar = null, extraQueryParams = null } = config;
  const { crudContextAction } = useCrudContext();
  const { panel, collapsedBox, modal, readBox, editBox, advancedBox } = crudContextAction;
  const translate = useLanguage();
  const { moneyFormatter } = useMoney();
  const { dateFormat } = useDate();

  const [currentPagination, setCurrentPagination] = useState({ current: 1, pageSize: 10 });
  const [searchValue, setSearchValue] = useState('');

  const items = [
    {
      label: translate('Show'),
      key: 'read',
      icon: <EyeOutlined />,
    },
    {
      label: translate('Edit'),
      key: 'edit',
      icon: <EditOutlined />,
    },
    ...extra,
    {
      type: 'divider',
    },

    {
      label: translate('Delete'),
      key: 'delete',
      icon: <DeleteOutlined />,
    },
  ];

  const handleRead = (record) => {
    dispatch(crud.currentItem({ data: record }));
    panel.open();
    collapsedBox.open();
    readBox.open();
  };
  function handleEdit(record) {
    dispatch(crud.currentItem({ data: record }));
    dispatch(crud.currentAction({ actionType: 'update', data: record }));
    editBox.open();
    panel.open();
    collapsedBox.open();
  }
  function handleDelete(record) {
    dispatch(crud.currentAction({ actionType: 'delete', data: record }));
    modal.open();
  }

  function handleUpdatePassword(record) {
    dispatch(crud.currentItem({ data: record }));
    dispatch(crud.currentAction({ actionType: 'update', data: record }));
    advancedBox.open();
    panel.open();
    collapsedBox.open();
  }

  let dispatchColumns = [];
  if (fields) {
    dispatchColumns = [...dataForTable({ fields, translate, moneyFormatter, dateFormat })];
  } else {
    dispatchColumns = [...dataTableColumns];
  }

  dataTableColumns = [
    {
      title: 'No',
      dataIndex: 'no',
      key: 'no',
      render: (_, __, index) => (currentPagination.current - 1) * currentPagination.pageSize + index + 1,
    },
    ...dispatchColumns.map((col) => ({
      ...col,
      sorter: (a, b) => {
        if (typeof a[col.dataIndex] === 'string') {
          return a[col.dataIndex]?.localeCompare(b[col.dataIndex]);
        }
        return (a[col.dataIndex] || 0) - (b[col.dataIndex] || 0);
      },
    })),
    {
      title: 'Action',
      key: 'action',
      fixed: 'right',
      render: (_, record) => (
        <Dropdown
          menu={{
            items,
            onClick: ({ key }) => {
              switch (key) {
                case 'read':
                  handleRead(record);
                  break;
                case 'edit':
                  handleEdit(record);
                  break;
                case 'delete':
                  handleDelete(record);
                  break;
                case 'updatePassword':
                  handleUpdatePassword(record);
                  break;
                default:
                  break;
              }
            },
          }}
          trigger={['click']}
        >
          <EllipsisOutlined
            style={{ cursor: 'pointer', fontSize: '24px' }}
            onClick={(e) => e.preventDefault()}
          />
        </Dropdown>
      ),
    },
  ];

  const { result: listResult, isLoading: listIsLoading } = useSelector(selectListItems);

  const { pagination, items: dataSource } = listResult;

  const dispatch = useDispatch();

  const handelDataTableLoad = useCallback((pagination, filters, sorter) => {
    setCurrentPagination(pagination);
    const options = {
      page: pagination.current || 1,
      items: pagination.pageSize || 10,
      ...(searchValue ? { q: searchValue, fields: searchConfig?.searchFields || '' } : {}),
      ...(extraQueryParams || {}),
      sortField: sorter.field,
      sortOrder: sorter.order,
    };
    dispatch(crud.list({ entity, options }));
  }, [entity, searchValue, searchConfig?.searchFields, extraQueryParams]);

  const filterTable = (e) => {
    const value = e.target.value;
    setSearchValue(value);
    setCurrentPagination({ current: 1, pageSize: currentPagination.pageSize });
    const options = {
      q: value,
      fields: searchConfig?.searchFields || '',
      ...(extraQueryParams || {}),
      page: 1,
      items: currentPagination.pageSize,
    };
    dispatch(crud.list({ entity, options }));
  };

  const dispatcher = () => {
    const options = {
      page: 1,
      items: currentPagination.pageSize,
      ...(searchValue ? { q: searchValue, fields: searchConfig?.searchFields || '' } : {}),
      ...(extraQueryParams || {}),
    };
    dispatch(crud.list({ entity, options }));
  };

  const exportToExcel = () => {
    const worksheet = XLSX.utils.json_to_sheet(dataSource);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    XLSX.writeFile(workbook, `${entity}_data.xlsx`);
  };

  useEffect(() => {
    const controller = new AbortController();
    dispatcher();
    return () => {
      controller.abort();
    };
  }, []);

  return (
    <>
      {isMobile ? (
        <div
          style={{
            position: 'sticky',
            top: 56,
            zIndex: 890,
            backgroundColor: '#ffffff',
            padding: '10px 0 12px',
            marginBottom: 16,
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Button
                type="text"
                icon={<ArrowLeftOutlined />}
                onClick={() => window.history.back()}
                style={{ padding: '4px 8px' }}
              />
              <h2
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {DATATABLE_TITLE}
              </h2>
            </div>
            <AddNewItem config={config} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Input
              key="searchFilterDataTable"
              onChange={filterTable}
              placeholder={translate('search')}
              allowClear
              style={{ width: '100%', height: 38 }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <Button
                onClick={dispatcher}
                key={`${uniqueId()}`}
                icon={<RedoOutlined />}
                style={{ flex: 1, height: 38 }}
              >
                {translate('Refresh')}
              </Button>
              <Button
                onClick={exportToExcel}
                key={`${uniqueId()}`}
                icon={<FileExcelOutlined style={{ color: '#217346' }} />}
                style={{
                  backgroundColor: '#d9f7be',
                  borderColor: '#b7eb8f',
                  color: '#217346',
                  flex: 1,
                  height: 38,
                }}
              >
                Export
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <PageHeader
          onBack={() => window.history.back()}
          backIcon={<ArrowLeftOutlined />}
          title={DATATABLE_TITLE}
          ghost={false}
          extra={[
            <Input
              key={`searchFilterDataTable}`}
              onChange={filterTable}
              placeholder={translate('search')}
              allowClear
            />,
            <Button onClick={dispatcher} key={`${uniqueId()}`} icon={<RedoOutlined />}>
              {translate('Refresh')}
            </Button>,
            <Button
              onClick={exportToExcel}
              key={`${uniqueId()}`}
              icon={<FileExcelOutlined style={{ color: '#217346' }} />}
              style={{ backgroundColor: '#d9f7be', borderColor: '#b7eb8f', color: '#217346' }}
            >
              Export to Excel
            </Button>,
            <AddNewItem key={`${uniqueId()}`} config={config} />,
          ]}
          style={{
            padding: '20px 0px',
          }}
        />
      )}
      <div style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
        {filterBar ? <div style={{ marginBottom: 14 }}>{filterBar}</div> : null}
        <Table
          columns={dataTableColumns}
          rowKey={(item) => item.id}
          dataSource={dataSource}
          pagination={pagination}
          loading={listIsLoading}
          onChange={handelDataTableLoad}
          scroll={{ x: 'max-content' }}
          rowClassName={(_, index) => ''}
          onRow={(_, index) => ({
            style: {
              backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#f0f5f5',
            },
          })}
        />
      </div>
    </>
  );
}
