// ====================================
// PC MAINTENANCE SYSTEM
// MANAJEMEN LABORATORIUM
// ====================================

// AMBIL DATA KOMPUTER
function getLaboratoryComputers() {
    try {
        return JSON.parse(localStorage.getItem("computers")) || [];
    } catch (error) {
        return [];
    }
}

// AMANKAN TEKS HTML
function escapeLaboratoryHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// BADGE KONDISI
function getConditionBadge(condition) {
    let className = "condition-good";

    if (condition === "Perlu Maintenance") {
        className = "condition-maintenance";
    }

    if (condition === "Rusak") {
        className = "condition-broken";
    }

    return `<span class="condition-badge ${className}">
        ${escapeLaboratoryHTML(condition)}
    </span>`;
}

// PERBARUI DATA LABORATORIUM
function renderLaboratory() {
    const computers = getLaboratoryComputers();

    const lab1 = computers.filter(
        pc => pc.lab === "Lab Komputer 1"
    );

    const lab2 = computers.filter(
        pc => pc.lab === "Lab Komputer 2"
    );

    const lab1Total = document.getElementById("lab1TotalPage");
    const lab2Total = document.getElementById("lab2TotalPage");
    const lab1Badge = document.getElementById("lab1CountBadge");
    const lab2Badge = document.getElementById("lab2CountBadge");

    if (lab1Total) lab1Total.textContent = lab1.length;
    if (lab2Total) lab2Total.textContent = lab2.length;
    if (lab1Badge) lab1Badge.textContent = lab1.length + " Komputer";
    if (lab2Badge) lab2Badge.textContent = lab2.length + " Komputer";

    renderLaboratoryTable("lab1ComputerList", lab1);
    renderLaboratoryTable("lab2ComputerList", lab2);
}

// TAMPILKAN TABEL
function renderLaboratoryTable(elementId, data) {
    const tableBody = document.getElementById(elementId);

    if (!tableBody) return;

    const table = tableBody.closest("table");
    if (table) table.classList.add("inventory-table");

    tableBody.innerHTML = "";

    if (data.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="empty-data">
                    Belum ada komputer di laboratorium ini.
                </td>
            </tr>
        `;
        return;
    }

    data.forEach((pc, index) => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${escapeLaboratoryHTML(pc.code)}</strong></td>
            <td>${escapeLaboratoryHTML(pc.name)}</td>
            <td>${escapeLaboratoryHTML(pc.brand)}</td>
            <td>${escapeLaboratoryHTML(pc.processor)}</td>
            <td>${escapeLaboratoryHTML(pc.ram)}</td>
            <td>${escapeLaboratoryHTML(pc.storage)}</td>
            <td>${getConditionBadge(pc.condition)}</td>
            <td>
                <button
                    type="button"
                    class="detail-lab-button"
                    data-id="${escapeLaboratoryHTML(pc.id)}">
                    <i class="fa-solid fa-eye"></i> Detail
                </button>
            </td>
        `;

        tableBody.appendChild(row);
    });
}

