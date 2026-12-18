
/* =====================================================
   PC MAINTENANCE SYSTEM
   MANAJEMEN DATA KERUSAKAN
   Lab Komputer 1 dan Lab Komputer 2
   VERSI PERBAIKAN
===================================================== */

(() => {
    "use strict";

    const STORAGE = {
        computers: "computers",
        damages: "pcMaintenanceDamageReports"
    };

    let damages = [];
    let editingId = null;

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        Array.from(root.querySelectorAll(selector));

    const escapeHTML = value =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    // =================================================
    // NOTIFIKASI
    // =================================================

    function notify(message, type = "success") {
        if (
            window.Notify &&
            typeof window.Notify[type] === "function"
        ) {
            window.Notify[type](message);
        } else {
            console.error(message);
        }
    }

    // =================================================
    // PENYIMPANAN DATA
    // =================================================

    function readData(key) {
        try {
            const raw = localStorage.getItem(key);
            const data = raw ? JSON.parse(raw) : [];

            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error("Gagal membaca data:", error);
            return [];
        }
    }

    function saveDamages(data) {
        try {
            localStorage.setItem(
                STORAGE.damages,
                JSON.stringify(data)
            );

            return true;
        } catch (error) {
            console.error(
                "Gagal menyimpan laporan kerusakan:",
                error
            );

            notify(
                "Penyimpanan gagal. Periksa kapasitas browser.",
                "error"
            );

            return false;
        }
    }

    function makeId() {
        return "DMG-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 7);
    }

    // =================================================
    // TANGGAL
    // =================================================

    function today() {
        const date = new Date();

        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    }

    function formatDate(value) {
        if (!value) return "-";

        const date = new Date(value + "T00:00:00");

        if (Number.isNaN(date.getTime())) {
            return value;
        }

        return date.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    // =================================================
    // DATA KOMPUTER
    // =================================================

    function getComputers() {
        return readData(STORAGE.computers);
    }

    function getComputer(id) {
        return getComputers().find(pc =>
            String(pc.id) === String(id)
        );
    }

    function renderComputerOptions() {
        const select = $("#damageComputer");
        if (!select) return;

        const previous = select.value;

        const computers = getComputers().sort((a, b) =>
            String(a.code || "").localeCompare(
                String(b.code || ""),
                "id",
                { numeric: true }
            )
        );

        select.innerHTML = `
            <option value="">-- Pilih Komputer --</option>

            ${computers.map(pc => `
                <option value="${escapeHTML(pc.id)}">
                    ${escapeHTML(pc.code || "-")} -
                    ${escapeHTML(pc.name || "Komputer")}
                    (${escapeHTML(pc.lab || "-")})
                </option>
            `).join("")}
        `;

        if (computers.some(pc =>
            String(pc.id) === String(previous)
        )) {
            select.value = previous;
        }
    }

    // =================================================
    // FORM
    // =================================================

    function resetForm() {
        const form = $("#damageForm");
        if (form) form.reset();

        editingId = null;

        const title = $("#damageFormTitle");
        const submit = $("#damageSubmitBtn");
        const cancel = $("#damageCancelBtn");
        const date = $("#damageDate");

        if (title) {
            title.innerHTML =
                '<i class="fa-solid fa-circle-plus"></i> Tambah Laporan Kerusakan';
        }

        if (submit) {
            submit.innerHTML =
                '<i class="fa-solid fa-floppy-disk"></i> Simpan Laporan';
        }

        if (cancel) cancel.hidden = true;
        if (date) date.value = today();

        renderComputerOptions();
    }

    function handleSubmit(event) {
        event.preventDefault();

        const computerId = $("#damageComputer")?.value;
        const pc = getComputer(computerId);

        if (!pc) {
            notify(
                "Silakan pilih komputer terlebih dahulu.",
                "error"
            );
            return;
        }

        const date = $("#damageDate")?.value;
        const category = $("#damageCategory")?.value;
        const priority = $("#damagePriority")?.value;
        const description =
            $("#damageDescription")?.value.trim() || "";
        const notes =
            $("#damageNotes")?.value.trim() || "";

        if (!date || !category || !description) {
            notify(
                "Lengkapi seluruh data wajib.",
                "warning"
            );
            return;
        }

        const existing = damages.find(item =>
            item.id === editingId
        );

        const record = {
            id: editingId || makeId(),
            computerId: pc.id,
            computerCode: pc.code || "-",
            computerName: pc.name || "Komputer",
            lab: pc.lab || "-",
            date,
            category,
            priority,
            description,
            notes,
            status: existing?.status || "Dilaporkan",
            createdAt:
                existing?.createdAt || new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        const updated = editingId
            ? damages.map(item =>
                item.id === editingId ? record : item
            )
            : [...damages, record];

        if (!saveDamages(updated)) return;

        damages = updated;

        resetForm();
        renderAll();

        notify(
            existing
                ? "Laporan kerusakan berhasil diperbarui."
                : "Laporan kerusakan berhasil disimpan."
        );
    }

    // =================================================
    // EDIT LAPORAN
    // =================================================

    function editDamage(id) {
        const item = damages.find(row =>
            String(row.id) === String(id)
        );

        if (!item) return;

        renderComputerOptions();

        editingId = item.id;

        if ($("#damageComputer")) {
            $("#damageComputer").value = item.computerId;
        }

        if ($("#damageDate")) {
            $("#damageDate").value = item.date || today();
        }

        if ($("#damageCategory")) {
            $("#damageCategory").value = item.category || "";
        }

        if ($("#damagePriority")) {
            $("#damagePriority").value = item.priority || "";
        }

        if ($("#damageDescription")) {
            $("#damageDescription").value =
                item.description || "";
        }

        if ($("#damageNotes")) {
            $("#damageNotes").value = item.notes || "";
        }

        const title = $("#damageFormTitle");
        const submit = $("#damageSubmitBtn");
        const cancel = $("#damageCancelBtn");

        if (title) {
            title.innerHTML =
                '<i class="fa-solid fa-pen"></i> Edit Laporan Kerusakan';
        }

        if (submit) {
            submit.innerHTML =
                '<i class="fa-solid fa-floppy-disk"></i> Simpan Perubahan';
        }

        if (cancel) cancel.hidden = false;

        $("#damageForm")?.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    // =================================================
    // HAPUS LAPORAN
    // =================================================

    async function deleteDamage(id) {
        const item = damages.find(row =>
            String(row.id) === String(id)
        );

        if (!item) return;

        if (!window.Notify?.confirm) {
            notify(
                "Fitur konfirmasi belum tersedia.",
                "error"
            );
            return;
        }

        const confirmed = await window.Notify.confirm(
            `Hapus laporan kerusakan ${item.computerCode}?`,
            {
                title: "Hapus Laporan Kerusakan",
                confirmText: "Ya, Hapus"
            }
        );

        if (!confirmed) return;

        const updated = damages.filter(row =>
            String(row.id) !== String(id)
        );

        if (!saveDamages(updated)) return;

        damages = updated;
        renderAll();

        notify("Laporan kerusakan berhasil dihapus.");
    }

    // =================================================
    // STATUS PENANGANAN
    // =================================================

    function updateStatus(id, status) {
        const allowed = [
            "Dilaporkan",
            "Dalam Penanganan",
            "Selesai"
        ];

        if (!allowed.includes(status)) return;

        const updated = damages.map(item =>
            String(item.id) === String(id)
                ? {
                    ...item,
                    status,
                    updatedAt: new Date().toISOString()
                }
                : item
        );

        if (!saveDamages(updated)) return;

        damages = updated;
        renderAll();

        notify(
            "Status penanganan berhasil diperbarui."
        );
    }

    // =================================================
    // RINGKASAN
    // =================================================

    function renderSummary() {
        const setText = (id, value) => {
            const element = $("#" + id);
            if (element) element.textContent = value;
        };

        setText("damageTotal", damages.length);

        setText(
            "damageReported",
            damages.filter(item =>
                item.status === "Dilaporkan"
            ).length
        );

        setText(
            "damageHandling",
            damages.filter(item =>
                item.status === "Dalam Penanganan"
            ).length
        );

        setText(
            "damageCompleted",
            damages.filter(item =>
                item.status === "Selesai"
            ).length
        );
    }

    // =================================================
    // TABEL LAPORAN
    // =================================================

    function renderTable() {
        const body = $("#damageTableBody");
        if (!body) return;

        const labFilter =
            $("#damageLabFilter")?.value || "";

        const statusFilter =
            $("#damageStatusFilter")?.value || "";

        const filtered = damages
            .filter(item =>
                (!labFilter || item.lab === labFilter) &&
                (!statusFilter || item.status === statusFilter)
            )
            .sort((a, b) =>
                new Date(b.createdAt || b.date) -
                new Date(a.createdAt || a.date)
            );

        if (!filtered.length) {
            body.innerHTML = `
                <tr>
                    <td colspan="9" class="damage-empty">
                        Tidak ada laporan kerusakan yang sesuai.
                    </td>
                </tr>
            `;
            return;
        }

        body.innerHTML = filtered.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${escapeHTML(formatDate(item.date))}</td>
                <td><strong>${escapeHTML(item.computerCode)}</strong></td>
                <td>${escapeHTML(item.computerName)}</td>
                <td>${escapeHTML(item.lab)}</td>
                <td>${escapeHTML(item.category)}</td>

                <td>
                    <span class="damage-priority ${escapeHTML(
                        String(item.priority || "").toLowerCase()
                    )}">
                        ${escapeHTML(item.priority)}
                    </span>
                </td>

                <td>
                    <select
                        class="damage-status-select"
                        data-status-id="${escapeHTML(item.id)}"
                        aria-label="Status penanganan">

                        <option value="Dilaporkan"
                            ${item.status === "Dilaporkan" ? "selected" : ""}>
                            Dilaporkan
                        </option>

                        <option value="Dalam Penanganan"
                            ${item.status === "Dalam Penanganan" ? "selected" : ""}>
                            Dalam Penanganan
                        </option>

                        <option value="Selesai"
                            ${item.status === "Selesai" ? "selected" : ""}>
                            Selesai
                        </option>
                    </select>
                </td>

                <td>
                    <div class="damage-actions">
                        <button type="button"
                            data-edit-damage="${escapeHTML(item.id)}"
                            title="Edit"
                            aria-label="Edit laporan">
                            <i class="fa-solid fa-pen"></i>
                        </button>

                        <button type="button"
                            data-detail-damage="${escapeHTML(item.id)}"
                            title="Detail"
                            aria-label="Lihat detail">
                            <i class="fa-solid fa-eye"></i>
                        </button>

                        <button type="button"
                            data-delete-damage="${escapeHTML(item.id)}"
                            title="Hapus"
                            aria-label="Hapus laporan">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join("");
    }

    // =================================================
    // DETAIL LAPORAN
    // =================================================

    function showDetail(id) {
        const item = damages.find(row =>
            String(row.id) === String(id)
        );

        if (!item) return;

        let modal = $("#damageDetailModal");

        if (!modal) {
            modal = document.createElement("div");
            modal.id = "damageDetailModal";
            modal.className = "damage-detail-overlay";
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="damage-detail-box">

                <div class="damage-detail-header">
                    <div>
                        <h3>Detail Kerusakan</h3>
                        <p>
                            ${escapeHTML(item.computerCode)} -
                            ${escapeHTML(item.computerName)}
                        </p>
                    </div>

                    <button type="button" data-close-detail
                        aria-label="Tutup detail">
                        &times;
                    </button>
                </div>

                <div class="damage-detail-content">
                    <p><strong>Laboratorium:</strong>
                        ${escapeHTML(item.lab)}</p>

                    <p><strong>Tanggal:</strong>
                        ${escapeHTML(formatDate(item.date))}</p>

                    <p><strong>Kategori:</strong>
                        ${escapeHTML(item.category)}</p>

                    <p><strong>Prioritas:</strong>
                        ${escapeHTML(item.priority)}</p>

                    <p><strong>Status:</strong>
                        ${escapeHTML(item.status)}</p>

                    <h4>Deskripsi Kerusakan</h4>
                    <p>${escapeHTML(item.description)}</p>

                    <h4>Catatan Teknisi</h4>
                    <p>${escapeHTML(
                        item.notes || "Tidak ada catatan."
                    )}</p>
                </div>

            </div>
        `;

        modal.classList.add("show");

        const closeButton = $("[data-close-detail]", modal);

        closeButton?.addEventListener("click", () => {
            modal.classList.remove("show");
        });

        modal.onclick = event => {
            if (event.target === modal) {
                modal.classList.remove("show");
            }
        };
    }

    // =================================================
    // TAMPILAN
    // =================================================

    function addStyles() {
        if ($("#damageDynamicStyles")) return;

        const style = document.createElement("style");
        style.id = "damageDynamicStyles";

        style.textContent = `
            .damage-summary {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 15px;
                margin: 20px 0;
            }

            .damage-summary-card,
            .damage-form-card,
            .damage-table-card {
                background: #fff;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 20px;
                box-shadow: 0 3px 12px rgba(15,23,42,.04);
            }

            .damage-summary-card {
                display: flex;
                flex-direction: column;
                gap: 10px;
            }

            .damage-summary-card span {
                color: #64748b;
                font-size: 13px;
            }

            .damage-summary-card strong {
                color: #1e293b;
                font-size: 27px;
            }

            .damage-form-card,
            .damage-table-card {
                margin-bottom: 22px;
            }

            .damage-form-card h3,
            .damage-table-heading h3 {
                margin-top: 0;
                color: #1e293b;
            }

            .damage-form-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 16px;
            }

            .damage-form-grid > div {
                min-width: 0;
            }

            .damage-form-grid label {
                display: block;
                margin-bottom: 7px;
                font-size: 13px;
                font-weight: 600;
                color: #334155;
            }

            .damage-form-grid input,
            .damage-form-grid select,
            .damage-form-grid textarea,
            .damage-filters select {
                width: 100%;
                box-sizing: border-box;
                padding: 11px 12px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                background: #fff;
                color: #1e293b;
                font: inherit;
            }

            .damage-form-grid textarea {
                resize: vertical;
            }

            .damage-full-width {
                grid-column: 1 / -1;
            }

            .damage-form-actions {
                display: flex;
                gap: 10px;
                margin-top: 18px;
            }

            .damage-form-actions button {
                border: 0;
                border-radius: 8px;
                padding: 11px 17px;
                background: #2563eb;
                color: white;
                cursor: pointer;
                font-weight: 600;
            }

            .damage-form-actions button[hidden] {
                display: none;
            }

            #damageCancelBtn {
                background: #64748b;
            }

            .damage-table-heading {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 15px;
                flex-wrap: wrap;
                margin-bottom: 15px;
            }

            .damage-table-heading p {
                color: #64748b;
                font-size: 13px;
            }

            .damage-filters {
                display: flex;
                gap: 9px;
                flex-wrap: wrap;
            }

            .damage-filters select {
                width: auto;
                min-width: 170px;
            }

            .damage-table-wrapper {
                overflow-x: auto;
            }

            .damage-table {
                width: 100%;
                min-width: 1050px;
                border-collapse: collapse;
            }

            .damage-table th,
            .damage-table td {
                padding: 12px;
                text-align: left;
                border-bottom: 1px solid #e2e8f0;
                font-size: 13px;
                vertical-align: middle;
            }

            .damage-table th {
                background: #f8fafc;
                color: #475569;
                white-space: nowrap;
            }

            .damage-priority {
                display: inline-block;
                padding: 5px 9px;
                border-radius: 20px;
                font-size: 11px;
                font-weight: 700;
                background: #e2e8f0;
                color: #334155;
            }

            .damage-priority.rendah {
                background: #dcfce7;
                color: #166534;
            }

            .damage-priority.sedang {
                background: #fef3c7;
                color: #92400e;
            }

            .damage-priority.tinggi,
            .damage-priority.kritis {
                background: #fee2e2;
                color: #991b1b;
            }

            .damage-status-select {
                max-width: 155px;
                padding: 7px;
                border: 1px solid #cbd5e1;
                border-radius: 7px;
                background: white;
            }

            .damage-actions {
                display: flex;
                gap: 6px;
            }

            .damage-actions button {
                width: 32px;
                height: 32px;
                border: 0;
                border-radius: 6px;
                background: #eff6ff;
                color: #2563eb;
                cursor: pointer;
            }

            .damage-actions button:last-child {
                background: #fee2e2;
                color: #dc2626;
            }

            .damage-empty {
                padding: 25px !important;
                text-align: center !important;
                color: #64748b;
            }

            .damage-detail-overlay {
                display: none;
                position: fixed;
                inset: 0;
                z-index: 100000;
                align-items: center;
                justify-content: center;
                padding: 18px;
                background: rgba(15,23,42,.6);
            }

            .damage-detail-overlay.show {
                display: flex;
            }

            .damage-detail-box {
                width: min(550px, 100%);
                max-height: 85vh;
                overflow-y: auto;
                padding: 22px;
                border-radius: 14px;
                background: white;
                color: #1e293b;
                box-shadow: 0 15px 45px #0003;
            }

            .damage-detail-header {
                display: flex;
                justify-content: space-between;
                gap: 15px;
                margin-bottom: 20px;
            }

            .damage-detail-header h3 {
                margin: 0 0 5px;
            }

            .damage-detail-header p {
                color: #64748b;
                font-size: 13px;
            }

            .damage-detail-header button {
                border: 0;
                border-radius: 7px;
                width: 35px;
                height: 35px;
                font-size: 22px;
                cursor: pointer;
            }

            .damage-detail-content p {
                line-height: 1.6;
                overflow-wrap: anywhere;
            }

            .damage-detail-content h4 {
                margin: 18px 0 7px;
            }

            @media (max-width: 850px) {
                .damage-summary {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }
            }

            @media (max-width: 550px) {
                .damage-form-grid {
                    grid-template-columns: 1fr;
                }

                .damage-full-width {
                    grid-column: auto;
                }

                .damage-filters,
                .damage-filters select {
                    width: 100%;
                }

                .damage-form-actions {
                    flex-direction: column;
                }

                .damage-form-actions button {
                    width: 100%;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // =================================================
    // EVENT
    // =================================================

    function registerEvents() {
        $("#damageForm")?.addEventListener(
            "submit",
            handleSubmit
        );

        $("#damageCancelBtn")?.addEventListener(
            "click",
            resetForm
        );

        $("#damageLabFilter")?.addEventListener(
            "change",
            renderTable
        );

        $("#damageStatusFilter")?.addEventListener(
            "change",
            renderTable
        );

        $("#damageTableBody")?.addEventListener(
            "click",
            event => {
                const target = event.target;

                if (!(target instanceof Element)) return;

                const edit = target.closest("[data-edit-damage]");
                const detail = target.closest("[data-detail-damage]");
                const remove = target.closest("[data-delete-damage]");

                if (edit) {
                    editDamage(edit.dataset.editDamage);
                }

                if (detail) {
                    showDetail(detail.dataset.detailDamage);
                }

                if (remove) {
                    deleteDamage(remove.dataset.deleteDamage);
                }
            }
        );

        $("#damageTableBody")?.addEventListener(
            "change",
            event => {
                const target = event.target;

                if (!(target instanceof Element)) return;

                const select = target.closest("[data-status-id]");
                if (!select) return;

                updateStatus(
                    select.dataset.statusId,
                    select.value
                );
            }
        );

        // Perbarui data ketika halaman dibuka kembali.
        $$( '[data-page="kerusakan"], a[href="#kerusakan"]' )
            .forEach(link => {
                link.addEventListener("click", () => {
                    damages = readData(STORAGE.damages);
                    renderComputerOptions();
                    renderAll();
                });
            });

        // Perbarui pilihan komputer ketika data komputer berubah.
        window.addEventListener("storage", event => {
            if (event.key === STORAGE.computers) {
                renderComputerOptions();
            }
        });
    }

    // =================================================
    // RENDER
    // =================================================

    function renderAll() {
        renderSummary();
        renderTable();
    }

    // =================================================
    // INISIALISASI
    // =================================================

    function init() {
        if (!$("#kerusakan") || !$("#damageForm")) {
            return;
        }

        damages = readData(STORAGE.damages);

        addStyles();
        renderComputerOptions();
        registerEvents();

        const date = $("#damageDate");
        if (date) date.value = today();

        renderAll();
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            init,
            { once: true }
        );
    } else {
        init();
    }

})();
