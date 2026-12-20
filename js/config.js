/**
 * Konfigurasi non-rahasia frontend iBox Gianyar Cockpit.
 * PENTING:
 * - JANGAN menyimpan password, token, secret key, atau Spreadsheet ID di file ini.
 * - URL Google Apps Script Web App (/exec) dapat diisi setelah deploy,
 *   atau diatur langsung melalui tombol "Konfigurasi Endpoint API" di halaman login.
 */
window.APP_CONFIG = Object.freeze({
  STORE_NAME: "iBox Gianyar",
  STORE_CODE: "X162",
  TIMEZONE: "Asia/Makassar",
  DEFAULT_API_URL: "https://script.google.com/macros/s/AKfycbwhxntk4ZYOmUd2elcAyPH--3KG1JuhRPkCVQheD7JuUIdhJQ5lmCvm8DWsfHs4t9bf/exec",
  AUTO_REFRESH_MS: 60000, // 60 detik (live polling)
  REQUEST_TIMEOUT_MS: 25000,
  STORAGE_KEYS: Object.freeze({
    API_URL: "ibox_gyr_api_url",
    SESSION: "ibox_gyr_session",
  }),
  MONTH_NAMES: Object.freeze([
    "",
    "Januari",
    "Februari",
    "Maret",
    "April",
    "Mei",
    "Juni",
    "Juli",
    "Agustus",
    "September",
    "Oktober",
    "November",
    "Desember",
  ]),
});