// PILIH LABORATORIUM
function selectLaboratory(lab) {
    document.querySelectorAll(".lab-detail-page").forEach(page => {
        page.style.display = "none";
    });

    const targetId = lab === "Lab Komputer 1"
        ? "lab1Detail"
        : "lab2Detail";

    const targetPage = document.getElementById(targetId);

    if (targetPage) {
        targetPage.style.display = "block";
    }

    document.querySelectorAll(".lab-select-card").forEach(card => {
        card.classList.toggle(
            "selected",
            card.dataset.lab === lab
        );
    });

    renderLaboratory();

    if (targetPage) {
        targetPage.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

// BUAT MODAL DETAIL
function createLaboratoryModal() {
    if (document.getElementById("computerDetailModal")) return;

    const modal = document.createElement("div");
    modal.id = "computerDetailModal";
    modal.className = "computer-modal";

    modal.innerHTML = `
        <div class="computer-modal-content">
            <div class="computer-modal-header">
                <div>
                    <span class="modal-eyebrow">PC MAINTENANCE SYSTEM</span>
                    <h2>Detail Komputer</h2>
                    <p>Informasi inventaris perangkat komputer</p>
                </div>
                <button type="button" class="modal-close" aria-label="Tutup">
                    &times;
                </button>
            </div>

            <div class="computer-modal-body">
                <div class="modal-code-box">
                    <span>KODE INVENTARIS</span>
                    <strong id="modalComputerCode">-</strong>
                </div>

                <div class="modal-detail-grid">
                    <div class="modal-detail-item">
                        <span>Nama Komputer</span>
                        <strong id="modalComputerName">-</strong>
                    </div>
                    <div class="modal-detail-item">
                        <span>Laboratorium</span>
                        <strong id="modalComputerLab">-</strong>
                    </div>
                    <div class="modal-detail-item">
                        <span>Merek / Model</span>
                        <strong id="modalComputerBrand">-</strong>
                    </div>
                    <div class="modal-detail-item">
                        <span>Processor</span>
                        <strong id="modalComputerProcessor">-</strong>
                    </div>
                    <div class="modal-detail-item">
                        <span>RAM</span>
                        <strong id="modalComputerRam">-</strong>
                    </div>
                    <div class="modal-detail-item">
                        <span>Penyimpanan</span>
                        <strong id="modalComputerStorage">-</strong>
                    </div>
                </div>

                <div class="modal-condition-row">
                    <span>Kondisi Komputer</span>
                    <div id="modalComputerCondition">-</div>
                </div>
            </div>

            <div class="computer-modal-footer">
                <button type="button" class="modal-close-button">
                    Tutup
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    modal.addEventListener("click", function(event) {
        if (
            event.target === modal ||
            event.target.closest(".modal-close") ||
            event.target.closest(".modal-close-button")
        ) {
            closeLaboratoryModal();
        }
    });
}

// BUKA MODAL DETAIL
function showLaboratoryDetail(id) {
    const computers = getLaboratoryComputers();

    const pc = computers.find(
        item => String(item.id) === String(id)
    );

    if (!pc) return;

    createLaboratoryModal();

    const setText = (elementId, value) => {
        const element = document.getElementById(elementId);
        if (element) element.textContent = value || "-";
    };

    setText("modalComputerCode", pc.code);
    setText("modalComputerName", pc.name);
    setText("modalComputerLab", pc.lab);
    setText("modalComputerBrand", pc.brand);
    setText("modalComputerProcessor", pc.processor);
    setText("modalComputerRam", pc.ram);
    setText("modalComputerStorage", pc.storage);

    const conditionElement = document.getElementById(
        "modalComputerCondition"
    );

    if (conditionElement) {
        conditionElement.innerHTML = getConditionBadge(pc.condition);
    }

    const modal = document.getElementById("computerDetailModal");
    modal.classList.add("show");
    document.body.classList.add("modal-open");
}

// TUTUP MODAL
function closeLaboratoryModal() {
    const modal = document.getElementById("computerDetailModal");

    if (modal) {
        modal.classList.remove("show");
    }

    document.body.classList.remove("modal-open");
}

// EVENT KLIK
document.addEventListener("click", function(event) {
    const labCard = event.target.closest(".lab-select-card");

    if (labCard) {
        selectLaboratory(labCard.dataset.lab);
    }

    const detailButton = event.target.closest(".detail-lab-button");

    if (detailButton) {
        showLaboratoryDetail(detailButton.dataset.id);
    }
});

// TUTUP MODAL DENGAN TOMBOL ESC
document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeLaboratoryModal();
    }
});

// PERBARUI SAAT MENU LABORATORIUM DIBUKA
const laboratoryMenu = document.querySelector(
    'a[href="#laboratorium"]'
);

if (laboratoryMenu) {
    laboratoryMenu.addEventListener("click", function() {
        renderLaboratory();
    });
}

// TAMPILKAN DATA AWAL
createLaboratoryModal();
renderLaboratory();