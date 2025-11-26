import React, { useState, useMemo, useEffect } from 'react';
import { getRoutes, setBaselineRoute } from '../services/api';
import type { Route } from '../services/api';

const RouteManagementDashboard: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVesselType, setSelectedVesselType] = useState('All Vessels');
  const [selectedFuelType, setSelectedFuelType] = useState('All Fuels');
  const [selectedYear, setSelectedYear] = useState('All Years');
  const [baselineRoutes, setBaselineRoutes] = useState<Set<string>>(new Set());
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [settingBaseline, setSettingBaseline] = useState<string | null>(null);

  // Fallback static data if backend is not available
  const staticRoutes: Route[] = [
    {
      routeId: 'RT-001',
      vesselType: 'Container',
      fuelType: 'HFO',
      year: 2024,
      ghgIntensity: 91.20,
      fuelConsumption: 1500,
      distance: 8500,
      totalEmissions: 4725,
      isBaseline: true,
    },
    {
      routeId: 'RT-002',
      vesselType: 'Bulk Carrier',
      fuelType: 'VLSFO',
      year: 2024,
      ghgIntensity: 88.50,
      fuelConsumption: 1200,
      distance: 7200,
      totalEmissions: 3780,
      isBaseline: false,
    },
    {
      routeId: 'RT-003',
      vesselType: 'Tanker',
      fuelType: 'LNG',
      year: 2024,
      ghgIntensity: 75.30,
      fuelConsumption: 980,
      distance: 6800,
      totalEmissions: 2940,
      isBaseline: false,
    },
  ];

  // Fetch routes from backend on mount
  useEffect(() => {
    const fetchRoutes = async () => {
      setLoading(true);
      setError(null);
      try {
        console.log('Fetching routes from backend...');
        // Fetch all routes (no filters - filtering is done client-side)
        const fetchedRoutes = await getRoutes();
        console.log('Routes fetched successfully:', fetchedRoutes);
        setRoutes(fetchedRoutes);
        
        // Find baseline route
        const baselineRoute = fetchedRoutes.find(r => r.isBaseline);
        if (baselineRoute) {
          setBaselineRoutes(new Set([baselineRoute.routeId]));
        }
      } catch (err) {
        console.error("Error fetching routes from backend:", err);
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        console.error("Error details:", errorMessage);
        setError(`Failed to load routes: ${errorMessage}. Using static data.`);
        setRoutes(staticRoutes);
        setBaselineRoutes(new Set(['RT-001']));
      } finally {
        setLoading(false);
      }
    };

    fetchRoutes();
  }, []); // Only fetch once on mount

  const vesselTypes = ['All Vessels', 'Container', 'Bulk Carrier', 'BulkCarrier', 'Tanker', 'RoRo'];
  const fuelTypes = ['All Fuels', 'HFO', 'VLSFO', 'LNG', 'MGO'];
  const years = ['All Years', '2024', '2025', '2023', '2022'];

  const filteredRoutes = useMemo(() => {
    return routes.filter((route) => {
      const matchesSearch =
        searchQuery === '' ||
        route.routeId.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesVesselType =
        selectedVesselType === 'All Vessels' ||
        route.vesselType === selectedVesselType ||
        (selectedVesselType === 'Bulk Carrier' && route.vesselType === 'BulkCarrier') ||
        (selectedVesselType === 'BulkCarrier' && route.vesselType === 'Bulk Carrier');
      const matchesFuelType =
        selectedFuelType === 'All Fuels' || route.fuelType === selectedFuelType;
      const matchesYear =
        selectedYear === 'All Years' ||
        route.year.toString() === selectedYear;

      return (
        matchesSearch &&
        matchesVesselType &&
        matchesFuelType &&
        matchesYear
      );
    });
  }, [routes, searchQuery, selectedVesselType, selectedFuelType, selectedYear]);

  const handleSetBaseline = async (routeId: string) => {
    setSettingBaseline(routeId);
    setError(null);
    
    try {
      const updatedRoute = await setBaselineRoute(routeId);
      setBaselineRoutes(new Set([routeId]));
      
      // Update the route in the routes array
      setRoutes(prevRoutes =>
        prevRoutes.map(route =>
          route.routeId === routeId
            ? { ...route, isBaseline: true }
            : { ...route, isBaseline: false }
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to set baseline route");
      console.error("Error setting baseline route:", err);
    } finally {
      setSettingBaseline(null);
    }
  };

  const handleReset = () => {
    setSearchQuery('');
    setSelectedVesselType('All Vessels');
    setSelectedFuelType('All Fuels');
    setSelectedYear('All Years');
  };

  const formatNumber = (num: number): string => {
    return num.toLocaleString('en-US');
  };

  return (
    <div className="min-h-screen bg-gray-50">

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <div className="bg-white rounded-lg shadow-sm border p-6">
          {/* Section Header */}
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Route Management
            </h2>
            <p className="text-gray-600">
              View and manage vessel routes with emissions data.
            </p>
            {loading && (
              <div className="mt-2 text-sm text-gray-500">
                Loading routes...
              </div>
            )}
            {error && (
              <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
                {error}
              </div>
            )}
            {!loading && !error && (
              <div className="mt-2 text-sm text-gray-500">
                Loaded {routes.length} route(s)
              </div>
            )}
          </div>

          {/* Search and Filters */}
          <div className="mb-6 space-y-4">
            <div className="flex flex-wrap gap-4 items-end">
              {/* Search */}
              <div className="flex-1 min-w-[250px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Search Route
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg
                      className="h-5 w-5 text-gray-400"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by route ID..."
                    className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Vessel Type Filter */}
              <div className="min-w-[150px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Vessel Type
                </label>
                <select
                  value={selectedVesselType}
                  onChange={(e) => setSelectedVesselType(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  {vesselTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Fuel Type Filter */}
              <div className="min-w-[150px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fuel Type
                </label>
                <select
                  value={selectedFuelType}
                  onChange={(e) => setSelectedFuelType(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  {fuelTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Year Filter */}
              <div className="min-w-[150px]">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Year
                </label>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="block w-full px-3 py-2 border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              {/* Reset Button */}
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Route ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vessel Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fuel Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Year
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    GHG Intensity (gCO2e/MJ)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fuel Consumption (t)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Distance (km)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Emissions (t)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredRoutes.map((route) => {
                  const isBaseline = route.isBaseline || baselineRoutes.has(route.routeId);
                  return (
                    <tr key={route.routeId} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-900">
                            {route.routeId}
                          </span>
                          {isBaseline && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                              ★ Baseline
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {route.vesselType}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          {route.fuelType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {route.year}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {route.ghgIntensity.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatNumber(route.fuelConsumption)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatNumber(route.distance)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatNumber(route.totalEmissions)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        {isBaseline ? (
                          <button
                            disabled
                            className="px-3 py-1.5 rounded text-xs font-medium bg-blue-100 text-blue-700 cursor-not-allowed"
                          >
                            Current Baseline
                          </button>
                        ) : (
                          <button
                            onClick={() => handleSetBaseline(route.routeId)}
                            disabled={settingBaseline === route.routeId}
                            className="px-3 py-1.5 rounded text-xs font-medium bg-teal-100 text-teal-700 hover:bg-teal-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {settingBaseline === route.routeId ? "Setting..." : "Set Baseline"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!loading && filteredRoutes.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No routes found matching your filters.
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default RouteManagementDashboard;