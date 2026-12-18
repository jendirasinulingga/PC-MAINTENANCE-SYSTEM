// ====================================
// PC MAINTENANCE SYSTEM
// DATA INVENTARIS KOMPUTER
// ====================================

"use strict";

// ====================================
// 1. AMBIL DATA DARI LOCAL STORAGE
// ====================================

let computers = [];

try {
    const storedData = JSON.parse(localStorage.getItem("computers"));

    computers = Array.isArray(storedData) ? storedData : [];
} catch (error) {
    computers = [];
}

// STATUS EDIT
let editingComputerId = null;


// ====================================
// 2. SIMPAN DATA KOMPUTER
// ====================================

function saveComputers() {
    try {
        localStorage.setItem("computers", JSON.stringify(computers));
        return true;
    } catch (error) {
        console.error("Gagal menyimpan data komputer:", error);

        if (window.Notify) {
            Notify.error("Data komputer gagal disimpan.");
        }

        return false;
    }
}


// ====================================
// 3. GENERATE KODE INVENTARIS
// ====================================

function generateComputerCode(lab) {
    const prefix = lab === "Lab Komputer 1" ? "LAB1" : "LAB2";

    let number = 1;
    let code;

    do {
        code = `${prefix}-PC${String(number).padStart(3, "0")}`;
        number++;
    } while (computers.some(pc => pc.code === code));

    return code;
}


// ====================================
// 4. TAMBAH KOMPUTER
// ====================================

function addComputer(data) {
    const newComputer = {
        id: Date.now(),
        code: generateComputerCode(data.lab),
        name: data.name,
        lab: data.lab,
        brand: data.brand,
        processor: data.processor,
        ram: data.ram,
        storage: data.storage,
        condition: data.condition
    };

    computers.push(newComputer);

    if (!saveComputers()) {
        computers.pop();
        return false;
    }

    renderComputers();
    return true;
}


// ====================================
// 5. PERBARUI KOMPUTER
// ====================================

function updateComputer(id, data) {
    const index = computers.findIndex(
        pc => String(pc.id) === String(id)
    );

    if (index === -1) {
        Notify.error("Data komputer tidak ditemukan.");
        return false;
    }

    const oldComputer = { ...computers[index] };

    computers[index] = {
        ...computers[index],

        // Kode inventaris dan ID tetap dipertahankan
        name: data.name,
        lab: data.lab,
        brand: data.brand,
        processor: data.processor,
        ram: data.ram,
        storage: data.storage,
        condition: data.condition
    };

    if (!saveComputers()) {
        computers[index] = oldComputer;
        return false;
    }

    renderComputers();
    return true;
}


// ====================================
// 6. HAPUS KOMPUTER
// ====================================

async function deleteComputer(id) {
    const pc = computers.find(
        item => String(item.id) === String(id)
    );

    if (!pc) {
        Notify.error("Data komputer tidak ditemukan.");
        return;
    }

    const confirmation = await Notify.confirm(
        `Apakah kamu yakin ingin menghapus komputer ${pc.code} (${pc.name})? Data inventaris ini akan dihapus, tetapi riwayat perawatannya tetap tersimpan.`,
        {
            title: "Hapus Data Komputer",
            confirmText: "Ya, Hapus"
        }
    );

    if (!confirmation) return;

    const oldComputers = [...computers];

    computers = computers.filter(
        item => String(item.id) !== String(id)
    );

    if (!saveComputers()) {
        computers = oldComputers;
        return;
    }

    renderComputers();

    if (String(editingComputerId) === String(id)) {
        resetEditForm();
    }

    Notify.success("Data komputer berhasil dihapus.");
}


// ====================================
// 7. MENGAMANKAN TEKS HTML
// ====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}


