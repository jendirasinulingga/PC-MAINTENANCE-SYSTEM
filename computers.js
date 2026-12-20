
/* =====================================================
   PC MAINTENANCE SYSTEM
   DATA INVENTARIS KOMPUTER
   SUPABASE INTEGRATION
   ===================================================== */

"use strict";

(function () {
    // Mencegah modul dimuat dua kali.
    if (window.PCMSComputers) return;

    const supabase = window.PCMSupabase;

    let computers = [];
    let editingComputerId = null;
    let isCloudReady = false;
    let isSyncing = false;

    // =====================================================
    // 1. UTILITAS
    // =====================================================

    function computerNotify(type, message) {
        if (
            window.Notify &&
            typeof window.Notify[type] === "function"
        ) {
            window.Notify[type](message);
        } else {
            console[type === "error" ? "error" : "log"](message);
        }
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

    function today() {
        const date = new Date();
        const offset = date.getTimezoneOffset() * 60000;

        return new Date(date.getTime() - offset)
            .toISOString()
            .slice(0, 10);
    }

    function getLabId(lab) {
        const mapping = {
            "Lab Komputer 1": "LAB1",
            "Lab Komputer 2": "LAB2"
        };

        return mapping[lab] || null;
    }

    function getLabName(labId) {
        const mapping = {
            "LAB1": "Lab Komputer 1",
            "LAB2": "Lab Komputer 2"
        };

        return mapping[labId] || labId || "";
    }

    function dispatchComputerUpdate(detail = {}) {
        window.dispatchEvent(
            new CustomEvent("pc-maintenance:computers-updated", {
                detail
            })
        );
    }

    // =====================================================
    // 2. LOCAL STORAGE
    // =====================================================

    function loadComputers() {
        try {
            const stored = JSON.parse(
                localStorage.getItem("computers") || "[]"
            );

            computers = Array.isArray(stored) ? stored : [];
        } catch (error) {
            console.error(
                "[PCMSComputers] Gagal membaca localStorage:",
                error
            );

            computers = [];
        }
    }

    function saveComputers() {
        try {
            localStorage.setItem(
                "computers",
                JSON.stringify(computers)
            );

            return true;
        } catch (error) {
            console.error(
                "[PCMSComputers] Gagal menyimpan cache:",
                error
            );

            computerNotify(
                "error",
                "Gagal menyimpan cache komputer."
            );

            return false;
        }
    }

    // =====================================================
    // 3. KONVERSI DATA LOKAL KE SUPABASE
    // =====================================================

    function toDatabaseComputer(pc) {
        const labId = getLabId(pc.lab);

        if (!labId) {
            throw new Error(
                "Laboratorium komputer tidak valid: " + pc.lab
            );
        }

        return {
            id: String(pc.id),
            name: pc.name || "Komputer",
            lab_id: labId,
            desk_no: pc.code || "",
            brand: pc.brand || null,
            processor: pc.processor || null,
            ram: pc.ram || null,
            storage: pc.storage || null,
            condition: pc.condition || "Belum Diperiksa",

            // Tanggal pendaftaran komputer,
            // bukan tanggal maintenance terakhir.
            registered_date:
                pc.registeredDate ||
                (pc.createdAt
                    ? String(pc.createdAt).slice(0, 10)
                    : today()),

            notes: pc.notes || null,
            photo_url: pc.photo_url || null,
            os: pc.os || null,
            is_demo: false,
            updated_at: new Date().toISOString()
        };
    }

    // =====================================================
    // 4. KONVERSI DATA SUPABASE KE APLIKASI
    // =====================================================

    function fromDatabaseComputer(row, oldComputer = {}) {
        return {
            ...oldComputer,

            id: String(row.id),
            code: row.desk_no || "",
            name: row.name || "",
            lab: getLabName(row.lab_id),

            brand: row.brand || "",
            processor: row.processor || "",
            ram: row.ram || "",
            storage: row.storage || "",
            condition: row.condition || "Belum Diperiksa",

            registeredDate: row.registered_date || null,
            notes: row.notes || "",
            photo_url: row.photo_url || null,
            os: row.os || "",

            // Properti maintenance lokal tetap dipertahankan.
            maintenanceFrequency:
                oldComputer.maintenanceFrequency || "weekly",

            maintenanceIntervalDays:
                oldComputer.maintenanceIntervalDays || 7,

            lastMaintenanceDate:
                oldComputer.lastMaintenanceDate ?? null,

            createdAt:
                oldComputer.createdAt ||
                row.created_at ||
                null,

            updatedAt:
                row.updated_at ||
                oldComputer.updatedAt ||
                null
        };
    }

    // =====================================================
    // 5. SINKRONISASI AWAL DENGAN SUPABASE
    // =====================================================

    async function syncComputersWithSupabase() {
        if (!supabase || !supabase.isReady) {
            throw new Error("Supabase belum siap.");
        }

        if (isSyncing) return;

        isSyncing = true;

        try {
            // Ambil seluruh data komputer online.
            const result = await supabase
                .db("computers")
                .select("*")
                .order("id", { ascending: true });

            if (result.error) {
                throw result.error;
            }

            const cloudComputers = result.data || [];

            // ---------------------------------------------
            // KONDISI A:
            // DATABASE ONLINE MASIH KOSONG
            // ---------------------------------------------

            if (
                cloudComputers.length === 0 &&
                computers.length > 0
            ) {
                console.info(
                    "[PCMSComputers] Memulai migrasi inventaris lokal..."
                );

                const payload = computers.map(
                    toDatabaseComputer
                );

                const upload = await supabase
                    .db("computers")
                    .upsert(payload, {
                        onConflict: "id"
                    })
                    .select("*");

                if (upload.error) {
                    throw upload.error;
                }

                const uploaded = upload.data || [];

                const oldData = new Map(
                    computers.map(pc => [
                        String(pc.id),
                        pc
                    ])
                );

                computers = uploaded.map(row =>
                    fromDatabaseComputer(
                        row,
                        oldData.get(String(row.id)) || {}
                    )
                );

                saveComputers();

                console.info(
                    "[PCMSComputers] Migrasi berhasil:",
                    uploaded.length,
                    "komputer."
                );

                dispatchComputerUpdate({
                    action: "cloud-initial-sync"
                });
            }

            // ---------------------------------------------
            // KONDISI B:
            // DATABASE ONLINE SUDAH MEMILIKI DATA
            // ---------------------------------------------

            else {
                const localMap = new Map(
                    computers.map(pc => [
                        String(pc.id),
                        pc
                    ])
                );

                computers = cloudComputers.map(row =>
                    fromDatabaseComputer(
                        row,
                        localMap.get(String(row.id)) || {}
                    )
                );

                saveComputers();

                dispatchComputerUpdate({
                    action: "cloud-loaded"
                });
            }

            isCloudReady = true;

            renderComputers();

            computerNotify(
                "success",
                "Data komputer berhasil disinkronkan dengan Supabase."
            );

        } catch (error) {
            console.error(
                "[PCMSComputers] Sinkronisasi gagal:",
                error
            );

            isCloudReady = false;

            computerNotify(
                "error",
                "Sinkronisasi komputer gagal: " +
                (error.message || "Kesalahan koneksi.")
            );

            throw error;

        } finally {
            isSyncing = false;
        }
    }

    // =====================================================
    // 6. GENERATE KODE INVENTARIS
    // =====================================================

    function generateComputerCode(lab) {
        const prefix =
            lab === "Lab Komputer 1" ? "LAB1" : "LAB2";

        let number = 1;
        let code;

        do {
            code =
                `${prefix}-PC${String(number).padStart(3, "0")}`;

            number++;

        } while (
            computers.some(pc => pc.code === code)
        );

        return code;
    }

    // =====================================================
    // 7. TAMBAH KOMPUTER
    // =====================================================

    async function addComputer(data) {
        if (!isCloudReady) {
            computerNotify(
                "warning",
                "Database belum siap. Silakan tunggu sinkronisasi."
            );

            return false;
        }

        const now = new Date().toISOString();

        const newComputer = {
            id: String(Date.now()),
            code: generateComputerCode(data.lab),
            name: data.name,
            lab: data.lab,
            brand: data.brand,
            processor: data.processor,
            ram: data.ram,
            storage: data.storage,
            condition: data.condition,

            lastMaintenanceDate: null,

            createdAt: now,
            updatedAt: now
        };

        try {
            const payload = toDatabaseComputer(newComputer);

            const result = await supabase
                .db("computers")
                .insert(payload)
                .select("*")
                .single();

            if (result.error) {
                throw result.error;
            }

            computers.push(
                fromDatabaseComputer(result.data, newComputer)
            );

            if (!saveComputers()) {
                console.warn(
                    "[PCMSComputers] Data online tersimpan, cache gagal."
                );
            }

            renderComputers();

            dispatchComputerUpdate({
                action: "added",
                computerId: newComputer.id,
                lab: newComputer.lab
            });

            computerNotify(
                "success",
                "Data komputer berhasil disimpan ke Supabase."
            );

            return true;

        } catch (error) {
            console.error(
                "[PCMSComputers] Gagal menambahkan komputer:",
                error
            );

            computerNotify(
                "error",
                "Gagal menyimpan komputer: " + error.message
            );

            return false;
        }
    }

    // =====================================================
    // 8. EDIT KOMPUTER
    // =====================================================

    async function updateComputer(id, data) {
        if (!isCloudReady) {
            computerNotify(
                "warning",
                "Database belum siap."
            );

            return false;
        }

        const index = computers.findIndex(
            pc => String(pc.id) === String(id)
        );

        if (index === -1) {
            computerNotify(
                "error",
                "Data komputer tidak ditemukan."
            );

            return false;
        }

        const oldComputer = { ...computers[index] };

        const updatedComputer = {
            ...oldComputer,

            name: data.name,
            lab: data.lab,
            brand: data.brand,
            processor: data.processor,
            ram: data.ram,
            storage: data.storage,
            condition: data.condition,

            updatedAt: new Date().toISOString()
        };

        try {
            const payload = toDatabaseComputer(
                updatedComputer
            );

            const result = await supabase
                .db("computers")
                .update(payload)
                .eq("id", String(id))
                .select("*")
                .single();

            if (result.error) {
                throw result.error;
            }

            computers[index] = fromDatabaseComputer(
                result.data,
                updatedComputer
            );

            saveComputers();

            renderComputers();

            dispatchComputerUpdate({
                action: "updated",
                computerId: id,
                lab: updatedComputer.lab,
                oldLab: oldComputer.lab
            });

            return true;

        } catch (error) {
            console.error(
                "[PCMSComputers] Gagal memperbarui komputer:",
                error
            );

            computerNotify(
                "error",
                "Gagal memperbarui komputer: " + error.message
            );

            return false;
        }
    }

    // =====================================================
    // 9. HAPUS KOMPUTER
    // =====================================================

    async function deleteComputer(id) {
        if (!isCloudReady) {
            computerNotify(
                "warning",
                "Database belum siap."
            );

            return;
        }

        // Penghapusan komputer hanya untuk admin.
        if (
            !window.PCMSAuth ||
            !window.PCMSAuth.isAdmin()
        ) {
            computerNotify(
                "error",
                "Hanya administrator yang dapat menghapus komputer."
            );

            return;
        }

        const pc = computers.find(
            item => String(item.id) === String(id)
        );

        if (!pc) {
            computerNotify(
                "error",
                "Data komputer tidak ditemukan."
            );

            return;
        }

        if (
            !window.Notify ||
            typeof window.Notify.confirm !== "function"
        ) {
            computerNotify(
                "error",
                "Fitur konfirmasi tidak tersedia."
            );

            return;
        }

        const confirmation = await window.Notify.confirm(
            `Apakah kamu yakin ingin menghapus komputer ${pc.code} (${pc.name})?`,
            {
                title: "Hapus Data Komputer",
                confirmText: "Ya, Hapus"
            }
        );

        if (!confirmation) return;

        try {
            // Periksa apakah komputer memiliki riwayat online.
            const historyResult = await supabase
                .db("maintenance_records")
                .select("id")
                .eq("computer_id", String(id))
                .limit(1);

            if (historyResult.error) {
                throw historyResult.error;
            }

            // Periksa apakah ada riwayat lokal yang terkait.
            let localHistory = [];

            try {
                localHistory = JSON.parse(
                    localStorage.getItem("pcMaintenanceHistory") || "[]"
                );
            } catch (_) {
                localHistory = [];
            }

            const hasLocalHistory = localHistory.some(item =>
                String(item.computerId) === String(id)
            );

            if (
                (historyResult.data || []).length > 0 ||
                hasLocalHistory
            ) {
                computerNotify(
                    "warning",
                    "Komputer memiliki riwayat perawatan. Penghapusan dibatalkan agar riwayat tidak ikut hilang."
                );

                return;
            }

            const result = await supabase
                .db("computers")
                .delete()
                .eq("id", String(id))
                .select("id");

            if (result.error) {
                throw result.error;
            }

            if (!result.data || result.data.length === 0) {
                throw new Error(
                    "Data tidak terhapus. Periksa hak akses akun."
                );
            }

            computers = computers.filter(
                item => String(item.id) !== String(id)
            );

            saveComputers();

            renderComputers();

            dispatchComputerUpdate({
                action: "deleted",
                computerId: id,
                lab: pc.lab
            });

            if (String(editingComputerId) === String(id)) {
                resetEditForm();
            }

            computerNotify(
                "success",
                "Data komputer berhasil dihapus."
            );

        } catch (error) {
            console.error(
                "[PCMSComputers] Gagal menghapus komputer:",
                error
            );

            computerNotify(
                "error",
                "Gagal menghapus komputer: " + error.message
            );
        }
    }

    // =====================================================
    // 10. DASHBOARD
    // =====================================================

    function updateDashboard() {
        const count = (data, condition) =>
            data.filter(pc => pc.condition === condition).length;

        const lab1 = computers.filter(
            pc => pc.lab === "Lab Komputer 1"
        );

        const lab2 = computers.filter(
            pc => pc.lab === "Lab Komputer 2"
        );

        const setText = (id, value) => {
            const element = document.getElementById(id);

            if (element) {
                element.textContent = value;
            }
        };

        setText("totalComputers", computers.length);
        setText("goodComputers", count(computers, "Baik"));

        setText(
            "maintenanceComputers",
            count(computers, "Perlu Maintenance")
        );

        setText("brokenComputers", count(computers, "Rusak"));

        setText("lab1Total", lab1.length);
        setText("lab1Good", count(lab1, "Baik"));

        setText(
            "lab1Maintenance",
            count(lab1, "Perlu Maintenance")
        );

        setText("lab1Broken", count(lab1, "Rusak"));

        setText("lab2Total", lab2.length);
        setText("lab2Good", count(lab2, "Baik"));

        setText(
            "lab2Maintenance",
            count(lab2, "Perlu Maintenance")
        );

        setText("lab2Broken", count(lab2, "Rusak"));
    }

    // =====================================================
    // 11. RENDER INVENTARIS
    // =====================================================

    function renderComputers() {
        updateDashboard();

        const table = document.getElementById(
            "computerTableBody"
        );

        if (!table) return;

        table.innerHTML = "";

        if (computers.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="10" class="empty-data">
                        Belum ada data komputer.
                    </td>
                </tr>
            `;

            return;
        }

        computers.forEach((pc, index) => {
            const row = document.createElement("tr");

            row.innerHTML = `
                <td>${index + 1}</td>

                <td>
                    <strong>${escapeHTML(pc.code)}</strong>
                </td>

                <td>${escapeHTML(pc.name)}</td>
                <td>${escapeHTML(pc.lab)}</td>
                <td>${escapeHTML(pc.brand)}</td>
                <td>${escapeHTML(pc.processor)}</td>
                <td>${escapeHTML(pc.ram)}</td>
                <td>${escapeHTML(pc.storage)}</td>
                <td>${escapeHTML(pc.condition)}</td>

                <td>
                    <button
                        type="button"
                        class="edit-button"
                        data-id="${escapeHTML(pc.id)}">
                        Edit
                    </button>

                    <button
                        type="button"
                        class="delete-button"
                        data-id="${escapeHTML(pc.id)}">
                        Hapus
                    </button>
                </td>
            `;

            table.appendChild(row);
        });
    }

    // =====================================================
    // 12. FORM INVENTARIS
    // =====================================================

    const computerForm = document.getElementById(
        "computerForm"
    );

    if (!computerForm) {
        console.error(
            "[PCMSComputers] Form komputer tidak ditemukan."
        );
    }

    const submitButton = computerForm
        ? computerForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        )
        : null;

    let cancelEditButton = null;

    if (computerForm && submitButton) {
        cancelEditButton = document.createElement("button");

        cancelEditButton.type = "button";
        cancelEditButton.textContent = "Batal Edit";
        cancelEditButton.className = "cancel-edit-button";

        cancelEditButton.style.display = "none";
        cancelEditButton.style.marginLeft = "8px";
        cancelEditButton.style.padding = "10px 16px";
        cancelEditButton.style.border = "none";
        cancelEditButton.style.borderRadius = "6px";
        cancelEditButton.style.background = "#6b7280";
        cancelEditButton.style.color = "white";
        cancelEditButton.style.cursor = "pointer";

        submitButton.insertAdjacentElement(
            "afterend",
            cancelEditButton
        );
    }

    // =====================================================
    // 13. EDIT FORM
    // =====================================================

    function editComputer(id) {
        const pc = computers.find(
            item => String(item.id) === String(id)
        );

        if (!pc) {
            computerNotify(
                "error",
                "Data komputer tidak ditemukan."
            );

            return;
        }

        if (!computerForm) return;

        const fields = {
            pcName: pc.name,
            pcLab: pc.lab,
            pcBrand: pc.brand,
            pcProcessor: pc.processor,
            pcRam: pc.ram,
            pcStorage: pc.storage,
            pcCondition: pc.condition
        };

        for (const [fieldId, value] of Object.entries(fields)) {
            const element = document.getElementById(fieldId);

            if (element) {
                element.value = value || "";
            }
        }

        editingComputerId = pc.id;

        if (submitButton) {
            submitButton.textContent = "Perbarui Data";
        }

        if (cancelEditButton) {
            cancelEditButton.style.display = "inline-block";
        }

        computerForm.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    }

    function resetEditForm() {
        editingComputerId = null;

        if (!computerForm) return;

        computerForm.reset();

        if (submitButton) {
            submitButton.textContent = "Simpan Data";
        }

        if (cancelEditButton) {
            cancelEditButton.style.display = "none";
        }
    }

    if (cancelEditButton) {
        cancelEditButton.addEventListener("click", function () {
            resetEditForm();

            computerNotify(
                "info",
                "Mode edit dibatalkan."
            );
        });
    }

    // =====================================================
    // 14. SUBMIT TAMBAH DAN EDIT
    // =====================================================

    if (computerForm) {
        computerForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            const getValue = id => {
                const element = document.getElementById(id);

                return element
                    ? element.value.trim()
                    : "";
            };

            const data = {
                name: getValue("pcName"),
                lab: getValue("pcLab"),
                brand: getValue("pcBrand"),
                processor: getValue("pcProcessor"),
                ram: getValue("pcRam"),
                storage: getValue("pcStorage"),
                condition: getValue("pcCondition")
            };

            if (!data.name || !data.lab || !data.brand) {
                computerNotify(
                    "warning",
                    "Nama komputer, laboratorium, dan merek wajib diisi."
                );

                return;
            }

            if (
                !["Lab Komputer 1", "Lab Komputer 2"].includes(data.lab)
            ) {
                computerNotify(
                    "warning",
                    "Pilihan laboratorium tidak valid."
                );

                return;
            }

            if (
                !["Baik", "Perlu Maintenance", "Rusak"].includes(
                    data.condition
                )
            ) {
                computerNotify(
                    "warning",
                    "Status kondisi komputer tidak valid."
                );

                return;
            }

            if (submitButton) {
                submitButton.disabled = true;
            }

            try {
                if (editingComputerId !== null) {
                    const success = await updateComputer(
                        editingComputerId,
                        data
                    );

                    if (success) {
                        resetEditForm();

                        computerNotify(
                            "success",
                            "Data komputer berhasil diperbarui."
                        );
                    }

                } else {
                    const success = await addComputer(data);

                    if (success) {
                        computerForm.reset();
                    }
                }

            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                }
            }
        });
    }

    // =====================================================
    // 15. TOMBOL EDIT DAN HAPUS
    // =====================================================

    const computerTableBody = document.getElementById(
        "computerTableBody"
    );

    if (computerTableBody) {
        computerTableBody.addEventListener("click", function (event) {
            const editButton = event.target.closest(".edit-button");
            const deleteButton = event.target.closest(".delete-button");

            if (editButton) {
                editComputer(editButton.dataset.id);
                return;
            }

            if (deleteButton) {
                deleteComputer(deleteButton.dataset.id);
            }
        });
    }

    // =====================================================
    // 16. AUTENTIKASI DAN SINKRONISASI
    // =====================================================

    async function handleAuthenticated() {
        if (
            !window.PCMSAuth ||
            !window.PCMSAuth.isAuthenticated()
        ) {
            return;
        }

        try {
            await syncComputersWithSupabase();
        } catch (error) {
            console.error(
                "[PCMSComputers] Gagal memuat inventaris online:",
                error
            );
        }
    }

    window.addEventListener(
        "pcms:authenticated",
        handleAuthenticated
    );

    // =====================================================
    // 17. STORAGE EVENT
    // =====================================================

    window.addEventListener("storage", function (event) {
        if (event.key !== "computers") return;

        loadComputers();
        renderComputers();

        dispatchComputerUpdate({
            action: "storage-updated"
        });
    });

    // =====================================================
    // 18. API PUBLIK
    // =====================================================

    window.PCMSComputers = {
        getAll: function () {
            return [...computers];
        },

        getById: function (id) {
            return computers.find(
                pc => String(pc.id) === String(id)
            ) || null;
        },

        sync: syncComputersWithSupabase,

        isCloudReady: function () {
            return isCloudReady;
        }
    };

    // =====================================================
    // 19. INISIALISASI
    // =====================================================

    loadComputers();
    renderComputers();

    // Mendukung kondisi ketika autentikasi sudah selesai
    // sebelum listener modul ini dipasang.
    if (
        window.PCMSAuth &&
        window.PCMSAuth.isAuthenticated()
    ) {
        handleAuthenticated();
    }

})();
