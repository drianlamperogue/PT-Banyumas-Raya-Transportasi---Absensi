/**
 * Admin Panel Application
 * Clean, scalable, and maintainable code for PT Transportasi Banyumas Raya
 */

const AdminApp = (function () {
  "use strict";

  // Configuration constants
  const CONFIG = {
    API_BASE: "api/",
    ENDPOINTS: {
      ADMIN_DATA: "admin_data.php",
      EDIT_KETERANGAN: "edit_keterangan.php",
      HAPUS_MASSAL: "hapus_absensi_massal.php",
      EXPORT_EXCEL: "export_excel.php",
      KORIDOR: "koridor.php",
    },
    REDIRECT_UNAUTHORIZED: "index.html",
    AUTO_REFRESH_INTERVAL: 30000,
  };

  // DOM Element cache
  let elements = {};

  // State management
  let state = {
    currentUser: null,
    selectedDate: null,
    refreshTimerId: null,
    clockTimerId: null,
    currentData: [], // Store current attendance data for export
  };

  /**
   * ConfirmDialog Module
   * Reusable confirmation dialog with Promise-based API
   */
  const ConfirmDialog = {
    elements: null,

    /**
     * Initialize dialog elements
     * @returns {Object} Cached DOM elements
     */
    init() {
      if (this.elements) return this.elements;

      this.elements = {
        overlay: document.getElementById("confirmDialog"),
        box: null,
        icon: null,
        title: document.getElementById("confirmTitle"),
        subtitle: document.getElementById("confirmSubtitle"),
        message: document.getElementById("confirmMessage"),
        highlight: document.getElementById("confirmHighlight"),
        btnCancel: document.getElementById("confirmCancel"),
        btnAction: document.getElementById("confirmAction"),
      };

      this.elements.box = this.elements.overlay?.querySelector(
        ".confirm-dialog__box",
      );
      this.elements.icon = this.elements.overlay?.querySelector(
        ".confirm-dialog__icon",
      );

      // Event listeners
      this.elements.btnCancel?.addEventListener("click", () =>
        this._resolve(false),
      );
      this.elements.btnAction?.addEventListener("click", () =>
        this._resolve(true),
      );
      this.elements.overlay?.addEventListener("click", (e) => {
        if (e.target === this.elements.overlay) this._resolve(false);
      });

      // ESC key listener
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          this.elements.overlay?.classList.contains("confirm-dialog--active")
        ) {
          this._resolve(false);
        }
      });

      return this.elements;
    },

    /**
     * Current promise resolver
     * @private
     */
    _resolver: null,

    /**
     * Show confirmation dialog
     * @param {Object} options - Dialog configuration
     * @param {string} options.title - Dialog title
     * @param {string} options.subtitle - Dialog subtitle
     * @param {string} options.message - Main message
     * @param {string} [options.highlight] - Highlighted text (optional)
     * @param {string} [options.variant='danger'] - Variant: danger|warning|success|info
     * @param {string} [options.confirmText='Hapus'] - Confirm button text
     * @param {string} [options.cancelText='Batal'] - Cancel button text
     * @returns {Promise<boolean>} User's choice (true = confirmed, false = cancelled)
     */
    show({
      title = "Konfirmasi",
      subtitle = "",
      message = "",
      highlight = "",
      variant = "danger",
      confirmText = "Hapus",
      cancelText = "Batal",
    } = {}) {
      const els = this.init();
      if (!els?.overlay) {
        console.warn("ConfirmDialog: Overlay not found");
        return Promise.resolve(false);
      }

      // Reset classes
      els.overlay.className = "confirm-dialog";
      els.overlay.classList.add(
        `confirm-dialog--${variant}`,
        "confirm-dialog--active",
      );

      // Set content
      els.title.textContent = title;
      els.subtitle.textContent = subtitle;
      els.message.textContent = message;

      // Icon based on variant
      const icons = {
        danger: "⚠️",
        warning: "⚠️",
        success: "✓",
        info: "ℹ️",
      };
      els.icon.textContent = icons[variant] || icons.info;

      // Highlight
      if (highlight) {
        els.highlight.textContent = highlight;
        els.highlight.classList.remove("input-hidden");
      } else {
        els.highlight.classList.add("input-hidden");
      }

      // Button text
      els.btnAction.textContent = confirmText;
      els.btnCancel.textContent = cancelText;

      return new Promise((resolve) => {
        this._resolver = resolve;
      });
    },

    /**
     * Resolve the promise and close dialog
     * @param {boolean} value - User's choice
     * @private
     */
    _resolve(value) {
      if (this.elements?.overlay) {
        this.elements.overlay.classList.remove("confirm-dialog--active");
      }
      if (this._resolver) {
        this._resolver(value);
        this._resolver = null;
      }
    },
  };

  /**
   * ToastNotification Module
   * Reusable toast notification system with queue and positioning
   * Follows clean code and scalability principles
   */
  const ToastNotification = {
    container: null,
    queue: [],
    maxVisible: 3,
    autoDismissDelay: 2000,
    dismissAnimationDelay: 300,

    /**
     * Get or create toast container
     * @returns {HTMLElement} Container element
     */
    getContainer() {
      if (!this.container) {
        this.container = document.createElement("div");
        this.container.className = "toast-notification-container";
        document.body.appendChild(this.container);
      }
      return this.container;
    },

    /**
     * Show toast notification
     * @param {Object} options - Toast configuration
     * @param {string} options.message - Message to display
     * @param {string} [options.type='info'] - Type: success|error|warning|info
     * @param {number} [options.duration] - Custom duration in ms (0 = no auto-dismiss)
     * @returns {HTMLElement} Toast element
     */
    show({ message, type = "info", duration = this.autoDismissDelay } = {}) {
      if (!message) {
        console.warn("ToastNotification: Message is required");
        return null;
      }

      const toast = this.createToast(message, type);
      const container = this.getContainer();

      // Add to queue
      this.queue.push({ toast, duration });

      // Render if under max visible
      if (this.queue.length <= this.maxVisible) {
        this.renderToast(toast, container);
      }

      // Auto dismiss
      if (duration > 0) {
        const dismissTimeout = setTimeout(() => {
          this.dismiss(toast);
        }, duration);

        toast.dataset.timeoutId = dismissTimeout;

        // Click to dismiss
        toast.addEventListener("click", () => {
          clearTimeout(parseInt(toast.dataset.timeoutId));
          this.dismiss(toast);
        });
      }

      return toast;
    },

    /**
     * Create toast element
     * @param {string} message - Message content
     * @param {string} type - Toast type
     * @returns {HTMLElement} Toast element
     */
    createToast(message, type) {
      const toast = document.createElement("div");
      toast.className = `toast-notification toast-notification--${type}`;
      toast.setAttribute("role", "alert");
      toast.innerHTML = `
        <span class="toast-notification__icon" aria-hidden="true"></span>
        <span class="toast-notification__content">${this.escapeHtml(message)}</span>
      `;
      return toast;
    },

    /**
     * Render toast to container
     * @param {HTMLElement} toast - Toast element
     * @param {HTMLElement} container - Container element
     */
    renderToast(toast, container) {
      container.appendChild(toast);

      // Trigger reflow for animation
      toast.offsetHeight;
      toast.classList.add("toast-notification--visible");
    },

    /**
     * Dismiss specific toast
     * @param {HTMLElement} toast - Toast element to dismiss
     */
    dismiss(toast) {
      if (toast.dataset.dismissing) return;
      toast.dataset.dismissing = "true";

      const timeoutId = parseInt(toast.dataset.timeoutId);
      if (timeoutId) clearTimeout(timeoutId);

      toast.classList.remove("toast-notification--visible");
      toast.classList.add("toast-notification--dismissed");

      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }

        // Remove from queue
        const index = this.queue.findIndex((item) => item.toast === toast);
        if (index > -1) {
          this.queue.splice(index, 1);
        }

        // Render next in queue if any
        this.renderNextInQueue();
      }, this.dismissAnimationDelay);
    },

    /**
     * Render next toast in queue if available
     */
    renderNextInQueue() {
      if (this.queue.length > 0) {
        const nextItem = this.queue[this.queue.length - 1];
        const container = this.getContainer();
        this.renderToast(nextItem.toast, container);

        if (nextItem.duration > 0) {
          const dismissTimeout = setTimeout(() => {
            this.dismiss(nextItem.toast);
          }, nextItem.duration);
          nextItem.toast.dataset.timeoutId = dismissTimeout;
        }
      }
    },

    /**
     * Dismiss all toasts immediately
     */
    dismissAll() {
      this.queue.forEach((item) => {
        const timeoutId = parseInt(item.toast.dataset.timeoutId);
        if (timeoutId) clearTimeout(timeoutId);
        if (item.toast.parentNode) {
          item.toast.parentNode.removeChild(item.toast);
        }
      });
      this.queue = [];
    },

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },
  };

  /**
   * Initialize the application
   */
  function init() {
    cacheElements();
    validateAuthentication();
    initializeDateFilter();
    startClock();
    loadData();
    setupAutoRefresh();
  }

  /**
   * Cache DOM elements for performance
   */
  function cacheElements() {
    elements = {
      jamRealtime: document.getElementById("jamRealtime"),
      filterTanggal: document.getElementById("filterTanggal"),
      tipeHapus: document.getElementById("tipeHapus"),
      inputHapusHari: document.getElementById("inputHapusHari"),
      inputHapusMinggu: document.getElementById("inputHapusMinggu"),
      inputHapusBulan: document.getElementById("inputHapusBulan"),
      tabelAbsensi: document.getElementById("tabelAbsensi"),
    };
  }

  /**
   * Validate user authentication
   */
  function validateAuthentication() {
    try {
      const userJson = localStorage.getItem("user");
      state.currentUser = userJson ? JSON.parse(userJson) : null;

      if (!state.currentUser || state.currentUser.departemen !== "Admin") {
        window.location.href = CONFIG.REDIRECT_UNAUTHORIZED;
        return;
      }
    } catch (error) {
      console.error("Authentication error:", error);
      window.location.href = CONFIG.REDIRECT_UNAUTHORIZED;
    }
  }

  /**
   * Initialize date filter with today's date
   */
  function initializeDateFilter() {
    const today = new Date();
    const formattedDate = formatDate(today);
    elements.filterTanggal.value = formattedDate;
    state.selectedDate = formattedDate;

    elements.filterTanggal.addEventListener("change", handleDateChange);
  }

  /**
   * Format date to YYYY-MM-DD
   */
  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  /**
   * Handle date filter change
   */
  function handleDateChange() {
    state.selectedDate = elements.filterTanggal.value;
    loadData();
  }

  /**
   * Start real-time clock
   */
  function startClock() {
    updateClock();
    state.clockTimerId = setInterval(updateClock, 1000);
  }

  /**
   * Update clock display
   */
  function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");
    elements.jamRealtime.textContent = `${hours}:${minutes}:${seconds}`;
  }

  /**
   * Setup auto-refresh for data
   */
  function setupAutoRefresh() {
    state.refreshTimerId = setInterval(loadData, CONFIG.AUTO_REFRESH_INTERVAL);
  }

  /**
   * Load attendance data from API
   */
  async function loadData() {
    if (!state.selectedDate) return;

    renderLoading();

    try {
      const response = await fetch(
        `${CONFIG.API_BASE}${CONFIG.ENDPOINTS.ADMIN_DATA}?tanggal=${state.selectedDate}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      renderData(result);
    } catch (error) {
      console.error("Error loading data:", error);
      renderError();
    }
  }

  /**
   * Render loading state
   */
  function renderLoading() {
    elements.tabelAbsensi.innerHTML = `
      <tr class="loading-row">
        <td colspan="12">⏳ Menarik data dari server...</td>
      </tr>
    `;
  }

  /**
   * Render error state
   */
  function renderError() {
    elements.tabelAbsensi.innerHTML = `
      <tr class="error-row">
        <td colspan="12">Gagal memuat data dari database.</td>
      </tr>
    `;
  }

  /**
   * Group attendance data by koridor
   */
  function groupByKoridor(data) {
    return data.reduce((groups, row) => {
      const koridorName = row.koridor_nama || row.koridor || "Tidak Ada";
      if (!groups[koridorName]) {
        groups[koridorName] = [];
      }
      groups[koridorName].push(row);
      return groups;
    }, {});
  }

  /**
   * Render attendance data grouped by koridor
   */
  function renderData(result) {
    elements.tabelAbsensi.innerHTML = "";

    // Store data for export
    state.currentData = result.data || [];

    // Clear cache before rendering new data
    clearKeteranganCache();

    // Update stat cards
    updateStatCards(result.data || []);

    if (!result.data || result.data.length === 0) {
      renderEmptyState();
      return;
    }

    // Group data by koridor
    const groupedData = groupByKoridor(result.data);

    // Render each koridor group
    Object.keys(groupedData)
      .sort()
      .forEach((koridorName) => {
        const rows = groupedData[koridorName];

        // Add koridor header
        const headerTr = document.createElement("tr");
        headerTr.className = "koridor-group-header";
        headerTr.innerHTML = `<td colspan="12" class="koridor-header-cell">Koridor : ${escapeHtml(koridorName || "Tidak Ada")}</td>`;
        elements.tabelAbsensi.appendChild(headerTr);

        // Render rows for this koridor
        rows.forEach((row) => {
          // Populate cache
          if (row.keterangan !== undefined) {
            updateKeteranganCache(row.id_absensi, row.keterangan);
          }

          const tr = createAttendanceRow(row);
          elements.tabelAbsensi.appendChild(tr);
        });
      });
  }

  /**
   * Render empty state
   */
  function renderEmptyState() {
    elements.tabelAbsensi.innerHTML = `
      <tr class="empty-row">
        <td colspan="12">Tidak ada aktivitas absensi pada tanggal ini.</td>
      </tr>
    `;
    updateStatCards([]);
  }

  /**
   * Update stat cards with attendance statistics
   */
  function updateStatCards(data) {
    try {
      // Calculate statistics
      const totalRecords = data.length;
      const masukCount = data.filter(
        (row) => row.waktu_masuk && row.waktu_masuk.trim(),
      ).length;
      const keluarCount = data.filter(
        (row) => row.waktu_keluar && row.waktu_keluar.trim(),
      ).length;
      const belumCount = totalRecords - masukCount;

      // Update DOM elements
      const statMasuk = document.getElementById("statMasuk");
      const statKeluar = document.getElementById("statKeluar");
      const statBelum = document.getElementById("statBelum");
      const statTotal = document.getElementById("statTotal");

      if (statMasuk) {
        statMasuk.textContent = masukCount;
        animateStatUpdate(statMasuk);
      }
      if (statKeluar) {
        statKeluar.textContent = keluarCount;
        animateStatUpdate(statKeluar);
      }
      if (statBelum) {
        statBelum.textContent = belumCount;
        animateStatUpdate(statBelum);
      }
      if (statTotal) {
        statTotal.textContent = totalRecords;
        animateStatUpdate(statTotal);
      }
    } catch (error) {
      console.error("Error updating stat cards:", error);
    }
  }

  /**
   * Animate stat card number update
   */
  function animateStatUpdate(element) {
    element.style.animation = "none";
    setTimeout(() => {
      element.style.animation =
        "slideUp 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)";
    }, 10);
  }

  /**
   * Create attendance table row
   */
  function createAttendanceRow(row) {
    const tr = document.createElement("tr");
    const statusInfo = getStatusInfo(row);
    const lemburBadge = getLemburBadge(row);
    const fotoKeluarUI = renderFotoKeluar(row);
    const keteranganHTML = renderKeterangan(row);

    tr.innerHTML = `
      <td><strong>${escapeHtml(row.id_karyawan)}</strong></td>
      <td>${escapeHtml(row.nama_karyawan)}</td>
      <td class="cell-departemen-shift">
        <div class="departemen-shift-wrapper">
          <div class="departemen-shift-info">
            ${escapeHtml(row.departemen) || "-"}
            <br><small class="text-danger">${row.shift ? "Shift " + escapeHtml(row.shift) : ""}</small>
            ${lemburBadge}
          </div>
          <button onclick="AdminApp.editDepartemenShift(${row.id_absensi})" class="btn-edit" title="Edit Departemen & Shift">
            <span class="btn-edit__icon">✏️</span>
            <span class="btn-edit__label">Edit</span>
          </button>
        </div>
      </td>
      <td class="cell-koridor">${renderKoridor(row)}</td>
      <td class="cell-monospace success">${row.waktu_masuk || "-"}</td>
      <td class="cell-monospace danger">${row.waktu_keluar || "-"}</td>
      <td>${escapeHtml(row.lokasi_masuk) || "-"}</td>
      <td class="cell-keterangan">
        ${keteranganHTML}
        <button onclick="AdminApp.editKeterangan(${row.id_absensi})" class="btn-edit">
          <span class="btn-edit__icon">✏️</span>
          <span class="btn-edit__label">Edit</span>
        </button>
      </td>
      <td><span class="badge ${statusInfo.class}">${statusInfo.text}</span></td>
      <td>${renderFotoMasuk(row)}</td>
      <td class="text-center">${fotoKeluarUI}</td>
      <td class="text-center">${renderDeleteButton(row)}</td>
    `;

    return tr;
  }

  /**
   * Get status information
   */
  function getStatusInfo(row) {
    if (row.waktu_masuk) {
      return { class: "hadir", text: "Hadir" };
    }
    return { class: "belum", text: "Belum Absen" };
  }

  /**
   * Get lembur badge HTML
   */
  function getLemburBadge(row) {
    if (row.is_lembur == 1 || row.is_lembur == "1") {
      const isLongshift = row.shift === "Longshift";
      const label = isLongshift ? "LONGSHIFT" : "LEMBUR";
      const bgColor = isLongshift ? "#9C27B0" : "#FF9800";
      const extraClass = isLongshift ? "badge-longshift" : "";

      return `<br><span class="badge-lembur ${extraClass}" style="background: ${bgColor}">${escapeHtml(label)}</span>`;
    }
    return "";
  }

  /**
   * Render koridor and bus info with edit button
   * Displays user-friendly koridor name even if database stores kode_koridor
   */
  function renderKoridor(row) {
    if (row.koridor) {
      // Prefer the stored koridor name from API, fallback to lookup by code
      const koridorDisplay =
        row.koridor_nama ||
        KoridorArmada.getKoridorDisplayName(row.koridor) ||
        row.koridor;

      return `
        <div class="koridor-armada-wrapper">
          <div class="koridor-armada-info">
            <strong>${escapeHtml(koridorDisplay)}</strong><br>${escapeHtml(row.no_bis)}
          </div>
          <button onclick="AdminApp.editKoridorArmada(${row.id_absensi})" class="btn-edit" title="Edit Koridor & Armada">
            <span class="btn-edit__icon">✏️</span>
            <span class="btn-edit__label">Edit</span>
          </button>
        </div>
      `;
    }
    return `- <button onclick="AdminApp.editKoridorArmada(${row.id_absensi})" class="btn-edit" title="Tambah Koridor & Armada">
      <span class="btn-edit__icon">➕</span>
      <span class="btn-edit__label">Tambah</span>
    </button>`;
  }

  /**
   * Render keterangan with fallback
   */
  function renderKeterangan(row) {
    if (row.keterangan) {
      return `<div class="keterangan-content">${escapeHtml(row.keterangan)}</div>`;
    }
    return '<div class="keterangan-content"><span class="text-placeholder">-</span></div>';
  }

  /**
   * Render foto masuk
   */
  function renderFotoMasuk(row) {
    if (row.foto_masuk) {
      const safeUrl = escapeHtml(row.foto_masuk);
      return `<img src="${safeUrl}" onclick="window.open('${safeUrl}')" alt="Masuk" style="width:50px; cursor:pointer;">`;
    }
    return "-";
  }

  /**
   * Render foto keluar with multiple states
   */
  function renderFotoKeluar(row) {
    if (row.foto_keluar && row.foto_keluar !== "") {
      const safeUrl = escapeHtml(row.foto_keluar);
      return `<img src="${safeUrl}" onclick="window.open('${safeUrl}')" alt="Keluar" style="width:50px; cursor:pointer;">`;
    } else if (row.waktu_keluar) {
      return `<span class="foto-keluar-sistem">Sistem<br>(Auto)</span>`;
    }
    return "-";
  }

  /**
   * Render delete button with professional styling
   */
  function renderDeleteButton(row) {
    return `
      <button onclick="AdminApp.hapusData(${row.id_absensi})" class="btn-delete" title="Hapus Data ${escapeHtml(row.nama_karyawan)}">
        <span class="btn-delete__icon">🗑️</span>
        <span class="btn-delete__label">Hapus</span>
      </button>
    `;
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text) {
    if (!text) return "";
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * EditKeteranganModal Module
   * Custom modal for editing keterangan with better UX
   * Supports long text up to 2000 characters
   */
  const EditKeteranganModal = {
    elements: null,
    currentIdAbsensi: null,
    charCountElement: null,
    charWarningElement: null,
    textareaElement: null,
    MAX_LENGTH: 2000,
    WARNING_THRESHOLD: 1800, // Show warning at 90%

    /**
     * Initialize modal elements
     * @returns {Object} Cached DOM elements
     */
    init() {
      if (this.elements) return this.elements;

      this.elements = {
        overlay: document.getElementById("editKeteranganModal"),
        textarea: document.getElementById("inputKeteranganEdit"),
        charCount: document.getElementById("charCount"),
        charWarning: document.getElementById("charWarning"),
      };

      this.textareaElement = this.elements.textarea;
      this.charCountElement = this.elements.charCount;
      this.charWarningElement = this.elements.charWarning;

      // Character counter with warning
      this.textareaElement?.addEventListener("input", () => {
        const count = this.textareaElement.value.length;
        this.charCountElement.textContent = count;

        // Show warning when approaching limit
        if (count >= this.WARNING_THRESHOLD) {
          this.charWarningElement.style.display = "inline";
        } else {
          this.charWarningElement.style.display = "none";
        }

        // Add pulse animation when there's content
        const saveButton = document.querySelector(".btn-save-keterangan");
        if (saveButton) {
          if (this.textareaElement.value.trim().length > 0) {
            saveButton.classList.add("has-content");
          } else {
            saveButton.classList.remove("has-content");
          }
        }
      });

      // Close on overlay click
      this.elements.overlay?.addEventListener("click", (e) => {
        if (e.target === this.elements.overlay) {
          this.close();
        }
      });

      // Close on ESC key
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          this.elements.overlay?.classList.contains("active")
        ) {
          this.close();
        }
      });

      // Ctrl+Enter to save (textarea needs this instead of just Enter)
      this.textareaElement?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && e.ctrlKey) {
          e.preventDefault();
          saveEditKeterangan();
        }
      });

      return this.elements;
    },

    /**
     * Open modal with current keterangan
     * @param {number} idAbsensi - Attendance ID
     * @param {string} currentKeterangan - Current keterangan value
     */
    open(idAbsensi, currentKeterangan) {
      const els = this.init();
      if (!els?.overlay) {
        console.warn("EditKeteranganModal: Modal not found");
        return;
      }

      this.currentIdAbsensi = idAbsensi;
      this.textareaElement.value = currentKeterangan || "";
      this.charCountElement.textContent = (currentKeterangan || "").length;

      // Reset warning
      this.charWarningElement.style.display = "none";

      // Reset input state
      this.textareaElement.classList.remove(
        "modal-edit-keterangan__textarea--error",
        "modal-edit-keterangan__textarea--success",
      );

      // Show modal
      this.elements.overlay.classList.add("active");

      // Focus textarea after animation
      setTimeout(() => {
        this.textareaElement.focus();
        // Don't select all text for textarea (user might want to append)
        this.textareaElement.setSelectionRange(
          this.textareaElement.value.length,
          this.textareaElement.value.length,
        );
      }, 100);
    },

    /**
     * Close modal
     */
    close() {
      if (this.elements?.overlay) {
        this.elements.overlay.classList.remove("active");
        this.currentIdAbsensi = null;
      }
    },

    /**
     * Get current input value
     * @returns {string} Input value
     */
    getValue() {
      return this.textareaElement?.value || "";
    },

    /**
     * Set input validation state
     * @param {string} state - 'error', 'success', or 'default'
     */
    setValidationState(state) {
      this.textareaElement.classList.remove(
        "modal-edit-keterangan__textarea--error",
        "modal-edit-keterangan__textarea--success",
      );

      if (state === "error") {
        this.textareaElement.classList.add(
          "modal-edit-keterangan__textarea--error",
        );
      } else if (state === "success") {
        this.textareaElement.classList.add(
          "modal-edit-keterangan__textarea--success",
        );
      }
    },

    /**
     * Get current ID being edited
     * @returns {number} ID Absensi
     */
    getCurrentId() {
      return this.currentIdAbsensi;
    },
  };

  /**
   * Edit keterangan handler with custom modal and toast notification
   * Uses clean code principles: single responsibility, error handling, user feedback
   */
  async function editKeterangan(idAbsensi) {
    try {
      // Get current data from cache
      const currentData = getCurrentKeterangan(idAbsensi);

      // Open custom modal instead of prompt
      EditKeteranganModal.open(idAbsensi, currentData.keterangan);
    } catch (error) {
      console.error("Error opening edit modal:", error);
      ToastNotification.show({
        message: "Gagal membuka form edit. Silakan coba lagi.",
        type: "error",
      });
    }
  }

  /**
   * Save edited keterangan from modal
   * Clean code: proper validation, error handling, and logging
   */
  async function saveEditKeterangan() {
    const idAbsensi = EditKeteranganModal.getCurrentId();

    // Validate ID
    if (
      !idAbsensi ||
      idAbsensi === "" ||
      idAbsensi === null ||
      idAbsensi === undefined
    ) {
      ToastNotification.show({
        message: "ID absensi tidak valid. Silakan coba lagi.",
        type: "error",
      });
      return;
    }

    const newKeterangan = EditKeteranganModal.getValue();

    // Validate input - check if only whitespace
    const trimmedKeterangan = newKeterangan.trim();

    if (newKeterangan.length > 0 && trimmedKeterangan.length === 0) {
      EditKeteranganModal.setValidationState("error");
      ToastNotification.show({
        message: "Keterangan tidak boleh hanya berisi spasi",
        type: "warning",
      });
      return;
    }

    try {
      // Show loading toast
      const loadingToast = ToastNotification.show({
        message: "Menyimpan keterangan...",
        type: "info",
        duration: 0, // No auto-dismiss for loading
      });

      // Prepare request data with proper type casting
      const requestData = {
        id_absensi: Number(idAbsensi), // Ensure integer for API
        keterangan: trimmedKeterangan,
      };

      // Make API request
      const response = await fetch(
        `${CONFIG.API_BASE}${CONFIG.ENDPOINTS.EDIT_KETERANGAN}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestData),
        },
      );

      // Dismiss loading toast
      if (loadingToast) {
        ToastNotification.dismiss(loadingToast);
      }

      // Handle HTTP errors
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      // Parse response
      let result;
      try {
        result = await response.json();
      } catch (parseError) {
        throw new Error("Invalid JSON response from server");
      }

      if (result.status === "success") {
        // Show success state in input
        EditKeteranganModal.setValidationState("success");

        ToastNotification.show({
          message: "✓ Keterangan berhasil diperbarui",
          type: "success",
        });

        // Update local cache
        updateKeteranganCache(idAbsensi, trimmedKeterangan);

        // Close modal and reload data
        setTimeout(() => {
          EditKeteranganModal.close();
          loadData();
        }, 500); // Small delay for UX
      } else {
        EditKeteranganModal.setValidationState("error");
        ToastNotification.show({
          message: `Gagal menyimpan: ${result.message || "Unknown error"}`,
          type: "error",
        });
      }
    } catch (error) {
      console.error("[EditKeterangan] Error saving keterangan:", error);
      EditKeteranganModal.setValidationState("error");
      ToastNotification.show({
        message: "Kesalahan koneksi jaringan. Periksa koneksi server Anda.",
        type: "error",
      });
    }
  }

  /**
   * Close edit keterangan modal
   */
  function closeEditKeteranganModal() {
    EditKeteranganModal.close();
  }

  /**
   * Local cache for keterangan data (performance optimization)
   */
  let keteranganCache = {};

  /**
   * Get current keterangan from cache or table
   * @param {number} idAbsensi - Attendance ID
   * @returns {Object} Object with id_absensi and keterangan
   */
  function getCurrentKeterangan(idAbsensi) {
    // Return from cache if available
    if (keteranganCache[idAbsensi] !== undefined) {
      return {
        id_absensi: idAbsensi,
        keterangan: keteranganCache[idAbsensi],
      };
    }

    // Fallback: try to extract from DOM
    return {
      id_absensi: idAbsensi,
      keterangan: "",
    };
  }

  /**
   * Update keterangan cache
   * @param {number} idAbsensi - Attendance ID
   * @param {string} keterangan - New keterangan value
   */
  function updateKeteranganCache(idAbsensi, keterangan) {
    keteranganCache[idAbsensi] = keterangan;
  }

  /**
   * Clear keterangan cache (called on data reload)
   */
  function clearKeteranganCache() {
    keteranganCache = {};
  }

  /**
   * Toggle input for mass deletion
   */
  function toggleInputHapus() {
    const tipe = elements.tipeHapus.value;

    // Hide all inputs
    elements.inputHapusHari.classList.add("input-hidden");
    elements.inputHapusMinggu.classList.add("input-hidden");
    elements.inputHapusBulan.classList.add("input-hidden");

    // Show selected input
    if (tipe === "hari") {
      elements.inputHapusHari.classList.remove("input-hidden");
    } else if (tipe === "minggu") {
      elements.inputHapusMinggu.classList.remove("input-hidden");
    } else if (tipe === "bulan") {
      elements.inputHapusBulan.classList.remove("input-hidden");
    }
  }

  /**
   * Mass deletion handler
   */
  async function hapusMassal() {
    const tipe = elements.tipeHapus.value;

    if (!tipe) {
      showAlert(
        "Silakan pilih kategori hapus (Hari/Minggu/Bulan) terlebih dahulu!",
        "warning",
      );
      return;
    }

    const nilai = getNilaiHapus(tipe);

    if (!nilai) {
      showAlert(
        "Silakan isi inputan kalender yang ingin dihapus terlebih dahulu!",
        "warning",
      );
      return;
    }

    const labelKonfirmasi = getLabelKonfirmasi(tipe, nilai);

    const confirmed = await ConfirmDialog.show({
      title: "Peringatan!",
      subtitle: "Tindakan ini tidak dapat dibatalkan",
      message:
        "Apakah Anda YAKIN ingin menghapus SEMUA data absensi pada periode berikut?",
      highlight: labelKonfirmasi,
      variant: "danger",
      confirmText: "Ya, Hapus Semua",
      cancelText: "Batal",
    });

    if (!confirmed) return;

    try {
      const response = await fetch(
        `${CONFIG.API_BASE}${CONFIG.ENDPOINTS.HAPUS_MASSAL}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ tipe, nilai }),
        },
      );

      const result = await response.json();

      if (result.status === "success") {
        showAlert(result.message, "success");
        loadData();
        resetHapusForm();
      } else {
        showAlert(
          "Gagal menghapus: " + (result.message || "Unknown error"),
          "error",
        );
      }
    } catch (error) {
      console.error("Error mass deletion:", error);
      showAlert(
        "Terjadi kesalahan koneksi saat menghapus data massal.",
        "error",
      );
    }
  }

  /**
   * Delete single attendance data
   * @param {number} idAbsensi - Attendance ID to delete
   */
  async function hapusData(idAbsensi) {
    if (!idAbsensi) {
      ToastNotification.show({
        message: "ID absensi tidak valid.",
        type: "error",
      });
      return;
    }

    // Get employee name for better confirmation message
    const row = document
      .querySelector(`button[onclick*="hapusData(${idAbsensi})"]`)
      ?.closest("tr");
    let namaKaryawan = "data ini";

    if (row) {
      const namaCell = row.cells[1]; // Nama column
      if (namaCell) {
        namaKaryawan = namaCell.textContent.trim();
      }
    }

    const confirmed = await ConfirmDialog.show({
      title: "Hapus Data Absensi",
      subtitle: "Tindakan ini tidak dapat dibatalkan",
      message: `Apakah Anda yakin ingin menghapus data absensi ${namaKaryawan}?`,
      variant: "danger",
      confirmText: "Ya, Hapus",
      cancelText: "Batal",
    });

    if (!confirmed) return;

    try {
      const response = await fetch(`${CONFIG.API_BASE}hapus_absensi.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id_absensi: idAbsensi }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.show({
          message: result.message || "Data berhasil dihapus.",
          type: "success",
        });
        loadData(); // Reload data
      } else {
        ToastNotification.show({
          message:
            "Gagal menghapus: " + (result.message || "Terjadi kesalahan"),
          type: "error",
        });
      }
    } catch (error) {
      console.error("Error deleting data:", error);
      ToastNotification.show({
        message: "Terjadi kesalahan koneksi saat menghapus data.",
        type: "error",
      });
    }
  }

  /**
   * Get nilai based on tipe
   */
  function getNilaiHapus(tipe) {
    switch (tipe) {
      case "hari":
        return elements.inputHapusHari.value;
      case "minggu":
        return elements.inputHapusMinggu.value;
      case "bulan":
        return elements.inputHapusBulan.value;
      default:
        return "";
    }
  }

  /**
   * Get confirmation label
   */
  function getLabelKonfirmasi(tipe, nilai) {
    switch (tipe) {
      case "hari":
        return `TANGGAL ${nilai}`;
      case "minggu":
        return `MINGGU KE-${nilai.replace("-W", " Tahun ")}`;
      case "bulan":
        return `BULAN ${nilai}`;
      default:
        return "";
    }
  }

  /**
   * Reset hapus form
   */
  function resetHapusForm() {
    elements.tipeHapus.value = "";
    toggleInputHapus();
  }

  /**
   * Export to Excel
   */
  function exportExcel() {
    if (!state.selectedDate) {
      showAlert("Pilih tanggal filter terlebih dahulu!", "warning");
      return;
    }

    if (!state.currentData || state.currentData.length === 0) {
      showAlert("Tidak ada data untuk diekspor!", "warning");
      return;
    }

    try {
      // Group data by koridor
      const groupedData = groupByKoridor(state.currentData);

      // Create workbook
      const wb = XLSX.utils.book_new();

      // Create sheet for each koridor group
      Object.keys(groupedData)
        .sort()
        .forEach((koridorName) => {
          const rows = groupedData[koridorName];

          // Prepare data for sheet
          const sheetData = [
            [`Koridor: ${koridorName}`],
            [], // Empty row
            [
              "ID Karyawan",
              "Nama",
              "Departemen/Shift",
              "Koridor & Armada",
              "Jam Masuk",
              "Jam Keluar",
              "Lokasi Cabang",
              "Keterangan",
              "Status",
            ],
          ];

          rows.forEach((row) => {
            const koridorDisplay = row.koridor_nama || row.koridor || "-";
            const armada = row.no_bis || "-";
            const departemen = `${row.departemen || "-"} / ${row.shift || "-"}`;
            const koridorArmada = `${koridorDisplay} - ${armada}`;
            const status = row.waktu_masuk ? "Hadir" : "Belum Absen";

            sheetData.push([
              row.id_karyawan || "-",
              row.nama_karyawan || "-",
              departemen,
              koridorArmada,
              row.waktu_masuk || "-",
              row.waktu_keluar || "-",
              row.lokasi_masuk || "-",
              row.keterangan || "-",
              status,
            ]);
          });

          // Create worksheet
          const ws = XLSX.utils.aoa_to_sheet(sheetData);

          // Set column widths
          ws["!cols"] = [
            { wch: 15 }, // ID Karyawan
            { wch: 25 }, // Nama
            { wch: 20 }, // Departemen/Shift
            { wch: 30 }, // Koridor & Armada
            { wch: 15 }, // Jam Masuk
            { wch: 15 }, // Jam Keluar
            { wch: 25 }, // Lokasi Cabang
            { wch: 40 }, // Keterangan
            { wch: 15 }, // Status
          ];

          // Add to workbook with sheet name
          const safeSheetName = koridorName
            .replace(/[^a-zA-Z0-9]/g, "_")
            .substring(0, 31);
          XLSX.utils.book_append_sheet(wb, ws, safeSheetName || "Tidak_Ada");
        });

      // Generate filename with date
      const filename = `Absensi_${state.selectedDate.replace(/-/g, "")}.xlsx`;

      // Write and download
      XLSX.writeFile(wb, filename);

      showAlert("Data berhasil diekspor ke Excel!", "success");
    } catch (error) {
      console.error("Error exporting to Excel:", error);
      showAlert("Gagal mengekspor data ke Excel!", "error");
    }
  }

  /**
   * Logout handler
   */
  function logout() {
    localStorage.removeItem("user");
    window.location.href = CONFIG.REDIRECT_UNAUTHORIZED;
  }

  // ============================================================================
  // TITIK ABSEN MODULE
  // CRUD management for attendance locations (lokasi_absensi)
  // ============================================================================

  /**
   * TitikAbsen Module
   * Encapsulates all state and logic for managing attendance locations
   */
  const TitikAbsen = {
    /** @type {Array} Cached list of location data */
    data: [],

    /** @type {Object} Cached DOM elements */
    elements: null,

    /**
     * Initialize and cache DOM elements
     * @returns {Object} Cached elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        // Main modal
        modal: document.getElementById("titikAbsenModal"),
        loading: document.getElementById("titikAbsenLoading"),
        error: document.getElementById("titikAbsenError"),
        empty: document.getElementById("titikAbsenEmpty"),
        table: document.getElementById("tabelTitikAbsen"),
        tableBody: document.getElementById("bodyTabelTitikAbsen"),

        // Form modal
        formModal: document.getElementById("formTitikAbsenModal"),
        formTitle: document.getElementById("formTitikAbsenTitle"),
        formId: document.getElementById("formTitikAbsenId"),
        formNama: document.getElementById("formNamaLokasi"),
        formLat: document.getElementById("formLatitude"),
        formLng: document.getElementById("formLongitude"),
        formRadius: document.getElementById("formRadius"),
        formAlamat: document.getElementById("formAlamat"),
        formKeterangan: document.getElementById("formKeterangan"),
        formError: document.getElementById("formError"),
        btnSave: document.getElementById("btnSaveTitikAbsen"),
      };

      // Close main modal on overlay click
      this.elements.modal?.addEventListener("click", (e) => {
        if (e.target === this.elements.modal) {
          closeTitikAbsenModal();
        }
      });

      // Close form modal on overlay click
      this.elements.formModal?.addEventListener("click", (e) => {
        if (e.target === this.elements.formModal) {
          closeFormTitikAbsen();
        }
      });

      // ESC key listener for both modals
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.elements.formModal?.classList.contains("active")) {
            closeFormTitikAbsen();
          } else if (this.elements.modal?.classList.contains("active")) {
            closeTitikAbsenModal();
          }
        }
      });

      return this.elements;
    },

    /**
     * Show a specific view state (loading, error, empty, or table)
     * @param {'loading'|'error'|'empty'|'table'} state - View state to show
     */
    showState(state) {
      const els = this.initElements();
      const states = {
        loading: els.loading,
        error: els.error,
        empty: els.empty,
        table: els.table,
      };

      Object.entries(states).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle("input-hidden", key !== state);
      });
    },

    /**
     * Render location data into the table
     * @param {Array} data - Array of location objects
     */
    render(data) {
      const els = this.initElements();
      this.data = data || [];

      if (this.data.length === 0) {
        this.showState("empty");
        return;
      }

      els.tableBody.innerHTML = "";
      this.data.forEach((item) => {
        const tr = this.createRow(item);
        els.tableBody.appendChild(tr);
      });
      this.showState("table");
    },

    /**
     * Create a table row for a location item
     * @param {Object} item - Location data object
     * @returns {HTMLElement} Table row element
     */
    createRow(item) {
      const tr = document.createElement("tr");
      const koordinat = `${parseFloat(item.latitude).toFixed(6)}, ${parseFloat(item.longitude).toFixed(6)}`;
      const alamat = item.alamat
        ? this.escapeHtml(item.alamat)
        : '<span class="text-placeholder">-</span>';
      const keterangan = item.keterangan
        ? this.escapeHtml(item.keterangan)
        : '<span class="text-placeholder">-</span>';

      tr.innerHTML = `
        <td><strong>${this.escapeHtml(item.nama_lokasi)}</strong></td>
        <td class="cell-monospace">${koordinat}</td>
        <td class="text-center">${Number(item.radius_meter).toLocaleString("id-ID")}</td>
        <td>${alamat}</td>
        <td>${keterangan}</td>
        <td class="cell-action">
          <button onclick="AdminApp.editTitikAbsen(${item.id_lokasi})" class="btn-action btn-action--edit" title="Edit">
            ✏️
          </button>
          <button onclick="AdminApp.hapusTitikAbsen(${item.id_lokasi}, '${this.escapeHtml(item.nama_lokasi)}')" class="btn-action btn-action--delete" title="Hapus">
            🗑️
          </button>
        </td>
      `;
      return tr;
    },

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },

    /**
     * Reset form fields to empty state
     */
    resetForm() {
      const els = this.initElements();
      els.formId.value = "";
      els.formNama.value = "";
      els.formLat.value = "";
      els.formLng.value = "";
      els.formRadius.value = "";
      els.formAlamat.value = "";
      els.formKeterangan.value = "";
      els.formError.classList.add("input-hidden");
      els.formError.textContent = "";
      els.btnSave.textContent = "💾 Simpan";
    },

    /**
     * Populate form with data for editing
     * @param {Object} data - Location data object
     */
    populateForm(data) {
      const els = this.initElements();
      this.resetForm();
      els.formId.value = data.id_lokasi || "";
      els.formNama.value = data.nama_lokasi || "";
      els.formLat.value = data.latitude || "";
      els.formLng.value = data.longitude || "";
      els.formRadius.value = data.radius_meter || "";
      els.formAlamat.value = data.alamat || "";
      els.formKeterangan.value = data.keterangan || "";
      els.btnSave.textContent = "💾 Perbarui";
    },

    /**
     * Get current form data
     * @returns {Object} Form data object
     */
    getFormData() {
      const els = this.initElements();
      return {
        id_lokasi: els.formId.value ? parseInt(els.formId.value, 10) : null,
        nama_lokasi: els.formNama.value.trim(),
        latitude: els.formLat.value ? parseFloat(els.formLat.value) : null,
        longitude: els.formLng.value ? parseFloat(els.formLng.value) : null,
        radius_meter: els.formRadius.value
          ? parseInt(els.formRadius.value, 10)
          : null,
        alamat: els.formAlamat.value.trim(),
        keterangan: els.formKeterangan.value.trim(),
      };
    },

    /**
     * Validate form data before submission
     * @returns {string|null} Error message or null if valid
     */
    validateForm() {
      const data = this.getFormData();

      if (!data.nama_lokasi) {
        return "Nama lokasi harus diisi";
      }

      if (data.nama_lokasi.length < 3) {
        return "Nama lokasi minimal 3 karakter";
      }

      if (data.latitude === null || isNaN(data.latitude)) {
        return "Latitude harus diisi dengan angka yang valid";
      }

      if (data.latitude < -90 || data.latitude > 90) {
        return "Latitude harus berada di antara -90 sampai 90";
      }

      if (data.longitude === null || isNaN(data.longitude)) {
        return "Longitude harus diisi dengan angka yang valid";
      }

      if (data.longitude < -180 || data.longitude > 180) {
        return "Longitude harus berada di antara -180 sampai 180";
      }

      if (data.radius_meter === null || isNaN(data.radius_meter)) {
        return "Radius harus diisi dengan angka";
      }

      if (data.radius_meter < 1) {
        return "Radius minimal 1 meter";
      }

      return null;
    },

    /**
     * Show form error message
     * @param {string} message - Error message
     */
    showFormError(message) {
      const els = this.initElements();
      els.formError.textContent = message;
      els.formError.classList.remove("input-hidden");
    },
  };

  // ============================================================================
  // TITIK ABSEN PUBLIC FUNCTIONS
  // ============================================================================

  /**
   * Open the Titik Absen modal and load data
   */
  function openTitikAbsenModal() {
    const els = TitikAbsen.initElements();
    if (!els?.modal) {
      console.error("Titik Absen modal not found");
      return;
    }
    els.modal.classList.add("active");
    loadTitikAbsenData();
  }

  /**
   * Close the Titik Absen modal
   */
  function closeTitikAbsenModal() {
    const els = TitikAbsen.initElements();
    if (els?.modal) {
      els.modal.classList.remove("active");
    }
  }

  /**
   * Load location data from API
   */
  async function loadTitikAbsenData() {
    TitikAbsen.showState("loading");

    try {
      const response = await fetch(`${CONFIG.API_BASE}lokasi.php`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success") {
        TitikAbsen.render(result.data || []);
      } else {
        throw new Error(result.message || "Unknown error");
      }
    } catch (error) {
      console.error("Error loading titik absen data:", error);
      TitikAbsen.showState("error");
    }
  }

  /**
   * Open the form modal for adding a new location
   */
  function openFormTitikAbsen() {
    TitikAbsen.resetForm();
    const els = TitikAbsen.initElements();
    if (els?.formTitle) {
      els.formTitle.textContent = "Tambah Titik Absen";
    }
    if (els?.formModal) {
      els.formModal.classList.add("active");
    }
  }

  /**
   * Open the form modal for editing an existing location
   * @param {number} idLokasi - Location ID to edit
   */
  async function editTitikAbsen(idLokasi) {
    const loadingToast = ToastNotification.show({
      message: "Memuat data lokasi...",
      type: "info",
      duration: 0,
    });

    try {
      const response = await fetch(`${CONFIG.API_BASE}lokasi.php/${idLokasi}`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success" && result.data) {
        ToastNotification.dismiss(loadingToast);
        TitikAbsen.populateForm(result.data);
        const els = TitikAbsen.initElements();
        if (els?.formTitle) {
          els.formTitle.textContent = "Edit Titik Absen";
        }
        if (els?.formModal) {
          els.formModal.classList.add("active");
        }
      } else {
        throw new Error(result.message || "Data tidak ditemukan");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("Error editing location:", error);
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Close the form modal
   */
  function closeFormTitikAbsen() {
    const els = TitikAbsen.initElements();
    if (els?.formModal) {
      els.formModal.classList.remove("active");
    }
  }

  /**
   * Save (create or update) location data
   */
  async function saveTitikAbsen() {
    // Validate form
    const validationError = TitikAbsen.validateForm();
    if (validationError) {
      TitikAbsen.showFormError(validationError);
      return;
    }

    const data = TitikAbsen.getFormData();
    const isEditing = !!data.id_lokasi;
    const els = TitikAbsen.initElements();

    // Disable save button during request
    els.btnSave.disabled = true;
    els.btnSave.textContent = "⏳ Menyimpan...";
    TitikAbsen.showFormError("");

    try {
      const method = isEditing ? "PUT" : "POST";
      const url = isEditing
        ? `${CONFIG.API_BASE}lokasi.php/${data.id_lokasi}`
        : `${CONFIG.API_BASE}lokasi.php`;

      const body = {
        nama_lokasi: data.nama_lokasi,
        latitude: data.latitude,
        longitude: data.longitude,
        radius_meter: data.radius_meter,
      };

      // Include optional fields only if they have values
      if (data.alamat) body.alamat = data.alamat;
      if (data.keterangan) body.keterangan = data.keterangan;

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-HTTP-Method-Override": method, // Fallback for servers that don't support PUT/DELETE
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.show({
          message: isEditing
            ? `Lokasi "${data.nama_lokasi}" berhasil diperbarui`
            : `Lokasi "${data.nama_lokasi}" berhasil ditambahkan`,
          type: "success",
        });

        closeFormTitikAbsen();
        loadTitikAbsenData(); // Refresh the table
      } else {
        throw new Error(result.message || "Terjadi kesalahan");
      }
    } catch (error) {
      console.error("Error saving location:", error);
      TitikAbsen.showFormError(`Gagal menyimpan data: ${error.message}`);
      ToastNotification.show({
        message: `Gagal menyimpan data: ${error.message}`,
        type: "error",
      });
    } finally {
      els.btnSave.disabled = false;
      els.btnSave.textContent = isEditing ? "💾 Perbarui" : "💾 Simpan";
    }
  }

  /**
   * Delete a location with confirmation
   * @param {number} idLokasi - Location ID to delete
   * @param {string} namaLokasi - Location name for confirmation message
   */
  async function hapusTitikAbsen(idLokasi, namaLokasi) {
    // Use ConfirmDialog for confirmation
    const confirmed = await ConfirmDialog.show({
      title: "Hapus Titik Absen",
      subtitle: "Tindakan ini tidak dapat dibatalkan",
      message: `Apakah Anda yakin ingin menghapus lokasi:`,
      highlight: namaLokasi,
      variant: "danger",
      confirmText: "🗑️ Hapus",
      cancelText: "Batal",
    });

    if (!confirmed) return;

    const loadingToast = ToastNotification.show({
      message: "Menghapus lokasi...",
      type: "info",
      duration: 0,
    });

    try {
      const response = await fetch(`${CONFIG.API_BASE}lokasi.php/${idLokasi}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "X-HTTP-Method-Override": "DELETE",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const result = await response.json();

      ToastNotification.dismiss(loadingToast);

      if (result.status === "success") {
        ToastNotification.show({
          message: `Lokasi "${namaLokasi}" berhasil dihapus`,
          type: "success",
        });
        loadTitikAbsenData();
      } else {
        throw new Error(result.message || "Gagal menghapus lokasi");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("Error deleting location:", error);
      ToastNotification.show({
        message: `Gagal menghapus lokasi: ${error.message}`,
        type: "error",
      });
    }
  }

  // ============================================================================
  // KORIDOR & ARMADA MODULE
  // Edit management for koridor and armada information
  // ============================================================================

  /**
   * KoridorArmada Module
   * Encapsulates all state and logic for editing koridor and armada
   */
  const KoridorArmada = {
    /** @type {Object} Cached DOM elements */
    elements: null,

    /** @type {number|null} Current attendance ID being edited */
    currentIdAbsensi: null,

    /** @type {Array|null} Cached koridor data to avoid redundant API calls */
    cachedKoridorData: null,

    /** @type {Promise|null} Ongoing koridor loading promise */
    loadingPromise: null,

    /**
     * Initialize and cache DOM elements
     * @returns {Object} Cached elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        modal: document.getElementById("editKoridorArmadaModal"),
        formId: document.getElementById("formKoridorArmadaId"),
        formShift: document.getElementById("formShift"),
        formKoridor: document.getElementById("formKoridor"),
        formNoBis: document.getElementById("formNoBis"),
        formError: document.getElementById("formKoridorArmadaError"),
        btnSave: document.querySelector(".btn-save-koridor-armada"),
        koridorHint: document.getElementById("koridorHint"),
      };

      // ESC key listener
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          this.elements.modal?.classList.contains("active")
        ) {
          closeEditKoridorArmadaModal();
        }
      });

      // Close on overlay click
      this.elements.modal?.addEventListener("click", (e) => {
        if (e.target === this.elements.modal) {
          closeEditKoridorArmadaModal();
        }
      });

      // Koridor change listener - to load lambung when koridor changes
      this.elements.formKoridor?.addEventListener("change", (e) => {
        const selectedKoridor = e.target.value;
        if (selectedKoridor) {
          this.loadLambungOptions(selectedKoridor);
        } else {
          // Reset lambung dropdown when no koridor selected
          this.resetLambungDropdown();
        }
      });

      return this.elements;
    },

    /**
     * Get koridor display name from kode_koridor
     * Looks up the cached koridor data to find matching nama_koridor
     * @param {string} kodeKoridor - The koridor code to lookup
     * @returns {string} The user-friendly koridor name
     */
    getKoridorDisplayName(kodeKoridor) {
      if (!kodeKoridor || !this.cachedKoridorData) {
        return kodeKoridor || "-";
      }

      // Find matching koridor in cache
      const matching = this.cachedKoridorData.find(
        (k) => k.kode_koridor === kodeKoridor || k.nama_koridor === kodeKoridor,
      );

      return matching ? matching.nama_koridor : kodeKoridor;
    },

    /**
     * Load lambung data for selected koridor and populate the No Bis dropdown
     * @param {string} kodeKoridor - The selected koridor code
     * @returns {Promise<boolean>} True if successful, false otherwise
     */
    async loadLambungOptions(kodeKoridor) {
      const els = this.initElements();
      if (!els?.formNoBis) {
        console.warn("[KoridorArmada] No Bis select element not found");
        return false;
      }

      // Show loading state
      this.setLambungLoadingState(true);

      try {
        // Fetch lambung data for the selected koridor
        const response = await fetch(
          `${CONFIG.API_BASE}${CONFIG.ENDPOINTS.KORIDOR}/${kodeKoridor}/lambung`,
          {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          },
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();

        if (
          result.status === "success" &&
          result.data &&
          Array.isArray(result.data)
        ) {
          // Populate lambung dropdown
          this.populateLambungDropdown(result.data);
          this.setLambungLoadingState(false);
          return true;
        } else {
          throw new Error(result.message || "Data lambung kosong");
        }
      } catch (error) {
        console.error("[KoridorArmada] Error loading lambung options:", error);
        this.setLambungLoadingState(false, error.message);
        ToastNotification.show({
          message: `Gagal memuat data armada: ${error.message}`,
          type: "warning",
          duration: 3000,
        });
        return false;
      }
    },

    /**
     * Populate lambung dropdown with options
     * @param {Array} lambungData - Array of lambung objects or strings
     * @private
     */
    populateLambungDropdown(lambungData) {
      const els = this.initElements();
      if (!els?.formNoBis) {
        console.warn("[KoridorArmada] formNoBis element not found");
        return;
      }

      // Clear existing options and add default
      els.formNoBis.innerHTML =
        '<option value="">-- Pilih Armada / Bis --</option>';
      els.formNoBis.disabled = false;

      if (
        !lambungData ||
        !Array.isArray(lambungData) ||
        lambungData.length === 0
      ) {
        els.formNoBis.innerHTML +=
          '<option value="" disabled>Tidak ada armada/bis tersedia untuk koridor ini</option>';
        els.formNoBis.disabled = true;
        return;
      }

      // Add options from lambung data
      // Handle both formats: array of objects {lambung: "BIS001"} or array of strings "BIS001"
      lambungData.forEach((item, index) => {
        try {
          // Determine value based on data type
          const lambungValue =
            typeof item === "object" && item !== null
              ? item.lambung || item.no_bis || item.nopol || "" // Support multiple field names
              : item; // Direct string value

          if (!lambungValue) {
            console.warn(
              "[KoridorArmada] Skipping empty lambung at index",
              index,
            );
            return; // Skip empty values
          }

          // Clean up display value by removing koridor info if present
          // e.g., "TB-I-01 (K1)" → "TB-I-01" or "CAD-01 (K1,K2,K3A,K3B,K4)" → "CAD-01"
          const displayValue = lambungValue.includes("(")
            ? lambungValue.substring(0, lambungValue.indexOf("(")).trim()
            : lambungValue.trim();

          const option = document.createElement("option");
          option.value = displayValue; // Use clean value for form submission
          option.textContent = displayValue; // Use clean display for UI
          option.dataset.index = index;
          option.dataset.rawValue = lambungValue.trim(); // Store raw value if needed later
          els.formNoBis.appendChild(option);
        } catch (err) {
          console.warn(
            "[KoridorArmada] Error processing lambung item at index",
            index,
            err,
          );
        }
      });

      // Log summary
      const optionCount = els.formNoBis.options.length - 1; // Exclude default option
      console.log(`[KoridorArmada] Populated ${optionCount} lambung options`);
    },

    /**
     * Reset lambung dropdown to default state
     * @private
     */
    resetLambungDropdown() {
      const els = this.initElements();
      if (!els?.formNoBis) return;

      els.formNoBis.innerHTML =
        '<option value="">-- Pilih Armada / Bis --</option>';
      els.formNoBis.value = "";
      this.setLambungLoadingState(false);
    },

    /**
     * Set loading state for lambung dropdown
     * @param {boolean} isLoading - Whether it's loading
     * @param {string} [errorMessage] - Error message if any
     * @private
     */
    setLambungLoadingState(isLoading, errorMessage = "") {
      const els = this.initElements();
      if (!els?.formNoBis) return;

      if (isLoading) {
        els.formNoBis.disabled = true;
        els.formNoBis.innerHTML =
          '<option value="">-- Memuat armada --</option>';
      } else if (errorMessage) {
        els.formNoBis.disabled = true;
        els.formNoBis.innerHTML =
          '<option value="">-- Error: pilih koridor terlebih dahulu --</option>';
        console.warn("[KoridorArmada] Lambung loading error:", errorMessage);
      } else {
        els.formNoBis.disabled = false;
      }
    },

    /**
     * Load koridor data from API and populate dropdown
     * Implements caching to avoid redundant API calls
     * @param {string} [selectedValue] - Optional value to select after loading
     * @returns {Promise<boolean>} True if successful, false otherwise
     */
    async loadKoridorOptions(selectedValue = "") {
      const els = this.initElements();
      if (!els?.formKoridor) {
        console.warn("[KoridorArmada] Koridor select element not found");
        return false;
      }

      // Show loading state
      this.setLoadingState(true);

      try {
        // Use cached data if available, otherwise fetch from API
        let koridorData = this.cachedKoridorData;

        if (!koridorData) {
          // Check if there's already an ongoing request
          if (this.loadingPromise) {
            await this.loadingPromise;
            koridorData = this.cachedKoridorData;
          } else {
            // Create new request
            this.loadingPromise = this.fetchKoridorData();
            koridorData = await this.loadingPromise;
            this.loadingPromise = null;

            if (!koridorData) {
              throw new Error("Gagal memuat data koridor");
            }

            // Cache the data
            this.cachedKoridorData = koridorData;
          }
        }

        console.log(
          "[KoridorArmada] Loading koridor options with selectedValue:",
          selectedValue,
        );

        // Populate dropdown
        this.populateKoridorDropdown(koridorData, selectedValue);
        this.setLoadingState(false);

        // Return true only if dropdown was populated
        return els.formKoridor.options.length > 1;
      } catch (error) {
        console.error("[KoridorArmada] Error loading koridor options:", error);
        this.setLoadingState(false, error.message);
        return false;
      }
    },

    /**
     * Fetch koridor data from API
     * @returns {Promise<Array>} Array of koridor objects
     * @private
     */
    async fetchKoridorData() {
      const response = await fetch(
        `${CONFIG.API_BASE}${CONFIG.ENDPOINTS.KORIDOR}?status=1`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("[KoridorArmada] Fetched koridor data:", result);

      if (result.status === "success" && result.data) {
        // Handle both paginated and non-paginated responses
        const koridorData = result.data.data || result.data;
        console.log("[KoridorArmada] Parsed koridor data:", koridorData);
        return koridorData;
      }

      throw new Error(result.message || "Data koridor kosong");
    },

    /**
     * Populate koridor dropdown with options
     * Uses kode_koridor as value for database consistency
     * Displays nama_koridor with rute for user readability
     * @param {Array} koridorData - Array of koridor objects
     * @param {string} [selectedValue] - kode_koridor to select
     * @private
     */
    populateKoridorDropdown(koridorData, selectedValue = "") {
      const els = this.initElements();
      if (!els?.formKoridor) return;

      // Clear existing options and add default
      els.formKoridor.innerHTML =
        '<option value="">-- Pilih Koridor --</option>';

      if (!koridorData || koridorData.length === 0) {
        els.formKoridor.innerHTML +=
          '<option value="" disabled>Tidak ada koridor tersedia</option>';
        return;
      }

      // Add options from API data
      // IMPORTANT: Use kode_koridor as value (for database), display nama_koridor (for user)
      koridorData.forEach((koridor) => {
        const option = document.createElement("option");
        option.value = koridor.kode_koridor; // Store kode_koridor in database
        option.textContent = `${koridor.nama_koridor} (${koridor.rute})`; // Show user-friendly name
        option.dataset.namaKoridor = koridor.nama_koridor; // Store name for reference
        option.dataset.rute = koridor.rute; // Store route for reference
        els.formKoridor.appendChild(option);
      });

      // Set selected value if provided
      if (selectedValue) {
        // Direct assignment (works in most cases)
        els.formKoridor.value = selectedValue;

        // Verify the selection worked
        if (els.formKoridor.value !== selectedValue) {
          console.warn(
            "[KoridorArmada] Dropdown value not set directly. Trying manual selection...",
            {
              expected: selectedValue,
              actual: els.formKoridor.value,
            },
          );

          // Manual fallback: find option by value
          for (let i = 0; i < els.formKoridor.options.length; i++) {
            if (els.formKoridor.options[i].value === selectedValue) {
              els.formKoridor.selectedIndex = i;
              console.log("[KoridorArmada] Manual selection successful");
              break;
            }
          }
        }
      }
    },

    /**
     * Set loading state for koridor dropdown
     * @param {boolean} isLoading - Whether it's loading
     * @param {string} [errorMessage] - Error message if any
     * @private
     */
    setLoadingState(isLoading, errorMessage = "") {
      const els = this.initElements();
      if (!els?.koridorHint) return;

      if (isLoading) {
        els.formKoridor.disabled = true;
        els.koridorHint.textContent = "Memuat data koridor...";
        els.koridorHint.classList.remove("input-hidden");
        els.koridorHint.style.color = "";
      } else if (errorMessage) {
        els.formKoridor.disabled = true;
        els.koridorHint.textContent = `⚠️ ${errorMessage}`;
        els.koridorHint.classList.remove("input-hidden");
        els.koridorHint.style.color = "#dc3545";
      } else {
        els.formKoridor.disabled = false;
        els.koridorHint.classList.add("input-hidden");
      }
    },

    /**
     * Reset form fields to empty state
     */
    resetForm() {
      const els = this.initElements();
      this.currentIdAbsensi = null;
      els.formId.value = "";
      els.formShift.value = "";
      els.formKoridor.value = "";
      els.formKoridor.innerHTML =
        '<option value="">-- Pilih Koridor --</option>';
      els.formNoBis.value = "";
      els.formError.classList.add("input-hidden");
      els.formError.textContent = "";
      els.btnSave.disabled = false;
      els.btnSave.textContent = "💾 Simpan Perubahan";
    },

    /**
     * Populate form with data for editing
     * @param {Object} data - Koridor and armada data object
     */
    async populateForm(data) {
      const els = this.initElements();
      this.resetForm();

      // Log the incoming data for debugging
      console.log("[KoridorArmada] populateForm called with data:", {
        id_absensi: data.id_absensi,
        koridor: data.koridor,
        koridor_type: typeof data.koridor,
        koridor_length: data.koridor?.length,
        no_bis: data.no_bis,
        shift: data.shift,
      });

      // Set basic fields first
      this.currentIdAbsensi = data.id_absensi;
      els.formId.value = data.id_absensi || "";
      els.formShift.value = data.shift || "-";

      // Load koridor options FIRST
      // data.koridor should be kode_koridor (e.g., "K3B") from database
      const selectedKoridor = data.koridor || "";
      console.log(
        "[KoridorArmada] Will try to select koridor (kode_koridor):",
        selectedKoridor,
      );

      const koridorSuccess = await this.loadKoridorOptions(selectedKoridor);

      // After koridor is loaded, load lambung options for the selected koridor
      if (koridorSuccess && selectedKoridor) {
        console.log(
          "[KoridorArmada] Loading lambung options for koridor:",
          selectedKoridor,
        );
        await this.loadLambungOptions(selectedKoridor);

        // Then set the lambung value
        els.formNoBis.value = data.no_bis || "";
      } else {
        // If koridor loading failed, still set lambung value (though options may be empty)
        els.formNoBis.value = data.no_bis || "";
      }

      els.btnSave.textContent = "💾 Perbarui";

      // Verify koridor selection after loading
      if (koridorSuccess && selectedKoridor) {
        const actualValue = els.formKoridor.value;
        const selectedOption =
          els.formKoridor.options[els.formKoridor.selectedIndex];

        console.log("[KoridorArmada] After loading koridor options:", {
          expected: selectedKoridor,
          actual: actualValue,
          selectedText: selectedOption?.text || "N/A",
          selectedNamaKoridor: selectedOption?.dataset?.namaKoridor || "N/A",
          totalOptions: els.formKoridor.options.length,
        });

        // If selection failed, try additional fallback strategies
        if (actualValue !== selectedKoridor) {
          console.warn(
            "[KoridorArmada] Selection mismatch detected. Applying fallback strategies...",
          );

          // Strategy 1: Try exact match by iterating options
          for (let i = 0; i < els.formKoridor.options.length; i++) {
            const optionValue = els.formKoridor.options[i].value;
            if (optionValue === selectedKoridor) {
              els.formKoridor.selectedIndex = i;
              console.log(
                "[KoridorArmada] Fallback strategy 1: Selected option at index",
                i,
              );
              return;
            }
          }

          // Strategy 2: Try case-insensitive match
          const selectedLower = selectedKoridor.toLowerCase().trim();
          for (let i = 0; i < els.formKoridor.options.length; i++) {
            const optionValue = els.formKoridor.options[i].value
              .toLowerCase()
              .trim();
            if (optionValue === selectedLower) {
              els.formKoridor.selectedIndex = i;
              console.log(
                "[KoridorArmada] Fallback strategy 2: Case-insensitive match at index",
                i,
              );
              return;
            }
          }

          // Strategy 3: Try partial match (contains)
          for (let i = 0; i < els.formKoridor.options.length; i++) {
            const optionValue = els.formKoridor.options[i].value;
            if (
              optionValue.includes(selectedKoridor) ||
              selectedKoridor.includes(optionValue)
            ) {
              els.formKoridor.selectedIndex = i;
              console.log(
                "[KoridorArmada] Fallback strategy 3: Partial match at index",
                i,
              );
              return;
            }
          }

          // Strategy 4: Try matching by display text or nama_koridor
          for (let i = 0; i < els.formKoridor.options.length; i++) {
            const optionText = els.formKoridor.options[i].textContent;
            const optionNamaKoridor =
              els.formKoridor.options[i].dataset?.namaKoridor || "";
            if (
              optionText.includes(selectedKoridor) ||
              optionNamaKoridor === selectedKoridor
            ) {
              els.formKoridor.selectedIndex = i;
              console.log(
                "[KoridorArmada] Fallback strategy 4: Text/nama match at index",
                i,
              );
              return;
            }
          }

          console.error(
            "[KoridorArmada] All fallback strategies failed. Koridor not found in dropdown options.",
          );
          console.log(
            "[KoridorArmada] Available options:",
            Array.from(els.formKoridor.options).map((opt) => ({
              value: opt.value,
              text: opt.text,
              namaKoridor: opt.dataset?.namaKoridor || "N/A",
            })),
          );
        }
      }
    },

    /**
     * Get the selected koridor's display name (nama_koridor)
     * @returns {string} The nama_koridor of selected option
     */
    getSelectedKoridorName() {
      const els = this.initElements();
      if (!els?.formKoridor || !els.formKoridor.selectedIndex) return "";

      const selectedOption =
        els.formKoridor.options[els.formKoridor.selectedIndex];
      return (
        selectedOption?.dataset?.namaKoridor ||
        selectedOption?.text?.split(" (")[0] ||
        ""
      );
    },

    /**
     * Get current form data
     * Returns kode_koridor for database storage and nama_koridor for display
     * @returns {Object} Form data object with both code and name
     */
    getFormData() {
      const els = this.initElements();
      const selectedOption =
        els.formKoridor.options[els.formKoridor.selectedIndex];

      return {
        koridor: els.formKoridor.value.trim(), // kode_koridor for database
        koridor_nama:
          selectedOption?.dataset?.namaKoridor ||
          selectedOption?.text?.split(" (")[0] ||
          "", // nama_koridor for display
        no_bis: els.formNoBis.value.trim(), // lambung value for database
      };
    },

    /**
     * Validate form data before submission
     * @returns {string|null} Error message or null if valid
     */
    validateForm() {
      const data = this.getFormData();

      if (!data.koridor) {
        return "Koridor harus dipilih";
      }

      if (!data.no_bis) {
        return "Nomor Armada/Bis harus dipilih";
      }

      if (data.no_bis.length < 2) {
        return "Nomor Armada/Bis minimal 2 karakter";
      }

      return null;
    },

    /**
     * Show form error message
     * @param {string} message - Error message
     */
    showFormError(message) {
      const els = this.initElements();
      els.formError.textContent = message;
      els.formError.classList.remove("input-hidden");
    },

    /**
     * Hide form error message
     */
    hideFormError() {
      const els = this.initElements();
      if (els?.formError) {
        els.formError.classList.add("input-hidden");
        els.formError.textContent = "";
      }
    },
  };

  /**
   * Open the Koridor & Armada edit modal
   * @param {number} idAbsensi - Attendance ID to edit
   */
  async function editKoridorArmada(idAbsensi) {
    // Show loading toast
    const loadingToast = ToastNotification.show({
      message: "Memuat data koridor & armada...",
      type: "info",
      duration: 0,
    });

    try {
      // Fetch current data from API
      const response = await fetch(
        `${CONFIG.API_BASE}edit_koridor_armada.php/${idAbsensi}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success" && result.data) {
        ToastNotification.dismiss(loadingToast);

        // Log the data for debugging
        console.log(
          "[KoridorArmada] Loading edit form with data:",
          result.data,
        );

        // Populate form with data FIRST (this loads koridor options and sets the selected value)
        await KoridorArmada.populateForm(result.data);

        // Open modal AFTER form is populated to show correct initial state
        const els = KoridorArmada.initElements();
        if (els?.modal) {
          els.modal.classList.add("active");
        }
      } else {
        throw new Error(result.message || "Data tidak ditemukan");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("[KoridorArmada] Error loading data:", error);
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Close the Koridor & Armada edit modal
   */
  function closeEditKoridorArmadaModal() {
    const els = KoridorArmada.initElements();
    if (els?.modal) {
      els.modal.classList.remove("active");
      KoridorArmada.resetForm();
    }
  }

  /**
   * Save edited koridor and armada
   */
  async function saveEditKoridorArmada() {
    const idAbsensi = KoridorArmada.currentIdAbsensi;

    // Validate ID
    if (!idAbsensi) {
      ToastNotification.show({
        message: "ID absensi tidak valid. Silakan coba lagi.",
        type: "error",
      });
      return;
    }

    // Validate form
    const validationError = KoridorArmada.validateForm();
    if (validationError) {
      KoridorArmada.showFormError(validationError);
      ToastNotification.show({
        message: validationError,
        type: "warning",
      });
      return;
    }

    KoridorArmada.hideFormError();
    const data = KoridorArmada.getFormData();
    const els = KoridorArmada.initElements();

    // Disable save button during request
    els.btnSave.disabled = true;
    els.btnSave.textContent = "⏳ Menyimpan...";

    try {
      // Make API request
      const response = await fetch(
        `${CONFIG.API_BASE}edit_koridor_armada.php/${idAbsensi}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-HTTP-Method-Override": "PUT",
          },
          body: JSON.stringify(data),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const result = await response.json();

      if (result.status === "success") {
        // Show user-friendly message with koridor name
        const koridorDisplay = data.koridor_nama || data.koridor;
        ToastNotification.show({
          message: `✓ Koridor "${koridorDisplay}" dan Armada "${data.no_bis}" berhasil diperbarui`,
          type: "success",
        });

        // Close modal and reload data
        setTimeout(() => {
          closeEditKoridorArmadaModal();
          loadData();
        }, 500);
      } else {
        throw new Error(result.message || "Terjadi kesalahan");
      }
    } catch (error) {
      console.error("[KoridorArmada] Error saving data:", error);
      KoridorArmada.showFormError(`Gagal menyimpan data: ${error.message}`);
      ToastNotification.show({
        message: `Gagal menyimpan data: ${error.message}`,
        type: "error",
      });
    } finally {
      els.btnSave.disabled = false;
      els.btnSave.textContent = "💾 Perbarui";
    }
  }

  // ============================================================================
  // DEPARTEMEN & SHIFT MODULE
  // Edit management for departemen and shift information
  // ============================================================================

  /**
   * DepartemenShift Module
   * Encapsulates all state and logic for editing departemen and shift
   */
  const DepartemenShift = {
    /** @type {Object} Cached DOM elements */
    elements: null,

    /** @type {number|null} Current attendance ID being edited */
    currentIdAbsensi: null,

    /**
     * Initialize and cache DOM elements
     * @returns {Object} Cached elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        modal: document.getElementById("editDepartemenShiftModal"),
        formId: document.getElementById("formDepartemenShiftId"),
        formIdKaryawan: document.getElementById("formIdKaryawan"),
        formNamaKaryawan: document.getElementById("formNamaKaryawan"),
        formDepartemen: document.getElementById("formDepartemen"),
        formShift: document.getElementById("formShiftEdit"),
        formError: document.getElementById("formDepartemenShiftError"),
        btnSave: document.querySelector(".btn-save-departemen-shift"),
      };

      // ESC key listener
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          this.elements.modal?.classList.contains("active")
        ) {
          closeEditDepartemenShiftModal();
        }
      });

      // Close on overlay click
      this.elements.modal?.addEventListener("click", (e) => {
        if (e.target === this.elements.modal) {
          closeEditDepartemenShiftModal();
        }
      });

      return this.elements;
    },

    /**
     * Reset form fields to empty state
     */
    resetForm() {
      const els = this.initElements();
      this.currentIdAbsensi = null;
      els.formId.value = "";
      els.formIdKaryawan.value = "";
      els.formNamaKaryawan.value = "";
      els.formDepartemen.value = "";
      els.formShift.value = "";
      els.formError.classList.add("input-hidden");
      els.formError.textContent = "";
      els.btnSave.disabled = false;
      els.btnSave.textContent = "💾 Simpan Perubahan";
    },

    /**
     * Populate form with data for editing
     * @param {Object} data - Departemen and shift data object
     */
    populateForm(data) {
      const els = this.initElements();
      this.resetForm();

      this.currentIdAbsensi = data.id_absensi;
      els.formId.value = data.id_absensi || "";
      els.formIdKaryawan.value = data.id_karyawan || "-";
      els.formNamaKaryawan.value = data.nama_karyawan || "-";
      els.formDepartemen.value = data.departemen || "";
      els.formShift.value = data.shift || "";
      els.btnSave.textContent = "💾 Perbarui";
    },

    /**
     * Get current form data
     * @returns {Object} Form data object
     */
    getFormData() {
      const els = this.initElements();
      return {
        departemen: els.formDepartemen.value.trim(),
        shift: els.formShift.value.trim(),
      };
    },

    /**
     * Validate form data before submission
     * @returns {string|null} Error message or null if valid
     */
    validateForm() {
      const data = this.getFormData();

      if (!data.departemen) {
        return "Departemen harus diisi";
      }

      if (data.departemen.length < 2) {
        return "Departemen minimal 2 karakter";
      }

      if (!data.shift) {
        return "Shift harus dipilih";
      }

      return null;
    },

    /**
     * Show form error message
     * @param {string} message - Error message
     */
    showFormError(message) {
      const els = this.initElements();
      els.formError.textContent = message;
      els.formError.classList.remove("input-hidden");
    },

    /**
     * Hide form error message
     */
    hideFormError() {
      const els = this.initElements();
      if (els?.formError) {
        els.formError.classList.add("input-hidden");
        els.formError.textContent = "";
      }
    },
  };

  /**
   * Open the Departemen & Shift edit modal
   * @param {number} idAbsensi - Attendance ID to edit
   */
  async function editDepartemenShift(idAbsensi) {
    // Show loading toast
    const loadingToast = ToastNotification.show({
      message: "Memuat data departemen & shift...",
      type: "info",
      duration: 0,
    });

    try {
      // Fetch current data from API
      const response = await fetch(
        `${CONFIG.API_BASE}edit_departemen_shift.php/${idAbsensi}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success" && result.data) {
        ToastNotification.dismiss(loadingToast);

        // Populate form with data
        DepartemenShift.populateForm(result.data);

        // Open modal
        const els = DepartemenShift.initElements();
        if (els?.modal) {
          els.modal.classList.add("active");
        }
      } else {
        throw new Error(result.message || "Data tidak ditemukan");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("[DepartemenShift] Error loading data:", error);
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Close the Departemen & Shift edit modal
   */
  function closeEditDepartemenShiftModal() {
    const els = DepartemenShift.initElements();
    if (els?.modal) {
      els.modal.classList.remove("active");
      DepartemenShift.resetForm();
    }
  }

  /**
   * Save edited departemen and shift
   */
  async function saveEditDepartemenShift() {
    const idAbsensi = DepartemenShift.currentIdAbsensi;

    // Validate ID
    if (!idAbsensi) {
      ToastNotification.show({
        message: "ID absensi tidak valid. Silakan coba lagi.",
        type: "error",
      });
      return;
    }

    // Validate form
    const validationError = DepartemenShift.validateForm();
    if (validationError) {
      DepartemenShift.showFormError(validationError);
      ToastNotification.show({
        message: validationError,
        type: "warning",
      });
      return;
    }

    DepartemenShift.hideFormError();
    const data = DepartemenShift.getFormData();
    const els = DepartemenShift.initElements();

    // Disable save button during request
    els.btnSave.disabled = true;
    els.btnSave.textContent = "⏳ Menyimpan...";

    try {
      // Make API request
      const response = await fetch(
        `${CONFIG.API_BASE}edit_departemen_shift.php/${idAbsensi}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            "X-HTTP-Method-Override": "PUT",
          },
          body: JSON.stringify(data),
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.show({
          message: `✓ Departemen "${data.departemen}" dan Shift "${data.shift}" berhasil diperbarui`,
          type: "success",
        });

        // Close modal and reload data
        setTimeout(() => {
          closeEditDepartemenShiftModal();
          loadData();
        }, 500);
      } else {
        throw new Error(result.message || "Terjadi kesalahan");
      }
    } catch (error) {
      console.error("[DepartemenShift] Error saving data:", error);
      DepartemenShift.showFormError(`Gagal menyimpan data: ${error.message}`);
      ToastNotification.show({
        message: `Gagal menyimpan data: ${error.message}`,
        type: "error",
      });
    } finally {
      els.btnSave.disabled = false;
      els.btnSave.textContent = "💾 Perbarui";
    }
  }

  /**
   * Get admin authentication token from localStorage
   * @returns {string} Base64-encoded auth token
   * @throws {Error} If user is not admin
   */
  function getAdminAuthToken() {
    const user = JSON.parse(localStorage.getItem("user") || "{}");

    if (!user || user.departemen !== "Admin") {
      throw new Error("Akses ditolak. Silakan login sebagai admin.");
    }

    return btoa(JSON.stringify(user));
  }

  /**
   * UserData Modal Module
   * Manages user (karyawan) CRUD operations
   * Follows clean code and scalability principles
   */
  const UserData = {
    elements: null,
    state: {
      currentPage: 1,
      limit: 20,
      totalUsers: 0,
      totalPages: 0,
      searchQuery: "",
      filterDept: "",
      filterStatus: "",
      isEditMode: false,
    },

    /**
     * Initialize and cache DOM elements
     * @returns {Object} Cached DOM elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        // Main modal elements
        modal: document.getElementById("userDataModal"),
        loading: document.getElementById("userDataLoading"),
        error: document.getElementById("userDataError"),
        empty: document.getElementById("userDataEmpty"),
        tableWrapper: document.getElementById("tabelUserDataWrapper"),
        table: document.getElementById("tabelUserData"),
        tbody: document.getElementById("bodyTabelUserData"),
        searchInput: document.getElementById("userSearchInput"),
        filterDept: document.getElementById("userFilterDept"),
        filterStatus: document.getElementById("userFilterStatus"),
        pagination: document.getElementById("userPagination"),
        prevBtn: document.getElementById("userPrevBtn"),
        nextBtn: document.getElementById("userNextBtn"),
        paginationInfo: document.getElementById("userPaginationInfo"),

        // Form modal elements
        formModal: document.getElementById("formUserModal"),
        formTitle: document.getElementById("formUserTitle"),
        formId: document.getElementById("formUserId"),
        formIdKaryawan: document.getElementById("formUserIdKaryawan"),
        formName: document.getElementById("formUserName"),
        formPassword: document.getElementById("formUserPassword"),
        formDept: document.getElementById("formUserDept"),
        formStatus: document.getElementById("formUserStatus"),
        formError: document.getElementById("formUserError"),
        passwordRequired: document.getElementById("passwordRequired"),
        passwordHint: document.getElementById("passwordHint"),
        btnSave: document.getElementById("btnSaveUser"),
      };

      // Close modal on overlay click
      this.elements.modal?.addEventListener("click", (e) => {
        if (e.target === this.elements.modal) {
          closeUserDataModal();
        }
      });

      this.elements.formModal?.addEventListener("click", (e) => {
        if (e.target === this.elements.formModal) {
          closeFormUserModal();
        }
      });

      // Close on ESC key
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          if (this.elements.modal?.classList.contains("active")) {
            closeUserDataModal();
          }
          if (this.elements.formModal?.classList.contains("active")) {
            closeFormUserModal();
          }
        }
      });

      return this.elements;
    },

    /**
     * Show loading state
     */
    showLoading() {
      const els = this.initElements();
      if (!els) return;

      els.loading.classList.remove("input-hidden");
      els.error.classList.add("input-hidden");
      els.empty.classList.add("input-hidden");
      els.tableWrapper.classList.add("input-hidden");
    },

    /**
     * Show error state
     */
    showError() {
      const els = this.initElements();
      if (!els) return;

      els.loading.classList.add("input-hidden");
      els.error.classList.remove("input-hidden");
      els.empty.classList.add("input-hidden");
      els.tableWrapper.classList.add("input-hidden");
    },

    /**
     * Show empty state
     */
    showEmpty() {
      const els = this.initElements();
      if (!els) return;

      els.loading.classList.add("input-hidden");
      els.error.classList.add("input-hidden");
      els.empty.classList.remove("input-hidden");
      els.tableWrapper.classList.add("input-hidden");
    },

    /**
     * Show table with data
     */
    showTable() {
      const els = this.initElements();
      if (!els) return;

      els.loading.classList.add("input-hidden");
      els.error.classList.add("input-hidden");
      els.empty.classList.add("input-hidden");
      els.tableWrapper.classList.remove("input-hidden");
    },

    /**
     * Render user data in table
     * @param {Array} users - Array of user objects
     */
    renderTable(users) {
      const els = this.initElements();
      if (!els?.tbody) return;

      els.tbody.innerHTML = "";

      if (!users || users.length === 0) {
        this.showEmpty();
        return;
      }

      this.showTable();

      users.forEach((user) => {
        const tr = this.createUserRow(user);
        els.tbody.appendChild(tr);
      });

      this.updatePagination();
    },

    /**
     * Create a table row for user
     * @param {Object} user - User data object
     * @returns {HTMLElement} Table row element
     */
    createUserRow(user) {
      const tr = document.createElement("tr");
      const statusClass =
        user.status_aktif === 1 ? "status-aktif" : "status-nonaktif";
      const statusText = user.status_aktif === 1 ? "Aktif" : "Nonaktif";

      tr.innerHTML = `
        <td><strong>${this.escapeHtml(user.id_karyawan)}</strong></td>
        <td>${this.escapeHtml(user.nama_karyawan)}</td>
        <td>${this.escapeHtml(user.departemen)}</td>
        <td><span class="status-badge ${statusClass}">${statusText}</span></td>
        <td>
          <div class="user-actions">
            <button onclick="AdminApp.editUserData('${user.id_karyawan}')" class="btn-sm btn-edit" title="Edit">
              ✏️ Edit
            </button>
            <button onclick="AdminApp.deleteUserData('${user.id_karyawan}', '${this.escapeHtml(user.nama_karyawan)}')" class="btn-sm btn-delete" title="Hapus">
              🗑️ Hapus
            </button>
          </div>
        </td>
      `;

      return tr;
    },

    /**
     * Update pagination controls
     */
    updatePagination() {
      const els = this.initElements();
      if (!els) return;

      const { currentPage, totalPages } = this.state;

      els.paginationInfo.textContent = `Halaman ${currentPage} dari ${totalPages || 1}`;
      els.prevBtn.disabled = currentPage <= 1;
      els.nextBtn.disabled = currentPage >= totalPages;
    },

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },

    /**
     * Reset form to initial state
     */
    resetForm() {
      const els = this.initElements();
      if (!els) return;

      els.formId.value = "";
      els.formIdKaryawan.value = "";
      els.formName.value = "";
      els.formPassword.value = "";
      els.formDept.value = "";
      els.formStatus.value = "1";
      this.hideFormError();

      // Reset password field requirements for add mode
      els.passwordRequired.style.display = "inline";
      els.passwordHint.textContent = "Wajib diisi untuk user baru";
      els.formPassword.required = true;
      this.state.isEditMode = false;
    },

    /**
     * Populate form with user data for editing
     * @param {Object} user - User data object
     */
    populateForm(user) {
      const els = this.initElements();
      if (!els) return;

      this.state.isEditMode = true;
      els.formId.value = user.id_karyawan || "";
      els.formIdKaryawan.value = user.id_karyawan || "";
      els.formName.value = user.nama_karyawan || "";
      els.formPassword.value = "";
      els.formDept.value = user.departemen || "";
      els.formStatus.value = user.status_aktif ? "1" : "0";
      this.hideFormError();

      // Update password field for edit mode
      els.passwordRequired.style.display = "none";
      els.passwordHint.textContent =
        "Kosongkan jika tidak ingin mengubah password";
      els.formPassword.required = false;
    },

    /**
     * Validate form data
     * @returns {string|null} Error message or null if valid
     */
    validateForm() {
      const els = this.initElements();
      if (!els) return "Form tidak ditemukan";

      const idKaryawan = els.formIdKaryawan.value.trim();
      const namaKaryawan = els.formName.value.trim();
      const password = els.formPassword.value.trim();
      const dept = els.formDept.value.trim();

      if (!idKaryawan) {
        return "ID Karyawan harus diisi";
      }

      if (!namaKaryawan) {
        return "Nama Lengkap harus diisi";
      }

      if (!this.state.isEditMode && !password) {
        return "Password harus diisi untuk user baru";
      }

      if (!dept) {
        return "Departemen harus dipilih";
      }

      return null;
    },

    /**
     * Get form data
     * @returns {Object} Form data object
     */
    getFormData() {
      const els = this.initElements();
      if (!els) return {};

      return {
        id_karyawan: els.formIdKaryawan.value.trim(),
        nama_karyawan: els.formName.value.trim(),
        password: els.formPassword.value.trim(),
        departemen: els.formDept.value.trim(),
        status_aktif: els.formStatus.value,
      };
    },

    /**
     * Show form error message
     * @param {string} message - Error message
     */
    showFormError(message) {
      const els = this.initElements();
      if (!els?.formError) return;

      if (message) {
        els.formError.textContent = `⚠️ ${message}`;
        els.formError.classList.remove("input-hidden");
      } else {
        els.formError.classList.add("input-hidden");
      }
    },

    /**
     * Hide form error message
     */
    hideFormError() {
      const els = this.initElements();
      if (els?.formError) {
        els.formError.classList.add("input-hidden");
      }
    },
  };

  /**
   * Open the User Data modal and load data
   */
  function openUserDataModal() {
    const els = UserData.initElements();
    if (!els?.modal) {
      console.error("User Data modal not found");
      return;
    }
    els.modal.classList.add("active");
    UserData.state.currentPage = 1;
    loadUserData();
  }

  /**
   * Close the User Data modal
   */
  function closeUserDataModal() {
    const els = UserData.initElements();
    if (els?.modal) {
      els.modal.classList.remove("active");
    }
  }

  /**
   * Load user data from API
   */
  async function loadUserData() {
    UserData.showLoading();

    try {
      const params = {
        page: UserData.state.currentPage,
        limit: UserData.state.limit,
        sort: "nama_karyawan",
        order: "ASC",
      };

      if (UserData.state.searchQuery)
        params.search = UserData.state.searchQuery;
      if (UserData.state.filterDept)
        params.departemen = UserData.state.filterDept;
      if (UserData.state.filterStatus !== "")
        params.status_aktif = UserData.state.filterStatus;

      const urlParams = new URLSearchParams(params);

      // Get auth token
      const authToken = getAdminAuthToken();

      const response = await fetch(
        `${CONFIG.API_BASE}users.php?${urlParams.toString()}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "X-Auth-User": authToken,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success") {
        const users = result.data.users || [];
        UserData.state.totalUsers = result.data.pagination?.total || 0;
        UserData.state.totalPages = result.data.pagination?.total_pages || 1;

        UserData.renderTable(users);
      } else {
        throw new Error(result.message || "Unknown error");
      }
    } catch (error) {
      console.error("Error loading user data:", error);
      UserData.showError();
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Handle user search and filter changes
   */
  function handleUserSearch() {
    const els = UserData.initElements();
    if (!els) return;

    UserData.state.searchQuery = els.searchInput.value.trim();
    UserData.state.filterDept = els.filterDept.value;
    UserData.state.filterStatus = els.filterStatus.value;
    UserData.state.currentPage = 1;

    loadUserData();
  }

  /**
   * Navigate to previous or next page
   * @param {string} direction - 'prev' or 'next'
   */
  function goToUserPage(direction) {
    const { currentPage, totalPages } = UserData.state;

    if (direction === "prev" && currentPage > 1) {
      UserData.state.currentPage--;
    } else if (direction === "next" && currentPage < totalPages) {
      UserData.state.currentPage++;
    }

    loadUserData();
  }

  /**
   * Open the form modal for adding a new user
   */
  function openAddUserForm() {
    UserData.resetForm();
    const els = UserData.initElements();
    if (els?.formTitle) {
      els.formTitle.textContent = "Tambah User Baru";
    }
    if (els?.formModal) {
      els.formModal.classList.add("active");
    }
  }

  /**
   * Open the form modal for editing an existing user
   * @param {string} idKaryawan - User ID to edit
   */
  async function editUserData(idKaryawan) {
    const loadingToast = ToastNotification.show({
      message: "Memuat data user...",
      type: "info",
      duration: 0,
    });

    try {
      // Get auth token
      const authToken = getAdminAuthToken();

      const response = await fetch(
        `${CONFIG.API_BASE}users.php?id=${encodeURIComponent(idKaryawan)}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "X-Auth-User": authToken,
          },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success" && result.data) {
        ToastNotification.dismiss(loadingToast);
        UserData.populateForm(result.data);
        const els = UserData.initElements();
        if (els?.formTitle) {
          els.formTitle.textContent = "Edit User";
        }
        if (els?.formModal) {
          els.formModal.classList.add("active");
        }
      } else {
        throw new Error(result.message || "Data tidak ditemukan");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("Error editing user:", error);
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Close the form modal
   */
  function closeFormUserModal() {
    const els = UserData.initElements();
    if (els?.formModal) {
      els.formModal.classList.remove("active");
    }
  }

  /**
   * Save (create or update) user data
   */
  async function saveUserData() {
    // Validate form
    const validationError = UserData.validateForm();
    if (validationError) {
      UserData.showFormError(validationError);
      return;
    }

    const data = UserData.getFormData();
    const isEditing = UserData.state.isEditMode;
    const els = UserData.initElements();

    // Get auth token
    const authToken = getAdminAuthToken();

    // Disable save button during request
    els.btnSave.disabled = true;
    els.btnSave.textContent = "⏳ Menyimpan...";
    UserData.hideFormError();

    try {
      const method = isEditing ? "PUT" : "POST";
      const url = `${CONFIG.API_BASE}users.php`;

      const body = {
        id_karyawan: data.id_karyawan,
        nama_karyawan: data.nama_karyawan,
        departemen: data.departemen,
        status_aktif: parseInt(data.status_aktif),
      };

      // Include password only if provided
      if (data.password) {
        body.password = data.password;
      }

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          "X-Auth-User": authToken,
          "X-HTTP-Method-Override": method,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.show({
          message: isEditing
            ? `User "${data.nama_karyawan}" berhasil diperbarui`
            : `User "${data.nama_karyawan}" berhasil ditambahkan`,
          type: "success",
        });

        closeFormUserModal();
        loadUserData();
      } else {
        throw new Error(result.message || "Terjadi kesalahan");
      }
    } catch (error) {
      console.error("Error saving user:", error);
      UserData.showFormError(`Gagal menyimpan data: ${error.message}`);
      ToastNotification.show({
        message: `Gagal menyimpan data: ${error.message}`,
        type: "error",
      });
    } finally {
      els.btnSave.disabled = false;
      els.btnSave.textContent = "💾 Simpan";
    }
  }

  /**
   * Delete a user with confirmation
   * @param {string} idKaryawan - User ID to delete
   * @param {string} namaKaryawan - User name for confirmation message
   */
  async function deleteUserData(idKaryawan, namaKaryawan) {
    // Use ConfirmDialog for confirmation
    const confirmed = await ConfirmDialog.show({
      title: "Hapus User",
      subtitle: "Tindakan ini tidak dapat dibatalkan",
      message: `Apakah Anda yakin ingin menghapus user:`,
      highlight: `${namaKaryawan} (${idKaryawan})`,
      variant: "danger",
      confirmText: "🗑️ Hapus",
      cancelText: "Batal",
    });

    if (!confirmed) return;

    const loadingToast = ToastNotification.show({
      message: "Menghapus user...",
      type: "info",
      duration: 0,
    });

    try {
      // Get auth token
      const authToken = getAdminAuthToken();

      const response = await fetch(
        `${CONFIG.API_BASE}users.php?id=${encodeURIComponent(idKaryawan)}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            "X-Auth-User": authToken,
            "X-HTTP-Method-Override": "DELETE",
          },
        },
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      const result = await response.json();

      ToastNotification.dismiss(loadingToast);

      if (result.status === "success") {
        ToastNotification.show({
          message: `User "${namaKaryawan}" berhasil dihapus`,
          type: "success",
        });
        loadUserData();
      } else {
        throw new Error(result.message || "Gagal menghapus user");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("Error deleting user:", error);
      ToastNotification.show({
        message: `Gagal menghapus user: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * SetKoridor Modal Module
   * Manages koridor (bus route) CRUD operations
   * Follows clean code and scalability principles
   */
  const SetKoridor = {
    elements: null,

    /**
     * Initialize and cache DOM elements
     * @returns {Object} Cached DOM elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        modal: document.getElementById("setKoridorModal"),
        loading: document.getElementById("koridorLoading"),
        error: document.getElementById("koridorError"),
        empty: document.getElementById("koridorEmpty"),
        table: document.getElementById("tabelKoridor"),
        tbody: document.getElementById("bodyTabelKoridor"),
      };

      // Close modal on overlay click
      this.elements.modal?.addEventListener("click", (e) => {
        if (e.target === this.elements.modal) {
          closeSetKoridorModal();
        }
      });

      // Close on ESC key
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          this.elements.modal?.classList.contains("active")
        ) {
          closeSetKoridorModal();
        }
      });

      return this.elements;
    },

    /**
     * Show loading state
     */
    showLoading() {
      const els = this.initElements();
      els.loading.classList.remove("input-hidden");
      els.error.classList.add("input-hidden");
      els.empty.classList.add("input-hidden");
      els.table.classList.add("input-hidden");
    },

    /**
     * Show error state
     */
    showError() {
      const els = this.initElements();
      els.loading.classList.add("input-hidden");
      els.error.classList.remove("input-hidden");
      els.empty.classList.add("input-hidden");
      els.table.classList.add("input-hidden");
    },

    /**
     * Show empty state
     */
    showEmpty() {
      const els = this.initElements();
      els.loading.classList.add("input-hidden");
      els.error.classList.add("input-hidden");
      els.empty.classList.remove("input-hidden");
      els.table.classList.add("input-hidden");
    },

    /**
     * Show table with data
     */
    showTable() {
      const els = this.initElements();
      els.loading.classList.add("input-hidden");
      els.error.classList.add("input-hidden");
      els.empty.classList.add("input-hidden");
      els.table.classList.remove("input-hidden");
    },

    /**
     * Render koridor data in table
     * @param {Array} data - Array of koridor objects
     */
    renderTable(data) {
      const els = this.initElements();
      els.tbody.innerHTML = "";

      if (!data || data.length === 0) {
        this.showEmpty();
        return;
      }

      data.forEach((koridor) => {
        const tr = this.createKoridorRow(koridor);
        els.tbody.appendChild(tr);
      });

      this.showTable();
    },

    /**
     * Create a table row for koridor
     * @param {Object} koridor - Koridor data object
     * @returns {HTMLElement} Table row element
     */
    createKoridorRow(koridor) {
      const tr = document.createElement("tr");
      const statusClass = koridor.status_aktif ? "aktif" : "nonaktif";
      const statusText = koridor.status_aktif ? "Aktif" : "Nonaktif";
      const isInUse =
        koridor.usage_stats && koridor.usage_stats.total_penggunaan > 0;

      tr.innerHTML = `
        <td><strong>${this.escapeHtml(koridor.kode_koridor)}</strong></td>
        <td>${this.escapeHtml(koridor.nama_koridor)}</td>
        <td>${this.escapeHtml(koridor.rute)}</td>
        <td><span class="koridor-status koridor-status--${statusClass}">${statusText}</span></td>
        <td>
          <div class="koridor-actions">
            <button onclick="AdminApp.editKoridor(${koridor.id_koridor})" class="btn-edit" title="Edit">
              <span class="btn-edit__icon">✏️</span>
              <span class="btn-edit__label">Edit</span>
            </button>
            <button onclick="AdminApp.deleteKoridor(${koridor.id_koridor})" class="btn-delete-koridor" ${isInUse ? 'disabled title="Koridor masih digunakan"' : ""} title="${isInUse ? "Masih digunakan" : "Hapus"}">
              🗑️ Hapus
            </button>
          </div>
        </td>
      `;

      return tr;
    },

    /**
     * Escape HTML to prevent XSS
     * @param {string} text - Text to escape
     * @returns {string} Escaped text
     */
    escapeHtml(text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },
  };

  /**
   * Form Koridor Modal Module
   * Handles add/edit koridor form
   */
  const FormKoridor = {
    elements: null,
    currentId: null,

    /**
     * Initialize and cache DOM elements
     * @returns {Object} Cached DOM elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        modal: document.getElementById("formKoridorModal"),
        formId: document.getElementById("formKoridorId"),
        formKode: document.getElementById("formKodeKoridor"),
        formNama: document.getElementById("formNamaKoridor"),
        formRute: document.getElementById("formRute"),
        formStatus: document.getElementById("formStatusAktif"),
        formKeterangan: document.getElementById("formKeterangan"),
        formError: document.getElementById("formKoridorError"),
        btnSave: document.getElementById("btnSaveKoridor"),
        formTitle: document.getElementById("formKoridorTitle"),
      };

      // Close modal on overlay click
      this.elements.modal?.addEventListener("click", (e) => {
        if (e.target === this.elements.modal) {
          closeFormKoridor();
        }
      });

      // Close on ESC key
      document.addEventListener("keydown", (e) => {
        if (
          e.key === "Escape" &&
          this.elements.modal?.classList.contains("active")
        ) {
          closeFormKoridor();
        }
      });

      return this.elements;
    },

    /**
     * Open form modal for adding new koridor
     */
    openForAdd() {
      const els = this.initElements();
      this.resetForm();
      this.currentId = null;
      els.formTitle.textContent = "Tambah Koridor";
      els.btnSave.textContent = "💾 Simpan";
      els.modal.classList.add("active");

      // Focus on first input
      setTimeout(() => els.formKode.focus(), 100);
    },

    /**
     * Open form modal for editing koridor
     * @param {Object} koridor - Koridor data to edit
     */
    openForEdit(koridor) {
      const els = this.initElements();
      this.resetForm();

      this.currentId = koridor.id_koridor;
      els.formId.value = koridor.id_koridor;
      els.formKode.value = koridor.kode_koridor || "";
      els.formNama.value = koridor.nama_koridor || "";
      els.formRute.value = koridor.rute || "";
      els.formStatus.value = koridor.status_aktif ? "1" : "0";
      els.formKeterangan.value = koridor.keterangan || "";

      els.formTitle.textContent = "Edit Koridor";
      els.btnSave.textContent = "💾 Perbarui";
      els.modal.classList.add("active");
    },

    /**
     * Close form modal
     */
    close() {
      const els = this.initElements();
      if (els?.modal) {
        els.modal.classList.remove("active");
        this.resetForm();
      }
    },

    /**
     * Reset form fields
     */
    resetForm() {
      const els = this.initElements();
      this.currentId = null;
      els.formId.value = "";
      els.formKode.value = "";
      els.formNama.value = "";
      els.formRute.value = "";
      els.formStatus.value = "1";
      els.formKeterangan.value = "";
      this.hideFormError();
      els.btnSave.disabled = false;
      els.btnSave.textContent = "💾 Simpan";
    },

    /**
     * Validate form data
     * @returns {string|null} Error message or null if valid
     */
    validateForm() {
      const els = this.initElements();

      if (!els.formKode.value.trim()) {
        return "Kode koridor harus diisi";
      }

      if (!els.formNama.value.trim()) {
        return "Nama koridor harus diisi";
      }

      if (!els.formRute.value.trim()) {
        return "Rute harus diisi";
      }

      return null;
    },

    /**
     * Get form data
     * @returns {Object} Form data object
     */
    getFormData() {
      const els = this.initElements();
      return {
        kode_koridor: els.formKode.value.trim(),
        nama_koridor: els.formNama.value.trim(),
        rute: els.formRute.value.trim(),
        status_aktif: parseInt(els.formStatus.value),
        keterangan: els.formKeterangan.value.trim(),
      };
    },

    /**
     * Show form error message
     * @param {string} message - Error message
     */
    showFormError(message) {
      const els = this.initElements();
      els.formError.textContent = `⚠️ ${message}`;
      els.formError.classList.remove("input-hidden");
    },

    /**
     * Hide form error message
     */
    hideFormError() {
      const els = this.initElements();
      els.formError.textContent = "";
      els.formError.classList.add("input-hidden");
    },
  };

  /**
   * Open Set Koridor modal
   */
  function openSetKoridorModal() {
    const els = SetKoridor.initElements();
    if (els?.modal) {
      els.modal.classList.add("active");
      loadKoridorData();
    }
  }

  /**
   * Close Set Koridor modal
   */
  function closeSetKoridorModal() {
    const els = SetKoridor.initElements();
    if (els?.modal) {
      els.modal.classList.remove("active");
    }
  }

  /**
   * Load koridor data from API
   */
  async function loadKoridorData() {
    SetKoridor.showLoading();

    try {
      const response = await fetch(`${CONFIG.API_BASE}koridor.php`, {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success") {
        // Fetch usage stats for each koridor
        const koridorWithStats = await Promise.all(
          result.data.data.map(async (koridor) => {
            try {
              const statsResponse = await fetch(
                `${CONFIG.API_BASE}koridor.php/${koridor.id_koridor}`,
                {
                  method: "GET",
                  headers: { "Content-Type": "application/json" },
                },
              );
              if (statsResponse.ok) {
                const statsResult = await statsResponse.json();
                return statsResult.data;
              }
            } catch (error) {
              console.warn(
                `Failed to fetch stats for koridor ${koridor.id_koridor}:`,
                error,
              );
            }
            return koridor;
          }),
        );

        SetKoridor.renderTable(koridorWithStats);
      } else {
        throw new Error(result.message || "Gagal memuat data");
      }
    } catch (error) {
      console.error("[Koridor] Error loading data:", error);
      SetKoridor.showError();
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Open form koridor modal for adding
   */
  function openFormKoridor() {
    FormKoridor.openForAdd();
  }

  /**
   * Close form koridor modal
   */
  function closeFormKoridor() {
    FormKoridor.close();
  }

  /**
   * Edit koridor
   * @param {number} idKoridor - Koridor ID to edit
   */
  async function editKoridor(idKoridor) {
    const loadingToast = ToastNotification.show({
      message: "Memuat data koridor...",
      type: "info",
      duration: 0,
    });

    try {
      const response = await fetch(
        `${CONFIG.API_BASE}koridor.php/${idKoridor}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.status === "success" && result.data) {
        ToastNotification.dismiss(loadingToast);
        FormKoridor.openForEdit(result.data);
      } else {
        throw new Error(result.message || "Data tidak ditemukan");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("[Koridor] Error loading data:", error);
      ToastNotification.show({
        message: `Gagal memuat data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Save koridor (add or update)
   */
  async function saveKoridor() {
    // Validate form
    const validationError = FormKoridor.validateForm();
    if (validationError) {
      FormKoridor.showFormError(validationError);
      ToastNotification.show({
        message: validationError,
        type: "warning",
      });
      return;
    }

    FormKoridor.hideFormError();
    const data = FormKoridor.getFormData();
    const els = FormKoridor.initElements();
    const idKoridor = FormKoridor.currentId;

    // Disable save button during request
    els.btnSave.disabled = true;
    els.btnSave.textContent = "⏳ Menyimpan...";

    try {
      const isEdit = !!idKoridor;
      const url = isEdit
        ? `${CONFIG.API_BASE}koridor.php/${idKoridor}`
        : `${CONFIG.API_BASE}koridor.php`;
      const method = isEdit ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.show({
          message: result.message || "Data berhasil disimpan",
          type: "success",
        });

        setTimeout(() => {
          closeFormKoridor();
          loadKoridorData();
        }, 500);
      } else {
        throw new Error(result.message || "Terjadi kesalahan");
      }
    } catch (error) {
      console.error("[Koridor] Error saving data:", error);
      FormKoridor.showFormError(`Gagal menyimpan data: ${error.message}`);
      ToastNotification.show({
        message: `Gagal menyimpan data: ${error.message}`,
        type: "error",
      });
    } finally {
      els.btnSave.disabled = false;
      els.btnSave.textContent = FormKoridor.currentId
        ? "💾 Perbarui"
        : "💾 Simpan";
    }
  }

  /**
   * Delete koridor
   * @param {number} idKoridor - Koridor ID to delete
   */
  async function deleteKoridor(idKoridor) {
    // Get koridor name for confirmation message
    const els = SetKoridor.initElements();
    const row = els.tbody
      .querySelector(`button[onclick="AdminApp.deleteKoridor(${idKoridor})"]`)
      ?.closest("tr");
    const koridorName = row?.cells[1]?.textContent || "koridor ini";

    // Show confirmation dialog
    const confirmed = await ConfirmDialog.show({
      title: "Hapus Koridor",
      subtitle: "Tindakan ini tidak dapat dibatalkan",
      message: `Apakah Anda yakin ingin menghapus ${koridorName}?`,
      highlight: "Data yang dihapus tidak dapat dikembalikan",
      variant: "danger",
      confirmText: "Hapus",
      cancelText: "Batal",
    });

    if (!confirmed) {
      return;
    }

    const loadingToast = ToastNotification.show({
      message: "Menghapus koridor...",
      type: "info",
      duration: 0,
    });

    try {
      const response = await fetch(
        `${CONFIG.API_BASE}koridor.php/${idKoridor}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        },
      );

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.dismiss(loadingToast);
        ToastNotification.show({
          message: result.message || "Koridor berhasil dihapus",
          type: "success",
        });

        // Reload data
        setTimeout(() => loadKoridorData(), 500);
      } else {
        throw new Error(result.message || "Gagal menghapus data");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("[Koridor] Error deleting data:", error);
      ToastNotification.show({
        message: `Gagal menghapus data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Kendaraan Modal Module
   * Manages kendaraan data display, search, and pagination
   */
  const KendaraanModal = {
    elements: null,
    currentData: [],
    currentPage: 1,
    perPage: 20,
    filteredData: [],

    /**
     * Initialize modal elements
     * @returns {Object} Cached DOM elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        modal: document.getElementById("kendaraanModal"),
        loading: document.getElementById("kendaraanLoading"),
        error: document.getElementById("kendaraanError"),
        empty: document.getElementById("kendaraanEmpty"),
        tableWrapper: document.getElementById("tabelKendaraanWrapper"),
        tbody: document.getElementById("bodyTabelKendaraan"),
        searchInput: document.getElementById("kendaraanSearchInput"),
        prevBtn: document.getElementById("kendaraanPrevBtn"),
        nextBtn: document.getElementById("kendaraanNextBtn"),
        paginationInfo: document.getElementById("kendaraanPaginationInfo"),
      };

      return this.elements;
    },

    /**
     * Filter data based on search
     * Searches by ID, urutan, kor_kendaraan, or lambung
     */
    applyFilters() {
      const searchTerm = this.elements.searchInput.value.toLowerCase();

      this.filteredData = this.currentData.filter((item) => {
        const matchesSearch =
          !searchTerm ||
          String(item.id_kendaraan).includes(searchTerm) ||
          String(item.urutan || "").includes(searchTerm) ||
          (item.kor_kendaraan &&
            item.kor_kendaraan.toLowerCase().includes(searchTerm)) ||
          (item.lambung && item.lambung.toLowerCase().includes(searchTerm));

        return matchesSearch;
      });

      this.currentPage = 1;
      this.renderData();
    },

    /**
     * Render filtered data with pagination
     */
    renderData() {
      const els = this.initElements();
      els.tbody.innerHTML = "";

      if (this.filteredData.length === 0) {
        els.tableWrapper.classList.add("input-hidden");
        els.empty.classList.remove("input-hidden");
        return;
      }

      els.empty.classList.add("input-hidden");
      els.tableWrapper.classList.remove("input-hidden");

      const start = (this.currentPage - 1) * this.perPage;
      const end = start + this.perPage;
      const pageData = this.filteredData.slice(start, end);

      pageData.forEach((kendaraan) => {
        const tr = this.createKendaraanRow(kendaraan);
        els.tbody.appendChild(tr);
      });

      this.updatePagination();
    },

    /**
     * Create kendaraan table row
     * Clean Code: Uses data-* attribute to store ID for scalability
     * ID is hidden from UI but accessible for operations
     */
    createKendaraanRow(kendaraan) {
      const tr = document.createElement("tr");
      tr.setAttribute("data-id", kendaraan.id_kendaraan);

      tr.innerHTML = `
        <td class="text-center">${kendaraan.urutan || "-"}</td>
        <td>${this.escapeHtml(kendaraan.kor_kendaraan)}</td>
        <td>${this.escapeHtml(kendaraan.lambung)}</td>
        <td class="kendaraan-actions">
          <button onclick="AdminApp.editKendaraan(${kendaraan.id_kendaraan})" class="btn-edit-kendaraan" title="Edit">
            ✏️ Edit
          </button>
          <button onclick="AdminApp.deleteKendaraan(${kendaraan.id_kendaraan})" class="btn-delete-kendaraan" title="Hapus">
            🗑️ Hapus
          </button>
        </td>
      `;

      return tr;
    },

    /**
     * Update pagination controls
     */
    updatePagination() {
      const els = this.initElements();
      const totalPages = Math.ceil(this.filteredData.length / this.perPage);
      const totalItems = this.filteredData.length;

      els.paginationInfo.textContent = `Halaman ${this.currentPage} dari ${totalPages} (${totalItems} data)`;
      els.prevBtn.disabled = this.currentPage <= 1;
      els.nextBtn.disabled = this.currentPage >= totalPages;
    },

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
      if (!text) return "";
      const div = document.createElement("div");
      div.textContent = text;
      return div.innerHTML;
    },
  };

  /**
   * FormKendaraan Module
   * Manages form state for add/edit kendaraan
   * Scalability: Tracks originalId to distinguish Edit vs Create even if ID changes
   */
  const FormKendaraan = {
    elements: null,
    originalId: null, // Tracks the ID of the record being edited (Immutable during form session)

    /**
     * Initialize form elements
     * @returns {Object} Cached DOM elements
     */
    initElements() {
      if (this.elements) return this.elements;

      this.elements = {
        modal: document.getElementById("formKendaraanModal"),
        idKendaraan: document.getElementById("formKendaraanId"),
        urutan: document.getElementById("formKendaraanUrutan"),
        korKendaraan: document.getElementById("formKendaraanKorKendaraan"),
        lambung: document.getElementById("formKendaraanLambung"),
        error: document.getElementById("formKendaraanError"),
        btnSave: document.getElementById("btnSaveKendaraan"),
      };

      return this.elements;
    },

    /**
     * Reset form to default state (for Adding New)
     */
    resetForm() {
      const els = this.initElements();
      this.originalId = null; // Reset original ID
      els.idKendaraan.value = "";
      els.urutan.value = "";
      els.korKendaraan.value = "";
      els.lambung.value = "";
      this.hideFormError();
    },

    /**
     * Populate form with kendaraan data (for Editing)
     * @param {Object} kendaraan - Kendaraan data object
     */
    populateForm(kendaraan) {
      const els = this.initElements();
      // Store original ID to determine routing later
      this.originalId = kendaraan.id_kendaraan;

      els.idKendaraan.value = kendaraan.id_kendaraan || "";
      els.urutan.value = kendaraan.urutan || "";
      els.korKendaraan.value = kendaraan.kor_kendaraan || "";
      els.lambung.value = kendaraan.lambung || "";
    },

    /**
     * Get form data as object
     * @returns {Object} Form data
     */
    getFormData() {
      const els = this.initElements();
      return {
        id_kendaraan: els.idKendaraan.value
          ? parseInt(els.idKendaraan.value)
          : null,
        urutan: els.urutan.value ? parseInt(els.urutan.value) : null,
        kor_kendaraan: els.korKendaraan.value.trim(),
        lambung: els.lambung.value.trim(),
      };
    },

    /**
     * Validate form data
     * @returns {string|null} Error message or null if valid
     */
    validateForm() {
      const data = this.getFormData();

      if (!data.kor_kendaraan) {
        return "Kor kendaraan wajib diisi";
      }

      if (!data.lambung) {
        return "Lambung wajib diisi";
      }

      if (data.kor_kendaraan.length > 50) {
        return "Kor kendaraan maksimal 50 karakter";
      }

      if (data.lambung.length > 50) {
        return "Lambung maksimal 50 karakter";
      }

      return null;
    },

    /**
     * Show form error message
     * @param {string} message - Error message
     */
    showFormError(message) {
      const els = this.initElements();
      els.error.textContent = message;
      els.error.classList.remove("input-hidden");
    },

    /**
     * Hide form error message
     */
    hideFormError() {
      const els = this.initElements();
      els.error.textContent = "";
      els.error.classList.add("input-hidden");
    },
  };

  /**
   * Open kendaraan modal
   */
  function openKendaraanModal() {
    const els = KendaraanModal.initElements();
    if (!els?.modal) {
      console.warn("Kendaraan modal not found");
      return;
    }

    els.modal.classList.add("active");
    loadKendaraanData();

    const closeOnOverlayClick = (e) => {
      if (e.target === els.modal) {
        closeKendaraanModal();
      }
    };
    els.modal.addEventListener("click", closeOnOverlayClick);
    els.modal._overlayClickHandler = closeOnOverlayClick;
  }

  /**
   * Close kendaraan modal
   */
  function closeKendaraanModal() {
    const els = KendaraanModal.initElements();
    if (els?.modal) {
      if (els.modal._overlayClickHandler) {
        els.modal.removeEventListener("click", els.modal._overlayClickHandler);
        delete els.modal._overlayClickHandler;
      }
      els.modal.classList.remove("active");
    }
  }

  /**
   * Load kendaraan data from API
   */
  async function loadKendaraanData() {
    const els = KendaraanModal.initElements();
    if (!els) return;

    // Show loading
    els.loading.classList.remove("input-hidden");
    els.error.classList.add("input-hidden");
    els.empty.classList.add("input-hidden");
    els.tableWrapper.classList.add("input-hidden");

    try {
      const data = await KendaraanService.getKendaraan(
        { page: 1, per_page: 100 },
        true,
      );
      KendaraanModal.currentData = data.data || [];
      els.loading.classList.add("input-hidden");

      KendaraanModal.applyFilters();
    } catch (error) {
      console.error("[Kendaraan] Error loading data:", error);
      els.loading.classList.add("input-hidden");
      els.error.classList.remove("input-hidden");
      els.error.querySelector("span").textContent = `⚠️ ${error.message}`;
    }
  }

  /**
   * Handle kendaraan search and filter
   */
  function handleKendaraanSearch() {
    KendaraanModal.applyFilters();
  }

  /**
   * Navigate kendaraan pagination
   * @param {string} direction - 'prev' or 'next'
   */
  function goToKendaraanPage(direction) {
    const totalPages = Math.ceil(
      KendaraanModal.filteredData.length / KendaraanModal.perPage,
    );

    if (direction === "prev" && KendaraanModal.currentPage > 1) {
      KendaraanModal.currentPage--;
      KendaraanModal.renderData();
    } else if (
      direction === "next" &&
      KendaraanModal.currentPage < totalPages
    ) {
      KendaraanModal.currentPage++;
      KendaraanModal.renderData();
    }
  }

  /**
   * Open form to add new kendaraan
   */
  function openFormKendaraan() {
    FormKendaraan.resetForm();
    const els = FormKendaraan.initElements();
    document.getElementById("formKendaraanTitle").textContent =
      "Tambah Kendaraan";
    els.modal.classList.add("active");
  }

  /**
   * Close form kendaraan modal
   */
  function closeFormKendaraan() {
    const els = FormKendaraan.initElements();
    if (els?.modal) {
      els.modal.classList.remove("active");
    }
  }

  /**
   * Edit kendaraan
   * @param {number} idKendaraan - Kendaraan ID to edit
   */
  function editKendaraan(idKendaraan) {
    const kendaraan = KendaraanModal.currentData.find(
      (k) => k.id_kendaraan === idKendaraan,
    );
    if (!kendaraan) {
      ToastNotification.show({
        message: "Data kendaraan tidak ditemukan",
        type: "error",
      });
      return;
    }

    FormKendaraan.populateForm(kendaraan);
    document.getElementById("formKendaraanTitle").textContent =
      "Edit Kendaraan";
    const els = FormKendaraan.initElements();
    els.modal.classList.add("active");
  }

  /**
   * Save kendaraan data (create or update)
   * Clean Code: Uses FormKendaraan.originalId to distinguish Edit vs Create reliably.
   * Scalability: Supports changing the Primary Key (ID) during edit if needed.
   */
  async function saveKendaraan() {
    const validationError = FormKendaraan.validateForm();
    if (validationError) {
      FormKendaraan.showFormError(validationError);
      ToastNotification.show({
        message: validationError,
        type: "warning",
      });
      return;
    }

    FormKendaraan.hideFormError();
    const data = FormKendaraan.getFormData();
    const els = FormKendaraan.initElements();

    // Use originalId to determine operation type, not the current form value
    // If originalId exists, we are editing an existing record (even if user changed the ID number)
    const originalId = FormKendaraan.originalId;
    const isEdit = originalId !== null;

    els.btnSave.disabled = true;
    els.btnSave.textContent = "⏳ Menyimpan...";

    try {
      let url, method, bodyData;

      if (isEdit) {
        // Update existing record
        // We target the ORIGINAL ID in the URL to identify which row to update
        url = `api/kendaraan.php/${originalId}`;
        method = "PUT";

        // Send update data (ID is in URL, not needed in body)
        bodyData = {
          urutan: data.urutan,
          kor_kendaraan: data.kor_kendaraan,
          lambung: data.lambung,
        };
      } else {
        // Create new record
        url = "api/kendaraan.php";
        method = "POST";

        // Do not send ID in body; let database auto-generate or API handle it
        bodyData = {
          urutan: data.urutan,
          kor_kendaraan: data.kor_kendaraan,
          lambung: data.lambung,
        };
      }

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyData),
      });

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.show({
          message: result.message || "Data berhasil disimpan",
          type: "success",
        });

        setTimeout(() => {
          closeFormKendaraan();
          loadKendaraanData();
        }, 500);
      } else {
        throw new Error(result.message || "Terjadi kesalahan");
      }
    } catch (error) {
      console.error("[Kendaraan] Error saving data:", error);
      FormKendaraan.showFormError(`Gagal menyimpan data: ${error.message}`);
      ToastNotification.show({
        message: `Gagal menyimpan data: ${error.message}`,
        type: "error",
      });
    } finally {
      els.btnSave.disabled = false;
      els.btnSave.textContent = isEdit ? "💾 Perbarui" : "💾 Simpan";
    }
  }

  /**
   * Delete kendaraan
   * @param {number} idKendaraan - Kendaraan ID to delete
   */
  async function deleteKendaraan(idKendaraan) {
    const kendaraan = KendaraanModal.currentData.find(
      (k) => k.id_kendaraan === idKendaraan,
    );
    const kendaraanName = kendaraan
      ? `${kendaraan.nomor_polisi} - ${kendaraan.nama_kendaraan}`
      : "kendaraan ini";

    const confirmed = await ConfirmDialog.show({
      title: "Hapus Kendaraan",
      subtitle: "Tindakan ini tidak dapat dibatalkan",
      message: `Apakah Anda yakin ingin menghapus ${kendaraanName}?`,
      highlight: "Data yang dihapus tidak dapat dikembalikan",
      variant: "danger",
      confirmText: "Hapus",
      cancelText: "Batal",
    });

    if (!confirmed) {
      return;
    }

    const loadingToast = ToastNotification.show({
      message: "Menghapus kendaraan...",
      type: "info",
      duration: 0,
    });

    try {
      const response = await fetch(`api/kendaraan.php/${idKendaraan}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      const result = await response.json();

      if (result.status === "success") {
        ToastNotification.dismiss(loadingToast);
        ToastNotification.show({
          message: result.message || "Kendaraan berhasil dihapus",
          type: "success",
        });

        setTimeout(() => loadKendaraanData(), 500);
      } else {
        throw new Error(result.message || "Gagal menghapus data");
      }
    } catch (error) {
      ToastNotification.dismiss(loadingToast);
      console.error("[Kendaraan] Error deleting data:", error);
      ToastNotification.show({
        message: `Gagal menghapus data: ${error.message}`,
        type: "error",
      });
    }
  }

  /**
   * Cleanup on page unload
   */
  function cleanup() {
    if (state.refreshTimerId) {
      clearInterval(state.refreshTimerId);
    }
    if (state.clockTimerId) {
      clearInterval(state.clockTimerId);
    }
  }

  // Cleanup on page unload
  window.addEventListener("beforeunload", cleanup);

  // Public API
  return {
    init,
    loadData,
    editKeterangan,
    saveEditKeterangan,
    closeEditKeteranganModal,
    toggleInputHapus,
    hapusMassal,
    hapusData,
    exportExcel,
    logout,
    // User Data methods
    openUserDataModal,
    closeUserDataModal,
    loadUserData,
    handleUserSearch,
    goToUserPage,
    openAddUserForm,
    closeFormUserModal,
    editUserData,
    saveUserData,
    deleteUserData,
    openTitikAbsenModal,
    closeTitikAbsenModal,
    loadTitikAbsenData,
    openFormTitikAbsen,
    closeFormTitikAbsen,
    editTitikAbsen,
    saveTitikAbsen,
    hapusTitikAbsen,
    editKoridorArmada,
    closeEditKoridorArmadaModal,
    saveEditKoridorArmada,
    editDepartemenShift,
    closeEditDepartemenShiftModal,
    saveEditDepartemenShift,
    ToastNotification, // Expose for future use
    EditKeteranganModal, // Expose for future use
    TitikAbsen, // Expose for testing and internal access
    KoridorArmada, // Expose for testing and internal use
    DepartemenShift, // Expose for testing and internal use
    // Set Koridor methods
    openSetKoridorModal,
    closeSetKoridorModal,
    loadKoridorData,
    openFormKoridor,
    closeFormKoridor,
    editKoridor,
    saveKoridor,
    deleteKoridor,
    // Kendaraan methods
    openKendaraanModal,
    closeKendaraanModal,
    loadKendaraanData,
    handleKendaraanSearch,
    goToKendaraanPage,
    openFormKendaraan,
    closeFormKendaraan,
    editKendaraan,
    saveKendaraan,
    deleteKendaraan,
  };
})();

// Initialize app when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", AdminApp.init);
} else {
  AdminApp.init();
}
