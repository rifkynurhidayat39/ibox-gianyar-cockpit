/**
 * Lapisan komunikasi API ke Google Apps Script Web App (Read-Only).
 * Menggunakan Content-Type: text/plain agar kompatibel CORS di GitHub Pages
 * tanpa memicu preflight OPTIONS pada Apps Script.
 * Tidak pernah mengirim token via query string URL.
 */
window.Api = (() => {
  function getApiUrl() {
    try {
      const saved = localStorage.getItem(window.APP_CONFIG.STORAGE_KEYS.API_URL);
      if (saved && saved.trim()) return saved.trim();
    } catch (_) {}
    return window.APP_CONFIG.DEFAULT_API_URL || "";
  }

  function setApiUrl(url) {
    const clean = String(url || "").trim();
    if (clean && !/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/i.test(clean)) {
      throw new Error(
        "Format URL harus berupa Web App Google Apps Script valid (https://script.google.com/macros/s/.../exec)."
      );
    }
    localStorage.setItem(window.APP_CONFIG.STORAGE_KEYS.API_URL, clean);
    return clean;
  }

  async function request(action, payload = {}, options = {}) {
    const url = getApiUrl();
    if (!url) {
      const err = new Error(
        "Endpoint API belum dikonfigurasi. Klik 'Konfigurasi Endpoint API' dan masukkan URL Web App Google Apps Script."
      );
      err.code = "NO_API_URL";
      throw err;
    }

    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      window.APP_CONFIG.REQUEST_TIMEOUT_MS
    );

    try {
      const body = {
        action,
        token: options.skipAuth ? undefined : window.AppState.token || undefined,
        payload,
      };

      const res = await fetch(url, {
        method: "POST",
        redirect: "follow",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`Server merespons HTTP ${res.status}.`);
      }

      const data = await res.json();
      if (!data || typeof data !== "object") {
        throw new Error("Format respons API tidak valid.");
      }

      if (!data.ok) {
        const err = new Error(data.error || "Permintaan API gagal.");
        err.code = data.code || "API_ERROR";
        err.status = data.status || 400;
        if (err.status === 401 && !options.skipAuth && window.Auth) {
          window.Auth.forceLogout("Sesi Anda telah berakhir. Silakan login kembali.");
        }
        throw err;
      }

      return data.data;
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error("Koneksi ke API melebihi batas waktu. Periksa koneksi internet lalu coba lagi.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    getApiUrl,
    setApiUrl,
    login: (username, password) =>
      request("auth.login", { username, password }, { skipAuth: true }),
    logout: () => request("auth.logout", {}),
    me: () => request("auth.me", {}),
    getDashboard: (filters, forceRefresh = false) =>
      request("dashboard.get", { filters, forceRefresh }),
    adminListUsers: () => request("admin.listUsers", {}),
    adminSaveUser: (userPayload) => request("admin.saveUser", userPayload),
    adminDeleteUser: (username) => request("admin.deleteUser", { username }),
    adminGetTargets: () => request("admin.getTargets", {}),
    adminSaveTargets: (targets) => request("admin.saveTargets", targets),
    adminGetDataQuality: () => request("admin.getDataQuality", {}),
    adminExportCsv: (filters) => request("admin.exportCsv", { filters }),
  };
})();
