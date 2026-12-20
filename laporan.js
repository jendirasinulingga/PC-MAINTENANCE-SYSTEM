
/* =========================================================
   PC MAINTENANCE SYSTEM
   MODUL LAPORAN
   Laporan Maintenance & Kerusakan
========================================================= */

(() => {
    "use strict";

    // =====================================================
    // 1. KONFIGURASI
    // =====================================================

    const STORAGE = {
        computers: "computers",
        history: "pcMaintenanceHistory",
        damages: "pcMaintenanceDamageReports"
    };

    const container = document.getElementById("reportContainer");

    if (!container) {
        console.error("[Laporan] Elemen reportContainer tidak ditemukan.");
        return;
    }

    const state = {
        lab: "Semua",
        category: "Semua",
        startDate: "",
        endDate: ""
    };

    // =====================================================
    // 2. STYLE
    // =====================================================

    function injectStyles() {
        if (document.getElementById("reportModuleStyles")) return;

        const style = document.createElement("style");
        style.id = "reportModuleStyles";

        style.textContent = `
            .report-module {
                width: 100%;
                color: #1e293b;
            }

            .report-module * {
                box-sizing: border-box;
            }

            .report-topbar {
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 15px;
                margin-bottom: 22px;
            }

            .report-topbar h3 {
                margin: 0 0 6px;
                font-size: 18px;
                color: #1e293b;
            }

            .report-topbar p {
                margin: 0;
                color: #64748b;
                font-size: 13px;
            }

            .report-filter-card,
            .report-section-card {
                background: #ffffff;
                border: 1px solid #e5eaf0;
                border-radius: 12px;
                padding: 22px;
                margin-bottom: 22px;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.035);
            }

            .report-section-title {
                margin-bottom: 18px;
            }

            .report-section-title h3 {
                font-size: 17px;
                margin: 0 0 5px;
                color: #1e293b;
            }

            .report-section-title p {
                font-size: 13px;
                color: #64748b;
                margin: 0;
            }

            .report-filter-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 16px;
            }

            .report-field label {
                display: block;
                font-size: 13px;
                font-weight: 600;
                margin-bottom: 8px;
                color: #334155;
            }

            .report-field input,
            .report-field select {
                width: 100%;
                height: 42px;
                padding: 0 12px;
                border: 1px solid #dbe2ea;
                border-radius: 8px;
                background: #fff;
                color: #334155;
                font-size: 13px;
                outline: none;
            }

            .report-field input:focus,
            .report-field select:focus {
                border-color: #3b82f6;
                box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.10);
            }

            .report-actions {
                display: flex;
                flex-wrap: wrap;
                gap: 10px;
                margin-top: 18px;
            }

            .report-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                min-height: 40px;
                padding: 9px 15px;
                border: none;
                border-radius: 8px;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                transition: 0.2s ease;
            }

            .report-btn:hover {
                opacity: 0.88;
                transform: translateY(-1px);
            }

            .report-btn-primary {
                background: #2563eb;
                color: #fff;
            }

            .report-btn-light {
                background: #f1f5f9;
                color: #334155;
                border: 1px solid #e2e8f0;
            }

            .report-btn-print {
                background: #0f766e;
                color: #fff;
            }

            .report-summary-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 16px;
                margin-bottom: 22px;
            }

            .report-summary-card {
                position: relative;
                background: #fff;
                border: 1px solid #e5eaf0;
                border-radius: 12px;
                padding: 20px;
                min-width: 0;
                box-shadow: 0 2px 8px rgba(15, 23, 42, 0.035);
            }

            .report-summary-card .summary-label {
                display: block;
                color: #64748b;
                font-size: 13px;
                margin-bottom: 12px;
            }

            .report-summary-card .summary-value {
                display: block;
                font-size: 29px;
                font-weight: 700;
                color: #1e293b;
                line-height: 1.2;
            }

            .report-summary-card .summary-icon {
                position: absolute;
                top: 18px;
                right: 18px;
                width: 38px;
                height: 38px;
                border-radius: 10px;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 16px;
            }

            .report-icon-blue {
                background: #dbeafe;
                color: #2563eb;
            }

            .report-icon-green {
                background: #dcfce7;
                color: #16a34a;
            }

            .report-icon-orange {
                background: #ffedd5;
                color: #ea580c;
            }

            .report-icon-purple {
                background: #ede9fe;
                color: #7c3aed;
            }

            .report-table-heading {
                display: flex;
                justify-content: space-between;
                align-items: center;
                flex-wrap: wrap;
                gap: 10px;
                margin-bottom: 16px;
            }

            .report-table-heading h3 {
                font-size: 17px;
                margin: 0 0 5px;
                color: #1e293b;
            }

            .report-table-heading p {
                font-size: 13px;
                color: #64748b;
                margin: 0;
            }

            .report-total-badge {
                display: inline-block;
                padding: 6px 11px;
                border-radius: 20px;
                background: #eff6ff;
                color: #1d4ed8;
                font-size: 12px;
                font-weight: 600;
            }

            .report-table-wrapper {
                width: 100%;
                overflow-x: auto;
                border: 1px solid #e5eaf0;
                border-radius: 9px;
            }

            .report-table {
                width: 100%;
                min-width: 760px;
                border-collapse: collapse;
                background: #fff;
            }

            .report-table th {
                background: #f8fafc;
                color: #475569;
                font-size: 12px;
                font-weight: 700;
                white-space: nowrap;
                padding: 13px 12px;
                text-align: left;
                border-bottom: 1px solid #e2e8f0;
            }

            .report-table td {
                padding: 13px 12px;
                font-size: 12px;
                color: #475569;
                border-bottom: 1px solid #edf0f4;
                vertical-align: top;
                line-height: 1.5;
            }

            .report-table tbody tr:last-child td {
                border-bottom: none;
            }

            .report-table tbody tr:hover {
                background: #f8fafc;
            }

            .report-status {
                display: inline-block;
                padding: 5px 9px;
                border-radius: 20px;
                font-size: 11px;
                font-weight: 600;
                white-space: nowrap;
            }

            .report-status-done {
                background: #dcfce7;
                color: #166534;
            }

            .report-status-process {
                background: #dbeafe;
                color: #1d4ed8;
            }

            .report-status-pending {
                background: #ffedd5;
                color: #9a3412;
            }

            .report-empty {
                text-align: center !important;
                padding: 30px 15px !important;
                color: #94a3b8 !important;
            }

            .report-empty i {
                display: block;
                font-size: 25px;
                margin-bottom: 9px;
            }

            .report-notice {
                display: none;
                padding: 11px 14px;
                margin-top: 14px;
                border-radius: 8px;
                font-size: 13px;
            }

            .report-notice.show {
                display: block;
            }

            .report-notice.error {
                background: #fef2f2;
                color: #b91c1c;
                border: 1px solid #fecaca;
            }

            .report-footer {
                text-align: right;
                font-size: 12px;
                color: #94a3b8;
                margin: 5px 0 20px;
            }

            @media(max-width: 1000px) {
                .report-summary-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }

                .report-filter-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
            }

            @media(max-width: 600px) {
                .report-filter-card,
                .report-section-card {
                    padding: 15px;
                }

                .report-summary-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 10px;
                }

                .report-summary-card {
                    padding: 15px;
                }

                .report-summary-card .summary-value {
                    font-size: 24px;
                }

                .report-summary-card .summary-icon {
                    position: static;
                    margin-bottom: 12px;
                }

                .report-filter-grid {
                    grid-template-columns: 1fr;
                }

                .report-actions .report-btn {
                    flex: 1 1 100%;
                }
            }

            @media print {
                @page {
                    size: landscape;
                    margin: 12mm;
                }

                body * {
                    visibility: hidden !important;
                }

                #laporan,
                #laporan * {
                    visibility: visible !important;
                }

                #laporan {
                    display: block !important;
                    position: absolute !important;
                    top: 0;
                    left: 0;
                    width: 100% !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    background: #fff !important;
                }

                #laporan .report-filter-card,
                #laporan .report-actions,
                #laporan .report-notice {
                    display: none !important;
                }

                #laporan .report-summary-grid {
                    grid-template-columns: repeat(4, 1fr);
                }

                #laporan .report-summary-card,
                #laporan .report-section-card {
                    box-shadow: none !important;
                    break-inside: avoid;
                    border: 1px solid #ddd !important;
                }

                #laporan .report-table-wrapper {
                    overflow: visible !important;
                    border: none !important;
                }

                #laporan .report-table {
                    min-width: 0 !important;
                    width: 100% !important;
                }

                #laporan .report-table th,
                #laporan .report-table td {
                    font-size: 9px !important;
                    padding: 7px !important;
                    color: #222 !important;
                }

                #laporan .report-table th {
                    background: #eee !important;
                }

                #laporan .report-table tr {
                    break-inside: avoid;
                }

                #laporan .report-footer {
                    margin-top: 15px;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // =====================================================
    // 3. MEMBACA DATA LOCAL STORAGE
    // =====================================================

    function readStorage(key) {
        try {
            const raw = localStorage.getItem(key);

            if (!raw) return [];

            const data = JSON.parse(raw);

            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error(`[Laporan] Gagal membaca ${key}:`, error);
            return [];
        }
    }

    function getData() {
        return {
            computers: readStorage(STORAGE.computers),
            history: readStorage(STORAGE.history),
            damages: readStorage(STORAGE.damages)
        };
    }

    // =====================================================
    // 4. FUNGSI BANTU
    // =====================================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function formatDate(value) {
        if (!value) return "-";

        const parts = String(value).substring(0, 10).split("-");

        if (parts.length !== 3) return escapeHTML(value);

        const year = Number(parts[0]);
        const month = Number(parts[1]);
        const day = Number(parts[2]);

        const date = new Date(year, month - 1, day);

        if (Number.isNaN(date.getTime())) {
            return escapeHTML(value);
        }

        return date.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    function getDateValue(value) {
        return String(value || "").substring(0, 10);
    }

    function sortNewest(items) {
        return [...items].sort((a, b) =>
            getDateValue(b.date).localeCompare(getDateValue(a.date))
        );
    }

    function showNotice(message) {
        const notice = document.getElementById("reportNotice");

        if (!notice) return;

        notice.textContent = message;
        notice.className = "report-notice error show";
    }

    function hideNotice() {
        const notice = document.getElementById("reportNotice");

        if (!notice) return;

        notice.textContent = "";
        notice.className = "report-notice";
    }

    function getStatusClass(status) {
        const value = String(status || "").toLowerCase();

        if (value === "selesai") return "report-status-done";
        if (value === "dalam penanganan") return "report-status-process";

        return "report-status-pending";
    }

    function emptyRow(colspan) {
        return `
            <tr>
                <td colspan="${colspan}" class="report-empty">
                    <i class="fa-regular fa-folder-open"></i>
                    Tidak ada data yang sesuai dengan filter.
                </td>
            </tr>
        `;
    }

    // =====================================================
    // 5. FILTER DATA
    // =====================================================

    function matchesFilters(item) {
        const labMatch =
            state.lab === "Semua" ||
            item.lab === state.lab;

        const date = getDateValue(item.date);

        const startMatch =
            !state.startDate ||
            (date && date >= state.startDate);

        const endMatch =
            !state.endDate ||
            (date && date <= state.endDate);

        return labMatch && startMatch && endMatch;
    }

    function getFilteredHistory(data) {
        return sortNewest(data.history.filter(matchesFilters));
    }

    function getFilteredDamages(data) {
        return sortNewest(data.damages.filter(matchesFilters));
    }

    function getFilteredComputers(data) {
        return data.computers.filter(pc =>
            state.lab === "Semua" || pc.lab === state.lab
        );
    }

    // =====================================================
    // 6. TAMPILAN RINGKASAN
    // =====================================================

    function renderSummary(data, history, damages) {
        const completed = damages.filter(item =>
            String(item.status || "").toLowerCase() === "selesai"
        ).length;

        const computers = getFilteredComputers(data);

        return `
            <div class="report-summary-grid">

                <div class="report-summary-card">
                    <div class="summary-icon report-icon-blue">
                        <i class="fa-solid fa-computer"></i>
                    </div>
                    <span class="summary-label">Total Komputer</span>
                    <strong class="summary-value">${computers.length}</strong>
                </div>

                <div class="report-summary-card">
                    <div class="summary-icon report-icon-green">
                        <i class="fa-solid fa-screwdriver-wrench"></i>
                    </div>
                    <span class="summary-label">Total Maintenance</span>
                    <strong class="summary-value">${history.length}</strong>
                </div>

                <div class="report-summary-card">
                    <div class="summary-icon report-icon-orange">
                        <i class="fa-solid fa-triangle-exclamation"></i>
                    </div>
                    <span class="summary-label">Total Kerusakan</span>
                    <strong class="summary-value">${damages.length}</strong>
                </div>

                <div class="report-summary-card">
                    <div class="summary-icon report-icon-purple">
                        <i class="fa-solid fa-circle-check"></i>
                    </div>
                    <span class="summary-label">Kerusakan Selesai</span>
                    <strong class="summary-value">${completed}</strong>
                </div>

            </div>
        `;
    }

    // =====================================================
    // 7. TABEL MAINTENANCE
    // =====================================================

    function renderMaintenanceTable(history) {
        const rows = history.length
            ? history.map((item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${formatDate(item.date)}</td>
                    <td>${escapeHTML(item.computerCode || "-")}</td>
                    <td>${escapeHTML(item.computerName || "-")}</td>
                    <td>${escapeHTML(item.lab || "-")}</td>
                    <td>${escapeHTML(item.type || "-")}</td>
                    <td>${Number(item.totalChecklist) || 0}</td>
                    <td>${escapeHTML(item.notes || "-")}</td>
                </tr>
            `).join("")
            : emptyRow(8);

        return `
            <div class="report-section-card">
                <div class="report-table-heading">
                    <div>
                        <h3>
                            <i class="fa-solid fa-screwdriver-wrench"></i>
                            Laporan Maintenance
                        </h3>
                        <p>Riwayat perawatan komputer yang telah diselesaikan.</p>
                    </div>
                    <span class="report-total-badge">
                        ${history.length} Data
                    </span>
                </div>

                <div class="report-table-wrapper">
                    <table class="report-table">
                        <thead>
                            <tr>
                                <th>No.</th>
                                <th>Tanggal</th>
                                <th>Kode Komputer</th>
                                <th>Nama Komputer</th>
                                <th>Laboratorium</th>
                                <th>Jenis</th>
                                <th>Checklist</th>
                                <th>Catatan</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // =====================================================
    // 8. TABEL KERUSAKAN
    // =====================================================

    function renderDamageTable(damages) {
        const rows = damages.length
            ? damages.map((item, index) => `
                <tr>
                    <td>${index + 1}</td>
                    <td>${formatDate(item.date)}</td>
                    <td>${escapeHTML(item.computerCode || "-")}</td>
                    <td>${escapeHTML(item.computerName || "-")}</td>
                    <td>${escapeHTML(item.lab || "-")}</td>
                    <td>${escapeHTML(item.category || "-")}</td>
                    <td>${escapeHTML(item.priority || "-")}</td>
                    <td>
                        <span class="report-status ${getStatusClass(item.status)}">
                            ${escapeHTML(item.status || "Dilaporkan")}
                        </span>
                    </td>
                    <td>${escapeHTML(item.description || "-")}</td>
                </tr>
            `).join("")
            : emptyRow(9);

        return `
            <div class="report-section-card">
                <div class="report-table-heading">
                    <div>
                        <h3>
                            <i class="fa-solid fa-triangle-exclamation"></i>
                            Laporan Kerusakan
                        </h3>
                        <p>Rekapitulasi laporan kerusakan komputer.</p>
                    </div>
                    <span class="report-total-badge">
                        ${damages.length} Data
                    </span>
                </div>

                <div class="report-table-wrapper">
                    <table class="report-table">
                        <thead>
                            <tr>
                                <th>No.</th>
                                <th>Tanggal</th>
                                <th>Kode Komputer</th>
                                <th>Nama Komputer</th>
                                <th>Laboratorium</th>
                                <th>Kategori</th>
                                <th>Prioritas</th>
                                <th>Status</th>
                                <th>Deskripsi</th>
                            </tr>
                        </thead>
                        <tbody>${rows}</tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // =====================================================
    // 9. TAMPILAN FILTER
    // =====================================================

    function renderFilter() {
        return `
            <div class="report-filter-card">

                <div class="report-section-title">
                    <h3>
                        <i class="fa-solid fa-filter"></i>
                        Filter Laporan
                    </h3>
                    <p>Pilih data berdasarkan laboratorium, kategori, dan periode.</p>
                </div>

                <div class="report-filter-grid">

                    <div class="report-field">
                        <label for="reportLab">Laboratorium</label>
                        <select id="reportLab">
                            <option value="Semua">Semua Laboratorium</option>
                            <option value="Lab Komputer 1">Lab Komputer 1</option>
                            <option value="Lab Komputer 2">Lab Komputer 2</option>
                        </select>
                    </div>

                    <div class="report-field">
                        <label for="reportCategory">Kategori Laporan</label>
                        <select id="reportCategory">
                            <option value="Semua">Semua Laporan</option>
                            <option value="maintenance">Maintenance</option>
                            <option value="damage">Kerusakan</option>
                        </select>
                    </div>

                    <div class="report-field">
                        <label for="reportStartDate">Dari Tanggal</label>
                        <input type="date" id="reportStartDate">
                    </div>

                    <div class="report-field">
                        <label for="reportEndDate">Sampai Tanggal</label>
                        <input type="date" id="reportEndDate">
                    </div>

                </div>

                <div class="report-actions">
                    <button type="button"
                        class="report-btn report-btn-primary"
                        id="reportApply">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        Terapkan Filter
                    </button>

                    <button type="button"
                        class="report-btn report-btn-light"
                        id="reportReset">
                        <i class="fa-solid fa-rotate-left"></i>
                        Reset Filter
                    </button>

                    <button type="button"
                        class="report-btn report-btn-print"
                        id="reportPrint">
                        <i class="fa-solid fa-print"></i>
                        Cetak / Simpan PDF
                    </button>
                </div>

                <div id="reportNotice" class="report-notice"></div>
            </div>
        `;
    }

    // =====================================================
    // 10. RENDER UTAMA
    // =====================================================

    function syncFilters() {
        const lab = document.getElementById("reportLab");
        const category = document.getElementById("reportCategory");
        const start = document.getElementById("reportStartDate");
        const end = document.getElementById("reportEndDate");

        if (lab) lab.value = state.lab;
        if (category) category.value = state.category;
        if (start) start.value = state.startDate;
        if (end) end.value = state.endDate;
    }

    function render() {
        const data = getData();

        const history = getFilteredHistory(data);
        const damages = getFilteredDamages(data);

        let content = `
            ${renderFilter()}
            ${renderSummary(data, history, damages)}
        `;

        if (state.category !== "damage") {
            content += renderMaintenanceTable(history);
        }

        if (state.category !== "maintenance") {
            content += renderDamageTable(damages);
        }

        content += `
            <div class="report-footer">
                PC Maintenance System
                <span> | </span>
                Laporan dibuat pada ${new Date().toLocaleDateString("id-ID")}
            </div>
        `;

        container.innerHTML = `
            <div class="report-module">
                ${content}
            </div>
        `;

        syncFilters();
    }

    // =====================================================
    // 11. EVENT FILTER DAN CETAK
    // =====================================================

    container.addEventListener("click", event => {
        const applyButton = event.target.closest("#reportApply");
        const resetButton = event.target.closest("#reportReset");
        const printButton = event.target.closest("#reportPrint");

        if (applyButton) {
            const start = document.getElementById("reportStartDate").value;
            const end = document.getElementById("reportEndDate").value;

            if (start && end && start > end) {
                showNotice("Tanggal awal tidak boleh melebihi tanggal akhir.");
                return;
            }

            state.lab = document.getElementById("reportLab").value;
            state.category = document.getElementById("reportCategory").value;
            state.startDate = start;
            state.endDate = end;

            render();
        }

        if (resetButton) {
            state.lab = "Semua";
            state.category = "Semua";
            state.startDate = "";
            state.endDate = "";

            render();
        }

        if (printButton) {
            window.print();
        }
    });

    // =====================================================
    // 12. PEMBARUAN DATA
    // =====================================================

    function refresh() {
        render();
    }

    // Perbarui ketika halaman laporan dibuka.
    document.querySelectorAll('.sidebar nav a[href="#laporan"]')
        .forEach(link => {
            link.addEventListener("click", refresh);
        });

    // Perbarui jika storage berubah dari tab/perangkat lain
    // pada origin yang sama.
    window.addEventListener("storage", refresh);

    // Fungsi refresh dapat dipanggil modul lain.
    window.refreshMaintenanceReport = refresh;

    // =====================================================
    // 13. INISIALISASI
    // =====================================================

    injectStyles();
    render();

    console.log("[Laporan] Modul laporan berhasil dimuat.");

})();
