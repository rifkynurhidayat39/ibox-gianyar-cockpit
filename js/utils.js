/**
 * Utilitas formatting, sanitasi XSS, dan CSV export aman.
 */
window.Utils = (() => {
  const idrFmt = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  });

  const numFmt = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  });

  function formatIDR(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "Rp 0";
    return idrFmt.format(Math.round(n));
  }

  function formatCompactIDR(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "Rp 0";
    const abs = Math.abs(n);
    if (abs >= 1e9) return `Rp ${(n / 1e9).toFixed(2).replace(".", ",")} M`;
    if (abs >= 1e6) return `Rp ${(n / 1e6).toFixed(1).replace(".", ",")} Jt`;
    if (abs >= 1e3) return `Rp ${(n / 1e3).toFixed(0)} Rb`;
    return idrFmt.format(n);
  }

  function formatNum(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "0";
    return numFmt.format(n);
  }

  function formatPct(value, digits = 1) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "0,0%";
    return `${(n * 100).toFixed(digits).replace(".", ",")}%`;
  }

  function formatDateID(isoDate) {
    if (!isoDate) return "-";
    const parts = String(isoDate).split("-");
    if (parts.length !== 3) return escapeHtml(isoDate);
    const [y, m, d] = parts;
    const monthName = window.APP_CONFIG.MONTH_NAMES[Number(m)] || m;
    return `${Number(d)} ${monthName.slice(0, 3)} ${y}`;
  }

  function formatTimestampWITA(isoString) {
    if (!isoString) return "Belum dimuat";
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return String(isoString);
    try {
      return (
        new Intl.DateTimeFormat("id-ID", {
          timeZone: window.APP_CONFIG.TIMEZONE,
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(dt) + " WITA"
      );
    } catch (_) {
      return dt.toLocaleString("id-ID");
    }
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function csvSafeCell(val) {
    let s = String(val ?? "");
    // Proteksi CSV formula injection
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function downloadCsv(filename, csvText) {
    const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function initials(name) {
    const parts = String(name || "IB").trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function rankClass(rank) {
    if (rank === 1) return "rank-1";
    if (rank === 2) return "rank-2";
    if (rank === 3) return "rank-3";
    return "";
  }

  return {
    formatIDR,
    formatCompactIDR,
    formatNum,
    formatPct,
    formatDateID,
    formatTimestampWITA,
    escapeHtml,
    csvSafeCell,
    downloadCsv,
    initials,
    rankClass,
  };
})();
