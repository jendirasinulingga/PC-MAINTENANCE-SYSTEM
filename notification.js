/* ==========================================
   PC MAINTENANCE SYSTEM
   CUSTOM NOTIFICATION SYSTEM
   ========================================== */

(function () {
    "use strict";

    // Mencegah sistem dibuat dua kali
    if (window.Notify) return;

    const style = document.createElement("style");

    style.textContent = `
        .app-toast-container {
            position: fixed;
            top: 22px;
            right: 22px;
            z-index: 1000000;
            display: flex;
            flex-direction: column;
            gap: 10px;
            width: min(360px, calc(100vw - 32px));
            pointer-events: none;
        }

        .app-toast {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 16px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-left: 4px solid #2563eb;
            border-radius: 10px;
            box-shadow: 0 8px 30px rgba(15, 23, 42, .14);
            color: #1e293b;
            pointer-events: auto;
            animation: toastIn .25s ease;
        }

        .app-toast.success { border-left-color: #16a34a; }
        .app-toast.error { border-left-color: #dc2626; }
        .app-toast.warning { border-left-color: #d97706; }
        .app-toast.info { border-left-color: #2563eb; }

        .app-toast-icon {
            font-size: 20px;
            font-weight: bold;
        }

        .app-toast.success .app-toast-icon { color: #16a34a; }
        .app-toast.error .app-toast-icon { color: #dc2626; }
        .app-toast.warning .app-toast-icon { color: #d97706; }
        .app-toast.info .app-toast-icon { color: #2563eb; }

        .app-toast-content {
            flex: 1;
            min-width: 0;
        }

        .app-toast-title {
            font-size: 14px;
            font-weight: 700;
            margin-bottom: 4px;
        }

        .app-toast-message {
            font-size: 13px;
            line-height: 1.5;
            color: #64748b;
            overflow-wrap: anywhere;
        }

        .app-toast-close {
            border: none;
            background: transparent;
            color: #94a3b8;
            font-size: 19px;
            cursor: pointer;
        }

        .app-toast.hide {
            animation: toastOut .2s ease forwards;
        }

        .app-confirm-overlay {
            position: fixed;
            inset: 0;
            z-index: 1000001;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            background: rgba(15, 23, 42, .55);
            backdrop-filter: blur(3px);
        }

        .app-confirm-box {
            width: 100%;
            max-width: 390px;
            padding: 25px;
            background: #ffffff;
            border-radius: 14px;
            box-shadow: 0 20px 50px rgba(0,0,0,.2);
            animation: toastIn .2s ease;
        }

        .app-confirm-box h3 {
            margin-bottom: 10px;
            color: #1e293b;
            font-size: 19px;
        }

        .app-confirm-box p {
            color: #64748b;
            font-size: 14px;
            line-height: 1.6;
            margin-bottom: 22px;
        }

        .app-confirm-actions {
            display: flex;
            justify-content: flex-end;
            gap: 10px;
        }

        .app-confirm-actions button {
            padding: 10px 17px;
            border: none;
            border-radius: 7px;
            cursor: pointer;
            font-weight: 600;
        }

        .app-confirm-cancel {
            background: #e2e8f0;
            color: #334155;
        }

        .app-confirm-ok {
            background: #dc2626;
            color: white;
        }

        @keyframes toastIn {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        @keyframes toastOut {
            to { opacity: 0; transform: translateX(20px); }
        }

        @media (max-width: 480px) {
            .app-toast-container {
                top: 12px;
                right: 12px;
                width: calc(100vw - 24px);
            }
        }
    `;

    document.head.appendChild(style);

    // Wadah notifikasi
    const container = document.createElement("div");
    container.className = "app-toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);

    const icons = {
        success: "✓",
        error: "✕",
        warning: "!",
        info: "i"
    };

    const titles = {
        success: "Berhasil",
        error: "Terjadi Kesalahan",
        warning: "Perhatian",
        info: "Informasi"
    };

    function toast(message, type = "info", duration = 3000) {
        const validType = ["success", "error", "warning", "info"]
            .includes(type) ? type : "info";

        const item = document.createElement("div");
        item.className = `app-toast ${validType}`;

        const icon = document.createElement("div");
        icon.className = "app-toast-icon";
        icon.textContent = icons[validType];

        const content = document.createElement("div");
        content.className = "app-toast-content";

        const title = document.createElement("div");
        title.className = "app-toast-title";
        title.textContent = titles[validType];

        const text = document.createElement("div");
        text.className = "app-toast-message";
        text.textContent = String(message ?? "");

        const close = document.createElement("button");
        close.className = "app-toast-close";
        close.type = "button";
        close.textContent = "×";
        close.setAttribute("aria-label", "Tutup notifikasi");

        content.append(title, text);
        item.append(icon, content, close);
        container.appendChild(item);

        let timer;

        function removeToast() {
            clearTimeout(timer);
            item.classList.add("hide");
            setTimeout(() => item.remove(), 200);
        }

        close.addEventListener("click", removeToast);

        if (duration > 0) {
            timer = setTimeout(removeToast, duration);
        }
    }

    // Modal konfirmasi pengganti confirm()
    function confirmAction(message, options = {}) {
        return new Promise(resolve => {
            const overlay = document.createElement("div");
            overlay.className = "app-confirm-overlay";

            const box = document.createElement("div");
            box.className = "app-confirm-box";

            const title = document.createElement("h3");
            title.textContent = options.title || "Konfirmasi";

            const text = document.createElement("p");
            text.textContent = message;

            const actions = document.createElement("div");
            actions.className = "app-confirm-actions";

            const cancel = document.createElement("button");
            cancel.type = "button";
            cancel.className = "app-confirm-cancel";
            cancel.textContent = "Batal";

            const ok = document.createElement("button");
            ok.type = "button";
            ok.className = "app-confirm-ok";
            ok.textContent = options.confirmText || "Ya, lanjutkan";

            actions.append(cancel, ok);
            box.append(title, text, actions);
            overlay.appendChild(box);
            document.body.appendChild(overlay);

            function finish(result) {
                overlay.remove();
                resolve(result);
            }

            cancel.addEventListener("click", () => finish(false));
            ok.addEventListener("click", () => finish(true));

            overlay.addEventListener("click", event => {
                if (event.target === overlay) finish(false);
            });

            function handleEscape(event) {
                if (event.key === "Escape") {
                    finish(false);
                    document.removeEventListener("keydown", handleEscape);
                }
            }

            document.addEventListener("keydown", handleEscape);
        });
    }

    // API global
    window.Notify = {
        success: message => toast(message, "success"),
        error: message => toast(message, "error", 4500),
        warning: message => toast(message, "warning"),
        info: message => toast(message, "info"),
        confirm: confirmAction
    };

})();