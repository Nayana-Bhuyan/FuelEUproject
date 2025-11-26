import React, { useState, useEffect } from "react";
import { getCompliance, bankSurplus, applyBanked, getRoutes } from "../services/api";
import type { ComplianceData, Route } from "../services/api";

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
  // Validate route data
  if (!route || typeof route.fuelConsumption !== 'number' || typeof route.ghgIntensity !== 'number') {
    console.error('Invalid route data for CB calculation:', route);
    return 0;
  }
  
  // Energy = fuelConsumption_t × 41,000 MJ/t
  const Energy = route.fuelConsumption * ENERGY_CONVERSION_FACTOR; // MJ
  
  // CB = (TargetIntensity − ActualIntensity) × Energy
  const CB = (TARGET_INTENSITY - route.ghgIntensity) * Energy;
  
  // Return 0 if result is NaN or invalid
  return isNaN(CB) || !isFinite(CB) ? 0 : CB;
};

const formatAmount = (value: number) =>
  `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(2)}`;

export const BankingDashboard: React.FC = () => {
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [selectedShipId, setSelectedShipId] = useState<string>("");
  const [routes, setRoutes] = useState<Route[]>([]);
  const [complianceData, setComplianceData] = useState<ComplianceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [routesLoading, setRoutesLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [bankingLoading, setBankingLoading] = useState<boolean>(false);
  const [applyLoading, setApplyLoading] = useState<boolean>(false);

  // Fetch all routes to get available years
  useEffect(() => {
    const fetchAllRoutes = async () => {
      try {
        const allRoutes = await getRoutes();
        // Extract unique years from routes
        const years = Array.from(new Set(allRoutes.map(r => r.year))).sort((a, b) => b - a);
        setAvailableYears(years);
        
        // Set initial year to first available year
        if (years.length > 0 && selectedYear === null) {
          setSelectedYear(years[0]);
        }
      } catch (err) {
        console.error("Error fetching routes for years:", err);
      }
    };

    fetchAllRoutes();
  }, []);

  // Fetch routes when year changes (route IDs are ship IDs)
  useEffect(() => {
    if (selectedYear === null) return;

    const fetchRoutes = async () => {
      setRoutesLoading(true);
      setError(null);
      try {
        const fetchedRoutes = await getRoutes({ year: selectedYear.toString() });
        setRoutes(fetchedRoutes);
        
        // If no ship is selected or selected ship is not in the new list, select the first one
        if (fetchedRoutes.length > 0) {
          if (!selectedShipId || !fetchedRoutes.find(r => r.routeId === selectedShipId)) {
            setSelectedShipId(fetchedRoutes[0].routeId);
          }
        } else {
          setSelectedShipId("");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to fetch routes");
        console.error("Error fetching routes:", err);
        setRoutes([]);
        setSelectedShipId("");
      } finally {
        setRoutesLoading(false);
      }
    };

    fetchRoutes();
  }, [selectedYear]);

  // Calculate compliance data from route when shipId or year changes
  useEffect(() => {
    if (!selectedShipId || selectedYear === null) {
      setComplianceData(null);
      setLoading(false);
      return;
    }

    const calculateCompliance = async () => {
      setLoading(true);
      setError(null);
      try {
        // Find the route for the selected ship ID
        const route = routes.find(r => r.routeId === selectedShipId);
        
        if (!route) {
          setComplianceData(null);
          setLoading(false);
          return;
        }

        // Calculate CB from route data (this is the base CB before any banking)
        const calculatedCB = calculateCB(route);
        
        // Debug logging
        console.log('Route data:', {
          routeId: route.routeId,
          fuelConsumption: route.fuelConsumption,
          ghgIntensity: route.ghgIntensity,
          calculatedCB: calculatedCB
        });
        
        // Try to get banking data from backend (banked/applied amounts)
        let banked = 0;
        let applied = 0;
        let cbAfter = calculatedCB;
        
        try {
          const backendData = await getCompliance(selectedShipId, selectedYear);
          // Use banking data from backend
          banked = backendData.banked || 0;
          applied = backendData.applied || 0;
          // Use backend's cb_after if available, otherwise calculate it
          // cb_after = cb_before - banked + applied
          cbAfter = backendData.cb_after !== undefined 
            ? backendData.cb_after 
            : calculatedCB - banked + applied;
        } catch (backendErr) {
          // If backend doesn't have data, use calculated CB with no banking
          banked = 0;
          applied = 0;
          cbAfter = calculatedCB;
        }
        
        // Always use calculated CB from route as cb_before
        const complianceData: ComplianceData = {
          year: selectedYear,
          cb_before: calculatedCB,
          cb_after: cbAfter,
          banked: banked,
          applied: applied,
        };
        setComplianceData(complianceData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to calculate compliance data");
        console.error("Error calculating compliance data:", err);
        setComplianceData(null);
      } finally {
        setLoading(false);
      }
    };

    calculateCompliance();
  }, [selectedShipId, selectedYear, routes]);

  const handleBankSurplus = async () => {
    if (!complianceData || complianceData.cb_before <= 0 || !selectedShipId || selectedYear === null) return;
    
    setBankingLoading(true);
    setError(null);
    try {
      const updated = await bankSurplus(selectedShipId, selectedYear);
      setComplianceData(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to bank surplus");
      console.error("Error banking surplus:", err);
    } finally {
      setBankingLoading(false);
    }
  };

  const handleApplyBanked = async () => {
    if (!complianceData || complianceData.banked <= 0 || complianceData.cb_before >= 0 || !selectedShipId || selectedYear === null) return;
    
    setApplyLoading(true);
    setError(null);
    try {
      const updated = await applyBanked(selectedShipId, selectedYear);
      setComplianceData(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to apply banked credits");
      console.error("Error applying banked credits:", err);
    } finally {
      setApplyLoading(false);
    }
  };

  // Derive status from compliance data
  const status = complianceData 
    ? (complianceData.cb_after >= 0 ? "Surplus" : "Deficit")
    : "Surplus";
  
  const beforeStatus = complianceData
    ? (complianceData.cb_before >= 0 ? "Surplus" : "Deficit")
    : "Surplus";

  // Determine if buttons should be enabled
  const canBank = complianceData && complianceData.cb_before > 0 && !bankingLoading;
  const canApply = complianceData && complianceData.banked > 0 && complianceData.cb_before < 0 && !applyLoading;

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "#f5f7fb",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        color: "#0f172a",
      }}
    >

      {/* Main Content */}
      <main style={{ padding: "20px 32px 32px" }}>
        {/* Compliance Banking header */}
        <section
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 16,
            padding: 24,
            boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
            marginBottom: 20,
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <h2
              style={{
                fontSize: 20,
                fontWeight: 600,
                margin: 0,
                marginBottom: 4,
              }}
            >
              Compliance Banking (Article 20)
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: "#6b7280",
                maxWidth: 540,
              }}
            >
              Manage surplus and deficit compliance balances across reporting
              periods.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, color: "#4b5563" }}>Select Year:</span>
            <div
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              <select
                value={selectedYear ?? ""}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                disabled={loading || routesLoading || availableYears.length === 0}
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  MozAppearance: "none",
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  padding: "8px 32px 8px 12px",
                  fontSize: 14,
                  fontWeight: 500,
                  backgroundColor: loading || routesLoading || availableYears.length === 0 ? "#f3f4f6" : "#ffffff",
                  color: "#111827",
                  cursor: loading || routesLoading || availableYears.length === 0 ? "not-allowed" : "pointer",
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
              <span
                style={{
                  position: "absolute",
                  right: 10,
                  pointerEvents: "none",
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                ▾
              </span>
            </div>
            <span style={{ fontSize: 13, color: "#4b5563" }}>Select Route (Ship ID):</span>
            <div
              style={{
                position: "relative",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              <select
                value={selectedShipId}
                onChange={(e) => setSelectedShipId(e.target.value)}
                disabled={loading || routesLoading || routes.length === 0}
                style={{
                  appearance: "none",
                  WebkitAppearance: "none",
                  MozAppearance: "none",
                  borderRadius: 999,
                  border: "1px solid #e5e7eb",
                  padding: "8px 32px 8px 12px",
                  fontSize: 14,
                  fontWeight: 500,
                  backgroundColor: loading || routesLoading || routes.length === 0 ? "#f3f4f6" : "#ffffff",
                  color: "#111827",
                  cursor: loading || routesLoading || routes.length === 0 ? "not-allowed" : "pointer",
                  minWidth: 120,
                }}
              >
                {routes.length === 0 ? (
                  <option value="">No routes available</option>
                ) : (
                  routes.map((route) => (
                    <option key={route.routeId} value={route.routeId}>
                      {route.routeId}
                    </option>
                  ))
                )}
              </select>
              <span
                style={{
                  position: "absolute",
                  right: 10,
                  pointerEvents: "none",
                  fontSize: 12,
                  color: "#9ca3af",
                }}
              >
                ▾
              </span>
            </div>
            {(loading || routesLoading) && (
              <span style={{ fontSize: 13, color: "#6b7280" }}>Loading...</span>
            )}
            {error && (
              <span style={{ fontSize: 13, color: "#ef4444" }}>{error}</span>
            )}
          </div>
        </section>

        {/* CB Cards */}
        {loading ? (
          <section
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 16,
              padding: 40,
              boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
              textAlign: "center",
              marginBottom: 24,
            }}
          >
            <div style={{ fontSize: 14, color: "#6b7280" }}>Loading compliance data...</div>
          </section>
        ) : complianceData ? (
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 16,
              marginBottom: 24,
            }}
          >
            {/* CB Before Actions */}
            <article
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 16,
                padding: 20,
                boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 16,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: "#6b7280",
                      marginBottom: 4,
                    }}
                  >
                    CB Before Actions
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700 }}>
                    {formatAmount(complianceData.cb_before)}
                  </div>
                </div>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    backgroundColor: complianceData.cb_before >= 0 ? "#ecfdf5" : "#fee2e2",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: complianceData.cb_before >= 0 ? "#16a34a" : "#ef4444",
                    fontSize: 14,
                  }}
                >
                  {complianceData.cb_before >= 0 ? "↑" : "↓"}
                </div>
              </div>
              <span
                style={{
                  alignSelf: "flex-start",
                  padding: "4px 10px",
                  borderRadius: 999,
                  backgroundColor: complianceData.cb_before >= 0 ? "#e0ecff" : "#fee2e2",
                  color: complianceData.cb_before >= 0 ? "#1d4ed8" : "#dc2626",
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                }}
              >
                {beforeStatus}
              </span>
            </article>

            {/* Applied CB */}
            <article
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 16,
                padding: 20,
                boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 16,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: "#6b7280",
                      marginBottom: 4,
                    }}
                  >
                    Applied CB
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700 }}>
                    {formatAmount(complianceData.applied)}
                  </div>
                  <div
                    style={{
                      marginTop: 4,
                      fontSize: 11,
                      color: "#9ca3af",
                    }}
                  >
                    Banked balance applied
                  </div>
                </div>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    backgroundColor: "#eff6ff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#1d4ed8",
                    fontSize: 16,
                  }}
                >
                  ⇄
                </div>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: "#6b7280",
                  marginTop: 8,
                }}
              >
                Banked: {formatAmount(complianceData.banked)}
              </div>
            </article>

            {/* CB After Actions */}
            <article
              style={{
                backgroundColor: "#ffffff",
                borderRadius: 16,
                padding: 20,
                boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 16,
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: 13,
                      fontWeight: 500,
                      color: "#6b7280",
                      marginBottom: 4,
                    }}
                  >
                    CB After Actions
                  </div>
                  <div style={{ fontSize: 28, fontWeight: 700 }}>
                    {formatAmount(complianceData.cb_after)}
                  </div>
                </div>
                <button
                  aria-label="Copy results"
                  onClick={() => {
                    navigator.clipboard.writeText(complianceData.cb_after.toString());
                  }}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 999,
                    border: "1px solid #e5e7eb",
                    backgroundColor: "#f9fafb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    color: "#6b7280",
                    cursor: "pointer",
                  }}
                >
                  ⧉
                </button>
              </div>
              <span
                style={{
                  alignSelf: "flex-start",
                  padding: "4px 10px",
                  borderRadius: 999,
                  backgroundColor: complianceData.cb_after >= 0 ? "#e0ecff" : "#fee2e2",
                  color: complianceData.cb_after >= 0 ? "#1d4ed8" : "#dc2626",
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                }}
              >
                {status}
              </span>
            </article>
          </section>
        ) : (
          <section
            style={{
              backgroundColor: "#ffffff",
              borderRadius: 16,
              padding: 40,
              boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
              textAlign: "center",
              marginBottom: 24,
            }}
          >
            <div style={{ fontSize: 14, color: "#ef4444" }}>
              {error || "No compliance data available"}
            </div>
          </section>
        )}

        {/* Banking Actions */}
        <section
          style={{
            backgroundColor: "#ffffff",
            borderRadius: 16,
            padding: 24,
            boxShadow: "0 1px 2px rgba(15,23,42,0.06)",
          }}
        >
          <div style={{ marginBottom: 20 }}>
            <h3
              style={{
                fontSize: 18,
                fontWeight: 600,
                margin: 0,
                marginBottom: 4,
              }}
            >
              Banking Actions
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: 13,
                color: "#6b7280",
              }}
            >
              Bank surplus compliance or apply previously banked balance.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(0, 1.3fr) minmax(0, 1fr)",
              gap: 16,
              alignItems: "stretch",
            }}
          >
            {/* Bank Surplus button */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <button
                onClick={handleBankSurplus}
                disabled={!canBank}
                style={{
                  border: "none",
                  borderRadius: 999,
                  padding: "12px 20px",
                  fontSize: 15,
                  fontWeight: 600,
                  backgroundColor: canBank ? "#0b63d1" : "#dbeafe",
                  color: canBank ? "#ffffff" : "#9ca3af",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  cursor: canBank ? "pointer" : "not-allowed",
                  boxShadow: canBank ? "0 6px 16px rgba(37,99,235,0.35)" : "none",
                  opacity: bankingLoading ? 0.7 : 1,
                }}
              >
                {bankingLoading ? (
                  "Processing..."
                ) : (
                  <>
                    <span
                      style={{
                        display: "inline-flex",
                        width: 16,
                        height: 16,
                        borderRadius: 999,
                        border: `1px solid ${canBank ? "rgba(255,255,255,0.6)" : "rgba(148,163,184,0.8)"}`,
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                      }}
                    >
                      ⇧
                    </span>
                    Bank Surplus
                  </>
                )}
              </button>
              <span
                style={{
                  fontSize: 12,
                  color: canBank ? "#6b7280" : "#9ca3af",
                }}
              >
                {canBank
                  ? "Bank your surplus compliance balance for future use."
                  : complianceData && complianceData.cb_before <= 0
                  ? "No surplus available to bank."
                  : "Bank your surplus compliance balance for future use."}
              </span>
            </div>

            {/* Apply Banked CB button */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <button
                onClick={handleApplyBanked}
                disabled={!canApply}
                style={{
                  border: "none",
                  borderRadius: 999,
                  padding: "12px 20px",
                  fontSize: 15,
                  fontWeight: 600,
                  backgroundColor: canApply ? "#0b63d1" : "#dbeafe",
                  color: canApply ? "#ffffff" : "#9ca3af",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  cursor: canApply ? "pointer" : "not-allowed",
                  boxShadow: canApply ? "0 6px 16px rgba(37,99,235,0.35)" : "none",
                  opacity: applyLoading ? 0.7 : 1,
                }}
              >
                {applyLoading ? (
                  "Processing..."
                ) : (
                  <>
                    <span
                      style={{
                        display: "inline-flex",
                        width: 16,
                        height: 16,
                        borderRadius: 999,
                        border: `1px solid ${canApply ? "rgba(255,255,255,0.6)" : "rgba(148,163,184,0.8)"}`,
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                      }}
                    >
                      ⇄
                    </span>
                    Apply Banked CB
                  </>
                )}
              </button>
              <span
                style={{
                  fontSize: 12,
                  color: canApply ? "#6b7280" : "#9ca3af",
                }}
              >
                {canApply
                  ? "Apply banked credits to offset current deficit."
                  : complianceData && complianceData.banked <= 0
                  ? "No banked credits available."
                  : complianceData && complianceData.cb_before >= 0
                  ? "Only available when there is a deficit."
                  : "Only available with deficit or existing banked CB."}
              </span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default BankingDashboard;