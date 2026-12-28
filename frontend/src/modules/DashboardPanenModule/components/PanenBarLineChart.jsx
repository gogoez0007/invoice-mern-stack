import { useState, useEffect, useMemo } from "react";
import { DatePicker, Spin, Segmented, Select, Empty, Row, Col, Progress } from "antd";
import {
  Bar,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import dayjs from "dayjs";
import { request } from "@/request";
import { TRADE_API_BASE_URL } from "@/config/serverApiConfig";
import YearlyExcelExportButton from "@/components/YearlyExcelExportButton";

const { Option } = Select;

const BULAN_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
];

const BULAN_FULL = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

const TAMBAK_PALETTE = [
  "#2563eb",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#94a3b8", // Lainnya
];

const cardStyle = {
  background: "#ffffff",
  borderRadius: 16,
  padding: "24px 28px",
  border: "1px solid #e2e8f0",
  boxShadow: "0 4px 20px rgba(15, 23, 42, 0.05)",
  margin: "16px 0",
};

const kpiChipStyle = {
  background: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: 10,
  padding: "10px 14px",
  flex: "1 1 180px",
  minWidth: 160,
};

const fmtNum = (val, decimals = 1) =>
  new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(Number(val || 0));

export default function PanenChart({ title = "Dashboard Panen & Pembelian" }) {
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [rawRows, setRawRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [groupBy, setGroupBy] = useState("bulanan"); // 'harian' | 'bulanan' | 'tahunan'
  const [seriesMode, setSeriesMode] = useState("top6"); // 'top6' | 'total'
  const [tambakScope, setTambakScope] = useState("top6"); // 'top6' | 'custom'
  const [manualTambaks, setManualTambaks] = useState([]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params = { groupBy };
      if (groupBy !== "tahunan") {
        params.tahun = selectedDate.format("YYYY");
      }
      if (groupBy === "harian") {
        params.bulan = selectedDate.format("MM");
      }

      const response = await request.barchart({
        entity: "panen",
        options: params,
      });

      setRawRows(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error("Error fetching panen chart data:", error);
      setRawRows([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedDate, groupBy]);

  const tambakRanking = useMemo(() => {
    const totals = new Map();
    for (const row of rawRows) {
      const name = String(row.tambak || "Tanpa Nama").trim();
      const ton = (parseFloat(row.total_berat) || 0) / 1000;
      if (ton <= 0) continue;
      totals.set(name, (totals.get(name) || 0) + ton);
    }
    return Array.from(totals.entries())
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total);
  }, [rawRows]);

  const allTambakNames = useMemo(() => tambakRanking.map((t) => t.name), [tambakRanking]);

  useEffect(() => {
    if (tambakScope === "custom" && manualTambaks.length === 0 && allTambakNames.length > 0) {
      setManualTambaks(allTambakNames.slice(0, 5));
    }
  }, [tambakScope, allTambakNames, manualTambaks.length]);

  const { chartData, seriesList, rankingWithShare, kpi } = useMemo(() => {
    const top6Names = allTambakNames.slice(0, 6);
    const activeSet = new Set(tambakScope === "custom" ? manualTambaks : top6Names);
    const hasLainnya = tambakScope === "top6" && allTambakNames.length > 6;

    let slots = [];
    if (groupBy === "harian") {
      const daysInMonth = selectedDate.daysInMonth();
      const prefix = selectedDate.format("YYYY-MM");
      slots = Array.from({ length: daysInMonth }, (_, i) => {
        const dd = String(i + 1).padStart(2, "0");
        return {
          key: `${prefix}-${dd}`,
          name: dd,
          fullLabel: `${dd} ${BULAN_FULL[selectedDate.month()]} ${selectedDate.year()}`,
        };
      });
    } else if (groupBy === "bulanan") {
      const yr = selectedDate.format("YYYY");
      slots = BULAN_SHORT.map((lbl, idx) => ({
        key: `${yr}-${String(idx + 1).padStart(2, "0")}`,
        name: lbl,
        fullLabel: `${BULAN_FULL[idx]} ${yr}`,
      }));
    } else {
      const years = [...new Set(rawRows.map((r) => String(r.tahun || "")).filter(Boolean))].sort();
      slots = years.map((yr) => ({ key: yr, name: yr, fullLabel: `Tahun ${yr}` }));
    }

    const slotMap = new Map(
      slots.map((s) => [s.key, { ...s, total: 0, lainnya: 0, byTambak: {} }])
    );

    for (const row of rawRows) {
      const slotKey =
        groupBy === "harian"
          ? String(row.tanggal || "").slice(0, 10)
          : groupBy === "bulanan"
            ? String(row.bulan || "")
            : String(row.tahun || "");
      const bucket = slotMap.get(slotKey);
      if (!bucket) continue;

      const name = String(row.tambak || "Tanpa Nama").trim();
      const val = (parseFloat(row.total_berat) || 0) / 1000;
      if (val <= 0) continue;

      if (seriesMode === "total") {
        bucket.total += val;
      } else if (activeSet.has(name)) {
        bucket.total += val;
        bucket.byTambak[name] = (bucket.byTambak[name] || 0) + val;
      } else if (tambakScope === "top6") {
        bucket.total += val;
        bucket.lainnya += val;
      }
    }

    const chosenNames =
      tambakScope === "custom"
        ? allTambakNames.filter((n) => activeSet.has(n))
        : top6Names;

    const sList = chosenNames.map((name, idx) => ({
      key: name,
      color: TAMBAK_PALETTE[idx % 6],
    }));
    if (hasLainnya) {
      sList.push({ key: "Tambak Lainnya", color: TAMBAK_PALETTE[6], isOther: true });
    }

    const formatted = Array.from(slotMap.values()).map((b) => {
      const out = {
        name: b.name,
        fullLabel: b.fullLabel,
        total: Number(b.total.toFixed(2)),
      };
      for (const s of sList) {
        const val = s.isOther ? b.lainnya : (b.byTambak[s.key] || 0);
        out[s.key] = Number(val.toFixed(2));
      }
      return out;
    });

    const grandTotal = formatted.reduce((sum, r) => sum + r.total, 0);
    const activeSlots = formatted.filter((r) => r.total > 0);
    const avgPeriod = activeSlots.length > 0 ? grandTotal / activeSlots.length : 0;
    const peak = formatted.reduce(
      (best, cur) => (cur.total > best.total ? cur : best),
      { fullLabel: "-", total: 0 }
    );
    const rankTotal = tambakRanking.reduce((sum, r) => sum + r.total, 0);
    const topTambak = tambakRanking[0];
    const topShare = rankTotal > 0 && topTambak ? ((topTambak.total / rankTotal) * 100).toFixed(1) : "0.0";

    return {
      chartData: formatted,
      seriesList: sList,
      rankingWithShare: tambakRanking.map((r) => ({
        ...r,
        share: rankTotal > 0 ? (r.total / rankTotal) * 100 : 0,
      })),
      kpi: {
        grandTotal,
        avgPeriod,
        peakText: peak.total > 0 ? `${peak.fullLabel} (${fmtNum(peak.total, 1)} Ton)` : "-",
        topTambakText: topTambak ? `${topTambak.name} (${topShare}%)` : "-",
        tambakCount: tambakRanking.length,
      },
    };
  }, [rawRows, groupBy, seriesMode, tambakScope, manualTambaks, selectedDate, tambakRanking, allTambakNames]);

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) return null;
    const row = payload[0]?.payload;
    if (!row) return null;

    if (seriesMode === "total") {
      return (
        <div
          style={{
            background: "rgba(255,255,255,0.98)",
            border: "1px solid #e2e8f0",
            borderRadius: 10,
            padding: "10px 14px",
            boxShadow: "0 10px 25px rgba(15,23,42,0.12)",
            minWidth: 190,
          }}
        >
          <div style={{ fontWeight: 700, color: "#0f172a", marginBottom: 4, fontSize: 13 }}>
            {row.fullLabel}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13 }}>
            <span style={{ color: "#64748b" }}>Total Panen</span>
            <strong style={{ color: "#2563eb" }}>{fmtNum(row.total, 2)} Ton</strong>
          </div>
        </div>
      );
    }

    const items = payload
      .filter((p) => p.dataKey !== "total" && Number(p.value) > 0)
      .sort((a, b) => Number(b.value) - Number(a.value));

    return (
      <div
        style={{
          background: "rgba(255,255,255,0.98)",
          border: "1px solid #e2e8f0",
          borderRadius: 10,
          padding: "10px 14px",
          boxShadow: "0 10px 25px rgba(15,23,42,0.12)",
          minWidth: 230,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid #f1f5f9",
            paddingBottom: 6,
            marginBottom: 6,
          }}
        >
          <span style={{ fontWeight: 700, color: "#0f172a", fontSize: 13 }}>{row.fullLabel}</span>
          <span style={{ fontWeight: 700, color: "#2563eb", fontSize: 12 }}>
            {fmtNum(row.total, 1)} Ton
          </span>
        </div>
        {items.length === 0 ? (
          <div style={{ fontSize: 12, color: "#94a3b8" }}>Tidak ada transaksi panen</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {items.map((entry) => (
              <div
                key={entry.dataKey}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, fontSize: 12 }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#334155" }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: entry.color }} />
                  {entry.name}
                </span>
                <strong style={{ color: "#0f172a" }}>{fmtNum(entry.value, 2)} Ton</strong>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      <div className="whiteBox shadow" style={cardStyle}>
        {/* Header & Filter Bar */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 16,
            marginBottom: 18,
          }}
        >
          <div>
            <h3 style={{ color: "#0f172a", margin: 0, fontSize: 18, fontWeight: 700 }}>
              {title}
            </h3>
            <span style={{ color: "#64748b", fontSize: 12 }}>
              {groupBy === "tahunan"
                ? "Rekapitulasi Lintas Tahun"
                : groupBy === "bulanan"
                  ? `Tahun ${selectedDate.year()}`
                  : `Bulan ${BULAN_FULL[selectedDate.month()]} ${selectedDate.year()}`}{" "}
              &bull; {kpi.tambakCount} Tambak Aktif
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
            {groupBy !== "tahunan" && (
              <DatePicker
                picker={groupBy === "bulanan" ? "year" : "month"}
                value={selectedDate}
                onChange={(d) => d && setSelectedDate(d)}
                allowClear={false}
                style={{ width: groupBy === "bulanan" ? 95 : 130 }}
              />
            )}
            <Segmented
              value={groupBy}
              onChange={setGroupBy}
              options={[
                { label: "Harian", value: "harian" },
                { label: "Bulanan", value: "bulanan" },
                { label: "Tahunan", value: "tahunan" },
              ]}
            />
            <Segmented
              value={seriesMode}
              onChange={setSeriesMode}
              options={[
                { label: "Per Tambak", value: "top6" },
                { label: "Total", value: "total" },
              ]}
            />
            <YearlyExcelExportButton
              baseUrl={TRADE_API_BASE_URL}
              endpoint="panen/export-yearly"
              yearsEndpoint="panen/available-years"
              filePrefix="Laporan_Panen_Pembelian_Yearly"
              modalTitle="Download Laporan Panen / Pembelian (Yearly Excel)"
              description="File Excel berisi Summary & Chart Tahunan/Bulanan, ringkasan per tambak, detail seluruh transaksi panen, dan sheet per Top 10 tambak."
              defaultYear={selectedDate.year()}
              countLabel="batch"
            />
          </div>
        </div>

        {/* Filter tambahan saat mode Per Tambak */}
        {seriesMode === "top6" && (
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 12,
              marginBottom: 16,
              padding: "10px 14px",
              background: "#f8fafc",
              borderRadius: 10,
              border: "1px solid #e2e8f0",
            }}
          >
            <Segmented
              size="small"
              value={tambakScope}
              onChange={setTambakScope}
              options={[
                { label: "Top 6 + Lainnya", value: "top6" },
                { label: "Pilih Tambak", value: "custom" },
              ]}
            />
            {tambakScope === "custom" && (
              <Select
                mode="multiple"
                allowClear
                showSearch
                maxTagCount="responsive"
                style={{ flex: 1, minWidth: 240 }}
                placeholder="Cari & pilih tambak..."
                value={manualTambaks}
                onChange={setManualTambaks}
              >
                {tambakRanking.map((t) => (
                  <Option key={t.name} value={t.name}>
                    {t.name} ({fmtNum(t.total, 1)} t)
                  </Option>
                ))}
              </Select>
            )}
          </div>
        )}

        {/* KPI Strip */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
          <div style={kpiChipStyle}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>
              Total Berat Panen
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#0f172a", marginTop: 2 }}>
              {fmtNum(kpi.grandTotal, 1)} Ton
            </div>
          </div>
          <div style={kpiChipStyle}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>
              Rata-rata / {groupBy === "harian" ? "Hari Aktif" : groupBy === "bulanan" ? "Bulan Aktif" : "Tahun"}
            </div>
            <div style={{ fontSize: 20, fontWeight: 700, color: "#2563eb", marginTop: 2 }}>
              {fmtNum(kpi.avgPeriod, 1)} Ton
            </div>
          </div>
          <div style={kpiChipStyle}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>
              Puncak Panen
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#059669", marginTop: 5 }}>
              {kpi.peakText}
            </div>
          </div>
          <div style={kpiChipStyle}>
            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600, textTransform: "uppercase" }}>
              Tambak Terbesar
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#7c3aed", marginTop: 5 }}>
              {kpi.topTambakText}
            </div>
          </div>
        </div>

        {isLoading ? (
          <div style={{ height: 380, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Spin size="large" />
          </div>
        ) : rawRows.length === 0 ? (
          <div style={{ padding: "48px 0" }}>
            <Empty description="Belum ada data panen untuk periode ini" />
          </div>
        ) : (
          <>
            <ResponsiveContainer width="100%" height={360}>
              <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: 10, bottom: 4 }}>
                <defs>
                  <linearGradient id="panenBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2563eb" stopOpacity={0.95} />
                    <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.78} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: "#64748b", fontSize: 12 }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={84}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  tickFormatter={(v) => `${fmtNum(v, 0)} t`}
                />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(148,163,184,0.1)" }} />
                {seriesMode === "total" ? (
                  <>
                    <Bar
                      dataKey="total"
                      name="Volume Panen (Ton)"
                      fill="url(#panenBarGrad)"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                    />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name={`Garis Tren ${groupBy === "harian" ? "Harian" : groupBy === "tahunan" ? "Tahunan" : "Bulanan"}`}
                      stroke="#f59e0b"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: "#ffffff", stroke: "#f59e0b", strokeWidth: 2 }}
                      activeDot={{ r: 5.5, fill: "#f59e0b", stroke: "#ffffff", strokeWidth: 2 }}
                    />
                  </>
                ) : (
                  <>
                    {seriesList.map((s, idx) => (
                      <Bar
                        key={s.key}
                        dataKey={s.key}
                        stackId="panen"
                        fill={s.color}
                        name={s.key}
                        maxBarSize={44}
                        radius={idx === seriesList.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                      />
                    ))}
                    <Line
                      type="monotone"
                      dataKey="total"
                      stroke="#0f172a"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                      name="Total"
                    />
                  </>
                )}
              </ComposedChart>
            </ResponsiveContainer>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "8px 18px",
                marginTop: 14,
                paddingTop: 12,
                borderTop: "1px solid #f1f5f9",
              }}
            >
              {seriesMode === "total" ? (
                <>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#475569", fontWeight: 500 }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: "#2563eb" }} />
                    Volume Panen (Ton)
                  </span>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#475569", fontWeight: 500 }}>
                    <span style={{ width: 14, height: 3, borderRadius: 2, background: "#f59e0b" }} />
                    Garis Tren {groupBy === "harian" ? "Harian" : groupBy === "tahunan" ? "Tahunan" : "Bulanan"}
                  </span>
                </>
              ) : (
                <>
                  {seriesList.map((s) => (
                    <span
                      key={s.key}
                      style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#334155", fontWeight: 500 }}
                    >
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: s.color }} />
                      {s.key}
                    </span>
                  ))}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "#475569", fontWeight: 500 }}>
                    <span style={{ width: 14, borderTop: "2px dashed #0f172a" }} />
                    Garis Total
                  </span>
                </>
              )}
            </div>
          </>
        )}
      </div>

      {/* Peringkat Kontribusi Tambak */}
      {!isLoading && rankingWithShare.length > 0 && (
        <div className="whiteBox shadow" style={cardStyle}>
          <div style={{ marginBottom: 14 }}>
            <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>
              Peringkat Kontribusi Tambak
            </h4>
            <span style={{ fontSize: 12, color: "#64748b" }}>
              Urutan tambak pemasok berdasarkan berat panen (Ton)
            </span>
          </div>
          <Row gutter={[16, 12]}>
            {rankingWithShare.slice(0, 12).map((item, idx) => (
              <Col xs={24} sm={12} lg={8} key={item.name}>
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, color: "#0f172a", fontSize: 13 }}>
                      <span style={{ color: "#64748b", marginRight: 6 }}>#{idx + 1}</span>
                      {item.name}
                    </span>
                    <span style={{ fontWeight: 700, color: "#2563eb", fontSize: 13 }}>
                      {fmtNum(item.total, 1)} Ton
                    </span>
                  </div>
                  <Progress
                    percent={Number(item.share.toFixed(1))}
                    size="small"
                    strokeColor={idx < 6 ? TAMBAK_PALETTE[idx] : TAMBAK_PALETTE[6]}
                    trailColor="#e2e8f0"
                    format={(p) => `${p}%`}
                  />
                </div>
              </Col>
            ))}
          </Row>
        </div>
      )}
    </div>
  );
}
