import { useState, useEffect, useMemo, memo } from "react";
import {
  Table,
  DatePicker,
  Spin,
  message,
  Input,
  Select,
  Space,
  Button,
  Tag,
  Tooltip,
  Tabs,
  Popconfirm,
  Badge,
  Card,
  Empty,
  Grid,
  Segmented,
  Pagination,
} from "antd";
import {
  PoweroffOutlined,
  CheckCircleOutlined,
  UserOutlined,
  StopOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import "dayjs/locale/id";
import axios from "axios";
import { request } from "@/request";
import { API_BASE_URL } from "@/config/serverApiConfig";
import storePersist from "@/redux/storePersist";

dayjs.locale("id");

const EmployeeAttendanceCard = memo(function EmployeeAttendanceCard({
  record,
  dateList,
  holidayIndex,
  handleToggleActive,
  togglingId,
  isLeaveCell,
  hasHolidayCode,
  getBracketCodes,
}) {
  const stats = useMemo(() => {
    let hadir = 0;
    let telat = 0;
    let izin = 0;
    let offResmi = 0;

    for (let i = 0; i < (dateList?.length || 0); i++) {
      const val = record[`day_${i + 1}`];
      const d = dateList[i];
      const dateStr = d ? d.format("YYYY-MM-DD") : "";
      const hol = holidayIndex[dateStr];
      const holidayDay = !!hol?.isHoliday || hasHolidayCode(val);
      const leave = isLeaveCell(val);
      const bracketCodes = getBracketCodes(val);
      const isBackendOff = bracketCodes.includes("OFF");

      if (isBackendOff) {
        offResmi++;
      } else if (leave) {
        izin++;
      } else if (val && val !== "-" && !holidayDay) {
        hadir++;
        const timeMatch = /^(\d{1,2}):(\d{2})/.exec(String(val).trim());
        if (timeMatch) {
          const h = parseInt(timeMatch[1], 10);
          const m = parseInt(timeMatch[2], 10);
          if (h > 8 || (h === 8 && m > 0)) {
            telat++;
          }
        }
      }
    }
    return { hadir, telat, izin, offResmi };
  }, [record, dateList, holidayIndex, hasHolidayCode, isLeaveCell, getBracketCodes]);

  return (
    <Card
      key={record.no}
      size="small"
      style={{
        borderRadius: 14,
        marginBottom: 12,
        boxShadow: "0 2px 10px rgba(0,0,0,0.05)",
        border: "1px solid #ebebeb",
        background: "#ffffff",
      }}
      bodyStyle={{ padding: "12px 14px" }}
    >
      {/* Header Info */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
        <div style={{ flex: 1, paddingRight: 8 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#1f1f1f", lineHeight: 1.2 }}>
            <span style={{ color: "#8c8c8c", marginRight: 4 }}>{record.no}.</span>
            {record.name}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
            <Tag color="cyan" style={{ borderRadius: 6, margin: 0, fontWeight: 600 }}>
              {record.entitas}
            </Tag>
            <Tag color="geekblue" style={{ borderRadius: 6, margin: 0 }}>
              {record.position}
            </Tag>
            {record.department && record.department !== "-" && (
              <Tag color="default" style={{ borderRadius: 6, margin: 0 }}>
                {record.department}
              </Tag>
            )}
          </div>
        </div>

        <Popconfirm
          title="Nonaktifkan Karyawan?"
          description={
            <div style={{ maxWidth: 220 }}>
              Yakin ingin menonaktifkan <b>{record.name}</b>?
            </div>
          }
          onConfirm={() => handleToggleActive(record, false)}
          okText="Ya"
          cancelText="Batal"
          okButtonProps={{ danger: true }}
        >
          <Tooltip title="Nonaktifkan karyawan">
            <Button
              size="small"
              danger
              type="primary"
              icon={<PoweroffOutlined />}
              loading={togglingId === (record.id || record.no)}
              style={{
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                boxShadow: "0 2px 6px rgba(255, 77, 79, 0.25)",
              }}
            >
              Nonaktifkan
            </Button>
          </Tooltip>
        </Popconfirm>
      </div>

      {/* Monthly Summary Badges: Hanya tampilkan data aktual & valid tanpa estimasi alpa/off */}
      <div
        style={{
          display: "flex",
          gap: 8,
          backgroundColor: "#f8faff",
          border: "1px solid #eef2f8",
          padding: "6px 10px",
          borderRadius: 8,
          marginBottom: 10,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 11, color: "#389e0d", fontWeight: 600 }}>
          🟢 Hadir: <b>{stats.hadir} Hari</b>
        </span>
        <span style={{ fontSize: 11, color: stats.telat > 0 ? "#d46b08" : "#8c8c8c", fontWeight: 600 }}>
          🟠 Telat: <b>{stats.telat}</b>
        </span>
        {stats.offResmi > 0 && (
          <span style={{ fontSize: 11, color: "#1d39c4", fontWeight: 600 }}>
            🔵 Off Resmi: <b>{stats.offResmi}</b>
          </span>
        )}
        {stats.izin > 0 && (
          <span style={{ fontSize: 11, color: "#d48806", fontWeight: 600 }}>
            🟡 Izin: <b>{stats.izin}</b>
          </span>
        )}
      </div>

      {/* Horizontal Day-by-Day Strip */}
      <div>
        <div style={{ fontSize: 11, color: "#8c8c8c", marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
          <span>Riwayat Presensi</span>
          <span>
            {dateList?.length > 0 && `${dateList[0].format("D MMM")} - ${dateList[dateList.length - 1].format("D MMM YYYY")}`}
          </span>
        </div>
        <div
          style={{
            display: "flex",
            gap: 6,
            overflowX: "auto",
            paddingBottom: 6,
            WebkitOverflowScrolling: "touch",
          }}
        >
          {dateList.map((d, idx) => {
            const dayNum = idx + 1;
            const dateStr = d.format("YYYY-MM-DD");
            const raw = record[`day_${dayNum}`];
            const isSunday = d.day() === 0;
            const isSaturday = d.day() === 6;
            const isWeekend = isSunday || isSaturday;
            const hol = holidayIndex[dateStr];
            const holidayDay = !!hol?.isHoliday || hasHolidayCode(raw);
            const leave = isLeaveCell(raw);
            const bracketCodes = getBracketCodes(raw);
            const isBackendOff = bracketCodes.includes("OFF");
            const isToday = dayjs().isSame(d, "day");
            const isFuture = d.isAfter(dayjs(), "day");

            let bg = isWeekend ? "#fafafa" : "#ffffff";
            let color = "#8c8c8c";
            let borderColor = isToday ? "#1677ff" : (isWeekend ? "#f0f0f0" : "#e8e8e8");
            let line1 = "-";
            let line2 = "";

            if (isBackendOff) {
              bg = "#f0f5ff";
              color = "#1d39c4";
              borderColor = "#d6e4ff";
              line1 = "Off";
            } else if (leave) {
              bg = "#fffbe6";
              color = "#d48806";
              borderColor = "#ffe58f";
              const codes = bracketCodes.filter((c) => c !== "LN" && c !== "CB");
              line1 = codes.join("+") || "Izin";
            } else if (holidayDay) {
              bg = "#f6ffed";
              color = "#135200";
              borderColor = "#b7eb8f";
              line1 = hol?.codes?.join("+") || "Libur";
            } else if (raw && raw !== "-") {
              const parts = String(raw).trim().split(/\s+/);
              const inTime = parts[0] ? parts[0].slice(0, 5) : "";
              const outTime = parts[1] ? parts[1].slice(0, 5) : "";

              let isLate = false;
              const timeMatch = /^(\d{1,2}):(\d{2})/.exec(inTime);
              if (timeMatch) {
                const h = parseInt(timeMatch[1], 10);
                const m = parseInt(timeMatch[2], 10);
                isLate = h > 8 || (h === 8 && m > 0);
              }
              bg = isLate ? "#fff7e6" : "#e6f7ff";
              color = isLate ? "#d46b08" : "#0958d9";
              borderColor = isLate ? "#ffd591" : "#91caff";
              line1 = inTime || raw;
              line2 = outTime;
            } else {
              // Identik dengan tabel desktop: jika kosong / weekend biasa / belum berjalan, tampilkan "-"
              line1 = "-";
              color = isFuture ? "#bfbfbf" : "#8c8c8c";
            }

            const titleTooltip = `${d.format("dddd, D MMMM YYYY")}\n${
              raw && raw !== "-"
                ? `Presensi: ${raw}`
                : isBackendOff
                ? `Jadwal Off Resmi`
                : leave
                ? `Izin: ${bracketCodes.join("+") || raw}`
                : holidayDay
                ? `Libur: ${hol?.names?.join(", ") || "Libur Nasional"}`
                : isFuture
                ? `Belum Berjalan`
                : isSunday
                ? `Hari Minggu (-)`
                : isSaturday
                ? `Hari Sabtu (-)`
                : `Tidak Ada Presensi (-)`
            }`;

            return (
              <div
                key={dayNum}
                title={titleTooltip}
                style={{
                  flex: "0 0 54px",
                  minWidth: 54,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "6px 2px",
                  borderRadius: 8,
                  backgroundColor: bg,
                  border: isToday ? "2px solid #1677ff" : `1px solid ${borderColor}`,
                  boxShadow: isToday ? "0 2px 6px rgba(22,119,255,0.2)" : "none",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    color: isSunday ? "#cf1322" : (isSaturday ? "#0958d9" : "#8c8c8c"),
                  }}
                >
                  {d.format("ddd")}
                </span>
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    color: isToday ? "#1677ff" : (isSunday ? "#cf1322" : "#262626"),
                    margin: "1px 0",
                  }}
                >
                  {dayNum}
                </span>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    minHeight: 20,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: color,
                      lineHeight: 1.15,
                    }}
                  >
                    {line1}
                  </span>
                  {line2 ? (
                    <span
                      style={{
                        fontSize: 9,
                        fontWeight: 600,
                        color: color,
                        lineHeight: 1.1,
                        opacity: 0.85,
                      }}
                    >
                      {line2}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
});

export default function AttendanceTable() {
  const screens = Grid.useBreakpoint();
  const isMobile = screens.xs || !screens.md;
  const [mobileViewMode, setMobileViewMode] = useState("cards"); // "cards" | "table"
  const [rawData, setRawData] = useState([]);

  const [loading, setLoading] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [activeTab, setActiveTab] = useState("active");
  // Default: Tanggal 1 sampai akhir bulan ini (Bulan Penuh)
  const [dateRange, setDateRange] = useState([dayjs().startOf("month"), dayjs().endOf("month")]);

  // Presets range date filter
  const RANGE_PRESETS = [
    { label: "Bulan Ini", value: [dayjs().startOf("month"), dayjs()] },
    { label: "Bulan Penuh Ini", value: [dayjs().startOf("month"), dayjs().endOf("month")] },
    { label: "7 Hari Terakhir", value: [dayjs().subtract(6, "day"), dayjs()] },
    { label: "14 Hari Terakhir", value: [dayjs().subtract(13, "day"), dayjs()] },
    { label: "Bulan Lalu", value: [dayjs().subtract(1, "month").startOf("month"), dayjs().subtract(1, "month").endOf("month")] },
  ];

  // List hari dinamis dari dateRange
  const dateList = useMemo(() => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return [];
    const list = [];
    let cur = dateRange[0].clone().startOf("day");
    const end = dateRange[1].clone().startOf("day");
    while (cur.isBefore(end) || cur.isSame(end, "day")) {
      list.push(cur.clone());
      cur = cur.add(1, "day");
    }
    return list;
  }, [dateRange]);

  // === HOLIDAY META (dari backend) ===
  const [holidayMeta, setHolidayMeta] = useState([]); // [{date,isHoliday,codes,names}]
  const holidayIndex = useMemo(() => {
    const idx = {};
    for (const h of holidayMeta || []) {
      if (h.date) {
        idx[dayjs(h.date).format("YYYY-MM-DD")] = h;
      }
    }
    return idx;
  }, [holidayMeta]);

  // ====== SCALE 1.2x untuk cell absensi ======
  const SCALE = 1.2;
  const DAY_CELL_WIDTH = Math.round(58 * SCALE);
  const DAY_HEADER_PAD = Math.round(6 * SCALE);
  const DAY_CELL_PAD_Y = Math.round(8 * SCALE);
  const DAY_HEADER_FSIZE_DOW = 11;
  const DAY_HEADER_FSIZE_DATE = 13;
  const SHORT_DOW_ID = ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"];

  // --- helpers untuk leave/holiday ---
  const getBracketCodes = (val) => {
    const m = /^\s*\[([^\]]+)\]/.exec(String(val || ""));
    return m ? m[1].split("+").map((s) => s.trim()) : [];
  };
  // LEAVE = bracket TAPI buka KECUALI jika kodenya LN/CB
  const isLeaveCell = (val) => {
    const m = /^\s*\[([^\]]+)\]\s*$/.exec(String(val || ""));
    if (!m) return false;
    const codes = m[1].split("+").map((s) => s.trim());
    return !codes.every((c) => c === "LN" || c === "CB"); // kalau semua LN/CB → bukan leave
  };
  const hasHolidayCode = (val) => {
    const codes = getBracketCodes(val);
    return codes.some((c) => c === "LN" || c === "CB");
  };

  // filter state
  const [nameFilter, setNameFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [workUnitFilter, setWorkUnitFilter] = useState([]);
  const [entitasFilter, setEntitasFilter] = useState([]);
  const [departmentFilter, setDepartmentFilter] = useState(undefined);
  const [locationFilter, setLocationFilter] = useState(undefined);
  const [positionFilter, setPositionFilter] = useState(undefined);
  const [cardPage, setCardPage] = useState(1);
  const CARD_PAGE_SIZE = 10;

  // Debounce search input agar tidak ada jeda / lag saat mengetik
  useEffect(() => {
    const timer = setTimeout(() => {
      setNameFilter(searchInput.trim());
      setCardPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // daysInMonth digantikan oleh dateList.length

  const fetchData = async (range = dateRange) => {
    if (!range || !range[0] || !range[1]) return;
    setLoading(true);
    try {
      const [start, end] = range;
      const startDate = start.format("YYYY-MM-DD");
      const endDate = end.format("YYYY-MM-DD");

      // 1. Ambil summary absensi rentang tanggal
      const resp = await request.attendance_summary({
        entity: "attendance",
        options: { startDate, endDate },
      });

      // 2. Ambil list karyawan untuk memastikan ID & is_active selalu terisi akurat
      let allEmpList = [];
      try {
        const auth = storePersist.get("auth");
        const headers = auth?.current?.token ? { Authorization: `Bearer ${auth.current.token}` } : {};
        const empResp = await axios.get(`${API_BASE_URL}employees?items=1000`, {
          headers,
          withCredentials: true,
        });
        allEmpList = empResp?.data?.result || empResp?.data || [];
      } catch (e) {
        console.warn("Could not fetch full employee directory fallback:", e?.message);
      }

      const empMap = new Map();
      allEmpList.forEach((e) => {
        if (e?.id) empMap.set(Number(e.id), e);
        if (e?.name) empMap.set(String(e.name).toLowerCase().trim(), e);
      });

      // robust terhadap bentuk respons: bisa {data: {...}} atau langsung {...}
      const payload = resp?.data ?? resp;

      const rowsSrc =
        Array.isArray(payload) ? payload
          : Array.isArray(payload?.data) ? payload.data
            : [];

      const holSrc = payload?.holidayDates ?? []; // [{date,isHoliday,codes,names}]
      setHolidayMeta(holSrc);

      const transformedData =
        rowsSrc.map((item, index) => {
          const attendanceDays = (item.attendance || []).reduce((acc, value, idx) => {
            acc[`day_${idx + 1}`] = value ?? "-";
            return acc;
          }, {});

          const normName = String(item.name || "").toLowerCase().trim();
          const emp = (item.id ? empMap.get(Number(item.id)) : null) || empMap.get(normName);
          const empId = item.id || emp?.id;
          const isActive =
            item.is_active !== undefined
              ? Number(item.is_active)
              : emp?.is_active !== undefined
                ? Number(emp.is_active)
                : 1;

          return {
            no: index + 1,
            id: empId,
            name: item.name,
            department: item.department || emp?.department || "-",
            work_unit: item.work_unit || emp?.work_unit_name || "-",
            entitas: item.entitas || emp?.nama_entitas || emp?.entitas || "-",
            lokasi: item.lokasi || emp?.lokasi || "-",
            position: item.position || emp?.position || "-",
            is_active: isActive,
            ...attendanceDays,
          };
        }) ?? [];

      // Cek apakah ada karyawan non-aktif dari allEmpList yang belum ada di rowsSrc
      const existingNames = new Set(rowsSrc.map((r) => String(r.name || "").toLowerCase().trim()));
      allEmpList.forEach((e) => {
        const normName = String(e.name || "").toLowerCase().trim();
        if (e.is_active === 0 && !existingNames.has(normName)) {
          transformedData.push({
            no: transformedData.length + 1,
            id: e.id,
            name: e.name,
            department: e.department || "-",
            work_unit: e.work_unit_name || "-",
            entitas: e.nama_entitas || e.entitas || "-",
            lokasi: e.lokasi || "-",
            position: e.position || "-",
            is_active: 0,
          });
        }
      });

      setRawData(transformedData);
    } catch (error) {
      console.error("Error fetching data:", error);
      message.error("Gagal mengambil data absensi.");
      setRawData([]);
      setHolidayMeta([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(dateRange);
    // reset filter saat ganti rentang tanggal
    setSearchInput("");
    setNameFilter("");
    setWorkUnitFilter([]);
    setEntitasFilter([]);
    setDepartmentFilter(undefined);
    setLocationFilter(undefined);
    setPositionFilter(undefined);
    setCardPage(1);
  }, [dateRange]);

  // Handler untuk mengaktifkan / menonaktifkan status karyawan (Action ON/OFF)
  const handleToggleActive = async (record, nextStatus) => {
    const targetId = record.id;
    if (!targetId) {
      message.error(`ID untuk karyawan ${record.name} tidak ditemukan.`);
      return;
    }

    try {
      setTogglingId(targetId);
      const auth = storePersist.get("auth");
      const headers = auth?.current?.token
        ? { Authorization: `Bearer ${auth.current.token}` }
        : {};

      const res = await axios.patch(
        `${API_BASE_URL}employees/${targetId}/toggle-status`,
        { is_active: nextStatus ? 1 : 0 },
        { headers, withCredentials: true }
      );

      if (res.data?.success) {
        message.success(
          res.data.message ||
            `Karyawan ${record.name} berhasil di-${nextStatus ? "aktifkan kembali" : "nonaktifkan"}.`
        );
        // Refresh data absensi
        await fetchData(dateRange);
      } else {
        message.error(res.data?.message || "Gagal mengubah status karyawan.");
      }
    } catch (err) {
      console.error("Toggle status error:", err);
      message.error(
        "Gagal mengubah status karyawan: " + (err.response?.data?.message || err.message)
      );
    } finally {
      setTogglingId(null);
    }
  };

  // Split data Karyawan Aktif vs Karyawan Tidak Aktif
  const activeRows = useMemo(() => {
    return rawData.filter((row) => row.is_active !== 0);
  }, [rawData]);

  const inactiveRows = useMemo(() => {
    return rawData.filter((row) => row.is_active === 0);
  }, [rawData]);

  // opsi dropdown filter dari keseluruhan data
  const workUnitOptions = useMemo(() => {
    const set = new Set(rawData.map((d) => d.work_unit).filter((v) => v && v !== "-"));
    return Array.from(set).sort().map((v) => ({ label: v, value: v }));
  }, [rawData]);

  const rowsByWorkUnit = useMemo(() => {
    if (!workUnitFilter?.length) return rawData;
    return rawData.filter((d) => workUnitFilter.includes(d.work_unit));
  }, [rawData, workUnitFilter]);

  const entitasOptions = useMemo(() => {
    const set = new Set(rowsByWorkUnit.map((d) => d.entitas).filter((v) => v && v !== "-"));
    return Array.from(set).sort().map((v) => ({ label: v, value: v }));
  }, [rowsByWorkUnit]);

  const rowsByWuEnt = useMemo(() => {
    if (!entitasFilter?.length) return rowsByWorkUnit;
    return rowsByWorkUnit.filter((d) => entitasFilter.includes(d.entitas));
  }, [rowsByWorkUnit, entitasFilter]);

  const departmentOptions = useMemo(() => {
    const set = new Set(rowsByWuEnt.map((d) => d.department).filter((v) => v && v !== "-"));
    return Array.from(set).sort().map((v) => ({ label: v, value: v }));
  }, [rowsByWuEnt]);

  const locationOptions = useMemo(() => {
    const set = new Set(rowsByWuEnt.map((d) => d.lokasi).filter((v) => v && v !== "-"));
    return Array.from(set).sort().map((v) => ({ label: v, value: v }));
  }, [rowsByWuEnt]);

  const positionOptions = useMemo(() => {
    const base = departmentFilter ? rowsByWuEnt.filter((d) => d.department === departmentFilter) : rowsByWuEnt;
    const set = new Set(base.map((d) => d.position).filter(Boolean));
    return Array.from(set).sort().map((v) => ({ label: v, value: v }));
  }, [rowsByWuEnt, departmentFilter]);

  useEffect(() => {
    const validEnt = new Set(entitasOptions.map((o) => o.value));
    setEntitasFilter((prev) => {
      const next = prev.filter((v) => validEnt.has(v));
      return next.length === prev.length ? prev : next;
    });
  }, [entitasOptions]);

  useEffect(() => {
    const validDept = new Set(departmentOptions.map((o) => o.value));
    setDepartmentFilter((prev) => (prev && !validDept.has(prev) ? undefined : prev));
    const validLoc = new Set(locationOptions.map((o) => o.value));
    setLocationFilter((prev) => (prev && !validLoc.has(prev) ? undefined : prev));
  }, [departmentOptions, locationOptions]);

  useEffect(() => {
    const validPos = new Set(positionOptions.map((o) => o.value));
    setPositionFilter((prev) => (prev && !validPos.has(prev) ? undefined : prev));
  }, [positionOptions]);

  const matchCommonFilters = (row) => {
    const byName = !nameFilter || (row.name || "").toString().toLowerCase().includes(nameFilter.toLowerCase());
    const byWorkUnit = !workUnitFilter?.length || workUnitFilter.includes(row.work_unit);
    const byEntitas = !entitasFilter?.length || entitasFilter.includes(row.entitas);
    const byDept = !departmentFilter || row.department === departmentFilter;
    const byLoc = !locationFilter || row.lokasi === locationFilter;
    const byPosition = !positionFilter || row.position === positionFilter;
    return byName && byWorkUnit && byEntitas && byDept && byLoc && byPosition;
  };

  // Apply filter untuk Tab 1 (Karyawan Aktif)
  const filteredActiveData = useMemo(() => {
    return activeRows
      .filter(matchCommonFilters)
      .map((row, idx) => ({ ...row, no: idx + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRows, nameFilter, workUnitFilter, entitasFilter, departmentFilter, locationFilter, positionFilter]);

  // Apply filter untuk Tab 2 (Karyawan Tidak Aktif)
  const filteredInactiveData = useMemo(() => {
    return inactiveRows
      .filter(matchCommonFilters)
      .map((row, idx) => ({ ...row, no: idx + 1 }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inactiveRows, nameFilter, workUnitFilter, entitasFilter, departmentFilter, locationFilter, positionFilter]);

  const resetFilters = () => {
    setSearchInput("");
    setNameFilter("");
    setWorkUnitFilter([]);
    setEntitasFilter([]);
    setDepartmentFilter(undefined);
    setLocationFilter(undefined);
    setPositionFilter(undefined);
    setCardPage(1);
  };

  const pagedCards = useMemo(() => {
    const start = (cardPage - 1) * CARD_PAGE_SIZE;
    return filteredActiveData.slice(start, start + CARD_PAGE_SIZE);
  }, [filteredActiveData, cardPage]);

  // ===== Helpers (wrap 2 kata per baris) =====
  const chunkWords = (text, chunkSize = 2) => {
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    const lines = [];
    for (let i = 0; i < words.length; i += chunkSize) {
      lines.push(words.slice(i, i + chunkSize).join(" "));
    }
    return lines.length ? lines : ["-"];
  };

  const StackedText = ({ value, weight = 600 }) => {
    const lines = chunkWords(value, 2);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 2, lineHeight: 1.15 }}>
        {lines.map((ln, idx) => (
          <span key={idx} style={{ fontWeight: weight }}>{ln}</span>
        ))}
      </div>
    );
  };

  const StackedChip = ({ value, color = "blue" }) => {
    const lines = chunkWords(value, 2);
    const bg = color === "green" ? "#e6f4f4" : "#f1f5f9";
    const fg = color === "green" ? "#1f5f5f" : "#334155";
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {lines.map((ln, idx) => (
          <span
            key={idx}
            style={{
              display: "inline-block",
              padding: "2px 6px",
              borderRadius: 8,
              background: bg,
              color: fg,
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.2,
              border: "1px solid #f0f0f0",
              maxWidth: "100%",
              whiteSpace: "normal",
              wordBreak: "break-word",
            }}
          >
            {ln}
          </span>
        ))}
      </div>
    );
  };

  // warna header hari (ditambah: libur LN/CB override)
  const getHeaderStyleByDay = (d) => {
    const hol = holidayIndex[d.date()];
    if (hol?.isHoliday) {
      return {
        background:
          hol.codes?.includes("LN") && hol.codes?.includes("CB")
            ? "#fff1f2"
            : hol.codes?.includes("LN")
              ? "#fff1f2"
              : "#fefce8",
        color: "#0f172a",
        borderBottom: "1px solid #fde68a",
      };
    }
    if (d.day() === 0) {
      return { background: "#fef2f2", color: "#b91c1c" }; // Minggu
    }
    if (d.day() === 6) {
      return { background: "#f0f9f9", color: "#287878" }; // Sabtu
    }
    return { background: "#f8fafc", color: "#334155" }; // Sen–Jum
  };

  // ===== Columns Tab 1: Karyawan Aktif dengan Action OFF =====
  const baseColumns = [
    {
      title: "No",
      dataIndex: "no",
      key: "no",
      width: isMobile ? 44 : 52,
      align: "center",
      fixed: isMobile ? undefined : "left",
      onHeaderCell: () => ({
        style: { background: "#f8fafc", fontWeight: 600 },
      }),
    },
    {
      title: "Aksi",
      key: "action_off",
      width: isMobile ? 52 : 110,
      align: "center",
      fixed: isMobile ? undefined : "left",
      onHeaderCell: () => ({
        style: { background: "#f8fafc", fontWeight: 600 },
      }),
      render: (_, record) => (
        <Popconfirm
          title="Nonaktifkan Karyawan?"
          description={
            <div style={{ maxWidth: 220 }}>
              Yakin ingin menonaktifkan <b>{record.name}</b>?
              <div style={{ color: "#8c8c8c", fontSize: 12, marginTop: 4 }}>
                Karyawan akan dipindahkan ke tab <b>Karyawan Tidak Aktif</b>.
              </div>
            </div>
          }
          onConfirm={() => handleToggleActive(record, false)}
          okText="Ya, Nonaktifkan"
          cancelText="Batal"
          okButtonProps={{ danger: true }}
        >
          <Tooltip title="Klik untuk menonaktifkan karyawan">
            <Button
              size="small"
              danger
              type="primary"
              icon={<PoweroffOutlined />}
              loading={togglingId === (record.id || record.no)}
              style={{
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 600,
                padding: isMobile ? "0 6px" : "0 8px",
                height: 25,
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                boxShadow: "0 2px 6px rgba(255, 77, 79, 0.25)",
              }}
            >
              {!isMobile && "Nonaktifkan"}
            </Button>
          </Tooltip>
        </Popconfirm>
      ),
    },
    {
      title: "Nama",
      dataIndex: "name",
      key: "name",
      width: isMobile ? 120 : 140,
      fixed: "left",
      onHeaderCell: () => ({
        style: { background: "#f8fafc", fontWeight: 600 },
      }),
      onCell: () => ({
        style: {
          whiteSpace: "normal",
          wordBreak: "break-word",
          lineHeight: 1.15,
          paddingTop: 6,
          paddingBottom: 6,
        },
      }),
      render: (text) => <StackedText value={text} />,
    },
    {
      title: "Entitas",
      dataIndex: "entitas",
      key: "entitas",
      width: isMobile ? 105 : 150,
      fixed: isMobile ? undefined : "left",
      onHeaderCell: () => ({
        style: { background: "#f8fafc", fontWeight: 600 },
      }),
      onCell: () => ({
        style: {
          whiteSpace: "normal",
          wordBreak: "break-word",
          lineHeight: 1.15,
          paddingTop: 6,
          paddingBottom: 6,
        },
      }),
      render: (text) => <StackedChip value={text} color="green" />,
    },
    {
      title: "Posisi",
      dataIndex: "position",
      key: "position",
      width: isMobile ? 100 : 120,
      fixed: isMobile ? undefined : "left",
      onHeaderCell: () => ({
        style: { background: "#f8fafc", fontWeight: 600 },
      }),
      onCell: () => ({
        style: {
          whiteSpace: "normal",
          wordBreak: "break-word",
          lineHeight: 1.15,
          paddingTop: 6,
          paddingBottom: 6,
        },
      }),
      render: (text) => <StackedChip value={text} color="blue" />,
    },
  ];

  // kolom hari: 1.2x lebih besar + styling: LEAVE > HOLIDAY > Weekend/Normal
  const dayColumns = useMemo(() => {
    return dateList.map((d, i) => {
      const dateStr = d.format("YYYY-MM-DD");
      const isWeekend = d.day() === 0 || d.day() === 6;
      const hol = holidayIndex[dateStr];
      const headStyle = getHeaderStyleByDay(d, hol);
      const isToday = dayjs().isSame(d, "day");

      const titleContent = (
        <div style={{ lineHeight: 1.2, textAlign: "center", whiteSpace: "nowrap" }}>
          <div
            style={{
              fontSize: DAY_HEADER_FSIZE_DOW,
              fontWeight: 600,
              letterSpacing: "0.02em",
              opacity: 0.85,
              whiteSpace: "nowrap",
            }}
          >
            {SHORT_DOW_ID[d.day()]}
          </div>
          <div style={{ fontSize: DAY_HEADER_FSIZE_DATE, fontWeight: 600, marginTop: 1 }}>{d.format("D")}</div>
          {hol?.isHoliday && (
            <div style={{ marginTop: 2 }}>
              {hol.codes?.map((c) => (
                <Tag
                  key={c}
                  color={c === "LN" ? "magenta" : "gold"}
                  style={{ padding: "0 6px", margin: "2px 2px 0", fontSize: 11, lineHeight: "18px" }}
                >
                  {c}
                </Tag>
              ))}
            </div>
          )}
        </div>
      );

      return {
        title: hol?.isHoliday && hol?.names?.length
          ? <Tooltip title={hol.names.join(", ")}>{titleContent}</Tooltip>
          : titleContent,
        dataIndex: `day_${i + 1}`,
        key: `day_${i + 1}`,
        width: DAY_CELL_WIDTH,
        align: "center",
        onHeaderCell: () => ({
          style: { ...headStyle, borderInline: "1px solid #f0f0f0", padding: DAY_HEADER_PAD },
        }),
        onCell: (record) => {
          const raw = record[`day_${i + 1}`];
          const leave = isLeaveCell(raw);
          const holidayDay = !!hol?.isHoliday || hasHolidayCode(raw);

          // base style
          const base = {
            paddingTop: DAY_CELL_PAD_Y,
            paddingBottom: DAY_CELL_PAD_Y,
            background: isWeekend ? "#fafafa" : "#ffffff",
          };

          // priority: leave > holiday > base
          if (leave) {
            return {
              style: {
                ...base,
                background: "#fffbeb",
                color: "#b45309",
                fontWeight: 600,
                borderInline: "1px solid #fde68a",
              },
            };
          }
          if (holidayDay) {
            return {
              style: {
                ...base,
                background: "#e6f4f4",
                color: "#1f5f5f",
                fontWeight: 600,
                borderInline: "1px solid #b8dede",
              },
            };
          }
          return { style: base };
        },
        render: (text) => {
          const leave = isLeaveCell(text);
          const isHoliday = hasHolidayCode(text);
          if (leave || isHoliday) {
            const codes = getBracketCodes(text).join("+");
            const after = String(text || "").replace(/^\s*\[[^\]]+\]\s*/, "").trim();
            return (
              <span style={{ fontWeight: 700 }}>
                {codes}
                {after ? ` ${after}` : ""}
              </span>
            );
          }
          const display = text || "-";
          return <span style={{ fontWeight: display !== "-" ? 600 : 400 }}>{display}</span>;
        },
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    dateList,
    holidayIndex,
    DAY_CELL_WIDTH,
    DAY_CELL_PAD_Y,
    DAY_HEADER_PAD,
    DAY_HEADER_FSIZE_DOW,
    DAY_HEADER_FSIZE_DATE,
  ]);

  const activeColumns = [...baseColumns, ...dayColumns];

  // ===== Columns Tab 2: Karyawan Tidak Aktif dengan Action Aktifkan (ON) =====
  const inactiveColumns = [
    {
      title: "No",
      dataIndex: "no",
      key: "no",
      width: 56,
      align: "center",
      onHeaderCell: () => ({
        style: { background: "#fef2f2", fontWeight: 600 },
      }),
    },
    {
      title: "Nama Karyawan",
      dataIndex: "name",
      key: "name",
      onHeaderCell: () => ({
        style: { background: "#fef2f2", fontWeight: 600 },
      }),
      render: (text) => (
        <Space>
          <UserOutlined style={{ color: "#ff4d4f" }} />
          <span style={{ fontWeight: 600, color: "#262626" }}>{text}</span>
        </Space>
      ),
    },
    {
      title: "Entitas",
      dataIndex: "entitas",
      key: "entitas",
      width: 170,
      onHeaderCell: () => ({
        style: { background: "#fef2f2", fontWeight: 600 },
      }),
      render: (text) => <StackedChip value={text} color="green" />,
    },
    {
      title: "Posisi / Jabatan",
      dataIndex: "position",
      key: "position",
      width: 180,
      onHeaderCell: () => ({
        style: { background: "#fef2f2", fontWeight: 600 },
      }),
      render: (text) => <StackedChip value={text} color="blue" />,
    },
    {
      title: "Status",
      key: "status",
      width: 150,
      align: "center",
      onHeaderCell: () => ({
        style: { background: "#fef2f2", fontWeight: 600 },
      }),
      render: () => (
        <Tag color="error" style={{ borderRadius: 6, fontWeight: 600, padding: "2px 8px" }}>
          Tidak Aktif
        </Tag>
      ),
    },
    {
      title: "Aksi",
      key: "action_on",
      width: 140,
      align: "center",
      onHeaderCell: () => ({
        style: { background: "#fef2f2", fontWeight: 600 },
      }),
      render: (_, record) => (
        <Popconfirm
          title="Aktifkan Karyawan Kembali?"
          description={
            <div style={{ maxWidth: 240 }}>
              Aktifkan kembali <b>{record.name}</b>?
              <div style={{ color: "#8c8c8c", fontSize: 12, marginTop: 4 }}>
                Karyawan akan kembali muncul di daftar <b>Data Absensi Karyawan Aktif</b>.
              </div>
            </div>
          }
          onConfirm={() => handleToggleActive(record, true)}
          okText="Ya, Aktifkan"
          cancelText="Batal"
        >
          <Button
            size="small"
            type="primary"
            icon={<CheckCircleOutlined />}
            loading={togglingId === (record.id || record.no)}
            style={{
              background: "#52c41a",
              borderColor: "#52c41a",
              borderRadius: 6,
              fontWeight: 600,
              fontSize: 12,
              boxShadow: "0 2px 6px rgba(82, 196, 26, 0.25)",
            }}
          >
            Aktifkan
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div style={{ padding: 12 }}>
      {/* Header tema Delmar */}
      <div
        style={{
          background: "#ffffff",
          color: "#0f172a",
          padding: "14px 20px",
          borderRadius: 10,
          marginBottom: 14,
          border: "1px solid #e2e8f0",
          borderLeft: "4px solid #339393",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 600, color: "#0f172a", display: "flex", alignItems: "center", gap: 8 }}>
            <span>Ringkasan Absensi Karyawan</span>
          </div>
        </div>

        {/* Quick Summary Info di dalam Card Header */}
        <div
          style={{
            marginTop: 10,
            paddingTop: 10,
            borderTop: "1px solid #f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            fontSize: 12.5,
            color: "#64748b",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <TeamOutlined style={{ color: "#339393" }} />
              <span>
                Karyawan Ditampilkan: <b style={{ color: "#0f172a" }}>{filteredActiveData.length}</b> dari {activeRows.length} aktif
              </span>
            </div>
            <span style={{ color: "#cbd5e1" }}>•</span>
            <div>
              <span>
                Filter Work Unit: <b style={{ color: "#0f172a" }}>{workUnitFilter.length > 0 ? workUnitFilter.join(", ") : "Semua Work Unit"}</b>
              </span>
            </div>
            <span style={{ color: "#cbd5e1" }}>•</span>
            <div>
              <span>
                Periode: <b style={{ color: "#287878" }}>{dateRange[0]?.format("D MMM YYYY")} — {dateRange[1]?.format("D MMM YYYY")}</b>
              </span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Tag color="cyan" style={{ borderRadius: 4, fontWeight: 500, padding: "2px 8px", margin: 0, fontSize: 12 }}>
              {dateList.length} Hari Aktif
            </Tag>
            <Tooltip title="Hari Sabtu & Minggu ditandai berbeda. Hari Libur Nasional & Cuti Bersama diberi sorotan khusus.">
              <Tag color="default" style={{ borderRadius: 4, background: "#f8fafc", color: "#475569", border: "1px solid #e2e8f0", margin: 0, fontSize: 12 }}>
                Weekend & Libur Ditandai
              </Tag>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* Toolbar Filter */}
      <div
        style={{
          marginBottom: 14,
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
        }}
      >
        <DatePicker.RangePicker
          allowClear={false}
          presets={RANGE_PRESETS}
          value={dateRange}
          format="DD/MM/YYYY"
          onChange={(val) => {
            if (val && val[0] && val[1]) setDateRange(val);
          }}
          style={{ width: screens.xs ? "100%" : 260 }}
        />

        <Input
          allowClear
          placeholder="Filter Nama…"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          style={{ width: screens.xs ? '100%' : 170 }}
        />
        <Select
          mode="multiple"
          allowClear
          showSearch
          maxTagCount="responsive"
          placeholder="Filter Work Unit"
          optionFilterProp="label"
          value={workUnitFilter}
          onChange={(v) => {
            setWorkUnitFilter(v || []);
            setCardPage(1);
          }}
          options={workUnitOptions}
          style={{ minWidth: screens.xs ? "100%" : 190, maxWidth: 280 }}
        />
        <Select
          mode="multiple"
          allowClear
          showSearch
          maxTagCount="responsive"
          placeholder="Filter Entitas"
          optionFilterProp="label"
          value={entitasFilter}
          onChange={(v) => {
            setEntitasFilter(v || []);
            setCardPage(1);
          }}
          options={entitasOptions}
          style={{ minWidth: screens.xs ? "100%" : 175, maxWidth: 260 }}
        />
        <Select
          allowClear
          showSearch
          placeholder="Filter Departemen"
          optionFilterProp="label"
          value={departmentFilter}
          onChange={(v) => {
            setDepartmentFilter(v);
            setCardPage(1);
          }}
          options={departmentOptions}
          style={{ width: screens.xs ? 'calc(50% - 4px)' : 155 }}
        />
        <Select
          allowClear
          showSearch
          placeholder="Filter Lokasi"
          optionFilterProp="label"
          value={locationFilter}
          onChange={(v) => {
            setLocationFilter(v);
            setCardPage(1);
          }}
          options={locationOptions}
          style={{ width: screens.xs ? 'calc(50% - 4px)' : 145 }}
        />
        <Select
          allowClear
          showSearch
          placeholder="Filter Posisi"
          optionFilterProp="label"
          value={positionFilter}
          onChange={(v) => {
            setPositionFilter(v);
            setCardPage(1);
          }}
          options={positionOptions}
          style={{ width: screens.xs ? 'calc(50% - 4px)' : 150 }}
        />
        <Button onClick={resetFilters} style={{ width: screens.xs ? '100%' : 'auto' }}>
          Reset
        </Button>
      </div>

      {/* Tabs untuk 2 Kategori: Data Absen Aktif vs Karyawan Tidak Aktif */}
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        type="card"
        size="middle"
        style={{ marginBottom: 10 }}
        items={[
          {
            key: "active",
            label: (
              <Space size={6}>
                <TeamOutlined style={{ color: activeTab === "active" ? "#339393" : "inherit" }} />
                <span style={{ fontWeight: 600 }}>List Data Absen Aktif</span>
                <Badge
                  count={filteredActiveData.length}
                  style={{
                    backgroundColor: activeTab === "active" ? "#339393" : "#94a3b8",
                  }}
                  overflowCount={999}
                />
              </Space>
            ),
            children: (
              <>
                {/* Legend kecil */}
                <div
                  style={{
                    marginBottom: 10,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <Space size="small" wrap>
                    <Tag color="red">Minggu</Tag>
                    <Tag color="geekblue">Sabtu</Tag>
                    <Tag color="gold">Izin</Tag>
                    <Tag color="magenta">LN</Tag>
                    <Tag color="gold">CB</Tag>
                  </Space>
                  <div style={{ fontSize: 12, color: "#8c8c8c" }}>
                    💡 Klik tombol{" "}
                    <Tag color="error" style={{ margin: "0 2px", fontWeight: 600 }}>
                      Nonaktifkan
                    </Tag>{" "}
                    pada kolom Aksi untuk menonaktifkan karyawan secara langsung.
                  </div>
                </div>

                {/* Mode Tampilan untuk Mobile */}
                {isMobile && (
                  <div style={{ marginBottom: 12 }}>
                    <Segmented
                      block
                      value={mobileViewMode}
                      onChange={setMobileViewMode}
                      options={[
                        { label: "📇 Kartu Absensi", value: "cards" },
                        { label: "📊 Tabel Matriks", value: "table" },
                      ]}
                      style={{
                        padding: 4,
                        backgroundColor: "#f5f5f5",
                        borderRadius: 10,
                        fontWeight: 600,
                      }}
                    />
                  </div>
                )}

                {/* Konten Data Absen */}
                {loading ? (
                  <Spin style={{ display: "block", textAlign: "center", padding: "60px 0" }} />
                ) : isMobile && mobileViewMode === "cards" ? (
                  filteredActiveData.length === 0 ? (
                    <Empty description="Tidak ada data absensi aktif" style={{ padding: "40px 0" }} />
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <div style={{ fontSize: 12, color: "#8c8c8c", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>Menampilkan {pagedCards.length} dari {filteredActiveData.length} karyawan</span>
                        {filteredActiveData.length > CARD_PAGE_SIZE && (
                          <span>Halaman {cardPage} dari {Math.ceil(filteredActiveData.length / CARD_PAGE_SIZE)}</span>
                        )}
                      </div>

                      {pagedCards.map((record) => (
                        <EmployeeAttendanceCard
                          key={record.id || record.no}
                          record={record}
                          dateList={dateList}
                          holidayIndex={holidayIndex}
                          handleToggleActive={handleToggleActive}
                          togglingId={togglingId}
                          isLeaveCell={isLeaveCell}
                          hasHolidayCode={hasHolidayCode}
                          getBracketCodes={getBracketCodes}
                        />
                      ))}

                      {filteredActiveData.length > CARD_PAGE_SIZE && (
                        <div style={{ display: "flex", justifyContent: "center", marginTop: 14, marginBottom: 8 }}>
                          <Pagination
                            current={cardPage}
                            pageSize={CARD_PAGE_SIZE}
                            total={filteredActiveData.length}
                            onChange={(p) => setCardPage(p)}
                            size="small"
                            simple
                          />
                        </div>
                      )}
                    </div>
                  )
                ) : (
                  <Table
                    dataSource={filteredActiveData}
                    columns={activeColumns}
                    rowKey="no"
                    bordered
                    size="small"
                    pagination={
                      isMobile
                        ? {
                            pageSize: 15,
                            size: "small",
                            showSizeChanger: false,
                            showTotal: (total) => `Total ${total} karyawan`,
                          }
                        : false
                    }
                    sticky
                    scroll={{ x: "max-content", y: 520 }}
                    style={{
                      borderRadius: 14,
                      overflow: "hidden",
                      boxShadow: "0 8px 20px rgba(0,0,0,0.06)",
                      background: "#ffffff",
                    }}
                    locale={{ emptyText: "Tidak ada data absensi aktif" }}
                  />
                )}
              </>
            ),
          },
          {
            key: "inactive",
            label: (
              <Space size={6}>
                <StopOutlined style={{ color: activeTab === "inactive" ? "#ff4d4f" : "inherit" }} />
                <span style={{ fontWeight: 600 }}>Karyawan Tidak Aktif</span>
                <Badge
                  count={filteredInactiveData.length}
                  style={{
                    backgroundColor: filteredInactiveData.length > 0 ? "#ff4d4f" : "#d9d9d9",
                    boxShadow:
                      filteredInactiveData.length > 0
                        ? "0 2px 4px rgba(255,77,79,0.25)"
                        : "none",
                  }}
                  overflowCount={999}
                />
              </Space>
            ),
            children: (
              <Card
                bordered={false}
                style={{
                  borderRadius: 14,
                  boxShadow: "0 8px 20px rgba(0,0,0,0.06)",
                  background: "#ffffff",
                }}
                bodyStyle={{ padding: 16 }}
              >
                <div
                  style={{
                    marginBottom: 14,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                  }}
                >
                  <div style={{ fontSize: 13, color: "#595959" }}>
                    Daftar karyawan yang berstatus tidak aktif dari sistem absensi. Klik tombol{" "}
                    <b>Aktifkan</b> untuk mengembalikan karyawan ke daftar absensi aktif.
                  </div>
                </div>

                {loading ? (
                  <Spin style={{ display: "block", textAlign: "center", padding: "60px 0" }} />
                ) : (
                  <Table
                    dataSource={filteredInactiveData}
                    columns={inactiveColumns}
                    rowKey="no"
                    bordered
                    size="middle"
                    scroll={{ x: "max-content" }}
                    pagination={{
                      pageSize: 10,
                      showSizeChanger: true,
                      showTotal: (total) => `Total ${total} karyawan tidak aktif`,
                    }}
                    locale={{
                      emptyText: (
                        <Empty
                          image={Empty.PRESENTED_IMAGE_SIMPLE}
                          description="Tidak ada karyawan yang tidak aktif. Semua karyawan berstatus aktif."
                        />
                      ),
                    }}
                  />
                )}
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
