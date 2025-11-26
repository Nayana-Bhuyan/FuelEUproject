import React, { useState, useEffect } from "react";
import { getComparisonData } from "../services/api";
import type { ComparisonData } from "../services/api";

type IntensityRow = {
  label: string;
  baseline: number;
  comparison: number;
  differencePct: number;
  statusLabel: string;
  statusType: "compliant" | "under-target";
};

const sectionCard: React.CSSProperties = {
  backgroundColor: "#ffffff",
  borderRadius: 8,
  padding: 24,
  boxShadow: "0 1px 3px rgba(15, 23, 42, 0.08)",
  border: "1px solid #e5e7eb",
};

const tagBase: React.CSSProperties = {
  padding: "4px 10px",
  borderRadius: 9999,
  fontSize: 12,
  fontWeight: 600,
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
};

const chartContainer: React.CSSProperties = {
  display: "flex",
  alignItems: "flex-end",
  justifyContent: "space-around",
  height: 220,
  padding: "24px 32px 16px",
};

const barBase: React.CSSProperties = {
  width: 140,
  borderRadius: 4,
  backgroundColor: "#1d4ed8",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: "#ffffff",
  fontSize: 12,
  fontWeight: 500,
};

const FuelEUComplianceDashboard: React.FC = () => {
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Try to fetch comparison data from backend, fallback to static data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getComparisonData();
        setComparisonData(data);
      } catch (err) {
        // Silently fall back to static data if backend is not available
        console.warn("Could not fetch comparison data from backend, using static data:", err);
        setError(null); // Don't show error, just use static data
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Use backend data if available, otherwise use static fallback
  const baseline = comparisonData?.baseline?.ghgIntensity ?? 91.2;
  const comparison = comparisonData?.comparisons?.[0]?.comparisonIntensity ?? 88.5;
  const target2025 = 95;

  const baselineHeight = (baseline / target2025) * 180;
  const comparisonHeight = (comparison / target2025) * 180;
  const targetLine = (target2025 / target2025) * 180;

  const overallDiff = ((comparison - baseline) / baseline) * 100;

  // Build rows from comparison data or use static data
  const rows: IntensityRow[] = comparisonData
    ? [
        {
          label: "Route Performance",
          baseline: comparisonData.baseline.ghgIntensity,
          comparison: comparisonData.comparisons[0]?.comparisonIntensity ?? comparison,
          differencePct: comparisonData.comparisons[0]?.percentDiff ?? -2.96,
          statusLabel: comparisonData.comparisons[0]?.compliant ? "Compliant" : "Non-Compliant",
          statusType: comparisonData.comparisons[0]?.compliant ? "compliant" : "under-target",
        },
        {
          label: "Target (2025)",
          baseline: comparisonData.baseline.ghgIntensity,
          comparison: 89.3368,
          differencePct: -0.94,
          statusLabel: "Under Target",
          statusType: "under-target",
        },
      ]
    : [
        {
          label: "Route Performance",
          baseline: 91.2,
          comparison: 88.5,
          differencePct: -2.96,
          statusLabel: "Compliant",
          statusType: "compliant",
        },
        {
          label: "Target (2025)",
          baseline: 91.2,
          comparison: 89.3368,
          differencePct: -0.94,
          statusLabel: "Under Target",
          statusType: "under-target",
        },
      ];

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
        color: "#111827",
        padding: "24px 32px 40px",
        boxSizing: "border-box",
      }}
    >

      {/* Compliance Status */}
      <section style={{ ...sectionCard, marginBottom: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 600 }}>
              Compliance Status
            </div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
              Compare route performance against baseline and target
            </div>
            {loading && (
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 8 }}>
                Loading comparison data...
              </div>
            )}
            {error && (
              <div style={{ fontSize: 12, color: "#ef4444", marginTop: 8 }}>
                {error}
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: "9999px",
              border: "2px solid #22c55e",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#22c55e",
              fontSize: 22,
            }}
          >
            ✓
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>Compliant</div>
            <div style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>
              {overallDiff.toFixed(2)}% compared to baseline
            </div>
          </div>
        </div>
      </section>

      {/* Intensity Comparison */}
      <section style={{ ...sectionCard, marginBottom: 16 }}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            Intensity Comparison
          </div>
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
            GHG intensity values in gCO₂e/MJ
          </div>
        </div>

        <div
          style={{
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            overflow: "hidden",
          }}
        >
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: 13,
            }}
          >
            <thead
              style={{
                backgroundColor: "#f9fafb",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <tr>
                <th
                  style={{
                    textAlign: "left",
                    padding: "10px 16px",
                    fontWeight: 500,
                    color: "#6b7280",
                  }}
                >
                  Metric
                </th>
                <th
                  style={{
                    textAlign: "right",
                    padding: "10px 16px",
                    fontWeight: 500,
                    color: "#6b7280",
                  }}
                >
                  Baseline Intensity
                </th>
                <th
                  style={{
                    textAlign: "right",
                    padding: "10px 16px",
                    fontWeight: 500,
                    color: "#6b7280",
                  }}
                >
                  Comparison Intensity
                </th>
                <th
                  style={{
                    textAlign: "right",
                    padding: "10px 16px",
                    fontWeight: 500,
                    color: "#6b7280",
                  }}
                >
                  Difference (%)
                </th>
                <th
                  style={{
                    textAlign: "right",
                    padding: "10px 16px",
                    fontWeight: 500,
                    color: "#6b7280",
                  }}
                >
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={row.label}
                  style={{
                    backgroundColor: idx % 2 === 0 ? "#ffffff" : "#f9fafb",
                  }}
                >
                  <td style={{ padding: "12px 16px" }}>{row.label}</td>
                  <td
                    style={{
                      padding: "12px 16px",
                      textAlign: "right",
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    }}
                  >
                    {row.baseline.toFixed(4)}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      textAlign: "right",
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                    }}
                  >
                    {row.comparison.toFixed(4)}
                  </td>
                  <td
                    style={{
                      padding: "12px 16px",
                      textAlign: "right",
                      color: row.differencePct <= 0 ? "#16a34a" : "#b91c1c",
                      fontWeight: 600,
                    }}
                  >
                    {row.differencePct.toFixed(2)}%
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <span
                      style={{
                        ...tagBase,
                        backgroundColor:
                          row.statusType === "compliant"
                            ? "rgba(34,197,94,0.1)"
                            : "rgba(74,222,128,0.12)",
                        color:
                          row.statusType === "compliant"
                            ? "#16a34a"
                            : "#16a34a",
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "9999px",
                          backgroundColor: "#22c55e",
                        }}
                      />
                      {row.statusLabel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Visual Comparison */}
      <section style={{ ...sectionCard }}>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>
            Visual Comparison
          </div>
          <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
            GHG intensity comparison with target threshold
          </div>
        </div>

        <div
          style={{
            borderRadius: 8,
            border: "1px solid #e5e7eb",
            backgroundColor: "#f9fafb",
          }}
        >
          {/* Y-axis labels */}
          <div
            style={{
              display: "flex",
              padding: "16px 32px 0",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 48,
                fontSize: 11,
                color: "#6b7280",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                alignItems: "flex-end",
                padding: "0 0 16px",
                height: 220,
              }}
            >
              <span>gCO₂e/MJ</span>
              <span>{target2025}</span>
              <span>{Math.round(target2025 * 0.75)}</span>
              <span>{Math.round(target2025 * 0.5)}</span>
              <span>0</span>
            </div>
            <div style={{ flex: 1 }}>
              {/* Target line */}
              <div
                style={{
                  position: "relative",
                  height: 220,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    bottom: targetLine,
                    borderTop: "1px dashed #9ca3af",
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      right: 0,
                      top: -14,
                      fontSize: 11,
                      color: "#6b7280",
                      backgroundColor: "#f9fafb",
                      padding: "0 4px",
                    }}
                  >
                    Target 2025
                  </span>
                </div>

                {/* Bars */}
                <div style={chartContainer}>
                  {/* Baseline with overlay card */}
                  <div style={{ position: "relative" }}>
                    <div
                      style={{
                        ...barBase,
                        height: baselineHeight,
                      }}
                    />
                    {/* <div
                      style={{
                        position: "absolute",
                        top: "35%",
                        left: "50%",
                        transform: "translate(-50%, -50%)",
                        backgroundColor: "#ffffff",
                        borderRadius: 8,
                        padding: "10px 14px",
                        boxShadow: "0 6px 14px rgba(15,23,42,0.18)",
                        fontSize: 12,
                        color: "#111827",
                        minWidth: 140,
                      }}
                    >
                      <div style={{ fontWeight: 600, marginBottom: 2 }}>
                        Baseline
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "#6b7280",
                        }}
                      >
                        GHG Intensity :{" "}
                        <span style={{ fontWeight: 600 }}>
                          {baseline.toFixed(1)}
                        </span>
                      </div>
                    </div> */}
                    {/* <div
                      style={{
                        position: "absolute",
                        top: 0,
                        right: -32,
                        bottom: 0,
                        width: 40,
                        backgroundColor: "#e5e7eb",
                        opacity: 0.75,
                      }}
                    /> */}
                  </div>

                  {/* Comparison */}
                  <div>
                    <div
                      style={{
                        ...barBase,
                        height: comparisonHeight,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* X-axis labels */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-around",
                  padding: "4px 0 12px",
                  fontSize: 12,
                  color: "#6b7280",
                }}
              >
                <span>Baseline</span>
                <span>Comparison</span>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div
            style={{
              borderTop: "1px solid #e5e7eb",
              padding: "8px 32px 10px",
              display: "flex",
              justifyContent: "center",
              gap: 10,
              fontSize: 12,
              color: "#6b7280",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 2,
                  backgroundColor: "#1d4ed8",
                }}
              />
              GHG Intensity
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FuelEUComplianceDashboard;