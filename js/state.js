/**
 * Manajemen state global frontend (filter saling terhubung).
 */
window.AppState = {
  user: null, // { username, displayName, role: 'ADMIN'|'ERO', eroName }
  token: null,
  activeView: "pencapaian",
  adminTab: "users",
  filterBarOpen: false,
  sort: {
    acc: "value",
    bolttech: "value",
    operator: "qty",
    overviewEro: "value",
  },
  filters: {
    year: "ALL",
    month: "ALL",
    dateStart: "",
    dateEnd: "",
    ero: "ALL",
    category: "ALL",
    excludeAnomalies: true,
  },
  dashboard: null,
  meta: null,
  lastUpdated: null,
  loading: false,
  refreshTimerId: null,
  adminUsers: [],
  adminTargets: { storeMonthlySales: null, storeMonthlyQty: null, eroTargets: {} },
  adminDataQuality: null,
};