// ====================================
// 8. MEMPERBARUI DASHBOARD
// ====================================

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

    // TOTAL SELURUH KOMPUTER
    setText("totalComputers", computers.length);
    setText("goodComputers", count(computers, "Baik"));
    setText("maintenanceComputers", count(computers, "Perlu Maintenance"));
    setText("brokenComputers", count(computers, "Rusak"));

    // LAB KOMPUTER 1
    setText("lab1Total", lab1.length);
    setText("lab1Good", count(lab1, "Baik"));
    setText("lab1Maintenance", count(lab1, "Perlu Maintenance"));
    setText("lab1Broken", count(lab1, "Rusak"));

    // LAB KOMPUTER 2
    setText("lab2Total", lab2.length);
    setText("lab2Good", count(lab2, "Baik"));
    setText("lab2Maintenance", count(lab2, "Perlu Maintenance"));
    setText("lab2Broken", count(lab2, "Rusak"));
}


// ====================================
// 9. MENAMPILKAN INVENTARIS
// ====================================

function renderComputers() {
    updateDashboard();

    const table = document.getElementById("computerTableBody");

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


// ====================================
// 10. AMBIL ELEMEN FORM
// ====================================

const computerForm = document.getElementById("computerForm");

if (!computerForm) {
    console.error("Form komputer tidak ditemukan.");
}

// Tombol submit
const submitButton = computerForm
    ? computerForm.querySelector(
        'button[type="submit"], input[type="submit"]'
    )
    : null;


// ====================================
// 11. BUAT TOMBOL BATAL EDIT
// ====================================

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


// ====================================
// 12. EDIT DATA KOMPUTER
// ====================================

function editComputer(id) {
    const pc = computers.find(
        item => String(item.id) === String(id)
    );

    if (!pc) {
        Notify.error("Data komputer tidak ditemukan.");
        return;
    }

    editingComputerId = pc.id;

    document.getElementById("pcName").value = pc.name || "";
    document.getElementById("pcLab").value = pc.lab || "";
    document.getElementById("pcBrand").value = pc.brand || "";
    document.getElementById("pcProcessor").value = pc.processor || "";
    document.getElementById("pcRam").value = pc.ram || "";
    document.getElementById("pcStorage").value = pc.storage || "";
    document.getElementById("pcCondition").value = pc.condition || "";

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


// ====================================
// 13. RESET FORM EDIT
// ====================================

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


// ====================================
// 14. BATAL EDIT
// ====================================

if (cancelEditButton) {
    cancelEditButton.addEventListener("click", function() {
        resetEditForm();
        Notify.info("Mode edit dibatalkan.");
    });
}


// ====================================
// 15. PROSES FORM TAMBAH DAN EDIT
// ====================================

if (computerForm) {
    computerForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const data = {
            name: document.getElementById("pcName").value.trim(),
            lab: document.getElementById("pcLab").value,
            brand: document.getElementById("pcBrand").value.trim(),
            processor: document.getElementById("pcProcessor").value.trim(),
            ram: document.getElementById("pcRam").value.trim(),
            storage: document.getElementById("pcStorage").value.trim(),
            condition: document.getElementById("pcCondition").value
        };

        // VALIDASI
        if (!data.name || !data.lab || !data.brand) {
            Notify.warning(
                "Nama komputer, laboratorium, dan merek wajib diisi."
            );

            return;
        }

        if (!["Lab Komputer 1", "Lab Komputer 2"].includes(data.lab)) {
            Notify.warning("Pilihan laboratorium tidak valid.");
            return;
        }

        if (!["Baik", "Perlu Maintenance", "Rusak"].includes(data.condition)) {
            Notify.warning("Status kondisi komputer tidak valid.");
            return;
        }

        // MODE EDIT
        if (editingComputerId !== null) {
            const success = updateComputer(editingComputerId, data);

            if (success) {
                resetEditForm();
                Notify.success("Data komputer berhasil diperbarui.");
            }

            return;
        }

        // MODE TAMBAH
        const success = addComputer(data);

        if (success) {
            computerForm.reset();
            Notify.success("Data komputer berhasil disimpan.");
        }
    });
}


// ====================================
// 16. TOMBOL EDIT DAN HAPUS
// ====================================

const computerTableBody = document.getElementById("computerTableBody");

if (computerTableBody) {
    computerTableBody.addEventListener("click", function(event) {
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


// ====================================
// 17. TAMPILKAN DATA SAAT WEBSITE DIBUKA
// ====================================

renderComputers();