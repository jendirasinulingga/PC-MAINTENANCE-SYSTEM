
/* =====================================================
   PC MAINTENANCE SYSTEM
   SUPABASE CLIENT
   Koneksi database online dan autentikasi
   SECURITY IMPROVEMENT
   ===================================================== */

(function () {
    "use strict";

    if (window.PCMSupabase) return;

    const config = window.APP_CONFIG;

    if (!config) {
        console.error("[PCMSupabase] APP_CONFIG tidak ditemukan.");
        return;
    }

    if (!window.supabase || !window.supabase.createClient) {
        console.error("[PCMSupabase] Library Supabase belum dimuat.");
        return;
    }

    let supabaseUrl = String(config.SUPABASE_URL || "").trim();
    const supabaseKey = String(config.SUPABASE_ANON_KEY || "").trim();

    supabaseUrl = supabaseUrl.replace(/\/rest\/v1\/?$/, "");
    supabaseUrl = supabaseUrl.replace(/\/+$/, "");

    if (!supabaseUrl || !supabaseKey) {
        console.error(
            "[PCMSupabase] Konfigurasi URL atau Key belum tersedia."
        );
        return;
    }

    const client = window.supabase.createClient(
        supabaseUrl,
        supabaseKey,
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true,
                storage: window.localStorage
            },
            global: {
                headers: {
                    "X-Client-Info": "pc-maintenance-system"
                }
            }
        }
    );

    // =========================================
    // AUTENTIKASI
    // =========================================

    async function signIn(email, password) {
        if (!email || !password) {
            throw new Error("Email dan password wajib diisi.");
        }

        const { data, error } = await client.auth.signInWithPassword({
            email: String(email).trim(),
            password: String(password)
        });

        if (error) throw error;

        return data;
    }

    async function signUp(email, password, fullName) {
        if (!email || !password || !fullName) {
            throw new Error("Nama, email, dan password wajib diisi.");
        }

        const cleanEmail = String(email).trim();
        const cleanName = String(fullName).trim();
        const cleanPassword = String(password);

        if (!cleanName || cleanName.length > 100) {
            throw new Error("Nama harus diisi dan maksimal 100 karakter.");
        }

        if (!cleanEmail || cleanEmail.length > 254) {
            throw new Error("Alamat email tidak valid.");
        }

        if (cleanPassword.length < 6) {
            throw new Error("Password minimal 6 karakter.");
        }

        const { data, error } = await client.auth.signUp({
            email: cleanEmail,
            password: cleanPassword,
            options: {
                data: {
                    full_name: cleanName
                }
            }
        });

        if (error) throw error;

        return data;
    }

    async function signOut() {
        const { error } = await client.auth.signOut();

        if (error) throw error;

        return true;
    }

    async function getSession() {
        const { data, error } = await client.auth.getSession();

        if (error) throw error;

        return data.session;
    }

    async function getCurrentUser() {
        const { data, error } = await client.auth.getUser();

        if (error) throw error;

        return data.user;
    }

    // =========================================
    // PROFIL PENGGUNA
    // =========================================

    async function getProfile(userId) {
        if (!userId) {
            throw new Error("ID pengguna tidak ditemukan.");
        }

        const { data, error } = await client
            .from("profiles")
            .select(
                "id, email, full_name, role, approval_status"
            )
            .eq("id", userId)
            .single();

        if (error) throw error;

        if (!data || data.id !== userId) {
            throw new Error("Profil pengguna tidak valid.");
        }

        return data;
    }

    // =========================================
    // PENGELOLAAN PERSETUJUAN ADMIN
    // =========================================

    async function getPendingProfiles() {
        const { data, error } = await client
            .from("profiles")
            .select(
                "id, email, full_name, role, approval_status"
            )
            .eq("approval_status", "pending")
            .order("created_at", { ascending: false });

        if (error) throw error;

        return data || [];
    }

    /*
     * Admin hanya mengubah approval_status.
     *
     * Role tidak boleh dikirim melalui fungsi ini.
     * Pendaftar baru tetap menggunakan role teknisi
     * yang ditentukan oleh trigger database.
     *
     * Hak administrator tetap diperiksa oleh RLS
     * dan trigger database, bukan hanya JavaScript.
     */

    async function updateUserApproval(userId, status) {
        if (!userId) {
            throw new Error("ID pengguna tidak ditemukan.");
        }

        if (!["approved", "rejected"].includes(status)) {
            throw new Error("Status persetujuan tidak valid.");
        }

        const { data, error } = await client
            .from("profiles")
            .update({
                approval_status: status
            })
            .eq("id", userId)
            .eq("approval_status", "pending")
            .select(
                "id, email, full_name, role, approval_status"
            )
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            throw new Error(
                "Akun tidak ditemukan, sudah diproses, atau Anda tidak memiliki izin."
            );
        }

        return data;
    }

    // =========================================
    // STATUS KONEKSI
    // =========================================

    async function checkConnection() {
        const { error } = await client
            .from("laboratories")
            .select("id")
            .limit(1);

        if (error) throw error;

        return true;
    }

    // =========================================
    // PUSAT KONEKSI APLIKASI
    // =========================================

    window.PCMSupabase = {
        client: client,

        db: function (tableName) {
            if (
                typeof tableName !== "string" ||
                !tableName.trim()
            ) {
                throw new Error("Nama tabel tidak valid.");
            }

            return client.from(tableName.trim());
        },

        auth: {
            signIn: signIn,
            signUp: signUp,
            signOut: signOut,
            getSession: getSession,
            getCurrentUser: getCurrentUser,
            getProfile: getProfile,

            onAuthStateChange: function (callback) {
                return client.auth.onAuthStateChange(callback);
            }
        },

        admin: {
            getPendingProfiles: getPendingProfiles,
            updateUserApproval: updateUserApproval
        },

        checkConnection: checkConnection,

        isReady: true
    };

    console.info(
        "[PCMSupabase] Supabase Client berhasil diinisialisasi."
    );

})();
