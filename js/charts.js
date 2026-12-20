/**
 * Wrapper Chart.js theme-aware (Light / Dark) dengan desain modern
 * mengikuti referensi area chart halus & gradient lembut.
 */
window.Charts = (() => {
  const registry = new Map();

  function cssVar(name, fallback) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function themeColors() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    return {
      isDark,
      line: cssVar("--chart-line", isDark ? "#5b8cff" : "#2f62f0"),
      fillTop: cssVar("--chart-fill-top", isDark ? "rgba(91,140,255,0.28)" : "rgba(47,98,240,0.18)"),
      fillBottom: cssVar("--chart-fill-bottom", "rgba(47,98,240,0.01)"),
      grid: cssVar("--chart-grid", isDark ? "#1f2940" : "#edf0f7"),
      tick: cssVar("--chart-tick", isDark ? "#94a3b8" : "#64748b"),
      tooltipBg: isDark ? "#171f31" : "#ffffff",
      tooltipText: isDark ? "#f1f5f9" : "#111827",
      tooltipBorder: isDark ? "#313f5e" : "#e6eaf2",
      surface: cssVar("--bg-surface", isDark ? "#121826" : "#ffffff"),
      palette: ["#3b82f6", "#7c4dff", "#f07427", "#16a34a", "#f26522", "#64748b", "#0ea5e9", "#ec4899"],
    };
  }

  function destroyAll() {
    registry.forEach((chart) => {
      try { chart.destroy(); } catch (_) {}
    });
    registry.clear();
  }

  function destroy(id) {
    const existing = registry.get(id);
    if (existing) {
      try { existing.destroy(); } catch (_) {}
      registry.delete(id);
    }
  }

  function baseTooltip(tc, labelCb) {
    return {
      backgroundColor: tc.tooltipBg,
      titleColor: tc.tick,
      bodyColor: tc.tooltipText,
      borderColor: tc.tooltipBorder,
      borderWidth: 1,
      padding: 11,
      cornerRadius: 10,
      displayColors: true,
      boxWidth: 8,
      boxHeight: 8,
      usePointStyle: true,
      titleFont: { size: 11, weight: "500" },
      bodyFont: { size: 13, weight: "700" },
      callbacks: { label: labelCb },
    };
  }

  function render(id, buildConfig) {
    if (typeof window.Chart === "undefined") return;
    const canvas = document.getElementById(id);
    if (!canvas) return;
    destroy(id);
    const ctx = canvas.getContext("2d");
    const chart = new window.Chart(ctx, buildConfig(ctx, themeColors()));
    registry.set(id, chart);
  }

  function lineSalesTrend(canvasId, series) {
    const labels = series.map((d) => window.Utils.formatDateID(d.date));
    const values = series.map((d) => d.value);
    render(canvasId, (ctx, tc) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 260);
      grad.addColorStop(0, tc.fillTop);
      grad.addColorStop(1, tc.fillBottom);

      return {
        type: "line",
        data: {
          labels,
          datasets: [
            {
              label: "Total Sales",
              data: values,
              borderColor: tc.line,
              backgroundColor: grad,
              borderWidth: 2.5,
              fill: true,
              tension: 0.36,
              pointRadius: series.length > 28 ? 0 : 3.5,
              pointHoverRadius: 6,
              pointBackgroundColor: tc.surface,
              pointBorderColor: tc.line,
              pointBorderWidth: 2.5,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: "index", intersect: false },
          plugins: {
            legend: { display: false },
            tooltip: baseTooltip(tc, (c) => ` ${window.Utils.formatIDR(c.parsed.y)}`),
          },
          scales: {
            x: {
              grid: { display: false },
              border: { display: false },
              ticks: { color: tc.tick, maxTicksLimit: 8, font: { size: 11 } },
            },
            y: {
              grid: { color: tc.grid },
              border: { display: false },
              ticks: {
                color: tc.tick,
                font: { size: 11 },
                callback: (v) => window.Utils.formatCompactIDR(v),
              },
            },
          },
        },
      };
    });
  }

  function barHorizontal(canvasId, labels, values, label, isCurrency = true) {
    render(canvasId, (_ctx, tc) => ({
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label,
            data: values,
            backgroundColor: labels.map((_, i) => tc.palette[i % tc.palette.length]),
            borderRadius: 6,
            maxBarThickness: 28,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: baseTooltip(tc, (c) =>
            isCurrency
              ? ` ${window.Utils.formatIDR(c.parsed.x)}`
              : ` ${window.Utils.formatNum(c.parsed.x)}`
          ),
        },
        scales: {
          x: {
            grid: { color: tc.grid },
            border: { display: false },
            ticks: {
              color: tc.tick,
              font: { size: 11 },
              callback: (v) =>
                isCurrency ? window.Utils.formatCompactIDR(v) : window.Utils.formatNum(v),
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: tc.tick, font: { size: 11.5, weight: "600" } },
          },
        },
      },
    }));
  }

  function doughnutCategories(canvasId, items, isCurrency = true) {
    render(canvasId, (_ctx, tc) => ({
      type: "doughnut",
      data: {
        labels: items.map((i) => i.label),
        datasets: [
          {
            data: items.map((i) => i.value),
            backgroundColor: tc.palette.slice(0, Math.max(items.length, 1)),
            borderWidth: 2,
            borderColor: tc.surface,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "66%",
        plugins: {
          legend: {
            position: "right",
            labels: { color: tc.tick, boxWidth: 10, usePointStyle: true, font: { size: 11.5 }, padding: 12 },
          },
          tooltip: baseTooltip(tc, (c) =>
            isCurrency
              ? ` ${c.label}: ${window.Utils.formatIDR(c.parsed)}`
              : ` ${c.label}: ${window.Utils.formatNum(c.parsed)}`
          ),
        },
      },
    }));
  }

  function stackedBar(canvasId, labels, datasets, isCurrency = false) {
    render(canvasId, (_ctx, tc) => ({
      type: "bar",
      data: {
        labels,
        datasets: datasets.map((ds, i) => ({
          ...ds,
          backgroundColor: ds.color || tc.palette[i % tc.palette.length],
          borderRadius: 5,
          maxBarThickness: 34,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: { color: tc.tick, boxWidth: 10, usePointStyle: true, font: { size: 11.5 } },
          },
          tooltip: baseTooltip(tc, (c) =>
            isCurrency
              ? ` ${c.dataset.label}: ${window.Utils.formatIDR(c.parsed.y)}`
              : ` ${c.dataset.label}: ${window.Utils.formatNum(c.parsed.y)}`
          ),
        },
        scales: {
          x: {
            stacked: true,
            grid: { display: false },
            border: { display: false },
            ticks: { color: tc.tick, font: { size: 11.5, weight: "600" } },
          },
          y: {
            stacked: true,
            grid: { color: tc.grid },
            border: { display: false },
            ticks: {
              color: tc.tick,
              font: { size: 11 },
              callback: (v) =>
                isCurrency ? window.Utils.formatCompactIDR(v) : window.Utils.formatNum(v),
            },
          },
        },
      },
    }));
  }

  return {
    destroyAll,
    destroy,
    lineSalesTrend,
    barHorizontal,
    doughnutCategories,
    stackedBar,
  };
})();
