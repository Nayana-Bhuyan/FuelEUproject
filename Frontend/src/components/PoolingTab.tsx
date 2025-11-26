import React, { useMemo, useState, useEffect } from "react";
import { createPool, getAdjustedCBs, getRoutes } from "../services/api";
import type { PoolResult, Route } from "../services/api";

type ComplianceStatus = "Surplus" | "Deficit";

interface Ship {
  shipId: string;
  adjustedCB: number;
  cbAfter?: number; // Will be set after pool creation
  status: ComplianceStatus;
}

const formatCB = (value: number) => {
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  const abs = Math.abs(value).toFixed(2);
  return `${sign}${abs}`;
};

const badgeColor = (status: ComplianceStatus) =>
  status === "Surplus" ? "#0ea5e9" : "#ef4444";

// Constants for CB calculation
const TARGET_INTENSITY = 89.3368; // gCO₂e/MJ (2025 target)
const ENERGY_CONVERSION_FACTOR = 41000; // MJ/t

/**
 * Calculate Compliance Balance from route data
 * Formula:
 *   Energy = fuelConsumption_t × 41,000 MJ/t
 *   CB = (TargetIntensity − ActualIntensity) × Energy
 */
const calculateCB = (route: Route): number => {
  // Energy = fuelConsumption_t × 41,000 MJ/t
  const Energy = route.fuelConsumption * ENERGY_CONVERSION_FACTOR; // MJ
  
  // CB = (TargetIntensity − ActualIntensity) × Energy
  const CB = (TARGET_INTENSITY - route.ghgIntensity) * Energy;
  
  return CB;
};

