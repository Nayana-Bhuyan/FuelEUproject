const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface ComplianceData {
  year: number;
  cb_before: number;
  cb_after: number;
  banked: number;
  applied: number;
}

export interface ComplianceResponse {
  success: boolean;
  data: ComplianceData | null;
  error: string | null;
}

// Ship-related types and functions
export interface Ship {
  shipId: string;
  year: number;
  adjustedCB: number;
}

export interface ShipsResponse {
  success: boolean;
  data: Ship[] | null;
  error: string | null;
}

/**
 * Get all ships for a specific year
 */
export async function getShips(year: number): Promise<Ship[]> {
  const response = await fetch(`${API_BASE_URL}/ships?year=${year}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch ships: ${response.statusText}`);
  }
  
  const result: ShipsResponse = await response.json();
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to fetch ships');
  }
  
  return result.data;
}

/**
 * Fetch compliance data for a specific ship and year
 */
export async function getCompliance(shipId: string, year: number): Promise<ComplianceData> {
  const response = await fetch(`${API_BASE_URL}/compliance/cb?shipId=${shipId}&year=${year}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch compliance data: ${response.statusText}`);
  }
  
  const result: ComplianceResponse = await response.json();
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to fetch compliance data');
  }
  
  return result.data;
}

/**
 * Bank surplus compliance balance
 */
export async function bankSurplus(shipId: string, year: number): Promise<ComplianceData> {
  const response = await fetch(`${API_BASE_URL}/banking/bank`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ shipId, year }),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to bank surplus: ${response.statusText}`);
  }
  
  const result: ComplianceResponse = await response.json();
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to bank surplus');
  }
  
  return result.data;
}

/**
 * Apply banked credits to offset deficit
 */
export async function applyBanked(shipId: string, year: number): Promise<ComplianceData> {
  const response = await fetch(`${API_BASE_URL}/banking/apply`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ shipId, year }),
  });
  
  if (!response.ok) {
    throw new Error(`Failed to apply banked credits: ${response.statusText}`);
  }
  
  const result: ComplianceResponse = await response.json();
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to apply banked credits');
  }
  
  return result.data;
}

// Route-related types and functions
export interface Route {
  routeId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number;
  fuelConsumption: number;
  distance: number;
  totalEmissions: number;
  isBaseline?: boolean;
}

export interface RoutesResponse {
  success: boolean;
  data: Route[] | null;
  error: string | null;
}

/**
 * Get all routes with optional filters
 */
export async function getRoutes(filters?: {
  vesselType?: string;
  fuelType?: string;
  year?: string;
}): Promise<Route[]> {
  const params = new URLSearchParams();
  if (filters?.vesselType) params.append('vesselType', filters.vesselType);
  if (filters?.fuelType) params.append('fuelType', filters.fuelType);
  if (filters?.year) params.append('year', filters.year);
  
  const queryString = params.toString();
  const url = `${API_BASE_URL}/routes${queryString ? `?${queryString}` : ''}`;
  
  console.log('API: Fetching routes from:', url);
  
  const response = await fetch(url);
  
  console.log('API: Response status:', response.status, response.statusText);
  
  if (!response.ok) {
    const errorText = await response.text();
    console.error('API: Error response:', errorText);
    throw new Error(`Failed to fetch routes: ${response.statusText}`);
  }
  
  const result: RoutesResponse = await response.json();
  
  console.log('API: Response data:', result);
  
  if (!result.success || !result.data) {
    console.error('API: Invalid response structure:', result);
    throw new Error(result.error || 'Failed to fetch routes');
  }
  
  console.log('API: Returning routes:', result.data);
  return result.data;
}

/**
 * Set a route as baseline
 */
export async function setBaselineRoute(routeId: string): Promise<Route> {
  const response = await fetch(`${API_BASE_URL}/routes/${routeId}/baseline`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    throw new Error(`Failed to set baseline route: ${response.statusText}`);
  }
  
  const result = await response.json();
  
  if (!result.success || !result.data?.route) {
    throw new Error(result.error || 'Failed to set baseline route');
  }
  
  return result.data.route;
}

// Comparison-related types and functions
export interface ComparisonData {
  baseline: Route;
  comparisons: Array<{
    routeId: string;
    baselineIntensity: number;
    comparisonIntensity: number;
    percentDiff: number;
    compliant: boolean;
  }>;
}

export interface ComparisonResponse {
  success: boolean;
  baseline?: Route;
  comparisons?: Array<{
    routeId: string;
    baselineIntensity: number;
    comparisonIntensity: number;
    percentDiff: number;
    compliant: boolean;
  }>;
  error?: string;
  message?: string;
}

/**
 * Get comparison data for routes
 */
export async function getComparisonData(): Promise<ComparisonData> {
  const response = await fetch(`${API_BASE_URL}/routes/comparison`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch comparison data: ${response.statusText}`);
  }
  
  const result: ComparisonResponse = await response.json();
  
  if (!result.success || !result.baseline || !result.comparisons) {
    throw new Error(result.error || result.message || 'Failed to fetch comparison data');
  }
  
  return {
    baseline: result.baseline,
    comparisons: result.comparisons,
  };
}

// Pooling-related types and functions
export interface PoolRequest {
  year: number;
  members: string[]; // Array of ship IDs
}

export interface PoolResult {
  poolId: string;
  year: number;
  members: string[];
  poolSum: number;
  before: Array<{
    shipId: string;
    adjustedCB_before: number;
  }>;
  after: Array<{
    shipId: string;
    adjustedCB_after: number;
  }>;
  cb_after?: Array<{
    shipId: string;
    cb_after: number;
  }>;
}

export interface PoolResponse {
  success: boolean;
  data?: PoolResult;
  error?: string;
}

/**
 * Get adjusted CB for all ships in a year
 */
export async function getAdjustedCBs(year: number): Promise<Ship[]> {
  const response = await fetch(`${API_BASE_URL}/compliance/adjusted-cb?year=${year}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch adjusted CBs: ${response.statusText}`);
  }
  
  const result = await response.json();
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to fetch adjusted CBs');
  }
  
  // If single ship, return as array; if multiple, return as is
  return Array.isArray(result.data) ? result.data : [result.data];
}

/**
 * Create a compliance pool
 */
export async function createPool(request: PoolRequest): Promise<PoolResult> {
  const response = await fetch(`${API_BASE_URL}/pools`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `Failed to create pool: ${response.statusText}`);
  }
  
  const result: PoolResponse = await response.json();
  
  if (!result.success || !result.data) {
    throw new Error(result.error || 'Failed to create pool');
  }
  
  return result.data;
}

