/* utils.js — fungsi bantu umum (tanggal zona Asia/Jakarta, modal, toast, ekspor, cetak) */
(function () {
  const CFG = window.APP_CONFIG || {};
  const TZ = CFG.TIMEZONE || 'Asia/Jakarta';
  const U = (window.U = {});

  U.$ = (s, r) => (r || document).querySelector(s);
  U.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  U.esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Tanggal (YYYY-MM-DD) ---------- */
  U.today = (now) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now || new Date());
    const g = (t) => parts.find((p) => p.type === t).value;
    return g('year') + '-' + g('month') + '-' + g('day');
  };
  U.toUTC = (s) => { const a = String(s).slice(0, 10).split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]); };
  U.diffDays = (from, to) => Math.round((U.toUTC(to) - U.toUTC(from)) / 86400000);
  U.addDays = (s, n) => new Date(U.toUTC(s) + n * 86400000).toISOString().slice(0, 10);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  U.fmtDate = (s) => { if (!s) return '-'; const a = String(s).slice(0, 10).split('-'); return +a[2] + ' ' + MONTHS[+a[1] - 1] + ' ' + a[0]; };
  U.dateOfTs = (ts) => (ts ? U.today(new Date(ts)) : '');
  U.fmtDateTime = (ts) => (ts ? new Date(ts).toLocaleString('id-ID', { timeZone: TZ, dateStyle: 'medium', timeStyle: 'short' }) : '-');
  U.monthKey = (s) => String(s).slice(0, 7);

  U.uuid = () => {
    if (window.crypto && crypto.randomUUID) { try { return crypto.randomUUID(); } catch (e) { /* konteks tidak aman */ } }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
  };

  U.debounce = (fn, ms) => { let t; return function () { const a = arguments; clearTimeout(t); t = setTimeout(() => fn.apply(null, a), ms || 200); }; };
  U.pad = (n, w) => String(n).padStart(w || 3, '0');
  U.options = (list, selected, valueKey, labelKey) => list.map((o) => {
    const v = valueKey ? o[valueKey] : o; const l = labelKey ? o[labelKey] : o;
    return '<option value="' + U.esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + U.esc(l) + '</option>';
  }).join('');
  U.cmp = (a, b) => String(a == null ? '' : a).localeCompare(String(b == null ? '' : b), 'id', { numeric: true, sensitivity: 'base' });

  /* ---------- Toast ---------- */
  U.toast = (msg, type) => {
    const box = U.$('#toasts'); if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'info');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 300); }, type === 'error' ? 6000 : 3500);
  };
  U.errMsg = (e) => (e && (e.message || e.error_description || e.details)) || String(e);

  /* ---------- Modal ---------- */
  U.modal = (o) => {
    const m = U.$('#modal');
    m.innerHTML = '<div class="modal-box' + (o.wide ? ' wide' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><h3>' + U.esc(o.title) + '</h3><button type="button" class="icon-btn" data-close aria-label="Tutup">✕</button></div>' +
      '<div class="modal-body">' + o.body + '</div>' +
      (o.footer ? '<div class="modal-foot">' + o.footer + '</div>' : '') + '</div>';
    m.classList.add('open');
    m.onclick = (e) => { if (e.target === m || e.target.closest('[data-close]')) U.closeModal(); };
    return m;
  };
  U.closeModal = () => { const m = U.$('#modal'); if (!m) return; m.classList.remove('open'); m.innerHTML = ''; m.onclick = null; };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') U.closeModal(); });

  U.confirm = (msg, okLabel) => new Promise((resolve) => {
    const m = U.modal({
      title: 'Konfirmasi', body: '<p>' + U.esc(msg) + '</p>',
      footer: '<button type="button" class="btn" id="cf-no">Batal</button><button type="button" class="btn danger" id="cf-yes">' + U.esc(okLabel || 'Ya, lanjutkan') + '</button>'
    });
    U.$('#cf-yes').onclick = () => { U.closeModal(); resolve(true); };
    U.$('#cf-no').onclick = () => { U.closeModal(); resolve(false); };
    m.onclick = (e) => { if (e.target === m) { U.closeModal(); resolve(false); } };
  });

  /* ---------- Foto: kompres sebelum simpan ---------- */
  U.compressImage = (file, maxDim, quality) => new Promise((resolve, reject) => {
    maxDim = maxDim || 800; quality = quality || 0.7;
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('Gagal membaca file gambar'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File bukan gambar yang valid'));
      img.onload = () => {
        const sc = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });

  /* ---------- Unduh / CSV / Cetak ---------- */
  U.download = (name, content, mime) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.csv = (columns, rows) => {
    const q = (v) => { v = v == null ? '' : String(v); return /[",\n\r;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return '\ufeff' + [columns.map(q).join(',')].concat(rows.map((r) => r.map(q).join(','))).join('\r\n');
  };
  U.printHtml = (html, title) => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    const d = f.contentWindow.document;
    d.open();
    d.write('<!doctype html><html><head><meta charset="utf-8"><title>' + U.esc(title || 'Cetak') + '</title></head><body>' + html + '</body></html>');
    d.close();
    setTimeout(() => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { U.toast('Gagal membuka dialog cetak', 'error'); } setTimeout(() => f.remove(), 60000); }, 500);
  };

  /* ---------- Konfigurasi runtime ---------- */
  window.Cfg = {
    base() {
      let b = localStorage.getItem('pcm_base_url') || CFG.BASE_URL || (location.origin + location.pathname);
      return b.split('#')[0].split('?')[0];
    },
    pcUrl(id) { return Cfg.base() + '?id=' + encodeURIComponent(id); },
    defaultInterval() { return parseInt(localStorage.getItem('pcm_default_interval'), 10) || CFG.DEFAULT_INTERVAL_DAYS || 90; },
    isLocal() { return /^(localhost|127\.|0\.0\.0\.0)|^$/.test(location.hostname) || location.protocol === 'file:'; }
  };
})();
