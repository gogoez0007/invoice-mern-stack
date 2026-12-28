// AgreementIndex.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
    Button,
    Input,
    Space,
    Table,
    Card,
    Tag,
    Typography,
    message,
    Dropdown,
    Modal,
    Select,
    DatePicker,
} from "antd";
import {
    ReloadOutlined,
    SearchOutlined,
    FileTextOutlined,
    ArrowLeftOutlined,
    EyeOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    DownOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import dayjs from "dayjs";
import { selectCurrentAdmin } from '@/redux/auth/selectors';
import { useSelector } from 'react-redux';
import useResponsive from '@/hooks/useResponsive';
import PageHeaderBanner from '@/components/PageHeaderBanner';

const { Title, Text } = Typography;

const AGREEMENT_API_URL = "https://apimitra.delmargroup.co.id/api/agreements";
// URL portal mitra
const AGREEMENT_PORTAL_URL = "https://mitra.delmargroup.co.id";

// === buka portal berdasarkan NIK (driver_ktp) DI TAB BARU ===
function openAgreementPortal(row) {
    const nik = row?.driver_ktp;
    if (!nik) {
        message.warning("NIK (driver_ktp) tidak tersedia untuk baris ini.");
        return;
    }

    const base = AGREEMENT_PORTAL_URL.replace(/\/+$/, "");
    const url = `${base}/?nik=${encodeURIComponent(nik)}`;

    // Buka tab baru (aman: noopener/noreferrer). Fallback jika popup diblok.
    const w = window.open(url, "_blank", "noopener,noreferrer");
    if (!w) {
        try {
            const a = document.createElement("a");
            a.href = url;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch {
            // terakhir, paksa pindah tab yang sama
            window.location.href = url;
        }
    }
}

export default function AgreementIndex() {
    const { isMobile } = useResponsive();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState([]);
    const [meta, setMeta] = useState({ page: 1, pageSize: 10, total: 0 });
    const [q, setQ] = useState("");
    const [statusFilter, setStatusFilter] = useState(null);
    const [companyFilter, setCompanyFilter] = useState(null);
    const [dateRange, setDateRange] = useState(null);
    const currentAdmin = useSelector(selectCurrentAdmin);
    const isAdminCban = ['dewi3515'];
    const isCban = isAdminCban.includes(currentAdmin?.username);

    const fetchData = async (page = meta.page, pageSize = meta.pageSize) => {
        try {
            setLoading(true);
            const { data } = await axios.get(AGREEMENT_API_URL);
            const list = Array.isArray(data) ? data : [];
            setRows(list);
            setMeta((m) => ({ ...m, page, pageSize, total: list.length }));
        } catch (e) {
            console.error(e);
            message.error("Gagal memuat data Agreement");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData(1, meta.pageSize);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const companyOptions = useMemo(() => {
        const set = new Set(rows.map((r) => r.company_name).filter(Boolean));
        return Array.from(set).sort().map((c) => ({ label: c, value: c }));
    }, [rows]);

    const filteredRows = useMemo(() => {
        const kw = q.trim().toLowerCase();
        return rows.filter((item) => {
            if (kw) {
                const hit =
                    (item.agreement_number || "").toLowerCase().includes(kw) ||
                    (item.driver_name || "").toLowerCase().includes(kw) ||
                    (item.company_name || "").toLowerCase().includes(kw) ||
                    (item.driver_ktp || "").toLowerCase().includes(kw);
                if (!hit) return false;
            }
            if (statusFilter) {
                const st = String(item.status || "").toLowerCase();
                if (statusFilter === "active" && st !== "active" && st !== "aktif") return false;
                if (statusFilter !== "active" && st !== statusFilter) return false;
            }
            if (companyFilter && item.company_name !== companyFilter) return false;
            if (dateRange && dateRange[0] && dateRange[1]) {
                const d = item.agreement_date ? dayjs(item.agreement_date) : null;
                if (!d || !d.isValid()) return false;
                if (d.isBefore(dateRange[0], "day") || d.isAfter(dateRange[1], "day")) return false;
            }
            return true;
        });
    }, [rows, q, statusFilter, companyFilter, dateRange]);

    // ====== ACTION HANDLERS (approve / reject / lihat) ======
    const handleApprove = async (row) => {
        const id = row?.agreement_id;
        if (!id) {
            message.error("ID agreement tidak ditemukan.");
            return;
        }

        const status = (row.status || "").toString().toLowerCase();
        const isActive = status === "active" || status === "aktif";
        if (isActive) {
            message.warning("Agreement sudah aktif, tidak bisa di-approve lagi.");
            return;
        }

        try {
            await axios.post(`${AGREEMENT_API_URL}/${id}/approve`);
            message.success("Agreement berhasil di-approve.");
            fetchData(meta.page, meta.pageSize, q);
        } catch (e) {
            console.error(e);
            message.error("Gagal meng-approve agreement.");
        }
    };

    const handleReject = (row) => {
        const id = row?.agreement_id;
        if (!id) {
            message.error("ID agreement tidak ditemukan.");
            return;
        }

        const status = (row.status || "").toString().toLowerCase();
        const isActive = status === "active" || status === "aktif";
        if (isActive) {
            message.warning("Agreement sudah aktif, tidak bisa di-reject.");
            return;
        }

        Modal.confirm({
            title: "Tolak & hapus agreement ini?",
            content:
                "Action ini akan menghapus semua data agreement (tanpa backup) dan tidak bisa dibatalkan.",
            okText: "Ya, Reject",
            okType: "danger",
            cancelText: "Batal",
            onOk: async () => {
                try {
                    await axios.post(`${AGREEMENT_API_URL}/${id}/reject`);
                    message.success("Agreement berhasil di-reject dan dihapus.");
                    fetchData(meta.page, meta.pageSize, q);
                } catch (e) {
                    console.error(e);
                    message.error("Gagal me-reject agreement.");
                }
            },
        });
    };

    const handleRowAction = (key, row) => {
        switch (key) {
            case "lihat":
                openAgreementPortal(row);
                break;
            case "approve":
                handleApprove(row);
                break;
            case "reject":
                handleReject(row);
                break;
            default:
                break;
        }
    };

    const columns = useMemo(
        () => [
            {
                title: "No",
                width: 60,
                render: (_v, _r, i) => (meta.page - 1) * meta.pageSize + i + 1,
            },
            {
                title: "No Agreement",
                dataIndex: "agreement_number",
                width: 220,
                render: (v) => (v ? <Tag color="blue">{v}</Tag> : <Tag>—</Tag>),
            },
            {
                title: "Nama Driver",
                dataIndex: "driver_name",
                render: (v) => (v ? <Text strong>{v}</Text> : <Text type="secondary">-</Text>),
            },
            {
                title: "NIK",
                dataIndex: "driver_ktp",
                width: 180,
                render: (v) => (v ? <Text code>{v}</Text> : <Text type="secondary">-</Text>),
            },
            {
                title: "Tgl Agreement",
                dataIndex: "agreement_date",
                width: 150,
                render: (v) => (v ? dayjs(v).format("YYYY-MM-DD") : "-"),
            },
            {
                title: "Status",
                dataIndex: "status",
                width: 120,
                render: (v) => {
                    const val = (v || "").toString().toLowerCase();
                    if (val === "active" || val === "aktif") return <Tag color="green">Aktif</Tag>;
                    if (val === "pending") return <Tag color="gold">Pending</Tag>;
                    if (val === "terminated" || val === "nonaktif")
                        return <Tag color="red">Nonaktif</Tag>;
                    return <Tag>{v || "—"}</Tag>;
                },
            },
            {
                title: "Aksi",
                width: 150,
                fixed: "right",
                render: (_, r) => {
                    const status = (r.status || "").toString().toLowerCase();
                    const isActive = status === "active" || status === "aktif";

                    const items = [
                        {
                            key: "lihat",
                            label: "Lihat Agreement",
                            icon: <EyeOutlined />,
                        },
                        {
                            key: "approve",
                            label: "Approve",
                            icon: <CheckCircleOutlined />,
                            disabled: isActive || isCban,
                        },
                        {
                            type: "divider",
                        },
                        {
                            key: "reject",
                            label: "Tolak",
                            icon: <CloseCircleOutlined />,
                            danger: true,
                            disabled: isActive,
                        },
                    ];

                    return (
                        <Dropdown
                            trigger={["click"]}
                            menu={{
                                items,
                                onClick: ({ key }) => handleRowAction(key, r),
                            }}
                        >
                            <Button size="small">
                                Aksi <DownOutlined />
                            </Button>
                        </Dropdown>
                    );
                },
            },
        ],
        [meta.page, meta.pageSize, q] // q dipakai di fetchData di handler
    );

    return (
        <>
            <PageHeaderBanner
                icon={<FileTextOutlined />}
                title="Agreement Mitra"
                extra={
                    <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
                        Kembali
                    </Button>
                }
            />

            {/* Toolbar + Table */}
            <Card>
                <Space
                    style={{
                        marginBottom: 16,
                        width: "100%",
                        justifyContent: "space-between",
                    }}
                >
                    <Space wrap>
                        <Input.Search
                            placeholder="Cari No Agreement, NIK, Nama Driver, atau Perusahaan…"
                            allowClear
                            prefix={<SearchOutlined />}
                            value={q}
                            onChange={(e) => {
                                setQ(e.target.value);
                                setMeta((m) => ({ ...m, page: 1 }));
                            }}
                            onSearch={(val) => {
                                setQ(val);
                                setMeta((m) => ({ ...m, page: 1 }));
                            }}
                            style={{ width: isMobile ? "100%" : 300 }}
                        />
                        <Select
                            allowClear
                            placeholder="Status"
                            value={statusFilter}
                            onChange={(v) => { setStatusFilter(v); setMeta((m) => ({ ...m, page: 1 })); }}
                            style={{ width: 140 }}
                            options={[
                                { value: "active", label: "Active" },
                                { value: "pending", label: "Pending" },
                                { value: "rejected", label: "Rejected" },
                            ]}
                        />
                        <Select
                            allowClear
                            showSearch
                            placeholder="Perusahaan"
                            value={companyFilter}
                            onChange={(v) => { setCompanyFilter(v); setMeta((m) => ({ ...m, page: 1 })); }}
                            options={companyOptions}
                            style={{ width: 190 }}
                        />
                        <DatePicker.RangePicker
                            value={dateRange}
                            onChange={(v) => { setDateRange(v); setMeta((m) => ({ ...m, page: 1 })); }}
                            format="DD/MM/YYYY"
                            placeholder={["Tgl Awal", "Tgl Akhir"]}
                        />
                        <Button
                            onClick={() => {
                                setQ("");
                                setStatusFilter(null);
                                setCompanyFilter(null);
                                setDateRange(null);
                                setMeta((m) => ({ ...m, page: 1 }));
                            }}
                        >
                            Reset
                        </Button>
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => fetchData(meta.page, meta.pageSize)}
                        >
                            Reload
                        </Button>
                    </Space>
                </Space>

                <Table
                    rowKey={(r) => r.agreement_id || r.agreement_number}
                    columns={columns}
                    dataSource={filteredRows}
                    loading={loading}
                    pagination={{
                        current: meta.page,
                        pageSize: meta.pageSize,
                        total: filteredRows.length,
                        showSizeChanger: true,
                        showTotal: (t) => `Total ${t} agreement`,
                        onChange: (p, ps) => setMeta((m) => ({ ...m, page: p, pageSize: ps })),
                    }}
                    size="middle"
                    scroll={{ x: 900 }}
                />
            </Card>
        </>
    );
}
