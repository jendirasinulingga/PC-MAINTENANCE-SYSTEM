
/* ==========================================================
   PC MAINTENANCE SYSTEM
   AUTHENTICATION MODULE
   LOGIN, REGISTER, APPROVAL & ADMIN MANAGEMENT
   SECURITY IMPROVEMENT
   ========================================================== */

(function () {
    "use strict";

    if (window.PCMSAuth) return;

    const supabase = window.PCMSupabase;

    let currentUser = null;
    let currentProfile = null;
    let authSubscription = null;

    // Mencegah event SIGNED_OUT menimpa tampilan status akun.
    let suppressNextSignedOut = false;

    const ROOT_ID = "pcms-auth-root";

    // ======================================================
    // UTILITAS
    // ======================================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, function (char) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[char];
        });
    }

    function notify(type, message) {
        if (
            window.Notify &&
            typeof window.Notify[type] === "function"
        ) {
            window.Notify[type](message);
        } else {
            console[type === "error" ? "error" : "log"](
                "[PCMSAuth]",
                message
            );
        }
    }

    function getRoot() {
        let root = document.getElementById(ROOT_ID);

        if (!root) {
            root = document.createElement("div");
            root.id = ROOT_ID;
            document.body.appendChild(root);
        }

        return root;
    }

    function lockApplication() {
        document.body.classList.add("pcms-auth-locked");
    }

    function unlockApplication() {
        document.body.classList.remove("pcms-auth-locked");
    }

    function resetAuthentication() {
        currentUser = null;
        currentProfile = null;
    }

    function setButtonLoading(button, loading, text) {
        if (!button) return;

        button.disabled = loading;
        button.textContent = text;
    }

    // ======================================================
    // SIGN OUT INTERNAL
    // ======================================================

    async function signOutSilently() {
        if (!supabase || !supabase.auth) return;

        // Event SIGNED_OUT berikutnya akan diabaikan karena
        // tampilan akan diatur langsung oleh fungsi pemanggil.
        suppressNextSignedOut = true;

        try {
            await supabase.auth.signOut();
        } catch (error) {
            suppressNextSignedOut = false;
            throw error;
        }
    }

    // ======================================================
    // TAMPILAN DASAR
    // ======================================================

    function createCard(content) {
        lockApplication();

        const root = getRoot();

        root.innerHTML = `
            <div class="pcms-auth-card">
                ${content}

                <div class="pcms-auth-footer">
                    PC Maintenance System
                </div>
            </div>
        `;

        return root;
    }

    function showLoading(message = "Memeriksa sesi pengguna...") {
        createCard(`
            <div class="pcms-auth-brand">
                <div class="pcms-auth-logo">PC</div>
                <h1>PC Maintenance System</h1>
                <p>Sistem Inventaris dan Perawatan Komputer</p>
            </div>

            <div class="pcms-auth-loading">
                ${escapeHTML(message)}
            </div>
        `);
    }

    function showFormMessage(elementId, message, type = "error") {
        const element = document.getElementById(elementId);

        if (!element) return;

        element.textContent = message;
        element.className = "pcms-auth-message " + type;
    }

    // ======================================================
    // FORM LOGIN
    // ======================================================

    function showLoginForm(message = "") {
        createCard(`
            <div class="pcms-auth-brand">
                <div class="pcms-auth-logo">PC</div>
                <h1>Selamat Datang</h1>
                <p>Silakan login untuk mengakses sistem.</p>
            </div>

            <form class="pcms-auth-form" id="pcms-login-form">

                <div class="pcms-auth-field">
                    <label for="pcms-login-email">Email</label>
                    <input
                        type="email"
                        id="pcms-login-email"
                        placeholder="Masukkan email"
                        autocomplete="username"
                        required
                    >
                </div>

                <div class="pcms-auth-field">
                    <label for="pcms-login-password">Password</label>
                    <input
                        type="password"
                        id="pcms-login-password"
                        placeholder="Masukkan password"
                        autocomplete="current-password"
                        required
                    >
                </div>

                <div
                    id="pcms-login-message"
                    class="pcms-auth-message"
                    role="status"
                    aria-live="polite"
                ></div>

                <button
                    type="submit"
                    class="pcms-auth-submit"
                    id="pcms-login-submit"
                >
                    Login
                </button>

                <button
                    type="button"
                    class="pcms-auth-switch"
                    id="pcms-show-register"
                >
                    Belum punya akun? Daftar di sini
                </button>

            </form>
        `);

        document
            .getElementById("pcms-login-form")
            .addEventListener("submit", handleLogin);

        document
            .getElementById("pcms-show-register")
            .addEventListener("click", showRegisterForm);

        if (message) {
            showFormMessage(
                "pcms-login-message",
                message,
                "success"
            );
        }

        document.getElementById("pcms-login-email").focus();
    }

    // ======================================================
    // FORM REGISTRASI
    // ======================================================

    function showRegisterForm() {
        createCard(`
            <div class="pcms-auth-brand">
                <div class="pcms-auth-logo">PC</div>
                <h1>Buat Akun Baru</h1>
                <p>
                    Daftarkan akun untuk mendapatkan akses
                    ke PC Maintenance System.
                </p>
            </div>

            <form class="pcms-auth-form" id="pcms-register-form">

                <div class="pcms-auth-field">
                    <label for="pcms-register-name">Nama Lengkap</label>
                    <input
                        type="text"
                        id="pcms-register-name"
                        placeholder="Masukkan nama lengkap"
                        autocomplete="name"
                        maxlength="100"
                        required
                    >
                </div>

                <div class="pcms-auth-field">
                    <label for="pcms-register-email">Email</label>
                    <input
                        type="email"
                        id="pcms-register-email"
                        placeholder="Masukkan email aktif"
                        autocomplete="email"
                        maxlength="254"
                        required
                    >
                </div>

                <div class="pcms-auth-field">
                    <label for="pcms-register-password">Password</label>
                    <input
                        type="password"
                        id="pcms-register-password"
                        placeholder="Minimal 6 karakter"
                        autocomplete="new-password"
                        minlength="6"
                        required
                    >
                </div>

                <div class="pcms-auth-field">
                    <label for="pcms-register-confirm">
                        Konfirmasi Password
                    </label>
                    <input
                        type="password"
                        id="pcms-register-confirm"
                        placeholder="Ulangi password"
                        autocomplete="new-password"
                        minlength="6"
                        required
                    >
                </div>

                <div
                    id="pcms-register-message"
                    class="pcms-auth-message"
                    role="status"
                    aria-live="polite"
                ></div>

                <button
                    type="submit"
                    class="pcms-auth-submit"
                    id="pcms-register-submit"
                >
                    Daftar Sekarang
                </button>

                <button
                    type="button"
                    class="pcms-auth-switch"
                    id="pcms-show-login"
                >
                    Sudah punya akun? Login
                </button>

            </form>
        `);

        document
            .getElementById("pcms-register-form")
            .addEventListener("submit", handleRegister);

        document
            .getElementById("pcms-show-login")
            .addEventListener("click", function () {
                showLoginForm();
            });

        document.getElementById("pcms-register-name").focus();
    }

    // ======================================================
    // PROSES LOGIN
    // ======================================================

    async function handleLogin(event) {
        event.preventDefault();

        const email = document
            .getElementById("pcms-login-email")
            .value.trim();

        const password = document
            .getElementById("pcms-login-password")
            .value;

        const button = document.getElementById("pcms-login-submit");

        if (!email || !password) {
            showFormMessage(
                "pcms-login-message",
                "Email dan password wajib diisi."
            );
            return;
        }

        setButtonLoading(button, true, "Memproses login...");

        try {
            const result = await supabase.auth.signIn(email, password);

            if (!result || !result.user) {
                throw new Error("Data pengguna tidak ditemukan.");
            }

            const profile = await supabase.auth.getProfile(
                result.user.id
            );

            await verifyAndOpenApplication(result.user, profile);

        } catch (error) {
            console.error("[PCMSAuth] Login gagal:", error);

            // Jangan menampilkan ulang form apabila proses
            // pemeriksaan akun sudah menampilkan halaman status.
            if (document.getElementById("pcms-access-back")) {
                return;
            }

            if (document.getElementById("pcms-login-form")) {
                showFormMessage(
                    "pcms-login-message",
                    error.message || "Login gagal. Silakan periksa akun."
                );

                setButtonLoading(button, false, "Login");
            } else {
                resetAuthentication();
                showLoginForm(
                    error.message || "Login gagal. Silakan coba kembali."
                );
            }
        }
    }

    // ======================================================
    // PROSES REGISTRASI
    // ======================================================

    async function handleRegister(event) {
        event.preventDefault();

        const name = document
            .getElementById("pcms-register-name")
            .value.trim();

        const email = document
            .getElementById("pcms-register-email")
            .value.trim();

        const password = document
            .getElementById("pcms-register-password")
            .value;

        const confirmPassword = document
            .getElementById("pcms-register-confirm")
            .value;

        const button = document.getElementById("pcms-register-submit");

        if (!name || !email || !password || !confirmPassword) {
            showFormMessage(
                "pcms-register-message",
                "Semua kolom wajib diisi."
            );
            return;
        }

        if (name.length > 100) {
            showFormMessage(
                "pcms-register-message",
                "Nama maksimal 100 karakter."
            );
            return;
        }

        if (password.length < 6) {
            showFormMessage(
                "pcms-register-message",
                "Password minimal 6 karakter."
            );
            return;
        }

        if (password !== confirmPassword) {
            showFormMessage(
                "pcms-register-message",
                "Konfirmasi password tidak sama."
            );
            return;
        }

        setButtonLoading(button, true, "Mendaftarkan akun...");

        try {
            const result = await supabase.auth.signUp(
                email,
                password,
                name
            );

            if (!result || !result.user) {
                throw new Error(
                    "Pendaftaran gagal. Silakan coba kembali."
                );
            }

            /*
             * Profil dibuat oleh trigger handle_new_user().
             * Role awal harus teknisi dan status pending.
             *
             * Jika email confirmation aktif, session biasanya
             * belum tersedia. Pengguna harus verifikasi email.
             */

            if (!result.session) {
                resetAuthentication();

                showRegistrationSuccess(
                    "Pendaftaran berhasil. Silakan periksa email " +
                    "untuk melakukan verifikasi. Setelah itu, akun " +
                    "akan menunggu persetujuan administrator."
                );

                return;
            }

            /*
             * Jika session langsung tersedia, keluarkan session
             * pendaftar agar ia tidak masuk sebelum persetujuan.
             */

            await signOutSilently();
            resetAuthentication();

            showRegistrationSuccess(
                "Pendaftaran berhasil. Akun Anda menunggu " +
                "persetujuan administrator sebelum dapat digunakan."
            );

        } catch (error) {
            console.error("[PCMSAuth] Registrasi gagal:", error);

            if (document.getElementById("pcms-register-form")) {
                showFormMessage(
                    "pcms-register-message",
                    error.message || "Pendaftaran gagal."
                );

                setButtonLoading(button, false, "Daftar Sekarang");
            } else {
                showRegisterForm();
                showFormMessage(
                    "pcms-register-message",
                    error.message || "Pendaftaran gagal."
                );
            }
        }
    }

    function showRegistrationSuccess(message) {
        createCard(`
            <div class="pcms-auth-brand">
                <div class="pcms-auth-logo">PC</div>
                <h1>Pendaftaran Berhasil</h1>
                <p>${escapeHTML(message)}</p>
            </div>

            <div class="pcms-auth-message success">
                Akun Anda telah tercatat dalam sistem.
            </div>

            <button
                type="button"
                class="pcms-auth-submit"
                id="pcms-registration-back"
            >
                Kembali ke Login
            </button>
        `);

        document
            .getElementById("pcms-registration-back")
            .addEventListener("click", function () {
                showLoginForm();
            });
    }

    // ======================================================
    // PEMERIKSAAN STATUS PERSETUJUAN
    // ======================================================

    async function denyAccess(title, message) {
        resetAuthentication();

        try {
            await signOutSilently();
        } catch (error) {
            console.error(
                "[PCMSAuth] Gagal mengakhiri sesi pengguna:",
                error
            );
        }

        showAccessStatus(title, message);
    }

    async function verifyAndOpenApplication(user, profile) {
        if (!user || !profile) {
            await denyAccess(
                "Profil Tidak Ditemukan",
                "Profil akun tidak ditemukan. Silakan hubungi administrator."
            );
            return;
        }

        if (profile.id !== user.id) {
            await denyAccess(
                "Identitas Tidak Sesuai",
                "Identitas akun tidak sesuai dengan profil. Silakan hubungi administrator."
            );
            return;
        }

        if (profile.approval_status === "pending") {
            await denyAccess(
                "Akun Menunggu Persetujuan",
                "Pendaftaran Anda sudah diterima. Silakan menunggu administrator menyetujui akun Anda."
            );
            return;
        }

        if (profile.approval_status === "rejected") {
            await denyAccess(
                "Pendaftaran Ditolak",
                "Maaf, akun Anda belum mendapatkan persetujuan untuk mengakses sistem. Silakan hubungi administrator."
            );
            return;
        }

        if (profile.approval_status !== "approved") {
            await denyAccess(
                "Akses Tidak Tersedia",
                "Status akun tidak valid. Silakan hubungi administrator."
            );
            return;
        }

        // Hanya role yang dikenal yang dapat masuk.
        if (!["admin", "teknisi"].includes(profile.role)) {
            await denyAccess(
                "Role Tidak Valid",
                "Role akun tidak dikenali. Silakan hubungi administrator."
            );
            return;
        }

        await openApplication(user, profile);
    }

    function showAccessStatus(title, message) {
        createCard(`
            <div class="pcms-auth-brand">
                <div class="pcms-auth-logo">PC</div>
                <h1>${escapeHTML(title)}</h1>
                <p>${escapeHTML(message)}</p>
            </div>

            <button
                type="button"
                class="pcms-auth-submit"
                id="pcms-access-back"
            >
                Kembali ke Login
            </button>
        `);

        document
            .getElementById("pcms-access-back")
            .addEventListener("click", function () {
                showLoginForm();
            });
    }

    // ======================================================
    // MEMBUKA APLIKASI
    // ======================================================

    async function openApplication(user, profile) {
        if (!user || !profile) {
            throw new Error("Profil pengguna tidak ditemukan.");
        }

        if (profile.approval_status !== "approved") {
            throw new Error("Akun belum mendapatkan persetujuan.");
        }

        currentUser = user;
        currentProfile = profile;

        const root = document.getElementById(ROOT_ID);

        if (root) root.remove();

        unlockApplication();

        renderUserPanel();

        window.dispatchEvent(
            new CustomEvent("pcms:authenticated", {
                detail: {
                    user: currentUser,
                    profile: currentProfile
                }
            })
        );

        console.info(
            "[PCMSAuth] Login berhasil:",
            currentProfile.email,
            "| Role:",
            currentProfile.role
        );
    }

    // ======================================================
    // PANEL PENGGUNA SIDEBAR
    // ======================================================

    function renderUserPanel() {
        const sidebar = document.querySelector(".sidebar");

        if (!sidebar) {
            console.warn("[PCMSAuth] Sidebar tidak ditemukan.");
            return;
        }

        sidebar
            .querySelectorAll(
                ".pcms-user-panel, .pcms-logout-button, " +
                ".pcms-admin-approval-button, .pcms-admin-approval-panel"
            )
            .forEach(element => element.remove());

        const name =
            currentProfile.full_name ||
            currentProfile.email ||
            "Pengguna";

        const role = currentProfile.role || "teknisi";

        const panel = document.createElement("div");
        panel.className = "pcms-user-panel";

        panel.innerHTML = `
            <div class="pcms-user-avatar">
                ${escapeHTML(name.charAt(0).toUpperCase())}
            </div>

            <div class="pcms-user-info">
                <div class="pcms-user-name">
                    ${escapeHTML(name)}
                </div>

                <div class="pcms-user-role">
                    ${escapeHTML(role)}
                </div>
            </div>
        `;

        sidebar.appendChild(panel);

        if (currentProfile.role === "admin") {
            const adminButton = document.createElement("button");

            adminButton.type = "button";
            adminButton.className = "pcms-admin-approval-button";
            adminButton.textContent = "Persetujuan Pengguna";

            adminButton.addEventListener(
                "click",
                showAdminApprovalPanel
            );

            sidebar.appendChild(adminButton);
        }

        const logoutButton = document.createElement("button");

        logoutButton.type = "button";
        logoutButton.className = "pcms-logout-button";
        logoutButton.textContent = "Keluar dari aplikasi";

        logoutButton.addEventListener("click", handleLogout);

        sidebar.appendChild(logoutButton);
    }

    // ======================================================
    // PANEL PERSETUJUAN ADMIN
    // ======================================================

    async function showAdminApprovalPanel() {
        if (!currentProfile || currentProfile.role !== "admin") {
            notify("error", "Anda tidak memiliki akses administrator.");
            return;
        }

        const sidebar = document.querySelector(".sidebar");

        if (!sidebar) return;

        let panel = sidebar.querySelector(
            ".pcms-admin-approval-panel"
        );

        if (!panel) {
            panel = document.createElement("div");
            panel.className = "pcms-admin-approval-panel";
            sidebar.appendChild(panel);
        }

        panel.innerHTML = `
            <div class="pcms-admin-panel-heading">
                <strong>Persetujuan Akun</strong>

                <button
                    type="button"
                    class="pcms-admin-close"
                    aria-label="Tutup"
                >
                    ×
                </button>
            </div>

            <div class="pcms-admin-panel-content">
                Memuat data pendaftar...
            </div>
        `;

        panel
            .querySelector(".pcms-admin-close")
            .addEventListener("click", function () {
                panel.remove();
            });

        await loadPendingUsers(panel);
    }

    async function loadPendingUsers(panel) {
        const content = panel.querySelector(
            ".pcms-admin-panel-content"
        );

        if (!content) return;

        content.innerHTML = "Memuat data pendaftar...";

        try {
            if (
                !supabase.admin ||
                typeof supabase.admin.getPendingProfiles !== "function"
            ) {
                throw new Error(
                    "Fungsi pengelolaan pengguna belum tersedia di Supabase Client."
                );
            }

            const users = await supabase.admin.getPendingProfiles();

            if (!Array.isArray(users) || !users.length) {
                content.innerHTML = `
                    <div class="pcms-admin-empty">
                        Tidak ada pendaftaran yang menunggu persetujuan.
                    </div>
                `;
                return;
            }

            content.innerHTML = users.map(user => `
                <div
                    class="pcms-pending-user"
                    data-user-id="${escapeHTML(user.id)}"
                >
                    <div class="pcms-pending-user-name">
                        ${escapeHTML(user.full_name || "Tanpa nama")}
                    </div>

                    <div class="pcms-pending-user-email">
                        ${escapeHTML(user.email || "-")}
                    </div>

                    <div class="pcms-pending-user-role">
                        Role akun: Teknisi
                    </div>

                    <div class="pcms-pending-actions">
                        <button
                            type="button"
                            class="pcms-approve-button"
                            data-action="approve"
                        >
                            Setujui
                        </button>

                        <button
                            type="button"
                            class="pcms-reject-button"
                            data-action="reject"
                        >
                            Tolak
                        </button>
                    </div>
                </div>
            `).join("");

            content
                .querySelectorAll(".pcms-pending-user")
                .forEach(userCard => {
                    const userId = userCard.dataset.userId;

                    const approveButton = userCard.querySelector(
                        '[data-action="approve"]'
                    );

                    const rejectButton = userCard.querySelector(
                        '[data-action="reject"]'
                    );

                    approveButton.addEventListener("click", function () {
                        handleApproval(
                            userId,
                            "approved",
                            userCard
                        );
                    });

                    rejectButton.addEventListener("click", function () {
                        handleApproval(
                            userId,
                            "rejected",
                            userCard
                        );
                    });
                });

        } catch (error) {
            console.error(
                "[PCMSAuth] Gagal mengambil pendaftar:",
                error
            );

            content.innerHTML = `
                <div class="pcms-admin-error">
                    Gagal memuat data pendaftar.
                    ${escapeHTML(error.message)}
                </div>
            `;
        }
    }

    // ======================================================
    // PROSES PERSETUJUAN ADMIN
    // ======================================================

    async function handleApproval(userId, status, userCard) {
        if (!currentProfile || currentProfile.role !== "admin") {
            notify("error", "Akses administrator diperlukan.");
            return;
        }

        if (!["approved", "rejected"].includes(status)) {
            notify("error", "Status persetujuan tidak valid.");
            return;
        }

        const buttons = userCard.querySelectorAll("button");

        buttons.forEach(button => {
            button.disabled = true;
        });

        try {
            if (
                !supabase.admin ||
                typeof supabase.admin.updateUserApproval !== "function"
            ) {
                throw new Error(
                    "Fungsi persetujuan pengguna belum tersedia."
                );
            }

            // Hanya mengubah status persetujuan.
            // Role tidak dikirim dari browser.
            await supabase.admin.updateUserApproval(
                userId,
                status
            );

            notify(
                "success",
                status === "approved"
                    ? "Akun berhasil disetujui sebagai teknisi."
                    : "Pendaftaran pengguna ditolak."
            );

            userCard.remove();

            const panel = document.querySelector(
                ".pcms-admin-approval-panel"
            );

            const content = panel
                ? panel.querySelector(".pcms-admin-panel-content")
                : null;

            if (content && !content.querySelector(".pcms-pending-user")) {
                content.innerHTML = `
                    <div class="pcms-admin-empty">
                        Tidak ada pendaftaran yang menunggu persetujuan.
                    </div>
                `;
            }

        } catch (error) {
            console.error(
                "[PCMSAuth] Gagal mengubah persetujuan:",
                error
            );

            notify(
                "error",
                error.message || "Gagal memperbarui status akun."
            );

            buttons.forEach(button => {
                button.disabled = false;
            });
        }
    }

    // ======================================================
    // LOGOUT MANUAL
    // ======================================================

    async function handleLogout() {
        const button = document.querySelector(
            ".pcms-logout-button"
        );

        if (button) {
            button.disabled = true;
            button.textContent = "Sedang keluar...";
        }

        try {
            await signOutSilently();

            resetAuthentication();

            showLoginForm("Anda berhasil keluar dari aplikasi.");

        } catch (error) {
            console.error("[PCMSAuth] Logout gagal:", error);

            notify("error", "Gagal keluar dari aplikasi.");

            if (button) {
                button.disabled = false;
                button.textContent = "Keluar dari aplikasi";
            }
        }
    }

    // ======================================================
    // INISIALISASI AUTENTIKASI
    // ======================================================

    async function initialize() {
        if (!supabase || !supabase.isReady) {
            showLoading(
                "Koneksi Supabase belum tersedia. Periksa konfigurasi aplikasi."
            );

            console.error("[PCMSAuth] Supabase belum siap.");
            return;
        }

        showLoading();

        try {
            const session = await supabase.auth.getSession();

            if (session && session.user) {
                const profile = await supabase.auth.getProfile(
                    session.user.id
                );

                await verifyAndOpenApplication(
                    session.user,
                    profile
                );
            } else {
                showLoginForm();
            }

        } catch (error) {
            console.error(
                "[PCMSAuth] Pemeriksaan sesi gagal:",
                error
            );

            resetAuthentication();

            try {
                await signOutSilently();
            } catch (signOutError) {
                console.error(
                    "[PCMSAuth] Gagal membersihkan sesi:",
                    signOutError
                );
            }

            showLoginForm(
                "Sesi tidak dapat diperiksa. Silakan login kembali."
            );
        }

        if (!authSubscription) {
            const subscription =
                supabase.auth.onAuthStateChange(function (event) {
                    if (event !== "SIGNED_OUT") return;

                    resetAuthentication();

                    if (suppressNextSignedOut) {
                        suppressNextSignedOut = false;
                        return;
                    }

                    const root = document.getElementById(ROOT_ID);

                    if (root) {
                        showLoginForm();
                    } else {
                        lockApplication();
                        showLoginForm(
                            "Sesi berakhir. Silakan login kembali."
                        );
                    }
                });

            authSubscription =
                subscription?.data?.subscription || null;
        }
    }

    // ======================================================
    // API PUBLIK
    // ======================================================

    window.PCMSAuth = {
        initialize: initialize,

        getCurrentUser: function () {
            return currentUser;
        },

        getCurrentProfile: function () {
            return currentProfile;
        },

        isAuthenticated: function () {
            return Boolean(
                currentUser &&
                currentProfile &&
                currentProfile.approval_status === "approved"
            );
        },

        getRole: function () {
            return currentProfile
                ? currentProfile.role
                : null;
        },

        isAdmin: function () {
            return Boolean(
                currentProfile &&
                currentProfile.role === "admin" &&
                currentProfile.approval_status === "approved"
            );
        },

        isTechnician: function () {
            return Boolean(
                currentProfile &&
                currentProfile.role === "teknisi" &&
                currentProfile.approval_status === "approved"
            );
        }
    };

    // ======================================================
    // AUTO INITIALIZE
    // ======================================================

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            { once: true }
        );
    } else {
        initialize();
    }

})();
