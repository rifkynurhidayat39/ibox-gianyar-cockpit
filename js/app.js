/**
 * Controller utama UI iBox Gianyar Cockpit.
 * - Mode Gelap / Terang tersimpan di localStorage (ikut re-theme Chart.js)
 * - Layout modern desktop & mobile friendly (drawer + bottom nav)
 * - Data per tanggal dengan preset rentang cepat + filter lengkap
 * - 6 modul utama + Overview Admin + Pengaturan Admin + live auto-refresh
 */
window.App = (() => {
  const U = window.Utils;
  const S = window.AppState;
  const THEME_KEY = "ibox_gyr_theme";

  const ICONS = {
    revenue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
    qty: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>`,
    tx: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 17v-5"/><path d="M12 17V7"/><path d="M16 17v-3"/></svg>`,
    target: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>`,
    users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/></svg>`,
    calendar: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>`,
    phone: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/></svg>`,
    shield: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>`,
    signal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" x2="12.01" y1="20" y2="20"/></svg>`,
  };

  const VIEW_META = {
    overview: {
      title: "", // menggunakan sapaan waktu dinamis
      subtitle: "Ringkasan performa penjualan harian toko iBox Gianyar (X162).",
    },
    pencapaian: {
      title: "Pencapaian Saya",
      subtitle: "Total sales, quantity, transaksi, rincian produk & tren harian per tanggal.",
    },
    promo: {
      title: "Promo iBox",
      subtitle: "Analisis performa promotor financing, metode pembayaran & kunjungan aktual.",
    },
    acc: {
      title: "Ranking ACC",
      subtitle: "Peringkat penjualan aksesoris per ERO (Original, 3rd Party, Private Label, Lifestyle).",
    },
    bolttech: {
      title: "Ranking Bolttech",
      subtitle: "Peringkat proteksi perangkat 12 bulan & 24 bulan beserta attachment rate.",
    },
    operator: {
      title: "Ranking Operator",
      subtitle: "Peringkat aktivasi carrier Telkomsel, Indosat & XL per ERO.",
    },
    komunitas: {
      title: "Komunitas ERO",
      subtitle: "Informasi tim ERO iBox Gianyar, indikator CSI, G. Review & transaksi manual.",
    },
    "admin-settings": {
      title: "Pengaturan & Akun",
      subtitle: "Manajemen akun pengguna, target penjualan & audit kualitas data (Admin).",
    },
  };

  function el(id) {
    return document.getElementById(id);
  }

  function greetingByWITA() {
    try {
      const hour = Number(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: window.APP_CONFIG.TIMEZONE,
          hour: "2-digit",
          hour12: false,
        }).format(new Date())
      );
      if (hour < 11) return "Selamat pagi";
      if (hour < 15) return "Selamat siang";
      if (hour < 18) return "Selamat sore";
      return "Selamat malam";
    } catch (_) {
      return "Selamat datang";
    }
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") || "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (_) {}
    // Render ulang chart agar warna grid, tooltip & teks mengikuti tema baru
    if (S.dashboard && S.activeView !== "admin-settings") {
      renderActiveView();
    }
  }

  function showAlert(id, msg, type = "error") {
    const node = el(id);
    if (!node) return;
    if (!msg) {
      node.textContent = "";
      node.classList.add("hidden");
      return;
    }
    node.className = `alert alert-${type}`;
    node.textContent = msg;
    node.classList.remove("hidden");
  }

  function setLoading(isLoading) {
    S.loading = isLoading;
    const bar = el("loading-bar");
    const btn = el("refresh-btn");
    const dot = el("sync-dot");
    if (bar) bar.classList.toggle("hidden", !isLoading);
    if (btn) btn.disabled = isLoading;
    if (dot && isLoading) dot.className = "status-dot loading";
  }

  function setSyncStatus(state, text) {
    const dot = el("sync-dot");
    const label = el("last-updated-text");
    if (dot) dot.className = `status-dot ${state}`;
    if (label) label.textContent = text;
  }

  function showLoginView(message = "") {
    el("app-shell").classList.add("hidden");
    el("login-view").classList.remove("hidden");
    window.Charts.destroyAll();
    showAlert("login-error", message, "error");
    el("login-password").value = "";
  }

  function showAppShell() {
    el("login-view").classList.add("hidden");
    el("app-shell").classList.remove("hidden");

    const user = S.user;
    const isAdmin = window.Auth.isAdmin();

    document.querySelectorAll(".admin-only").forEach((node) => {
      node.classList.toggle("hidden", !isAdmin);
    });

    el("user-display-name").textContent = user.displayName || user.username;
    el("user-role-badge").textContent = isAdmin
      ? "Leader Store"
      : `ERO · ${user.eroName || user.username}`;
    el("user-avatar").textContent = U.initials(user.displayName || user.username);

    // Filter lanjutan tertutup secara default agar tampilan awal rapi seperti referensi
    S.filterBarOpen = false;
    el("filter-bar").classList.add("hidden");

    S.activeView = isAdmin ? "overview" : "pencapaian";
    updateNavActive();
    startAutoRefresh();
    fetchAndRender({ forceRefresh: false });
  }

  function updateNavActive() {
    document.querySelectorAll("#sidebar-nav .nav-item, #mobile-bottom-nav .mnav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === S.activeView);
    });

    const meta = VIEW_META[S.activeView] || VIEW_META.pencapaian;
    const userName = S.user ? (S.user.displayName || S.user.username).split(" ")[0] : "";
    const titleText =
      S.activeView === "overview"
        ? `${greetingByWITA()}, ${userName}`
        : meta.title;

    el("page-title").textContent = titleText;
    el("page-subtitle").textContent = meta.subtitle;
    el("topbar-crumb").textContent = `iBox Gianyar · X162 · ${S.activeView === "overview" ? "Dashboard" : meta.title}`;

    const hideControls = S.activeView === "admin-settings";
    el("hero-row").querySelector(".hero-actions").classList.toggle("hidden", hideControls);
    if (hideControls) {
      el("filter-bar").classList.add("hidden");
    } else {
      el("filter-bar").classList.toggle("hidden", !S.filterBarOpen);
    }
  }

  function closeMobileSidebar() {
    el("sidebar").classList.remove("open");
    el("sidebar-backdrop").classList.add("hidden");
  }

  function startAutoRefresh() {
    stopAutoRefresh();
    S.refreshTimerId = setInterval(() => {
      if (document.visibilityState === "visible" && S.token && S.activeView !== "admin-settings") {
        fetchAndRender({ forceRefresh: false, silent: true });
      }
    }, window.APP_CONFIG.AUTO_REFRESH_MS);
  }

  function stopAutoRefresh() {
    if (S.refreshTimerId) {
      clearInterval(S.refreshTimerId);
      S.refreshTimerId = null;
    }
  }

  function shiftISO(iso, daysDelta) {
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d + daysDelta));
    return dt.toISOString().slice(0, 10);
  }

  function applyDatePreset(preset) {
    const meta = S.meta;
    const maxDate = meta && meta.dateMax ? meta.dateMax : "";
    S.filters.dateStart = "";
    S.filters.dateEnd = "";
    S.filters.month = "ALL";
    S.filters.year = "ALL";

    if (preset === "CUSTOM") {
      S.filterBarOpen = true;
      el("filter-bar").classList.remove("hidden");
      return;
    }

    if (preset === "TODAY" && maxDate) {
      S.filters.dateStart = maxDate;
      S.filters.dateEnd = maxDate;
    } else if (preset === "7D" && maxDate) {
      S.filters.dateStart = shiftISO(maxDate, -6);
      S.filters.dateEnd = maxDate;
    } else if (preset === "30D" && maxDate) {
      S.filters.dateStart = shiftISO(maxDate, -29);
      S.filters.dateEnd = maxDate;
    } else if (preset === "THIS_MONTH" && maxDate) {
      S.filters.year = String(Number(maxDate.slice(0, 4)));
      S.filters.month = String(Number(maxDate.slice(5, 7)));
    } else if (preset === "PREV_MONTH" && maxDate) {
      let y = Number(maxDate.slice(0, 4));
      let m = Number(maxDate.slice(5, 7)) - 1;
      if (m < 1) { m = 12; y -= 1; }
      S.filters.year = String(y);
      S.filters.month = String(m);
    }

    // Sinkronkan input filter lanjutan
    el("filter-year").value = S.filters.year;
    el("filter-month").value = S.filters.month;
    el("filter-date-start").value = S.filters.dateStart;
    el("filter-date-end").value = S.filters.dateEnd;
    fetchAndRender({ forceRefresh: false });
  }

  function populateFilterOptions(meta) {
    if (!meta) return;
    const yearSel = el("filter-year");
    const monthSel = el("filter-month");
    const eroSel = el("filter-ero");

    const curYear = S.filters.year;
    yearSel.innerHTML =
      `<option value="ALL">Semua Tahun</option>` +
      (meta.years || []).map((y) => `<option value="${U.escapeHtml(y)}">${U.escapeHtml(y)}</option>`).join("");
    yearSel.value = meta.years && meta.years.includes(Number(curYear)) ? curYear : "ALL";

    const curMonth = S.filters.month;
    monthSel.innerHTML =
      `<option value="ALL">Semua Bulan</option>` +
      (meta.months || [])
        .map((m) => `<option value="${m}">${U.escapeHtml(window.APP_CONFIG.MONTH_NAMES[m] || `Bulan ${m}`)}</option>`)
        .join("");
    monthSel.value = meta.months && meta.months.includes(Number(curMonth)) ? curMonth : "ALL";

    const curEro = S.filters.ero;
    eroSel.innerHTML =
      `<option value="ALL">Semua ERO</option>` +
      (meta.eros || []).map((e) => `<option value="${U.escapeHtml(e)}">${U.escapeHtml(e)}</option>`).join("");
    eroSel.value = meta.eros && meta.eros.includes(curEro) ? curEro : "ALL";

    if (meta.dateMin && meta.dateMax) {
      el("footer-coverage").textContent = `Per tanggal: ${U.formatDateID(meta.dateMin)} – ${U.formatDateID(
        meta.dateMax
      )} · ${U.formatNum(meta.totalCleanRows)} baris valid`;
    }

    // Update badge lonceng anomali Admin
    const bellBadge = el("anomaly-badge-count");
    if (bellBadge && window.Auth.isAdmin()) {
      if (meta.anomalyCount > 0) {
        bellBadge.textContent = meta.anomalyCount > 99 ? "99+" : String(meta.anomalyCount);
        bellBadge.classList.remove("hidden");
      } else {
        bellBadge.classList.add("hidden");
      }
    }
  }

  async function fetchAndRender({ forceRefresh = false, silent = false } = {}) {
    if (S.loading) return;
    if (S.activeView === "admin-settings") {
      await loadAdminView();
      return;
    }

    if (!silent) showAlert("global-error", "");
    setLoading(true);
    setSyncStatus("loading", "Menyinkronkan...");

    try {
      const data = await window.Api.getDashboard(S.filters, forceRefresh);
      S.dashboard = data;
      S.meta = data.meta;
      S.lastUpdated = data.meta.fetchedAt || new Date().toISOString();

      populateFilterOptions(data.meta);
      setSyncStatus("ok", U.formatTimestampWITA(S.lastUpdated));

      if (window.Auth.isAdmin() && data.meta.anomalyCount > 0) {
        const modeTxt = S.filters.excludeAnomalies ? "disaring dari total" : "ikut dihitung";
        showAlert(
          "data-quality-banner",
          `Terdeteksi ${data.meta.anomalyCount} baris anomali harga di spreadsheet sumber (saat ini ${modeTxt}). Klik ikon lonceng untuk audit.`,
          "warning"
        );
      } else {
        showAlert("data-quality-banner", "");
      }

      renderActiveView();
    } catch (err) {
      setSyncStatus("err", "Gagal memperbarui");
      showAlert("global-error", err.message || "Gagal mengambil data dari server.", "error");
      if (!S.dashboard) {
        el("content-area").innerHTML = `
          <div class="empty-state">
            <p class="empty-title">Data gagal dimuat</p>
            <p>${U.escapeHtml(err.message || "Periksa koneksi atau konfigurasi API.")}</p>
          </div>`;
      }
    } finally {
      setLoading(false);
    }
  }

  function renderActiveView() {
    window.Charts.destroyAll();
    const container = el("content-area");
    if (!S.dashboard) {
      container.innerHTML = `<div class="empty-state"><p class="empty-title">Data belum tersedia</p></div>`;
      return;
    }

    switch (S.activeView) {
      case "overview":
        if (!window.Auth.isAdmin()) {
          S.activeView = "pencapaian";
          updateNavActive();
          return renderPencapaian(container);
        }
        return renderOverview(container);
      case "pencapaian":
        return renderPencapaian(container);
      case "promo":
        return renderPromo(container);
      case "acc":
        return renderAcc(container);
      case "bolttech":
        return renderBolttech(container);
      case "operator":
        return renderOperator(container);
      case "komunitas":
        return renderKomunitas(container);
      default:
        return renderPencapaian(container);
    }
  }

  function navigateTo(view) {
    if ((view === "overview" || view === "admin-settings") && !window.Auth.isAdmin()) return;
    S.activeView = view;
    updateNavActive();
    closeMobileSidebar();
    if (view === "admin-settings") {
      loadAdminView();
    } else {
      renderActiveView();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function emptyStateHtml(title, subtitle = "Tidak ada data yang cocok dengan filter saat ini.") {
    return `
      <div class="empty-state">
        <p class="empty-title">${U.escapeHtml(title)}</p>
        <p>${U.escapeHtml(subtitle)}</p>
      </div>`;
  }

  function sortRows(rows, key) {
    return [...rows].sort((a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0));
  }

  function deltaHtml(current, previous) {
    if (previous === null || previous === undefined || previous === 0) {
      return `<span class="muted-text">Pilih 1 bulan utk pembanding</span>`;
    }
    const diff = (current - previous) / previous;
    const cls = diff >= 0 ? "delta-up" : "delta-down";
    const arrow = diff >= 0 ? "↑" : "↓";
    return `<span class="${cls}">${arrow} ${U.formatPct(Math.abs(diff))}</span> <span>vs bulan sblmnya</span>`;
  }

  function rankCircleClass(rank) {
    if (rank === 1) return "r1";
    if (rank === 2) return "r2";
    if (rank === 3) return "r3";
    return "";
  }

  /* =========================================================
     OVERVIEW ADMIN (Mengikuti komposisi visual referensi)
     ========================================================= */
  function renderOverview(container) {
    const ov = S.dashboard.overview;
    if (!ov || !ov.summary || ov.summary.rowCount === 0) {
      container.innerHTML = emptyStateHtml("Data penjualan belum tersedia pada filter ini");
      return;
    }

    const s = ov.summary;
    const sortedEro = sortRows(ov.eroRanking, S.sort.overviewEro);

    // Data Funnel 4 grup utama (DEVICE, ACC, BOLTECH, OPERATOR)
    const groupLookup = {};
    (ov.categoryGroupTotals || []).forEach((g) => { groupLookup[g.label] = g; });
    const funnelDefs = [
      { key: "DEVICE", label: "Device Sales", cls: "funnel-blue", width: 100 },
      { key: "ACC", label: "Accessories", cls: "funnel-purple", width: 82 },
      { key: "BOLTECH", label: "Bolttech", cls: "funnel-orange", width: 64 },
      { key: "OPERATOR", label: "Operator", cls: "funnel-green", width: 48 },
    ];
    const deviceTotalQty = (groupLookup.DEVICE && groupLookup.DEVICE.qty) || 0;
    const btTotalQty = (groupLookup.BOLTECH && groupLookup.BOLTECH.qty) || 0;
    const attachRate = deviceTotalQty > 0 ? btTotalQty / deviceTotalQty : 0;

    // 5 tanggal terbaru dari data aktual (bukti live per tanggal!)
    const recentDays = [...(ov.dailyTrend || [])].slice(-5).reverse();

    // Top 5 kategori produk
    const topCats = (ov.categoryBreakdown || []).slice(0, 5);
    const chipStyles = ["chip-blue", "chip-purple", "chip-orange", "chip-green", "chip-blue"];
    const catIcons = [ICONS.phone, ICONS.qty, ICONS.shield, ICONS.signal, ICONS.tx];

    container.innerHTML = `
      <!-- 4 Pastel KPI Cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-chip chip-blue">${ICONS.users}</div>
          <div class="kpi-label">Total Transaksi</div>
          <div class="kpi-value">${U.formatNum(s.totalTransactions)}</div>
          <div class="kpi-meta">${deltaHtml(s.totalTransactions, ov.prevPeriod?.totalTransactions)}</div>
        </div>

        <div class="kpi-card">
          <div class="icon-chip chip-green">${ICONS.revenue}</div>
          <div class="kpi-label">Total Sales</div>
          <div class="kpi-value">${U.formatCompactIDR(s.totalValue)}</div>
          <div class="kpi-meta">${deltaHtml(s.totalValue, ov.prevPeriod?.totalValue)}</div>
        </div>

        <div class="kpi-card">
          <div class="icon-chip chip-purple">${ICONS.tx}</div>
          <div class="kpi-label">Total Quantity</div>
          <div class="kpi-value">${U.formatNum(s.totalQty)} unit</div>
          <div class="kpi-meta">${deltaHtml(s.totalQty, ov.prevPeriod?.totalQty)}</div>
        </div>

        <div class="kpi-card">
          <div class="icon-chip chip-orange">${ICONS.target}</div>
          <div class="kpi-label">Top ERO</div>
          <div class="kpi-value">${U.escapeHtml(s.topEro ? s.topEro.ero : "-")}</div>
          <div class="kpi-meta">${s.topEro ? `${U.formatCompactIDR(s.topEro.value)} · ${U.formatNum(s.totalEro)} ERO` : "—"}</div>
        </div>
      </div>

      <!-- Hero Sales Overview Card -->
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Sales Overview (Per Tanggal)</h2>
            <p class="panel-subtitle">Grafik tren penjualan harian berdasarkan kolom <code>Date</code> spreadsheet</p>
          </div>
          <span class="badge badge-neutral">${ov.dailyTrend.length} tanggal aktif</span>
        </div>
        <div class="hero-metric-block">
          <div class="hero-metric-label">Total Revenue (Price = line total)</div>
          <div class="hero-metric-value">${U.formatIDR(s.totalValue)}</div>
          <div class="kpi-meta">${deltaHtml(s.totalValue, ov.prevPeriod?.totalValue)}</div>
        </div>
        <div class="panel-body">
          <div class="chart-wrap"><canvas id="ch-ov-trend"></canvas></div>
        </div>
      </div>

      <!-- Middle Row: Category Funnel + Top Performing ERO -->
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Komposisi Kategori</h2>
              <p class="panel-subtitle">Ringkasan unit &amp; nilai per grup utama</p>
            </div>
          </div>
          <div class="panel-body">
            <div class="funnel-list">
              ${funnelDefs
                .map((fd) => {
                  const g = groupLookup[fd.key] || { qty: 0, value: 0 };
                  return `
                  <div class="funnel-row">
                    <div class="funnel-bar-wrap">
                      <div class="funnel-bar ${fd.cls}" style="width:${fd.width}%">${U.formatNum(g.qty)}</div>
                    </div>
                    <div class="funnel-label">
                      <strong>${U.escapeHtml(fd.label)}</strong>
                      <span>${U.formatIDR(g.value)}</span>
                    </div>
                  </div>`;
                })
                .join("")}
            </div>
            <div class="funnel-summary-box">
              <span>Attachment Rate Bolttech / Device</span>
              <strong>${deviceTotalQty > 0 ? U.formatPct(attachRate) : "—"}</strong>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Top Performing ERO</h2>
              <p class="panel-subtitle">Peringkat penjualan pada periode terpilih</p>
            </div>
            <select id="sort-overview-ero" class="sort-select" aria-label="Urutkan ranking ERO">
              <option value="value" ${S.sort.overviewEro === "value" ? "selected" : ""}>Sales</option>
              <option value="qty" ${S.sort.overviewEro === "qty" ? "selected" : ""}>Qty</option>
              <option value="transactions" ${S.sort.overviewEro === "transactions" ? "selected" : ""}>Transaksi</option>
            </select>
          </div>
          <div class="panel-body" style="padding-top:4px;padding-bottom:8px;">
            <div class="leader-list">
              ${sortedEro
                .slice(0, 6)
                .map(
                  (r, i) => `
                <div class="leader-item">
                  <span class="rank-circle ${rankCircleClass(i + 1)}">${i + 1}</span>
                  <div class="leader-avatar">${U.escapeHtml(U.initials(r.ero))}</div>
                  <div class="leader-name">${U.escapeHtml(r.ero)}</div>
                  <div class="leader-val">${U.formatCompactIDR(r.value)}</div>
                  <div class="leader-sub">Qty<strong>${U.formatNum(r.qty)}</strong></div>
                </div>`
                )
                .join("")}
            </div>
          </div>
          <button type="button" class="panel-footer-link" id="go-all-acc-btn">
            <span>Lihat Ranking Detail (ACC / Bolttech / Operator)</span>
            <span>›</span>
          </button>
        </div>
      </div>

      <!-- Bottom Row: Performa Kategori + Rekap Penjualan Harian Terbaru -->
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Top Kategori Produk</h2>
              <p class="panel-subtitle">Sub-kategori dengan omzet terbesar</p>
            </div>
          </div>
          <div class="panel-body" style="padding-top:4px;">
            <div class="feed-list">
              ${topCats
                .map(
                  (c, idx) => `
                <div class="feed-row">
                  <div class="icon-chip icon-chip-sm ${chipStyles[idx % chipStyles.length]}">${catIcons[idx % catIcons.length]}</div>
                  <div class="feed-main">
                    <div class="feed-title">${U.escapeHtml(c.label)}</div>
                    <div class="feed-sub">${U.escapeHtml(c.group)} · ${U.formatNum(c.qty)} unit</div>
                  </div>
                  <div class="feed-right">${U.formatCompactIDR(c.value)}</div>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Rekap Per Tanggal Terbaru</h2>
              <p class="panel-subtitle">Update harian langsung dari spreadsheet</p>
            </div>
          </div>
          <div class="panel-body" style="padding-top:4px;">
            <div class="feed-list">
              ${recentDays
                .map(
                  (d, idx) => `
                <div class="feed-row">
                  <div class="icon-chip icon-chip-sm ${chipStyles[idx % chipStyles.length]}">${ICONS.calendar}</div>
                  <div class="feed-main">
                    <div class="feed-title">${U.formatDateID(d.date)}</div>
                    <div class="feed-sub">${U.formatNum(d.qty)} unit terjual</div>
                  </div>
                  <div class="feed-right">${U.formatIDR(d.value)}</div>
                </div>`
                )
                .join("")}
            </div>
          </div>
        </div>
      </div>

      <!-- Tabel Lengkap Ranking ERO -->
      <div class="panel">
        <div class="panel-header bordered">
          <div>
            <h2 class="panel-title">Tabel Lengkap Ranking ERO</h2>
            <p class="panel-subtitle">Rata-rata ${U.formatCompactIDR(s.avgSalesPerEro)} / ERO · ${U.formatCompactIDR(s.avgTransaction)} / transaksi</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>ERO</th>
                <th class="num">Qty</th>
                <th class="num">Transaksi</th>
                <th class="num">Sales</th>
                <th class="num">Share</th>
              </tr>
            </thead>
            <tbody>
              ${sortedEro
                .map(
                  (r, i) => `
                <tr>
                  <td><span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span></td>
                  <td><strong>${U.escapeHtml(r.ero)}</strong></td>
                  <td class="num">${U.formatNum(r.qty)}</td>
                  <td class="num">${U.formatNum(r.transactions)}</td>
                  <td class="num">${U.formatIDR(r.value)}</td>
                  <td class="num">${U.formatPct(s.totalValue ? r.value / s.totalValue : 0)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2">Total</td>
                <td class="num">${U.formatNum(s.totalQty)}</td>
                <td class="num">${U.formatNum(s.totalTransactions)}</td>
                <td class="num">${U.formatIDR(s.totalValue)}</td>
                <td class="num">100,0%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;

    el("sort-overview-ero").addEventListener("change", (e) => {
      S.sort.overviewEro = e.target.value;
      renderOverview(container);
    });
    el("go-all-acc-btn").addEventListener("click", () => navigateTo("acc"));
    window.Charts.lineSalesTrend("ch-ov-trend", ov.dailyTrend);
  }

  /* =========================================================
     MENU 1 — PENCAPAIAN SAYA
     ========================================================= */
  function renderPencapaian(container) {
    const p = S.dashboard.pencapaian;
    if (!p || !p.summary || p.summary.rowCount === 0) {
      container.innerHTML = emptyStateHtml("Data pencapaian belum tersedia");
      return;
    }

    const s = p.summary;
    const target = p.target;
    const targetHtml =
      target && target.salesTarget > 0
        ? `
          <div class="panel">
            <div class="panel-header bordered">
              <div>
                <h2 class="panel-title">Target &amp; Achievement (${U.escapeHtml(target.label)})</h2>
                <p class="panel-subtitle">Target dikonfigurasi oleh Admin (bukan berasal dari spreadsheet sumber)</p>
              </div>
              <span class="badge ${target.achievement >= 1 ? "badge-success" : "badge-accent"}">${U.formatPct(target.achievement)} tercapai</span>
            </div>
            <div class="panel-body">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:12.5px;">
                <span>Aktual: <strong>${U.formatIDR(s.totalValue)}</strong></span>
                <span>Target: <strong>${U.formatIDR(target.salesTarget)}</strong></span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${Math.min(100, target.achievement * 100)}%"></div>
              </div>
            </div>
          </div>`
        : `
          <div class="alert alert-info">
            <strong>Target &amp; Achievement:</strong> Data target belum tersedia di spreadsheet sumber.${
              window.Auth.isAdmin() ? " Isi target toko/ERO melalui menu Pengaturan & Akun → Target Penjualan." : ""
            }
          </div>`;

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-chip chip-green">${ICONS.revenue}</div>
          <div class="kpi-label">Total Sales</div>
          <div class="kpi-value">${U.formatCompactIDR(s.totalValue)}</div>
          <div class="kpi-meta">${deltaHtml(s.totalValue, p.prevPeriod?.totalValue)}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-purple">${ICONS.qty}</div>
          <div class="kpi-label">Total Quantity</div>
          <div class="kpi-value">${U.formatNum(s.totalQty)} unit</div>
          <div class="kpi-meta">${deltaHtml(s.totalQty, p.prevPeriod?.totalQty)}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-blue">${ICONS.tx}</div>
          <div class="kpi-label">Total Transaksi</div>
          <div class="kpi-value">${U.formatNum(s.totalTransactions)}</div>
          <div class="kpi-meta">${p.personalRank ? `Rank #${p.personalRank} / ${p.totalStoreEro} ERO` : "No Pos unik"}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-orange">${ICONS.phone}</div>
          <div class="kpi-label">Device Sales</div>
          <div class="kpi-value">${U.formatCompactIDR(p.deviceSales.value)}</div>
          <div class="kpi-meta">${U.formatNum(p.deviceSales.qty)} unit device</div>
        </div>
      </div>

      ${targetHtml}

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Grafik Sales Harian (${U.escapeHtml(p.scopeLabel)})</h2>
            <p class="panel-subtitle">Nilai transaksi harian per tanggal</p>
          </div>
          <span class="badge badge-accent">${U.escapeHtml(p.scopeLabel)}</span>
        </div>
        <div class="panel-body">
          <div class="chart-wrap"><canvas id="ch-p-trend"></canvas></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered">
          <div>
            <h2 class="panel-title">Sales Berdasarkan Kategori Produk</h2>
            <p class="panel-subtitle">iPhone, iPad, Mac, AirPods, Apple Watch, Accessories, Bolttech &amp; Operator</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="cat-chip-grid">
            ${(p.productLines || [])
              .map(
                (item) => `
              <div class="cat-chip">
                <span class="cat-chip-name">${U.escapeHtml(item.label)}</span>
                <span class="cat-chip-val">${U.formatCompactIDR(item.value)}</span>
                <span class="cat-chip-qty">${U.formatNum(item.qty)} unit · ${U.formatIDR(item.value)}</span>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered">
          <div>
            <h2 class="panel-title">Ranking Toko iBox Gianyar</h2>
            <p class="panel-subtitle">Perbandingan seluruh ERO pada periode terpilih</p>
          </div>
        </div>
        <div class="panel-body" style="padding-top:4px;">
          <div class="leader-list">
            ${(p.storeRanking || [])
              .map((r, i) => {
                const isMe = S.user.eroName && r.ero === S.user.eroName;
                return `
                <div class="leader-item ${isMe ? "is-me" : ""}">
                  <span class="rank-circle ${rankCircleClass(i + 1)}">${i + 1}</span>
                  <div class="leader-avatar">${U.escapeHtml(U.initials(r.ero))}</div>
                  <div class="leader-name">${U.escapeHtml(r.ero)} ${isMe ? `<span class="badge badge-accent">Saya</span>` : ""}</div>
                  <div class="leader-val">${U.formatCompactIDR(r.value)}</div>
                  <div class="leader-sub">Device<strong>${U.formatNum(r.deviceQty)}</strong></div>
                </div>`;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    window.Charts.lineSalesTrend("ch-p-trend", p.dailyTrend || []);
  }

  /* =========================================================
     MENU 2 — PROMO IBOX
     ========================================================= */
  function renderPromo(container) {
    const pr = S.dashboard.promo;
    container.innerHTML = `
      <div class="alert alert-info">
        <strong>Keterangan Ketersediaan Data Promo:</strong>
        Spreadsheet sumber tidak memiliki sheet katalog program promo iBox.
        Data di bawah murni bersumber dari kolom aktual <code>PROMOTOR BRAND</code> (<code>NOVEMBER</code>/<code>DESEMBER</code>),
        <code>PROMOTOR NAME</code>, <code>Payment Issuer</code>, dan <code>JANJIAN / WALKIN</code>.
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-header bordered">
            <div>
              <h2 class="panel-title">Performa Financing / Promotor Brand</h2>
              <p class="panel-subtitle">Indodana, HCI, Akulaku, Kredivo, SpayLater</p>
            </div>
          </div>
          ${
            pr && pr.byBrand.length
              ? `
            <div class="panel-body"><div class="chart-wrap chart-wrap-sm"><canvas id="ch-promo-brand"></canvas></div></div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Brand</th><th class="num">Qty</th><th class="num">Tx</th><th class="num">Value</th></tr></thead>
                <tbody>
                  ${pr.byBrand
                    .map((b) => `<tr><td><strong>${U.escapeHtml(b.label)}</strong></td><td class="num">${U.formatNum(b.qty)}</td><td class="num">${U.formatNum(b.transactions)}</td><td class="num">${U.formatIDR(b.value)}</td></tr>`)
                    .join("")}
                </tbody>
              </table>
            </div>`
              : `<div class="panel-body"><p class="muted-text">Data Promotor Brand belum tersedia pada periode terpilih.</p></div>`
          }
        </div>

        <div class="panel">
          <div class="panel-header bordered">
            <div>
              <h2 class="panel-title">Channel Kunjungan</h2>
              <p class="panel-subtitle">Janjian vs Walkin</p>
            </div>
          </div>
          ${
            pr && pr.byVisitType.length
              ? `
            <div class="panel-body"><div class="chart-wrap chart-wrap-sm"><canvas id="ch-promo-visit"></canvas></div></div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Channel</th><th class="num">Qty</th><th class="num">Value</th><th class="num">Share</th></tr></thead>
                <tbody>
                  ${pr.byVisitType
                    .map((v) => `<tr><td><strong>${U.escapeHtml(v.label)}</strong></td><td class="num">${U.formatNum(v.qty)}</td><td class="num">${U.formatIDR(v.value)}</td><td class="num">${U.formatPct(v.share)}</td></tr>`)
                    .join("")}
                </tbody>
              </table>
            </div>`
              : `<div class="panel-body"><p class="muted-text">Data belum tersedia pada periode terpilih.</p></div>`
          }
        </div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-header bordered"><h2 class="panel-title">Top Metode Pembayaran</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Payment Issuer</th><th class="num">Qty</th><th class="num">Tx</th><th class="num">Value</th></tr></thead>
              <tbody>
                ${(pr?.byPayment || [])
                  .map((p) => `<tr><td>${U.escapeHtml(p.label)}</td><td class="num">${U.formatNum(p.qty)}</td><td class="num">${U.formatNum(p.transactions)}</td><td class="num">${U.formatIDR(p.value)}</td></tr>`)
                  .join("") || `<tr><td colspan="4" class="muted-text">Data belum tersedia</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
        <div class="panel">
          <div class="panel-header bordered"><h2 class="panel-title">Performa Promotor Name</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Promotor</th><th class="num">Qty</th><th class="num">Value</th></tr></thead>
              <tbody>
                ${(pr?.byPromotor || [])
                  .map((pm) => `<tr><td><strong>${U.escapeHtml(pm.label)}</strong></td><td class="num">${U.formatNum(pm.qty)}</td><td class="num">${U.formatIDR(pm.value)}</td></tr>`)
                  .join("") || `<tr><td colspan="3" class="muted-text">Data belum tersedia</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    if (pr && pr.byBrand.length) {
      window.Charts.barHorizontal("ch-promo-brand", pr.byBrand.map((b) => b.label), pr.byBrand.map((b) => b.value), "Value", true);
    }
    if (pr && pr.byVisitType.length) {
      window.Charts.doughnutCategories("ch-promo-visit", pr.byVisitType, true);
    }
  }

  /* =========================================================
     MENU 3 — RANKING ACC
     ========================================================= */
  function renderAcc(container) {
    const acc = S.dashboard.acc;
    if (!acc || !acc.ranking || acc.ranking.length === 0) {
      container.innerHTML = emptyStateHtml("Data penjualan ACC belum tersedia pada filter ini");
      return;
    }

    const t = acc.totals;
    const rows = sortRows(acc.ranking, S.sort.acc);

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-chip chip-blue">${ICONS.qty}</div>
          <div class="kpi-label">Total Value ACC</div>
          <div class="kpi-value">${U.formatCompactIDR(t.value)}</div>
          <div class="kpi-meta">${U.formatNum(t.qty)} total unit ACC</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-green">${ICONS.revenue}</div>
          <div class="kpi-label">ACC Original</div>
          <div class="kpi-value">${U.formatNum(t.origQty)} unit</div>
          <div class="kpi-meta">${U.formatCompactIDR(t.origValue)}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-purple">${ICONS.tx}</div>
          <div class="kpi-label">ACC 3rd Party</div>
          <div class="kpi-value">${U.formatNum(t.thirdQty)} unit</div>
          <div class="kpi-meta">${U.formatCompactIDR(t.thirdValue)}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-orange">${ICONS.target}</div>
          <div class="kpi-label">Private Label &amp; Lifestyle</div>
          <div class="kpi-value">${U.formatNum(t.privateQty + t.lifestyleQty)} unit</div>
          <div class="kpi-meta">PL: ${U.formatNum(t.privateQty)} · LS: ${U.formatNum(t.lifestyleQty)}</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Komposisi Kategori ACC per ERO</h2>
            <p class="panel-subtitle">Original, 3rd Party, Private Label &amp; Lifestyle</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="chart-wrap"><canvas id="ch-acc-stack"></canvas></div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered">
          <div>
            <h2 class="panel-title">Tabel Ranking ACC iBox Gianyar</h2>
            <p class="panel-subtitle">%AR Original = Qty ACC Original ÷ Qty Device</p>
          </div>
          <select id="sort-acc" class="sort-select" aria-label="Urutkan ranking ACC">
            <option value="value" ${S.sort.acc === "value" ? "selected" : ""}>Urut: Total Value</option>
            <option value="qty" ${S.sort.acc === "qty" ? "selected" : ""}>Urut: Total Qty</option>
            <option value="origQty" ${S.sort.acc === "origQty" ? "selected" : ""}>Urut: ACC Original</option>
            <option value="thirdQty" ${S.sort.acc === "thirdQty" ? "selected" : ""}>Urut: ACC 3rd Party</option>
            <option value="arOriginal" ${S.sort.acc === "arOriginal" ? "selected" : ""}>Urut: %AR Original</option>
          </select>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Rank</th><th>ERO</th><th class="num">Total Qty</th><th class="num">Original</th><th class="num">3rd Party</th>
                <th class="num">Private Label</th><th class="num">Lifestyle</th><th class="num">Lainnya*</th><th class="num">Device</th><th class="num">%AR Ori</th><th class="num">Total Value</th>
              </tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r, i) => `
                <tr class="${S.user.eroName && r.ero === S.user.eroName ? "row-highlight" : ""}">
                  <td><span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span></td>
                  <td><strong>${U.escapeHtml(r.ero)}</strong></td>
                  <td class="num"><strong>${U.formatNum(r.qty)}</strong></td>
                  <td class="num">${U.formatNum(r.origQty)}</td>
                  <td class="num">${U.formatNum(r.thirdQty)}</td>
                  <td class="num">${U.formatNum(r.privateQty)}</td>
                  <td class="num">${U.formatNum(r.lifestyleQty)}</td>
                  <td class="num">${U.formatNum(r.otherAccQty || 0)}</td>
                  <td class="num">${U.formatNum(r.deviceQty)}</td>
                  <td class="num">${r.deviceQty > 0 ? U.formatPct(r.arOriginal) : "—"}</td>
                  <td class="num">${U.formatIDR(r.value)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2">Grand Total</td>
                <td class="num">${U.formatNum(t.qty)}</td>
                <td class="num">${U.formatNum(t.origQty)}</td>
                <td class="num">${U.formatNum(t.thirdQty)}</td>
                <td class="num">${U.formatNum(t.privateQty)}</td>
                <td class="num">${U.formatNum(t.lifestyleQty)}</td>
                <td class="num">${U.formatNum(t.otherAccQty || 0)}</td>
                <td class="num">${U.formatNum(t.deviceQty)}</td>
                <td class="num">${t.deviceQty > 0 ? U.formatPct(t.origQty / t.deviceQty) : "—"}</td>
                <td class="num">${U.formatIDR(t.value)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div class="panel-body" style="padding-top:8px;padding-bottom:12px;">
          <span class="muted-text" style="font-size:11.5px;">*Mencakup AirPods/Apple Watch bila terklasifikasi di bawah grup <code>ACC</code> pada sheet <code>Master2</code>.</span>
        </div>
      </div>
    `;

    el("sort-acc").addEventListener("change", (e) => {
      S.sort.acc = e.target.value;
      renderAcc(container);
    });

    window.Charts.stackedBar("ch-acc-stack", rows.map((r) => r.ero), [
      { label: "ACC Original", data: rows.map((r) => r.origQty), color: "#2f62f0" },
      { label: "ACC 3rd Party", data: rows.map((r) => r.thirdQty), color: "#7c4dff" },
      { label: "Private Label", data: rows.map((r) => r.privateQty), color: "#f07427" },
      { label: "Lifestyle", data: rows.map((r) => r.lifestyleQty), color: "#16a34a" },
    ]);
  }

  /* =========================================================
     MENU 4 — RANKING BOLTTECH
     ========================================================= */
  function renderBolttech(container) {
    const bt = S.dashboard.bolttech;
    if (!bt || !bt.ranking || bt.ranking.length === 0) {
      container.innerHTML = emptyStateHtml("Data penjualan Bolttech belum tersedia pada filter ini");
      return;
    }

    const t = bt.totals;
    const rows = sortRows(bt.ranking, S.sort.bolttech);

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-chip chip-blue">${ICONS.shield}</div>
          <div class="kpi-label">Total Value Bolttech</div>
          <div class="kpi-value">${U.formatCompactIDR(t.value)}</div>
          <div class="kpi-meta">${U.formatNum(t.qty)} polis terjual</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-orange">${ICONS.calendar}</div>
          <div class="kpi-label">Paket 12 Bulan</div>
          <div class="kpi-value">${U.formatNum(t.qty12)} polis</div>
          <div class="kpi-meta">%CONT: ${t.qty > 0 ? U.formatPct(t.qty12 / t.qty) : "0,0%"}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-purple">${ICONS.calendar}</div>
          <div class="kpi-label">Paket 24 Bulan</div>
          <div class="kpi-value">${U.formatNum(t.qty24)} polis</div>
          <div class="kpi-meta">%CONT: ${t.qty > 0 ? U.formatPct(t.qty24 / t.qty) : "0,0%"}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-green">${ICONS.target}</div>
          <div class="kpi-label">Attachment Rate (%AR)</div>
          <div class="kpi-value">${t.deviceQty > 0 ? U.formatPct(t.qty / t.deviceQty) : "—"}</div>
          <div class="kpi-meta">${U.formatNum(t.qty)} / ${U.formatNum(t.deviceQty)} device</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><h2 class="panel-title">Mix Bolttech 12 Bulan vs 24 Bulan per ERO</h2></div>
        <div class="panel-body"><div class="chart-wrap"><canvas id="ch-bt-stack"></canvas></div></div>
      </div>

      <div class="panel">
        <div class="panel-header bordered">
          <div><h2 class="panel-title">Tabel Ranking Bolttech</h2></div>
          <select id="sort-bt" class="sort-select" aria-label="Urutkan ranking Bolttech">
            <option value="value" ${S.sort.bolttech === "value" ? "selected" : ""}>Urut: Value</option>
            <option value="qty" ${S.sort.bolttech === "qty" ? "selected" : ""}>Urut: Quantity</option>
            <option value="ar" ${S.sort.bolttech === "ar" ? "selected" : ""}>Urut: %AR</option>
            <option value="qty24" ${S.sort.bolttech === "qty24" ? "selected" : ""}>Urut: 24 Bulan</option>
          </select>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Rank</th><th>ERO</th><th class="num">Total Qty</th><th class="num">12 Bln</th><th class="num">24 Bln</th><th class="num">Lainnya</th><th class="num">%CONT 12B</th><th class="num">%CONT 24B</th><th class="num">%AR</th><th class="num">Value</th></tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r, i) => `
                <tr class="${S.user.eroName && r.ero === S.user.eroName ? "row-highlight" : ""}">
                  <td><span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span></td>
                  <td><strong>${U.escapeHtml(r.ero)}</strong></td>
                  <td class="num"><strong>${U.formatNum(r.qty)}</strong></td>
                  <td class="num">${U.formatNum(r.qty12)}</td>
                  <td class="num">${U.formatNum(r.qty24)}</td>
                  <td class="num">${U.formatNum(r.qtyOther)}</td>
                  <td class="num">${r.qty > 0 ? U.formatPct(r.qty12 / r.qty) : "—"}</td>
                  <td class="num">${r.qty > 0 ? U.formatPct(r.qty24 / r.qty) : "—"}</td>
                  <td class="num">${r.deviceQty > 0 ? U.formatPct(r.ar) : "—"}</td>
                  <td class="num">${U.formatIDR(r.value)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2">Grand Total</td>
                <td class="num">${U.formatNum(t.qty)}</td>
                <td class="num">${U.formatNum(t.qty12)}</td>
                <td class="num">${U.formatNum(t.qty24)}</td>
                <td class="num">${U.formatNum(t.qtyOther)}</td>
                <td class="num">${t.qty > 0 ? U.formatPct(t.qty12 / t.qty) : "—"}</td>
                <td class="num">${t.qty > 0 ? U.formatPct(t.qty24 / t.qty) : "—"}</td>
                <td class="num">${t.deviceQty > 0 ? U.formatPct(t.qty / t.deviceQty) : "—"}</td>
                <td class="num">${U.formatIDR(t.value)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;

    el("sort-bt").addEventListener("change", (e) => {
      S.sort.bolttech = e.target.value;
      renderBolttech(container);
    });

    window.Charts.stackedBar("ch-bt-stack", rows.map((r) => r.ero), [
      { label: "12 Bulan", data: rows.map((r) => r.qty12), color: "#2f62f0" },
      { label: "24 Bulan", data: rows.map((r) => r.qty24), color: "#7c4dff" },
      { label: "Lainnya", data: rows.map((r) => r.qtyOther), color: "#94a3b8" },
    ]);
  }

  /* =========================================================
     MENU 5 — RANKING OPERATOR
     ========================================================= */
  function renderOperator(container) {
    const op = S.dashboard.operator;
    if (!op || !op.ranking || op.ranking.length === 0) {
      container.innerHTML = emptyStateHtml("Data penjualan operator belum tersedia pada filter ini");
      return;
    }

    const t = op.totals;
    const rows = sortRows(op.ranking, S.sort.operator);

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-chip chip-blue">${ICONS.signal}</div>
          <div class="kpi-label">Total Operator</div>
          <div class="kpi-value">${U.formatNum(t.qty)} unit</div>
          <div class="kpi-meta">${U.formatCompactIDR(t.value)}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-orange">${ICONS.signal}</div>
          <div class="kpi-label">Telkomsel</div>
          <div class="kpi-value">${U.formatNum(t.tselQty)} unit</div>
          <div class="kpi-meta">${U.formatCompactIDR(t.tselValue)} · ${t.qty > 0 ? U.formatPct(t.tselQty / t.qty) : "0%"}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-green">${ICONS.signal}</div>
          <div class="kpi-label">Indosat</div>
          <div class="kpi-value">${U.formatNum(t.isatQty)} unit</div>
          <div class="kpi-meta">${U.formatCompactIDR(t.isatValue)} · ${t.qty > 0 ? U.formatPct(t.isatQty / t.qty) : "0%"}</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-purple">${ICONS.signal}</div>
          <div class="kpi-label">XL</div>
          <div class="kpi-value">${U.formatNum(t.xlQty)} unit</div>
          <div class="kpi-meta">${U.formatCompactIDR(t.xlValue)} · ${t.qty > 0 ? U.formatPct(t.xlQty / t.qty) : "0%"}</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><h2 class="panel-title">Distribusi Operator per ERO</h2></div>
        <div class="panel-body"><div class="chart-wrap"><canvas id="ch-op-stack"></canvas></div></div>
      </div>

      <div class="panel">
        <div class="panel-header bordered">
          <div><h2 class="panel-title">Tabel Ranking Operator</h2></div>
          <select id="sort-op" class="sort-select" aria-label="Urutkan ranking Operator">
            <option value="qty" ${S.sort.operator === "qty" ? "selected" : ""}>Urut: Total Qty</option>
            <option value="value" ${S.sort.operator === "value" ? "selected" : ""}>Urut: Total Value</option>
            <option value="tselQty" ${S.sort.operator === "tselQty" ? "selected" : ""}>Urut: Telkomsel</option>
            <option value="isatQty" ${S.sort.operator === "isatQty" ? "selected" : ""}>Urut: Indosat</option>
            <option value="xlQty" ${S.sort.operator === "xlQty" ? "selected" : ""}>Urut: XL</option>
          </select>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Rank</th><th>ERO</th><th class="num">Total Qty</th><th class="num">Telkomsel</th><th class="num">Indosat</th><th class="num">XL</th><th class="num">Kontribusi</th><th class="num">%AR</th><th class="num">Value</th></tr>
            </thead>
            <tbody>
              ${rows
                .map(
                  (r, i) => `
                <tr class="${S.user.eroName && r.ero === S.user.eroName ? "row-highlight" : ""}">
                  <td><span class="rank-pill ${U.rankClass(i + 1)}">${i + 1}</span></td>
                  <td><strong>${U.escapeHtml(r.ero)}</strong></td>
                  <td class="num"><strong>${U.formatNum(r.qty)}</strong></td>
                  <td class="num">${U.formatNum(r.tselQty)}</td>
                  <td class="num">${U.formatNum(r.isatQty)}</td>
                  <td class="num">${U.formatNum(r.xlQty)}</td>
                  <td class="num">${t.qty > 0 ? U.formatPct(r.qty / t.qty) : "—"}</td>
                  <td class="num">${r.deviceQty > 0 ? U.formatPct(r.qty / r.deviceQty) : "—"}</td>
                  <td class="num">${U.formatIDR(r.value)}</td>
                </tr>`
                )
                .join("")}
            </tbody>
            <tfoot>
              <tr>
                <td colspan="2">Grand Total</td>
                <td class="num">${U.formatNum(t.qty)}</td>
                <td class="num">${U.formatNum(t.tselQty)}</td>
                <td class="num">${U.formatNum(t.isatQty)}</td>
                <td class="num">${U.formatNum(t.xlQty)}</td>
                <td class="num">100,0%</td>
                <td class="num">${t.deviceQty > 0 ? U.formatPct(t.qty / t.deviceQty) : "—"}</td>
                <td class="num">${U.formatIDR(t.value)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;

    el("sort-op").addEventListener("change", (e) => {
      S.sort.operator = e.target.value;
      renderOperator(container);
    });

    window.Charts.stackedBar("ch-op-stack", rows.map((r) => r.ero), [
      { label: "Telkomsel", data: rows.map((r) => r.tselQty), color: "#ef4444" },
      { label: "Indosat", data: rows.map((r) => r.isatQty), color: "#f59e0b" },
      { label: "XL", data: rows.map((r) => r.xlQty), color: "#2f62f0" },
    ]);
  }

  /* =========================================================
     MENU 6 — KOMUNITAS ERO
     ========================================================= */
  function renderKomunitas(container) {
    const km = S.dashboard.komunitas;
    container.innerHTML = `
      <div class="alert alert-info">
        <strong>Informasi Aktivitas Komunitas:</strong>
        Data feed/berita aktivitas komunitas ERO belum tersedia di spreadsheet sumber.
        Tampilan di bawah hanya menyajikan data aktual tim ERO, CSI, G. Review (Des 2026+), dan agregat transaksi manual (tanpa PII).
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="icon-chip chip-blue">${ICONS.target}</div>
          <div class="kpi-label">Toko</div>
          <div class="kpi-value">iBox Gianyar</div>
          <div class="kpi-meta">Store X162 · WITA</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-green">${ICONS.users}</div>
          <div class="kpi-label">ERO pada Periode</div>
          <div class="kpi-value">${U.formatNum(km?.roster?.length || 0)}</div>
          <div class="kpi-meta">Sesuai filter aktif</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-purple">${ICONS.tx}</div>
          <div class="kpi-label">G. Review Tercatat</div>
          <div class="kpi-value">${U.formatNum(km?.gReviewCount || 0)}</div>
          <div class="kpi-meta">Mulai Desember 2026</div>
        </div>
        <div class="kpi-card">
          <div class="icon-chip chip-orange">${ICONS.calendar}</div>
          <div class="kpi-label">Manual Pending</div>
          <div class="kpi-value">${U.formatNum(km?.manualPendingCount || 0)}</div>
          <div class="kpi-meta">Agregat baris (tanpa PII)</div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header bordered"><h2 class="panel-title">Roster &amp; Indikator Operasional Tim ERO</h2></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>ERO</th><th class="num">Transaksi</th><th class="num">Walkin</th><th class="num">Janjian</th><th class="num">CSI=1</th><th class="num">G. Review</th><th>Tanggal Terakhir</th></tr>
            </thead>
            <tbody>
              ${(km?.roster || [])
                .map(
                  (r) => `
                <tr>
                  <td><strong>${U.escapeHtml(r.ero)}</strong></td>
                  <td class="num">${U.formatNum(r.transactions)}</td>
                  <td class="num">${U.formatNum(r.walkin)}</td>
                  <td class="num">${U.formatNum(r.janjian)}</td>
                  <td class="num">${U.formatNum(r.csiYes)}</td>
                  <td class="num">${U.formatNum(r.gReview)}</td>
                  <td>${U.formatDateID(r.lastDate)}</td>
                </tr>`
                )
                .join("") || `<tr><td colspan="7" class="muted-text">Data belum tersedia</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* =========================================================
     ADMIN — PENGATURAN, AKUN, TARGET & KUALITAS DATA
     ========================================================= */
  async function loadAdminView() {
    if (!window.Auth.isAdmin()) return;
    const container = el("content-area");
    setLoading(true);
    try {
      const [users, targets, dq] = await Promise.all([
        window.Api.adminListUsers(),
        window.Api.adminGetTargets(),
        window.Api.adminGetDataQuality(),
      ]);
      S.adminUsers = users || [];
      S.adminTargets = targets || { storeMonthlySales: null, storeMonthlyQty: null, eroTargets: {} };
      S.adminDataQuality = dq || { anomalies: [], unmappedCount: 0, overlapDeduped: 0 };
      renderAdminView(container);
    } catch (err) {
      showAlert("global-error", err.message || "Gagal memuat pengaturan admin.", "error");
    } finally {
      setLoading(false);
    }
  }

  function renderAdminView(container) {
    const tab = S.adminTab || "users";
    const eros = (S.meta && S.meta.eros) || [];
    let bodyHtml = "";

    if (tab === "users") {
      bodyHtml = `
        <div class="panel">
          <div class="panel-header bordered">
            <div>
              <h2 class="panel-title">Tambah / Perbarui Akun Pengguna</h2>
              <p class="panel-subtitle">Password di-hash (salted SHA-256) di PropertiesService, bukan di Google Sheets.</p>
            </div>
          </div>
          <div class="panel-body">
            <form id="admin-user-form" class="form-grid">
              <div class="field-group"><label for="u-username">Username</label><input id="u-username" required placeholder="mis. eka" /></div>
              <div class="field-group"><label for="u-display">Nama Lengkap</label><input id="u-display" required placeholder="mis. Eka" /></div>
              <div class="field-group"><label for="u-role">Role</label><select id="u-role"><option value="ERO">ERO (Sales)</option><option value="ADMIN">ADMIN (Leader Store)</option></select></div>
              <div class="field-group"><label for="u-ero">ERO Name</label><input id="u-ero" list="ero-list" placeholder="mis. EKA" /><datalist id="ero-list">${eros.map((e) => `<option value="${U.escapeHtml(e)}"></option>`).join("")}</datalist></div>
              <div class="field-group"><label for="u-pass">Password</label><input id="u-pass" type="password" autocomplete="new-password" placeholder="Min. 8 karakter" /></div>
              <button type="submit" class="btn btn-primary">Simpan Akun</button>
            </form>
            <div id="admin-user-msg" class="alert hidden" style="margin-top:12px;"></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-header bordered"><h2 class="panel-title">Daftar Akun Terdaftar</h2></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Username</th><th>Nama</th><th>Role</th><th>ERO Name</th><th>Status</th><th>Aksi</th></tr></thead>
              <tbody>
                ${S.adminUsers
                  .map(
                    (u) => `
                  <tr>
                    <td><strong>${U.escapeHtml(u.username)}</strong></td>
                    <td>${U.escapeHtml(u.displayName)}</td>
                    <td><span class="badge ${u.role === "ADMIN" ? "badge-accent" : "badge-neutral"}">${U.escapeHtml(u.role)}</span></td>
                    <td>${U.escapeHtml(u.eroName || "-")}</td>
                    <td><span class="badge ${u.active ? "badge-success" : "badge-danger"}">${u.active ? "Aktif" : "Nonaktif"}</span></td>
                    <td>${u.username !== S.user.username ? `<button type="button" class="btn btn-danger btn-sm" data-delete-user="${U.escapeHtml(u.username)}">Hapus</button>` : `<span class="muted-text">Akun aktif</span>`}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>`;
    } else if (tab === "targets") {
      const t = S.adminTargets;
      const eroTargets = t.eroTargets || {};
      bodyHtml = `
        <div class="panel">
          <div class="panel-header bordered">
            <div><h2 class="panel-title">Konfigurasi Target Penjualan (Bulanan)</h2><p class="panel-subtitle">Disimpan di PropertiesService (tidak mengubah spreadsheet sumber).</p></div>
          </div>
          <div class="panel-body">
            <form id="admin-target-form" style="display:flex;flex-direction:column;gap:16px;">
              <div class="form-grid">
                <div class="field-group"><label for="t-store-sales">Target Sales Toko / Bulan (Rp)</label><input id="t-store-sales" type="number" min="0" value="${t.storeMonthlySales || ""}" /></div>
                <div class="field-group"><label for="t-store-qty">Target Qty Toko / Bulan (unit)</label><input id="t-store-qty" type="number" min="0" value="${t.storeMonthlyQty || ""}" /></div>
              </div>
              <div style="border-top:1px solid var(--border);padding-top:14px;">
                <p class="muted-text" style="margin:0 0 10px;font-weight:600;">Target Sales per ERO / Bulan (Rp)</p>
                <div class="form-grid">
                  ${eros.map((ero) => `<div class="field-group"><label for="t-ero-${U.escapeHtml(ero)}">${U.escapeHtml(ero)}</label><input id="t-ero-${U.escapeHtml(ero)}" data-ero-target="${U.escapeHtml(ero)}" type="number" min="0" value="${eroTargets[ero] || ""}" placeholder="Opsional" /></div>`).join("")}
                </div>
              </div>
              <div><button type="submit" class="btn btn-primary">Simpan Target</button></div>
            </form>
            <div id="admin-target-msg" class="alert hidden" style="margin-top:12px;"></div>
          </div>
        </div>`;
    } else {
      const dq = S.adminDataQuality || {};
      const anomalies = dq.anomalies || [];
      bodyHtml = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="icon-chip chip-orange">${ICONS.shield}</div><div class="kpi-label">Anomali Harga</div><div class="kpi-value">${U.formatNum(anomalies.length)}</div><div class="kpi-meta">Terdeteksi otomatis</div></div>
          <div class="kpi-card"><div class="icon-chip chip-blue">${ICONS.calendar}</div><div class="kpi-label">Overlap Nov Dedup</div><div class="kpi-value">${U.formatNum(dq.overlapDeduped || 0)}</div><div class="kpi-meta">Prioritas NOVEMBER</div></div>
          <div class="kpi-card"><div class="icon-chip chip-purple">${ICONS.tx}</div><div class="kpi-label">SKU Belum Ter-map</div><div class="kpi-value">${U.formatNum(dq.unmappedCount || 0)}</div><div class="kpi-meta">Tidak ada di Master2/MASTER</div></div>
          <div class="kpi-card"><div class="icon-chip chip-green">${ICONS.target}</div><div class="kpi-label">Status Sumber</div><div class="kpi-value">Read-Only</div><div class="kpi-meta">Tidak ada perubahan sheet</div></div>
        </div>
        <div class="panel">
          <div class="panel-header bordered"><div><h2 class="panel-title">Daftar Anomali Harga Sumber</h2><p class="panel-subtitle">Silakan koreksi langsung di Google Sheets asli bila diperlukan.</p></div></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Sheet</th><th>Baris</th><th>Tanggal</th><th>ERO</th><th>Material</th><th>Deskripsi</th><th class="num">Price</th><th>Alasan</th></tr></thead>
              <tbody>
                ${anomalies
                  .map(
                    (a) => `
                  <tr>
                    <td><span class="badge badge-neutral">${U.escapeHtml(a.sheet)}</span></td>
                    <td>${U.formatNum(a.row)}</td>
                    <td>${U.formatDateID(a.date)}</td>
                    <td>${U.escapeHtml(a.ero || "-")}</td>
                    <td><code>${U.escapeHtml(a.materialCode)}</code></td>
                    <td>${U.escapeHtml(a.description)}</td>
                    <td class="num"><strong>${U.formatIDR(a.value)}</strong></td>
                    <td><span class="badge badge-warning">${U.escapeHtml(a.reason)}</span></td>
                  </tr>`
                  )
                  .join("") || `<tr><td colspan="8" class="muted-text">Tidak ada anomali terdeteksi.</td></tr>`}
              </tbody>
            </table>
          </div>
        </div>`;
    }

    container.innerHTML = `
      <div class="admin-tabs">
        <button type="button" class="tab-btn ${tab === "users" ? "active" : ""}" data-admin-tab="users">Kelola Akun</button>
        <button type="button" class="tab-btn ${tab === "targets" ? "active" : ""}" data-admin-tab="targets">Target Penjualan</button>
        <button type="button" class="tab-btn ${tab === "quality" ? "active" : ""}" data-admin-tab="quality">Kualitas Data</button>
      </div>
      ${bodyHtml}
    `;

    container.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        S.adminTab = btn.dataset.adminTab;
        renderAdminView(container);
      });
    });

    const userForm = el("admin-user-form");
    if (userForm) {
      userForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await window.Api.adminSaveUser({
            username: el("u-username").value.trim(),
            displayName: el("u-display").value.trim(),
            role: el("u-role").value,
            eroName: el("u-ero").value.trim().toUpperCase(),
            password: el("u-pass").value,
            active: true,
          });
          S.adminUsers = await window.Api.adminListUsers();
          renderAdminView(container);
          showAlert("admin-user-msg", "Akun berhasil disimpan.", "success");
        } catch (err) {
          showAlert("admin-user-msg", err.message, "error");
        }
      });
    }

    container.querySelectorAll("[data-delete-user]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const uname = btn.dataset.deleteUser;
        if (!window.confirm(`Hapus akun "${uname}"?`)) return;
        try {
          await window.Api.adminDeleteUser(uname);
          S.adminUsers = await window.Api.adminListUsers();
          renderAdminView(container);
        } catch (err) {
          showAlert("admin-user-msg", err.message, "error");
        }
      });
    });

    const targetForm = el("admin-target-form");
    if (targetForm) {
      targetForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const eroTargets = {};
        container.querySelectorAll("[data-ero-target]").forEach((inp) => {
          const val = Number(inp.value);
          if (Number.isFinite(val) && val > 0) eroTargets[inp.dataset.eroTarget] = val;
        });
        const payload = {
          storeMonthlySales: Number(el("t-store-sales").value) || null,
          storeMonthlyQty: Number(el("t-store-qty").value) || null,
          eroTargets,
        };
        try {
          await window.Api.adminSaveTargets(payload);
          S.adminTargets = payload;
          showAlert("admin-target-msg", "Target berhasil disimpan.", "success");
        } catch (err) {
          showAlert("admin-target-msg", err.message, "error");
        }
      });
    }
  }

  /* =========================================================
     EVENT BINDINGS
     ========================================================= */
  function bindEvents() {
    // Theme toggles (login + dashboard)
    document.querySelectorAll(".theme-toggle-btn").forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });

    // Login
    el("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = el("login-username").value.trim();
      const password = el("login-password").value;
      if (!username || !password) {
        showAlert("login-error", "Username dan password wajib diisi.", "error");
        return;
      }
      const btn = el("login-submit-btn");
      btn.disabled = true;
      showAlert("login-error", "");
      try {
        await window.Auth.login(username, password);
        showAppShell();
      } catch (err) {
        showAlert("login-error", err.message || "Login gagal.", "error");
      } finally {
        btn.disabled = false;
      }
    });

    el("toggle-password-btn").addEventListener("click", () => {
      const inp = el("login-password");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    el("open-api-config-btn").addEventListener("click", () => {
      el("api-url-input").value = window.Api.getApiUrl();
      showAlert("api-config-feedback", "");
      el("api-config-modal").classList.remove("hidden");
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        el(btn.dataset.closeModal).classList.add("hidden");
      });
    });

    el("save-api-url-btn").addEventListener("click", () => {
      try {
        window.Api.setApiUrl(el("api-url-input").value);
        showAlert("api-config-feedback", "Endpoint API berhasil disimpan.", "success");
        setTimeout(() => el("api-config-modal").classList.add("hidden"), 700);
      } catch (err) {
        showAlert("api-config-feedback", err.message, "error");
      }
    });

    // Sidebar + mobile bottom nav
    el("sidebar-nav").addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-item");
      if (btn) navigateTo(btn.dataset.view);
    });
    el("mobile-bottom-nav").addEventListener("click", (e) => {
      const btn = e.target.closest(".mnav-item");
      if (btn) navigateTo(btn.dataset.view);
    });

    // Mobile drawer
    el("mobile-menu-btn").addEventListener("click", () => {
      el("sidebar").classList.add("open");
      el("sidebar-backdrop").classList.remove("hidden");
    });
    el("sidebar-backdrop").addEventListener("click", closeMobileSidebar);

    // Filter drawer toggle
    el("toggle-filter-drawer-btn").addEventListener("click", () => {
      if (S.activeView === "admin-settings") return;
      S.filterBarOpen = !S.filterBarOpen;
      el("filter-bar").classList.toggle("hidden", !S.filterBarOpen);
    });

    // Bell notification -> Admin Data Quality tab
    el("anomaly-bell-btn").addEventListener("click", () => {
      if (!window.Auth.isAdmin()) return;
      S.adminTab = "quality";
      navigateTo("admin-settings");
    });

    // Quick date preset pill
    el("date-preset-select").addEventListener("change", (e) => {
      applyDatePreset(e.target.value);
    });

    // Logout & Refresh
    el("logout-btn").addEventListener("click", () => window.Auth.logout());
    el("refresh-btn").addEventListener("click", () => fetchAndRender({ forceRefresh: true }));
    el("sidebar-refresh-btn").addEventListener("click", () => {
      closeMobileSidebar();
      fetchAndRender({ forceRefresh: true });
    });

    // Admin CSV export
    el("export-csv-btn").addEventListener("click", async () => {
      if (!window.Auth.isAdmin()) return;
      setLoading(true);
      try {
        const res = await window.Api.adminExportCsv(S.filters);
        U.downloadCsv(res.filename || "ibox-gianyar-report.csv", res.csv || "");
      } catch (err) {
        showAlert("global-error", err.message || "Gagal mengunduh laporan CSV.", "error");
      } finally {
        setLoading(false);
      }
    });

    // Connected filters
    [
      ["filter-year", "year"],
      ["filter-month", "month"],
      ["filter-date-start", "dateStart"],
      ["filter-date-end", "dateEnd"],
      ["filter-ero", "ero"],
      ["filter-category", "category"],
    ].forEach(([id, key]) => {
      el(id).addEventListener("change", (e) => {
        S.filters[key] = e.target.value;
        el("date-preset-select").value = "CUSTOM";
        fetchAndRender({ forceRefresh: false });
      });
    });

    el("filter-exclude-anomalies").addEventListener("change", (e) => {
      S.filters.excludeAnomalies = e.target.checked;
      fetchAndRender({ forceRefresh: false });
    });

    el("reset-filters-btn").addEventListener("click", () => {
      S.filters = {
        year: "ALL",
        month: "ALL",
        dateStart: "",
        dateEnd: "",
        ero: "ALL",
        category: "ALL",
        excludeAnomalies: true,
      };
      el("date-preset-select").value = "ALL";
      el("filter-year").value = "ALL";
      el("filter-month").value = "ALL";
      el("filter-date-start").value = "";
      el("filter-date-end").value = "";
      el("filter-ero").value = "ALL";
      el("filter-category").value = "ALL";
      el("filter-exclude-anomalies").checked = true;
      fetchAndRender({ forceRefresh: false });
    });

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && S.token && S.activeView !== "admin-settings") {
        fetchAndRender({ forceRefresh: false, silent: true });
      }
    });
  }

  async function init() {
    bindEvents();
    const restored = await window.Auth.restore();
    if (restored) showAppShell();
    else showLoginView("");
  }

  return { init, showLoginView, stopAutoRefresh };
})();

document.addEventListener("DOMContentLoaded", () => {
  window.App.init();
});