const PoolingPage: React.FC = () => {
  const [year, setYear] = useState<number | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [ships, setShips] = useState<Ship[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(false);
  const [fetching, setFetching] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [poolResult, setPoolResult] = useState<PoolResult | null>(null);

  // Fetch all routes to get available years
  useEffect(() => {
    const fetchAllRoutes = async () => {
      try {
        const allRoutes = await getRoutes();
        // Extract unique years from routes
        const years = Array.from(new Set(allRoutes.map(r => r.year))).sort((a, b) => b - a);
        setAvailableYears(years);
        
        // Set initial year to first available year
        if (years.length > 0 && year === null) {
          setYear(years[0]);
        }
      } catch (err) {
        console.error("Error fetching routes for years:", err);
      }
    };

    fetchAllRoutes();
  }, []);

  // Fetch routes when year changes (route IDs are ship IDs)
  useEffect(() => {
    if (year === null) return;

    const fetchRoutes = async () => {
      setFetching(true);
      setError(null);
      setSelectedIds(new Set());
      setPoolResult(null);
      
      try {
        const fetchedRoutes = await getRoutes({ year: year.toString() });
        setRoutes(fetchedRoutes);
        
        // Calculate CB from route data and fetch adjusted CBs from backend
        if (fetchedRoutes.length > 0) {
          // Fetch all adjusted CBs for the year (these may have been modified by banking/pooling)
          const allAdjustedCBs = await getAdjustedCBs(year);
          
          // Create a map of shipId to adjustedCB
          const cbMap = new Map(
            Array.isArray(allAdjustedCBs) 
              ? allAdjustedCBs.map(s => [s.shipId, s.adjustedCB])
              : []
          );
          
          // Create ships data from routes, calculating CB from route data
          // Use adjustedCB from backend if available, otherwise calculate from route
          const shipsData: Ship[] = fetchedRoutes.map((route) => {
            const calculatedCB = calculateCB(route);
            const adjustedCB = cbMap.get(route.routeId) ?? calculatedCB;
            return {
              shipId: route.routeId, // route ID is ship ID
              adjustedCB: adjustedCB,
              status: adjustedCB >= 0 ? "Surplus" : "Deficit",
            };
          });
          setShips(shipsData);
        } else {
          setShips([]);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch routes");
        setRoutes([]);
        setShips([]);
      } finally {
        setFetching(false);
      }
    };

    fetchRoutes();
  }, [year]);

  // Update ships with cbAfter values after pool creation
  useEffect(() => {
    if (poolResult) {
      setShips((prevShips) => {
        return prevShips.map((ship) => {
          const afterData = poolResult.after.find((a) => a.shipId === ship.shipId);
          return {
            ...ship,
            cbAfter: afterData?.adjustedCB_after,
            adjustedCB: afterData?.adjustedCB_after ?? ship.adjustedCB,
            status: (afterData?.adjustedCB_after ?? ship.adjustedCB) >= 0 ? "Surplus" : "Deficit",
          };
        });
      });
    }
  }, [poolResult]);


  const selectedShips = useMemo(
    () => ships.filter((s) => selectedIds.has(s.shipId)),
    [ships, selectedIds]
  );

  const poolSum = useMemo(
    () => selectedShips.reduce((sum, s) => sum + s.adjustedCB, 0),
    [selectedShips]
  );

  // Validation rules
  const meetsMinShips = selectedShips.length >= 2;
  const meetsPoolSum = poolSum >= 0;

  // Additional validation: Check if any deficit ship would exit worse
  // and if any surplus ship would go negative (these are backend validations,
  // but we can do basic checks here)
  const isValidPool = meetsMinShips && meetsPoolSum;

  const canCreatePool = isValidPool && !loading && !fetching;

  const handleCreatePool = async () => {
    if (!canCreatePool) return;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const members: string[] = selectedShips.map((ship) => ship.shipId);

      if (year === null) return;
      
      const result: PoolResult = await createPool({
        year,
        members,
      });

      setPoolResult(result);
      setSuccess(
        `Successfully created pool with ${result.members.length} route(s).\nTotal pool CB: ${result.poolSum.toFixed(2)}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create pool");
      console.error("Error creating pool:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f3f4f6",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif',
      }}
    >
      {/* Main Content */}
      <main style={{ padding: "24px 32px", maxWidth: 1120, margin: "0 auto" }}>
        {/* Compliance Pooling Card */}
        <section
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 20,
            marginBottom: 16,
            boxShadow:
              "0 1px 2px rgba(15,23,42,0.05), 0 0 0 1px rgba(15,23,42,0.04)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 16,
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: 18,
                  fontWeight: 600,
                  margin: 0,
                  marginBottom: 4,
                }}
              >
                Compliance Pooling (Article 21)
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 13,
                  color: "#6b7280",
                }}
              >
                Create compliance pools to redistribute surplus and deficit
                balances.
              </p>
              {error && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "8px 12px",
                    borderRadius: 6,
                    backgroundColor: "#fee2e2",
                    color: "#dc2626",
                    fontSize: 13,
                  }}
                >
                  {error}
                </div>
              )}
              {success && (
                <div
                  style={{
                    marginTop: 12,
                    padding: "8px 12px",
                    borderRadius: 6,
                    backgroundColor: "#dcfce7",
                    color: "#16a34a",
                    fontSize: 13,
                    whiteSpace: "pre-line",
                  }}
                >
                  {success}
                </div>
              )}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <label
                htmlFor="year-select"
                style={{
                  fontSize: 12,
                  fontWeight: 500,
                  color: "#6b7280",
                }}
              >
                Select Year
              </label>
              <select
                id="year-select"
                value={year ?? ""}
                onChange={(e) => setYear(Number(e.target.value))}
                disabled={fetching || loading || availableYears.length === 0}
                style={{
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  padding: "6px 28px 6px 10px",
                  fontSize: 13,
                  background:
                    "white url(\"data:image/svg+xml,%3Csvg width='10' height='6' viewBox='0 0 10 6' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1L5 5L9 1' stroke='%239CA3AF' stroke-width='1.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\") no-repeat right 8px center",
                  appearance: "none",
                  cursor: fetching || loading || availableYears.length === 0 ? "not-allowed" : "pointer",
                  opacity: fetching || loading || availableYears.length === 0 ? 0.6 : 1,
                }}
              >
                {availableYears.length === 0 ? (
                  <option value="">Loading years...</option>
                ) : (
                  availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>
        </section>

        {/* Fleet Members */}
        <section
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 20,
            marginBottom: 16,
            boxShadow:
              "0 1px 2px rgba(15,23,42,0.05), 0 0 0 1px rgba(15,23,42,0.04)",
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <h3
              style={{
                fontSize: 15,
                fontWeight: 600,
                margin: 0,
                marginBottom: 4,
              }}
            >
              Fleet Members
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: "#6b7280",
              }}
            >
              Select routes (route IDs are ship IDs) to create a compliance pool. CB is calculated from route data.
            </p>
          </div>

          {fetching ? (
            <div
              style={{
                padding: "40px 20px",
                textAlign: "center",
                color: "#6b7280",
                fontSize: 14,
              }}
            >
              Loading routes...
            </div>
          ) : routes.length === 0 ? (
            <div
              style={{
                padding: "40px 20px",
                textAlign: "center",
                color: "#6b7280",
                fontSize: 14,
              }}
            >
              {year ? `No routes found for year ${year}` : "Please select a year"}
            </div>
          ) : (
            <div
              style={{
                borderRadius: 10,
                border: "1px solid #e5e7eb",
                overflow: "hidden",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "separate",
                  borderSpacing: 0,
                  fontSize: 13,
                }}
              >
                <thead
                  style={{
                    backgroundColor: "#f9fafb",
                    textAlign: "left",
                  }}
                >
                  <tr>
                    <th
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        width: 40,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={
                          ships.length > 0 &&
                          selectedIds.size === ships.length
                        }
                        onChange={() => {
                          if (selectedIds.size === ships.length) {
                            setSelectedIds(new Set());
                          } else {
                            setSelectedIds(new Set(ships.map((s) => s.shipId)));
                          }
                        }}
                        disabled={loading}
                      />
                    </th>
                    <th
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                      }}
                    >
                      Route ID (Ship ID)
                    </th>
                    <th
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                      }}
                    >
                      Vessel Type
                    </th>
                    <th
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                      }}
                    >
                      CB Before Pool
                    </th>
                    <th
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                      }}
                    >
                      CB After Pool
                    </th>
                    <th
                      style={{
                        padding: "10px 12px",
                        borderBottom: "1px solid #e5e7eb",
                        textAlign: "right",
                      }}
                    >
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {ships.map((ship, idx) => {
                    const route = routes.find(r => r.routeId === ship.shipId);
                    const isSelected = selectedIds.has(ship.shipId);
                    const cbAfter = ship.cbAfter ?? ship.adjustedCB;

                    return (
                      <tr
                        key={ship.shipId}
                        style={{
                          backgroundColor:
                            idx % 2 === 1 ? "#f9fafb" : "white",
                        }}
                      >
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(ship.shipId)) {
                                  next.delete(ship.shipId);
                                } else {
                                  next.add(ship.shipId);
                                }
                                return next;
                              });
                            }}
                            disabled={loading}
                          />
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            fontWeight: 500,
                            color: "#111827",
                          }}
                        >
                          {ship.shipId}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            color: "#6b7280",
                          }}
                        >
                          {route?.vesselType || "N/A"}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            textAlign: "right",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {formatCB(ship.adjustedCB)}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            textAlign: "right",
                            fontVariantNumeric: "tabular-nums",
                            color:
                              ship.cbAfter !== undefined
                                ? ship.cbAfter !== ship.adjustedCB
                                  ? "#16a34a"
                                  : "#6b7280"
                                : "#6b7280",
                            fontWeight:
                              ship.cbAfter !== undefined &&
                              ship.cbAfter !== ship.adjustedCB
                                ? 600
                                : 400,
                          }}
                        >
                          {formatCB(cbAfter)}
                        </td>
                        <td
                          style={{
                            padding: "10px 12px",
                            borderBottom: "1px solid #e5e7eb",
                            textAlign: "right",
                          }}
                        >
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              padding: "2px 10px",
                              borderRadius: 999,
                              fontSize: 11,
                              fontWeight: 600,
                              color: "white",
                              backgroundColor: badgeColor(ship.status),
                            }}
                          >
                            {ship.status === "Surplus" ? "📈" : "📉"}{" "}
                            {ship.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Create Pool */}
        <section
          style={{
            backgroundColor: "white",
            borderRadius: 12,
            padding: 20,
            marginBottom: 24,
            boxShadow:
              "0 1px 2px rgba(15,23,42,0.05), 0 0 0 1px rgba(15,23,42,0.04)",
          }}
        >
          <h3
            style={{
              fontSize: 15,
              fontWeight: 600,
              margin: 0,
              marginBottom: 12,
            }}
          >
            Create Pool
          </h3>
          <p
            style={{
              margin: 0,
              marginBottom: 16,
              fontSize: 13,
              color: "#6b7280",
            }}
          >
            Validate and create a compliance pool with selected ships.
          </p>

          <div
            style={{
              borderRadius: 8,
              border: "1px solid #e5e7eb",
              backgroundColor: "#f9fafb",
              padding: 16,
              marginBottom: 16,
              fontSize: 12,
              color: "#4b5563",
            }}
          >
            <div
              style={{
                fontWeight: 600,
                fontSize: 12,
                marginBottom: 8,
              }}
            >
              Pool Requirements:
            </div>
            <ul style={{ paddingLeft: 18, margin: 0, lineHeight: 1.6 }}>
              <li>
                Pool sum (total adjusted CB) must be{" "}
                <span style={{ fontFamily: "monospace" }}>≥ 0</span>
              </li>
              <li>Deficit ships cannot exit worse than they entered</li>
              <li>Surplus ships cannot go negative after redistribution</li>
              <li>At least 2 routes must be selected</li>
            </ul>

            <div
              style={{
                marginTop: 16,
                padding: 12,
                borderRadius: 6,
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div>
                <span style={{ fontWeight: 500 }}>Selected routes:</span>{" "}
                {selectedShips.length}
                {!meetsMinShips && (
                  <span style={{ color: "#dc2626", marginLeft: 8 }}>
                    (minimum 2 required)
                  </span>
                )}
              </div>
              <div
                style={{
                  fontVariantNumeric: "tabular-nums",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span style={{ fontWeight: 500 }}>Pool sum (CB):</span>
                <span
                  style={{
                    fontWeight: 600,
                    fontSize: 14,
                    color: meetsPoolSum ? "#16a34a" : "#dc2626",
                    padding: "4px 12px",
                    borderRadius: 6,
                    backgroundColor: meetsPoolSum
                      ? "#dcfce7"
                      : "#fee2e2",
                  }}
                >
                  {formatCB(poolSum)}
                </span>
                {!meetsPoolSum && (
                  <span style={{ color: "#dc2626", fontSize: 11 }}>
                    (must be ≥ 0)
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreatePool}
            disabled={!canCreatePool}
            style={{
              width: "100%",
              borderRadius: 999,
              border: "none",
              padding: "10px 16px",
              fontSize: 14,
              fontWeight: 600,
              color: canCreatePool ? "white" : "#9ca3af",
              backgroundColor: canCreatePool ? "#2563eb" : "#e5e7eb",
              cursor: canCreatePool ? "pointer" : "not-allowed",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <span>Processing...</span>
            ) : (
              <>
                <span>📦</span>
                <span>
                  Create Pool ({selectedShips.length}{" "}
                  {selectedShips.length === 1 ? "route" : "routes"})
                </span>
              </>
            )}
          </button>
        </section>
      </main>
    </div>
  );
};

export default PoolingPage;
