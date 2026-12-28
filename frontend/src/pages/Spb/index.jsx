import React, { useEffect, useMemo, useState } from "react";
import {
    Button, Input, Space, Table, Popconfirm, message, Card, Tag, Typography, Select, DatePicker
} from "antd";
import {
    PlusOutlined, ReloadOutlined, SearchOutlined,
    FileTextOutlined, ArrowLeftOutlined, BarChartOutlined
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { Link } from 'react-router-dom';
import { tradeRequest } from "@/request/tradeClient";
import PageHeaderBanner from "@/components/PageHeaderBanner";

const { Text } = Typography;

// === formatter angka (tanpa currency) ===
const nfID = new Intl.NumberFormat("id-ID");
const fmtInt = (v) => {
    const n = Number(v || 0);
    return nfID.format(Number.isFinite(n) ? n : 0);
};

export default function SPBIndex() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ page: 1, pageSize: 10, total: 0 });
    const [q, setQ] = useState("");
    const [companyFilter, setCompanyFilter] = useState(null);
    const [dateRange, setDateRange] = useState(null);

    const fetchData = async (page = meta.page, pageSize = meta.pageSize, keyword = q) => {
        try {
            setLoading(true);
            const res = await tradeRequest.list({
                entity: "spb",
                options: { page, items: pageSize, q: keyword || undefined },
            });
            const list = res?.result || [];
            setRows(Array.isArray(list) ? list : []);
            setMeta({
                page: res?.pagination?.page || page,
                pageSize: res?.pagination?.pageSize || pageSize,
                total: res?.pagination?.count ?? list.length,
            });
        } catch (e) {
            console.error(e);
            message.error("Gagal memuat data SPB");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData(1, meta.pageSize, "");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const companyOptions = useMemo(() => {
        const set = new Set(rows.map((r) => r.perusahaan_nama).filter(Boolean));
        return Array.from(set).sort().map((p) => ({ label: p, value: p }));
    }, [rows]);

    const filteredRows = useMemo(() => {
        return rows.filter((r) => {
            if (companyFilter && r.perusahaan_nama !== companyFilter) return false;
            if (dateRange && dateRange[0] && dateRange[1]) {
                const d = r.tanggal_kirim_awal ? dayjs(r.tanggal_kirim_awal) : null;
                if (!d || !d.isValid()) return false;
                if (d.isBefore(dateRange[0], "day") || d.isAfter(dateRange[1], "day")) return false;
            }
            return true;
        });
    }, [rows, companyFilter, dateRange]);

    const columns = useMemo(
        () => [
            {
                title: "No",
                width: 70,
                render: (_v, _r, i) => (meta.page - 1) * meta.pageSize + i + 1,
            },
            {
                title: "No SPB",
                dataIndex: "no_spb",
                render: (v, r) => (
                    <a onClick={() => navigate(`/spb/read/${r.id}`)}>
                        <strong>{v}</strong>
                    </a>
                ),
            },
            {
                title: "Perusahaan",
                dataIndex: "perusahaan_nama",
                render: (v) => (v ? <Tag color="blue">{v}</Tag> : <Tag>—</Tag>),
            },
            {
                title: "Total Qty",
                dataIndex: "total_qty_kontrak",
                align: "right",
                render: (v) => fmtInt(v), // format ribuan tanpa currency
            },
            {
                title: "Tanggal Kirim",
                key: "tgl",
                render: (_, r) => (
                    <span>
                        {r.tanggal_kirim_awal} — {r.tanggal_kirim_akhir}
                    </span>
                ),
            },
            {
                title: "Dibuat",
                dataIndex: "created_date",
                render: (v) => (v ? dayjs(v).format("YYYY-MM-DD HH:mm") : "-"),
                responsive: ["lg"],
            },
            {
                title: "Aksi",
                width: 260,
                render: (_, r) => (
                    <Space>
                        <Button size="small" onClick={() => navigate(`/spb/read/${r.id}`)}>
                            Lihat
                        </Button>
                        <Button size="small" onClick={() => navigate(`/spb/update/${r.id}`)}>
                            Edit
                        </Button>
                        <Popconfirm
                            title="Hapus SPB ini?"
                            okText="Ya"
                            cancelText="Batal"
                            onConfirm={async () => {
                                try {
                                    const res = await tradeRequest.delete({ entity: "spb", id: r.id });
                                    if (res?.success) {
                                        message.success("SPB terhapus");
                                        fetchData(meta.page, meta.pageSize, q);
                                    }
                                } catch {
                                    message.error("Gagal menghapus SPB");
                                }
                            }}
                        >
                            <Button size="small" danger>
                                Hapus
                            </Button>
                        </Popconfirm>
                    </Space>
                ),
            },
        ],
        [navigate, meta.page, meta.pageSize, q]
    );

    return (
        <>
            <PageHeaderBanner
                icon={<FileTextOutlined />}
                title="Permintaan Barang"
                extra={
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
                        Kembali
                    </Button>
                }
            />

            {/* Toolbar + Tabel */}
            <Card>
                <Space wrap style={{ marginBottom: 16, width: "100%", justifyContent: "space-between" }}>
                    <Space wrap>
                        <Input.Search
                            placeholder="Cari No SPB atau Perusahaan…"
                            allowClear
                            prefix={<SearchOutlined />}
                            onSearch={(val) => {
                                setQ(val);
                                fetchData(1, meta.pageSize, val);
                            }}
                            style={{ width: 260 }}
                        />
                        <Select
                            allowClear
                            showSearch
                            placeholder="Perusahaan"
                            value={companyFilter}
                            onChange={setCompanyFilter}
                            options={companyOptions}
                            style={{ width: 185 }}
                        />
                        <DatePicker.RangePicker
                            value={dateRange}
                            onChange={setDateRange}
                            format="DD/MM/YYYY"
                            placeholder={["Kirim Awal", "Kirim Akhir"]}
                        />
                        <Button icon={<ReloadOutlined />} onClick={() => { setCompanyFilter(null); setDateRange(null); fetchData(meta.page, meta.pageSize, q); }}>
                            Reload
                        </Button>
                    </Space>
                    <Space>
                        <Link to="/spb/analytics">
                            <Button icon={<BarChartOutlined />}>Analitik Kontrak</Button>
                        </Link>
                        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/spb/create")}>
                            Tambah SPB
                        </Button>
                    </Space>
                </Space>

                <Table
                    rowKey="id"
                    columns={columns}
                    dataSource={filteredRows}
                    loading={loading}
                    pagination={{
                        current: meta.page,
                        pageSize: meta.pageSize,
                        total: meta.total,
                        showSizeChanger: true,
                        onChange: (p, ps) => fetchData(p, ps, q),
                    }}
                    size="middle"
                />
            </Card>
        </>
    );
}
