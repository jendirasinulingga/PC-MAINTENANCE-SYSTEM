/* =====================================================
   PC MAINTENANCE SYSTEM
   JADWAL & RIWAYAT PERAWATAN
   Lab Komputer 1 dan Lab Komputer 2
   Versi dengan Detail Riwayat yang Diperbarui
===================================================== */

(() => {
    "use strict";

    const STORAGE = {
        computers: "computers",
        schedules: "pcMaintenanceSchedules",
        history: "pcMaintenanceHistory"
    };

    let schedules = [];
    let history = [];
    let activeLab = "Lab Komputer 1";
    let historyLab = "Lab Komputer 1";
    let editingId = null;

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    // =================================================
    // PENYIMPANAN
    // =================================================

    function readData(key) {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            return Array.isArray(data) ? data : [];
        } catch (error) {
            console.error("Gagal membaca data:", key, error);
            return [];
        }
    }

    function saveData(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            return true;
        } catch (error) {
            console.error("Gagal menyimpan data:", key, error);
            showMessage("Penyimpanan gagal. Periksa kapasitas browser.", "error");
            return false;
        }
    }

    function makeId() {
        return "PM-" + Date.now() + "-" +
            Math.random().toString(36).slice(2, 7);
    }

    // =================================================
    // TANGGAL
    // =================================================

    function today() {
        const d = new Date();

        return [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, "0"),
            String(d.getDate()).padStart(2, "0")
        ].join("-");
    }

    function addDays(dateString, days) {
        const d = new Date(dateString + "T00:00:00");
        d.setDate(d.getDate() + Number(days));

        return [
            d.getFullYear(),
            String(d.getMonth() + 1).padStart(2, "0"),
            String(d.getDate()).padStart(2, "0")
        ].join("-");
    }

    function formatDate(value) {
        if (!value) return "-";

        const d = new Date(value + "T00:00:00");

        if (Number.isNaN(d.getTime())) return value;

        return d.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    // =================================================
    // NOTIFIKASI
    // =================================================

    function showMessage(message, type = "success") {
        let toast = $("#maintenanceToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "maintenanceToast";
            toast.className = "maintenance-toast";
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.className = `maintenance-toast ${type} show`;

        clearTimeout(showMessage.timer);

        showMessage.timer = setTimeout(() => {
            toast.classList.remove("show");
        }, 3500);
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

    function getLab(pc) {
        return pc?.lab || "";
    }

    function getName(pc) {
        return pc?.name || pc?.code || "Komputer";
    }

    function getCode(pc) {
        return pc?.code || pc?.id || "-";
    }

    // =================================================
    // KONDISI KOMPUTER
    // =================================================

    function getConditionInfo(condition) {
        const value = String(condition || "").trim().toLowerCase();

        if (value === "rusak") {
            return {
                label: "Rusak",
                priority: "Tinggi",
                badge: "condition-broken",
                type: "Korektif",
                typeLabel: "Corrective Maintenance",
                recommendations: [
                    "Identifikasi gejala kerusakan komputer sebelum melakukan pembongkaran.",
                    "Periksa kabel power, konektor, dan sumber listrik.",
                    "Periksa kondisi RAM, penyimpanan, dan motherboard.",
                    "Periksa kipas pendingin serta kemungkinan panas berlebih.",
                    "Lakukan pengujian komponen untuk menemukan penyebab kerusakan.",
                    "Lakukan perbaikan atau penggantian komponen jika diperlukan.",
                    "Uji kembali komputer setelah tindakan perbaikan."
                ]
            };
        }

        if (value === "perlu maintenance") {
            return {
                label: "Perlu Maintenance",
                priority: "Sedang",
                badge: "condition-maintenance",
                type: "Inspeksi",
                typeLabel: "Inspeksi / Preventive Maintenance",
                recommendations: [
                    "Periksa kondisi fisik casing dan komponen komputer.",
                    "Bersihkan debu pada casing, kipas, dan ventilasi udara.",
                    "Periksa suhu kerja dan kelancaran kipas pendingin.",
                    "Periksa kondisi kabel serta konektor perangkat.",
                    "Periksa kesehatan media penyimpanan dan kapasitas ruang.",
                    "Periksa sistem operasi dan aplikasi yang digunakan.",
                    "Lakukan pengujian fungsi komputer setelah pemeriksaan."
                ]
            };
        }

        return {
            label: "Baik",
            priority: "Rendah",
            badge: "condition-good",
            type: "Preventive",
            typeLabel: "Preventive Maintenance",
            recommendations: [
                "Lakukan pembersihan debu pada bagian luar komputer.",
                "Periksa kondisi kabel power dan kabel data.",
                "Pastikan ventilasi udara tidak terhalang.",
                "Periksa fungsi kipas pendingin.",
                "Periksa kondisi keyboard, mouse, dan monitor.",
                "Periksa pembaruan sistem operasi dan keamanan.",
                "Lakukan pengujian fungsi komputer secara berkala."
            ]
        };
    }

    function renderConditionPanel() {
        const panel = $("#computerConditionPanel");
        if (!panel) return;

        const computerId = $("#scheduleComputer")?.value;
        const pc = getComputer(computerId);

        if (!pc) {
            panel.hidden = true;
            return;
        }

        const info = getConditionInfo(pc.condition);

        panel.hidden = false;
        panel.style.display = "block";

        const name = $("#conditionComputerName");
        const badge = $("#conditionBadge");
        const priority = $("#conditionPriority");
        const type = $("#conditionSuggestedType");
        const recommendations = $("#conditionRecommendations");

        if (name) name.textContent = getName(pc);

        if (badge) {
            badge.textContent = info.label;
            badge.className = "condition-badge " + info.badge;
        }

        if (priority) priority.textContent = info.priority;
        if (type) type.textContent = info.typeLabel;

        if (recommendations) {
            recommendations.innerHTML = info.recommendations
                .map(item => `<li>${escapeHTML(item)}</li>`)
                .join("");
        }

        const typeSelect = $("#scheduleType");

        if (typeSelect && !editingId) {
            typeSelect.value = info.type;
        }
    }

    // =================================================
    // FREKUENSI
    // =================================================

    function getInterval() {
        const frequency = $("#scheduleFrequency")?.value || "weekly";

        const values = {
            daily: 1,
            weekly: 7,
            monthly: 30
        };

        if (frequency === "custom") {
            return Math.max(
                1,
                Number($("#scheduleInterval")?.value || 1)
            );
        }

        return values[frequency] || 7;
    }

    function getFrequencyLabel(item) {
        const labels = {
            daily: "Harian (1 hari)",
            weekly: "Mingguan (7 hari)",
            monthly: "Bulanan (30 hari)",
            custom: `Custom (${item.interval} hari)`
        };

        return labels[item.frequency] || "-";
    }

    function updateCustomInterval() {
        const frequency = $("#scheduleFrequency")?.value;
        const group = $("#customIntervalGroup");

        if (group) {
            group.style.display =
                frequency === "custom" ? "block" : "none";
        }

        const input = $("#scheduleInterval");

        if (input) {
            input.required = frequency === "custom";
        }
    }

    // =================================================
    // LABORATORIUM
    // =================================================

    function renderComputerOptions() {
        const select = $("#scheduleComputer");
        if (!select) return;

        const previous = select.value;
        const allComputers = getComputers();

        const computers = allComputers.filter(pc =>
            String(pc.lab || "").trim() === activeLab
        );

        computers.sort((a, b) =>
            String(a.code || "").localeCompare(
                String(b.code || ""),
                "id",
                { numeric: true }
            )
        );

        select.innerHTML = `
            <option value="">-- Pilih Komputer --</option>

            ${computers.map(pc => {
                const condition = String(pc.condition || "Baik").trim();

                return `
                    <option value="${escapeHTML(pc.id)}">
                        ${escapeHTML(getCode(pc))} -
                        ${escapeHTML(getName(pc))}
                        (${escapeHTML(condition)})
                    </option>
                `;
            }).join("")}
        `;

        if (computers.some(pc =>
            String(pc.id) === String(previous)
        )) {
            select.value = previous;
        }

        renderConditionPanel();
    }

    function selectLab(lab) {
        activeLab = lab;

        $$("[data-schedule-lab]").forEach(button => {
            const active = button.dataset.scheduleLab === lab;
            button.classList.toggle("active", active);
            button.setAttribute("aria-pressed", String(active));
        });

        const label = $("#scheduleActiveLabLabel");
        if (label) label.textContent = lab;

        const description = $("#scheduleTableDescription");

        if (description) {
            description.textContent = `Daftar jadwal maintenance ${lab}`;
        }

        resetForm();
        renderSchedules();
    }

    // =================================================
    // FORM JADWAL
    // =================================================

    function resetForm() {
        $("#scheduleForm")?.reset();

        editingId = null;

        const title = $("#scheduleFormTitle");
        const submit = $("#scheduleSubmitBtn");
        const cancel = $("#scheduleCancelBtn");

        if (title) title.textContent = "Tambah Jadwal Maintenance";

        if (submit) {
            submit.innerHTML =
                '<i class="fas fa-save"></i> Simpan Jadwal';
        }

        if (cancel) cancel.style.display = "none";

        updateCustomInterval();
        renderComputerOptions();

        const panel = $("#computerConditionPanel");
        if (panel) panel.hidden = true;
    }

    function handleSubmit(event) {
        event.preventDefault();

        const computerId = $("#scheduleComputer")?.value;
        const pc = getComputer(computerId);

        const date = $("#scheduleLastDate")?.value;
        const frequency = $("#scheduleFrequency")?.value || "weekly";
        const type = $("#scheduleType")?.value || "Preventive";
        const notes = $("#scheduleNotes")?.value || "";

        if (!pc) {
            showMessage("Silakan pilih komputer terlebih dahulu.", "error");
            return;
        }

        if (getLab(pc) !== activeLab) {
            showMessage("Komputer tidak sesuai dengan laboratorium aktif.", "error");
            return;
        }

        if (!date) {
            showMessage("Tanggal maintenance harus diisi.", "error");
            return;
        }

        const interval = getInterval();

        if (
            frequency === "custom" &&
            (!$("#scheduleInterval")?.value || interval < 1)
        ) {
            showMessage("Masukkan interval custom yang benar.", "error");
            return;
        }

        const duplicate = schedules.find(item =>
            String(item.computerId) === String(computerId) &&
            item.lab === activeLab &&
            item.id !== editingId
        );

        if (duplicate) {
            showMessage("Komputer ini sudah memiliki jadwal aktif.", "error");
            return;
        }

        const schedule = {
            id: editingId || makeId(),
            computerId: pc.id,
            computerCode: getCode(pc),
            computerName: getName(pc),
            lab: activeLab,
            type,
            frequency,
            interval,
            lastDate: date,
            nextDate: addDays(date, interval),
            notes,
            createdAt: new Date().toISOString()
        };

        const wasEditing = Boolean(editingId);

        const updated = editingId
            ? schedules.map(item =>
                item.id === editingId ? schedule : item
            )
            : [...schedules, schedule];

        if (!saveData(STORAGE.schedules, updated)) return;

        schedules = updated;

        resetForm();
        renderSchedules();

        showMessage(
            wasEditing
                ? "Jadwal berhasil diperbarui."
                : "Jadwal maintenance berhasil disimpan."
        );
    }

    function editSchedule(id) {
        const item = schedules.find(row => row.id === id);
        if (!item) return;

        if (item.lab !== activeLab) {
            selectLab(item.lab);
        }

        editingId = item.id;

        renderComputerOptions();

        $("#scheduleComputer").value = item.computerId;
        $("#scheduleType").value = item.type || "Preventive";
        $("#scheduleFrequency").value = item.frequency || "weekly";
        $("#scheduleInterval").value = item.interval || 7;
        $("#scheduleLastDate").value = item.lastDate || today();
        $("#scheduleNotes").value = item.notes || "";

        updateCustomInterval();
        renderConditionPanel();

        const title = $("#scheduleFormTitle");
        const submit = $("#scheduleSubmitBtn");
        const cancel = $("#scheduleCancelBtn");

        if (title) title.textContent = "Edit Jadwal Maintenance";
        if (submit) submit.textContent = "Simpan Perubahan";
        if (cancel) cancel.style.display = "inline-block";

        $("#scheduleForm")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // =================================================
    // KONFIRMASI KUSTOM JADWAL
    // =================================================

    function confirmAction(message, callback) {
        let modal = $("#scheduleConfirmModal");

        if (!modal) {
            modal = document.createElement("div");
            modal.id = "scheduleConfirmModal";
            modal.className = "maintenance-confirm";
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="maintenance-confirm-box">
                <h3>Konfirmasi</h3>
                <p>${escapeHTML(message)}</p>

                <div class="maintenance-confirm-actions">
                    <button type="button" data-cancel>Batalkan</button>
                    <button type="button" data-continue>Ya, Lanjutkan</button>
                </div>
            </div>
        `;

        modal.classList.add("show");

        $("[data-cancel]", modal).onclick = () => {
            modal.classList.remove("show");
        };

        $("[data-continue]", modal).onclick = () => {
            modal.classList.remove("show");
            callback();
        };
    }

    function deleteSchedule(id) {
        const item = schedules.find(row => row.id === id);
        if (!item) return;

        confirmAction(
            "Apakah kamu yakin ingin menghapus jadwal ini?",
            () => {
                const updated = schedules.filter(row => row.id !== id);

                if (!saveData(STORAGE.schedules, updated)) return;

                schedules = updated;
                renderSchedules();

                showMessage("Jadwal berhasil dihapus.");
            }
        );
    }

    // =================================================
    // STATUS JADWAL
    // =================================================

    function getStatus(item) {
        const date = item.nextDate || "";

        if (!date) return "scheduled";
        if (date < today()) return "overdue";
        if (date === today()) return "today";

        const diff = Math.ceil(
            (
                new Date(date + "T00:00:00") -
                new Date(today() + "T00:00:00")
            ) / 86400000
        );

        return diff <= 7 ? "soon" : "scheduled";
    }

    function getStatusLabel(status) {
        return {
            overdue: "Terlambat",
            today: "Hari Ini",
            soon: "Segera",
            scheduled: "Terjadwal"
        }[status] || "Terjadwal";
    }

    // =================================================
    // TABEL JADWAL
    // =================================================

    function renderSchedules() {
        const body = $("#scheduleTableBody");
        if (!body) return;

        const filtered = schedules.filter(item =>
            item.lab === activeLab
        );

        body.innerHTML = filtered.length
            ? filtered.map((item, index) => {
                const status = getStatus(item);

                return `
                    <tr>
                        <td>${index + 1}</td>
                        <td><strong>${escapeHTML(item.computerCode)}</strong></td>
                        <td>${escapeHTML(item.computerName)}</td>
                        <td>${escapeHTML(item.lab)}</td>
                        <td>${escapeHTML(item.type)}</td>
                        <td>${escapeHTML(getFrequencyLabel(item))}</td>
                        <td>${escapeHTML(formatDate(item.lastDate))}</td>
                        <td>${escapeHTML(formatDate(item.nextDate))}</td>

                        <td>
                            <span class="schedule-status ${status}">
                                ${getStatusLabel(status)}
                            </span>
                        </td>

                        <td>
                            <div class="schedule-actions">
                                <button type="button"
                                    data-action="complete"
                                    data-id="${escapeHTML(item.id)}">
                                    Selesaikan
                                </button>

                                <button type="button"
                                    data-action="edit"
                                    data-id="${escapeHTML(item.id)}">
                                    Edit
                                </button>

                                <button type="button"
                                    data-action="delete"
                                    data-id="${escapeHTML(item.id)}">
                                    Hapus
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join("")
            : `
                <tr>
                    <td colspan="10" class="schedule-empty">
                        Belum ada jadwal maintenance aktif di
                        ${escapeHTML(activeLab)}.
                    </td>
                </tr>
            `;

        const count = key =>
            filtered.filter(item => getStatus(item) === key).length;

        if ($("#scheduleTotal")) {
            $("#scheduleTotal").textContent = filtered.length;
        }

        if ($("#scheduleSoon")) {
            $("#scheduleSoon").textContent = count("soon");
        }

        if ($("#scheduleToday")) {
            $("#scheduleToday").textContent = count("today");
        }

        if ($("#scheduleOverdue")) {
            $("#scheduleOverdue").textContent = count("overdue");
        }
    }

    // =================================================
    // CHECKLIST MAINTENANCE
    // =================================================

    const CHECKLIST = [
        "Mematikan komputer dengan prosedur yang benar.",
        "Memeriksa kondisi fisik casing komputer.",
        "Membersihkan debu pada casing dan ventilasi.",
        "Memeriksa kipas pendingin dan aliran udara.",
        "Memeriksa kabel power dan kabel data.",
        "Memeriksa kondisi RAM dan konektor.",
        "Memeriksa kondisi motherboard.",
        "Memeriksa kondisi media penyimpanan.",
        "Memeriksa sistem operasi dan perangkat lunak.",
        "Memeriksa fungsi keyboard, mouse, dan monitor.",
        "Menyalakan komputer dan menguji fungsinya."
    ];

    function openChecklist(id) {
        const item = schedules.find(row => row.id === id);
        if (!item) return;

        let modal = $("#maintenanceChecklistModal");

        if (!modal) {
            modal = document.createElement("div");
            modal.id = "maintenanceChecklistModal";
            modal.className = "maintenance-modal";
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="maintenance-modal-content">
                <div class="maintenance-modal-header">
                    <div>
                        <h2>Selesaikan Maintenance</h2>
                        <p>${escapeHTML(item.computerCode)} -
                            ${escapeHTML(item.computerName)}</p>
                        <small>${escapeHTML(item.lab)}</small>
                    </div>

                    <button type="button" data-close>&times;</button>
                </div>

                <h3>Checklist Pemeriksaan</h3>

                <div class="maintenance-checklist">
                    ${CHECKLIST.map((text, index) => `
                        <label class="maintenance-check-item">
                            <input type="checkbox" value="${index}">
                            <span>${escapeHTML(text)}</span>
                        </label>
                    `).join("")}
                </div>

                <label for="maintenanceResultNotes">
                    Catatan hasil maintenance
                </label>

                <textarea id="maintenanceResultNotes"
                    placeholder="Tuliskan hasil pemeriksaan dan tindakan yang dilakukan..."></textarea>

                <div class="maintenance-modal-footer">
                    <span id="maintenanceChecklistCount">
                        0 dari ${CHECKLIST.length} diperiksa
                    </span>

                    <button type="button" data-finish>
                        Selesaikan Maintenance
                    </button>
                </div>

                <p id="maintenanceChecklistError"
                    class="maintenance-inline-error"></p>
            </div>
        `;

        modal.classList.add("show");

        const updateCount = () => {
            const checked = $$(
                'input[type="checkbox"]:checked',
                modal
            ).length;

            $("#maintenanceChecklistCount", modal).textContent =
                `${checked} dari ${CHECKLIST.length} diperiksa`;
        };

        $$('input[type="checkbox"]', modal).forEach(input => {
            input.addEventListener("change", updateCount);
        });

        $("[data-close]", modal).onclick = () => {
            modal.classList.remove("show");
        };

        $("[data-finish]", modal).onclick = () => {
            completeMaintenance(item.id, modal);
        };
    }

    function completeMaintenance(id, modal) {
        const item = schedules.find(row => row.id === id);
        if (!item) return;

        const checked = $$(
            'input[type="checkbox"]:checked',
            modal
        );

        if (!checked.length) {
            $("#maintenanceChecklistError", modal).textContent =
                "Centang minimal satu checklist pemeriksaan.";
            return;
        }

        const record = {
            id: makeId(),
            scheduleId: item.id,
            computerId: item.computerId,
            computerCode: item.computerCode,
            computerName: item.computerName,
            lab: item.lab,
            type: item.type,
            date: today(),
            completedAt: new Date().toISOString(),
            checklist: checked.map(input =>
                CHECKLIST[Number(input.value)]
            ),
            totalChecklist: checked.length,
            notes: $("#maintenanceResultNotes", modal)?.value || ""
        };

        const updatedHistory = [...history, record];
        const updatedSchedules = schedules.filter(row => row.id !== id);

        // Simpan riwayat terlebih dahulu.
        if (!saveData(STORAGE.history, updatedHistory)) return;

        // Hapus jadwal aktif setelah riwayat berhasil disimpan.
        if (!saveData(STORAGE.schedules, updatedSchedules)) {
            saveData(STORAGE.history, history);
            return;
        }

        history = updatedHistory;
        schedules = updatedSchedules;

        modal.classList.remove("show");

        renderSchedules();
        renderHistory();

        showMessage(
            "Maintenance selesai. Riwayat tersimpan dan jadwal aktif telah dihapus."
        );
    }

    // =================================================
    // HALAMAN RIWAYAT PERAWATAN
    // =================================================

    function ensureHistoryContainer() {
        const section = $("#riwayat");
        if (!section) return null;

        let container = $("#maintenanceHistoryContainer");

        if (!container) {
            container = document.createElement("div");
            container.id = "maintenanceHistoryContainer";
            section.appendChild(container);
        }

        return container;
    }

    function renderHistory() {
        const container = ensureHistoryContainer();
        if (!container) return;

        const filtered = history
            .filter(item => item.lab === historyLab)
            .sort((a, b) =>
                new Date(b.completedAt || b.date) -
                new Date(a.completedAt || a.date)
            );

        container.innerHTML = `
            <div class="maintenance-history-header">
                <div>
                    <h2>Daftar Riwayat Perawatan</h2>
                    <p>Catatan maintenance komputer yang telah diselesaikan.</p>
                </div>

                <div class="maintenance-history-tabs">
                    <button type="button"
                        data-history-lab="Lab Komputer 1"
                        class="${historyLab === "Lab Komputer 1" ? "active" : ""}">
                        Lab 1
                    </button>

                    <button type="button"
                        data-history-lab="Lab Komputer 2"
                        class="${historyLab === "Lab Komputer 2" ? "active" : ""}">
                        Lab 2
                    </button>
                </div>
            </div>

            <div class="maintenance-history-summary">
                <strong>${filtered.length}</strong>
                <span>Riwayat perawatan ${escapeHTML(historyLab)}</span>
            </div>

            <div class="maintenance-history-table-wrap">
                <table class="maintenance-history-table">
                    <thead>
                        <tr>
                            <th>No.</th>
                            <th>Tanggal</th>
                            <th>Kode Komputer</th>
                            <th>Nama Komputer</th>
                            <th>Jenis Maintenance</th>
                            <th>Checklist</th>
                            <th>Catatan</th>
                            <th>Detail</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${filtered.length
                            ? filtered.map((item, index) => `
                                <tr>
                                    <td>${index + 1}</td>
                                    <td>${escapeHTML(formatDate(item.date))}</td>
                                    <td>${escapeHTML(item.computerCode)}</td>
                                    <td>${escapeHTML(item.computerName)}</td>
                                    <td>${escapeHTML(item.type)}</td>
                                    <td>${Number(item.totalChecklist || 0)} item</td>
                                    <td>${escapeHTML(item.notes || "-")}</td>

                                    <td>
                                        <button type="button"
                                            data-history-detail="${escapeHTML(item.id)}">
                                            Lihat Detail
                                        </button>
                                    </td>
                                </tr>
                            `).join("")
                            : `
                                <tr>
                                    <td colspan="8" class="schedule-empty">
                                        Belum ada riwayat perawatan di
                                        ${escapeHTML(historyLab)}.
                                    </td>
                                </tr>
                            `
                        }
                    </tbody>
                </table>
            </div>
        `;

        $$("[data-history-lab]", container).forEach(button => {
            button.addEventListener("click", () => {
                historyLab = button.dataset.historyLab;
                renderHistory();
            });
        });

        $$("[data-history-detail]", container).forEach(button => {
            button.addEventListener("click", () => {
                showHistoryDetail(button.dataset.historyDetail);
            });
        });
    }

    // =================================================
    // DETAIL RIWAYAT PERAWATAN - DESAIN BARU
    // =================================================

    function showHistoryDetail(id) {
        const item = history.find(row => row.id === id);
        if (!item) return;

        let modal = $("#maintenanceHistoryDetail");

        if (!modal) {
            modal = document.createElement("div");
            modal.id = "maintenanceHistoryDetail";
            modal.className = "maintenance-modal";
            document.body.appendChild(modal);
        }

        const checklist = Array.isArray(item.checklist)
            ? item.checklist
            : [];

        modal.innerHTML = `
            <div class="maintenance-modal-content history-detail-content">

                <div class="history-detail-header">
                    <div class="history-detail-heading">
                        <span class="history-detail-eyebrow">
                            DOKUMENTASI MAINTENANCE
                        </span>

                        <h2>Detail Riwayat Perawatan</h2>

                        <p class="history-detail-computer">
                            <strong>${escapeHTML(item.computerCode || "-")}</strong>
                            <span>·</span>
                            ${escapeHTML(item.computerName || "Komputer")}
                        </p>
                    </div>

                    <button
                        type="button"
                        class="history-detail-close"
                        data-close-detail
                        aria-label="Tutup detail">
                        &times;
                    </button>
                </div>

                <section class="history-detail-section">
                    <h3>Informasi Perawatan</h3>

                    <div class="history-detail-info-grid">
                        <div class="history-detail-info-card">
                            <span>Laboratorium</span>
                            <strong>${escapeHTML(item.lab || "-")}</strong>
                        </div>

                        <div class="history-detail-info-card">
                            <span>Tanggal Perawatan</span>
                            <strong>${escapeHTML(formatDate(item.date))}</strong>
                        </div>

                        <div class="history-detail-info-card history-detail-info-wide">
                            <span>Jenis Maintenance</span>
                            <strong>${escapeHTML(item.type || "-")}</strong>
                        </div>
                    </div>
                </section>

                <section class="history-detail-section">
                    <div class="history-detail-section-heading">
                        <h3>Checklist Pemeriksaan</h3>

                        <span class="history-detail-count">
                            ${checklist.length} item selesai
                        </span>
                    </div>

                    ${
                        checklist.length
                        ? `
                            <ul class="history-detail-checklist">
                                ${checklist.map(text => `
                                    <li>
                                        <span class="history-detail-check-icon">
                                            &#10003;
                                        </span>

                                        <span>${escapeHTML(text)}</span>
                                    </li>
                                `).join("")}
                            </ul>
                        `
                        : `
                            <div class="history-detail-empty">
                                Tidak ada checklist yang tercatat.
                            </div>
                        `
                    }
                </section>

                <section class="history-detail-section">
                    <h3>Catatan Teknisi</h3>

                    <div class="history-detail-notes">
                        ${escapeHTML(item.notes || "Tidak ada catatan teknisi.")}
                    </div>
                </section>

                <div class="history-detail-footer">
                    <button type="button" data-close-detail>
                        Tutup Detail
                    </button>
                </div>

            </div>
        `;

        modal.classList.add("show");

        $$("[data-close-detail]", modal).forEach(button => {
            button.onclick = () => {
                modal.classList.remove("show");
            };
        });

        modal.onclick = event => {
            if (event.target === modal) {
                modal.classList.remove("show");
            }
        };
    }

    // =================================================
    // EVENT
    // =================================================

    function registerEvents() {
        $("#scheduleForm")?.addEventListener("submit", handleSubmit);

        $("#scheduleCancelBtn")?.addEventListener("click", resetForm);

        $("#scheduleComputer")?.addEventListener(
            "change",
            renderConditionPanel
        );

        $("#scheduleFrequency")?.addEventListener(
            "change",
            updateCustomInterval
        );

        $$("[data-schedule-lab]").forEach(button => {
            button.addEventListener("click", () => {
                selectLab(button.dataset.scheduleLab);
            });
        });

        $("#scheduleTableBody")?.addEventListener("click", event => {
            const button = event.target.closest("[data-action]");
            if (!button) return;

            const id = button.dataset.id;

            if (button.dataset.action === "complete") {
                openChecklist(id);
            }

            if (button.dataset.action === "edit") {
                editSchedule(id);
            }

            if (button.dataset.action === "delete") {
                deleteSchedule(id);
            }
        });

        $$('[data-page="riwayat"], a[href="#riwayat"]').forEach(link => {
            link.addEventListener("click", renderHistory);
        });
    }

    // =================================================
    // CSS TAMBAHAN
    // =================================================

    function addStyles() {
        if ($("#maintenanceDynamicStyles")) return;

        const style = document.createElement("style");
        style.id = "maintenanceDynamicStyles";

        style.textContent = `

            /* PANEL KONDISI KOMPUTER */

            .computer-condition-panel {
                margin-top: 14px;
                padding: 16px;
                border: 1px solid #dbeafe;
                border-radius: 12px;
                background: #f8fbff;
            }

            .condition-panel-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 10px;
                flex-wrap: wrap;
                margin-bottom: 14px;
            }

            .condition-panel-caption {
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 1px;
                color: #64748b;
            }

            .condition-panel-header h4 {
                margin: 5px 0 0;
            }

            .condition-badge {
                padding: 7px 12px;
                border-radius: 20px;
                font-size: 12px;
                font-weight: 700;
                background: #dcfce7;
                color: #166534;
            }

            .condition-broken {
                background: #fee2e2;
                color: #991b1b;
            }

            .condition-maintenance {
                background: #ffedd5;
                color: #9a3412;
            }

            .condition-good {
                background: #dcfce7;
                color: #166534;
            }

            .condition-priority,
            .condition-suggested-type {
                display: flex;
                justify-content: space-between;
                gap: 10px;
                padding: 10px 0;
                border-bottom: 1px solid #e2e8f0;
            }

            .condition-recommendation {
                padding: 12px 0;
            }

            .condition-recommendation h5 {
                margin: 0 0 9px;
            }

            .condition-recommendation ul {
                padding-left: 22px;
                margin: 0;
            }

            .condition-recommendation li {
                margin: 7px 0;
                line-height: 1.5;
            }

            /* NOTIFIKASI JADWAL */

            .maintenance-toast {
                position: fixed;
                right: 20px;
                bottom: 20px;
                z-index: 99999;
                padding: 13px 18px;
                border-radius: 10px;
                background: #166534;
                color: white;
                opacity: 0;
                transform: translateY(12px);
                pointer-events: none;
                transition: .25s;
                max-width: min(90vw, 420px);
                box-shadow: 0 5px 20px #0002;
            }

            .maintenance-toast.error {
                background: #b91c1c;
            }

            .maintenance-toast.show {
                opacity: 1;
                transform: translateY(0);
            }

            /* MODAL UMUM */

            .maintenance-modal,
            .maintenance-confirm {
                display: none;
                position: fixed;
                inset: 0;
                z-index: 99990;
                background: #0f172a99;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }

            .maintenance-modal.show,
            .maintenance-confirm.show {
                display: flex;
            }

            .maintenance-modal-content,
            .maintenance-confirm-box {
                width: min(700px, 100%);
                max-height: 90vh;
                overflow: auto;
                background: white;
                color: #1e293b;
                border-radius: 14px;
                padding: 22px;
                box-shadow: 0 15px 45px #0003;
            }

            .maintenance-modal-header {
                display: flex;
                justify-content: space-between;
                gap: 15px;
                align-items: flex-start;
                margin-bottom: 18px;
            }

            .maintenance-modal-header button {
                border: 0;
                background: #f1f5f9;
                border-radius: 8px;
                padding: 6px 12px;
                font-size: 22px;
                cursor: pointer;
            }

            /* CHECKLIST PENGERJAAN */

            .maintenance-checklist {
                display: grid;
                gap: 9px;
                margin: 15px 0;
            }

            .maintenance-check-item {
                display: flex;
                align-items: flex-start;
                gap: 10px;
                padding: 10px;
                border: 1px solid #e2e8f0;
                border-radius: 8px;
            }

            .maintenance-check-item input {
                margin-top: 4px;
            }

            #maintenanceResultNotes {
                display: block;
                width: 100%;
                min-height: 90px;
                padding: 10px;
                border: 1px solid #cbd5e1;
                border-radius: 8px;
                box-sizing: border-box;
                font: inherit;
                margin-top: 8px;
            }

            .maintenance-modal-footer {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                flex-wrap: wrap;
                margin-top: 16px;
            }

            .maintenance-modal-footer button,
            .maintenance-confirm-actions button,
            .maintenance-history-table button {
                border: 0;
                border-radius: 8px;
                padding: 10px 14px;
                background: #2563eb;
                color: white;
                cursor: pointer;
            }

            .maintenance-inline-error {
                color: #b91c1c;
                font-size: 13px;
            }

            /* KONFIRMASI HAPUS JADWAL */

            .maintenance-confirm-box {
                width: min(420px, 100%);
            }

            .maintenance-confirm-actions {
                display: flex;
                justify-content: flex-end;
                gap: 9px;
                margin-top: 20px;
            }

            .maintenance-confirm-actions button:first-child {
                background: #e2e8f0;
                color: #334155;
            }

            /* RIWAYAT PERAWATAN */

            .maintenance-history-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 15px;
                flex-wrap: wrap;
                margin: 20px 0;
            }

            .maintenance-history-tabs {
                display: flex;
                gap: 8px;
            }

            .maintenance-history-tabs button {
                border: 1px solid #cbd5e1;
                padding: 9px 15px;
                border-radius: 8px;
                background: white;
                cursor: pointer;
            }

            .maintenance-history-tabs button.active {
                background: #2563eb;
                color: white;
                border-color: #2563eb;
            }

            .maintenance-history-summary {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 14px;
                background: #eff6ff;
                border-radius: 9px;
                margin-bottom: 15px;
            }

            .maintenance-history-summary strong {
                font-size: 24px;
                color: #1d4ed8;
            }

            .maintenance-history-table-wrap {
                overflow-x: auto;
            }

            .maintenance-history-table {
                width: 100%;
                min-width: 850px;
                border-collapse: collapse;
            }

            .maintenance-history-table th,
            .maintenance-history-table td {
                padding: 12px;
                text-align: left;
                border-bottom: 1px solid #e2e8f0;
                vertical-align: top;
            }

            .maintenance-history-table th {
                background: #f8fafc;
            }

            .schedule-empty {
                text-align: center;
                color: #64748b;
                padding: 25px !important;
            }

            .schedule-actions {
                display: flex;
                gap: 5px;
                flex-wrap: wrap;
            }

            .schedule-actions button {
                cursor: pointer;
            }

            /* =========================================
               DETAIL RIWAYAT PERAWATAN - DESAIN BARU
            ========================================= */

            #maintenanceHistoryDetail {
                z-index: 100000;
                padding: 20px;
                background: rgba(15, 23, 42, .65);
                backdrop-filter: blur(4px);
            }

            #maintenanceHistoryDetail .history-detail-content {
                width: min(680px, 100%);
                max-height: 88vh;
                overflow-y: auto;
                padding: 0;
                border-radius: 16px;
                background: #ffffff;
                color: #1e293b;
                box-shadow: 0 24px 70px rgba(15, 23, 42, .25);
            }

            .history-detail-header {
                display: flex;
                justify-content: space-between;
                align-items: flex-start;
                gap: 18px;
                padding: 25px 28px 20px;
                border-bottom: 1px solid #e2e8f0;
                background: #f8fafc;
                border-radius: 16px 16px 0 0;
            }

            .history-detail-heading {
                min-width: 0;
            }

            .history-detail-eyebrow {
                display: block;
                margin-bottom: 7px;
                color: #2563eb;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 1.3px;
            }

            .history-detail-header h2 {
                margin: 0 0 8px;
                color: #0f172a;
                font-size: 22px;
                line-height: 1.3;
            }

            .history-detail-computer {
                margin: 0;
                color: #64748b;
                font-size: 13px;
                line-height: 1.5;
                overflow-wrap: anywhere;
            }

            .history-detail-computer strong {
                color: #2563eb;
            }

            .history-detail-close {
                flex: 0 0 36px;
                width: 36px;
                height: 36px;
                display: flex;
                align-items: center;
                justify-content: center;
                border: 1px solid #e2e8f0;
                border-radius: 9px;
                background: #ffffff;
                color: #64748b;
                font-size: 23px;
                cursor: pointer;
                transition: .2s;
            }

            .history-detail-close:hover {
                background: #fee2e2;
                color: #dc2626;
                border-color: #fecaca;
            }

            .history-detail-section {
                padding: 21px 28px;
                border-bottom: 1px solid #e2e8f0;
            }

            .history-detail-section h3 {
                margin: 0 0 14px;
                color: #1e293b;
                font-size: 15px;
                font-weight: 700;
            }

            .history-detail-info-grid {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 12px;
            }

            .history-detail-info-card {
                min-width: 0;
                padding: 13px 15px;
                border: 1px solid #e2e8f0;
                border-radius: 10px;
                background: #f8fafc;
            }

            .history-detail-info-card span {
                display: block;
                margin-bottom: 6px;
                color: #64748b;
                font-size: 12px;
            }

            .history-detail-info-card strong {
                display: block;
                color: #1e293b;
                font-size: 13px;
                line-height: 1.5;
                overflow-wrap: anywhere;
            }

            .history-detail-info-wide {
                grid-column: 1 / -1;
            }

            .history-detail-section-heading {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                flex-wrap: wrap;
                margin-bottom: 14px;
            }

            .history-detail-section-heading h3 {
                margin: 0;
            }

            .history-detail-count {
                padding: 6px 10px;
                border-radius: 20px;
                background: #dcfce7;
                color: #166534;
                font-size: 11px;
                font-weight: 700;
            }

            .history-detail-checklist {
                display: grid;
                gap: 9px;
                padding: 0;
                margin: 0;
                list-style: none;
            }

            .history-detail-checklist li {
                display: flex;
                align-items: flex-start;
                gap: 11px;
                padding: 11px 12px;
                border: 1px solid #e2e8f0;
                border-radius: 9px;
                background: #ffffff;
                color: #334155;
                font-size: 13px;
                line-height: 1.55;
                overflow-wrap: anywhere;
            }

            .history-detail-check-icon {
                flex: 0 0 20px;
                width: 20px;
                height: 20px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                background: #dcfce7;
                color: #15803d;
                font-size: 12px;
                font-weight: 800;
            }

            .history-detail-empty {
                padding: 16px;
                border: 1px dashed #cbd5e1;
                border-radius: 9px;
                color: #64748b;
                font-size: 13px;
                text-align: center;
            }

            .history-detail-notes {
                padding: 15px;
                border: 1px solid #dbeafe;
                border-left: 4px solid #2563eb;
                border-radius: 9px;
                background: #f8fbff;
                color: #334155;
                font-size: 13px;
                line-height: 1.7;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
            }

            .history-detail-footer {
                display: flex;
                justify-content: flex-end;
                padding: 17px 28px;
                background: #ffffff;
                border-radius: 0 0 16px 16px;
            }

            .history-detail-footer button {
                min-width: 110px;
                padding: 10px 20px;
                border: none;
                border-radius: 8px;
                background: #2563eb;
                color: #ffffff;
                font-size: 13px;
                font-weight: 600;
                cursor: pointer;
                transition: .2s;
            }

            .history-detail-footer button:hover {
                background: #1d4ed8;
            }

            /* RESPONSIVE */

            @media (max-width: 600px) {
                .maintenance-modal-content {
                    padding: 16px;
                }

                .maintenance-modal-footer button {
                    width: 100%;
                }

                #maintenanceHistoryDetail {
                    padding: 10px;
                }

                #maintenanceHistoryDetail .history-detail-content {
                    max-height: 92vh;
                    border-radius: 12px;
                }

                .history-detail-header {
                    padding: 19px 17px;
                }

                .history-detail-header h2 {
                    font-size: 18px;
                }

                .history-detail-section {
                    padding: 17px;
                }

                .history-detail-info-grid {
                    grid-template-columns: 1fr;
                }

                .history-detail-info-wide {
                    grid-column: auto;
                }

                .history-detail-footer {
                    padding: 15px 17px;
                }

                .history-detail-footer button {
                    width: 100%;
                }
            }
        `;

        document.head.appendChild(style);
    }

    // =================================================
    // INISIALISASI
    // =================================================

    function init() {
        schedules = readData(STORAGE.schedules);
        history = readData(STORAGE.history);

        addStyles();
        registerEvents();
        updateCustomInterval();

        selectLab("Lab Komputer 1");
        renderHistory();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();