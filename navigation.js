const menuLinks = document.querySelectorAll(".sidebar nav a");
const pages = document.querySelectorAll(".page-section");

// FUNGSI PINDAH HALAMAN
function showPage(pageId) {

    // Sembunyikan seluruh halaman
    pages.forEach(page => {
        page.classList.remove("active");
    });

    // Tampilkan halaman yang dipilih
    const selectedPage = document.getElementById(pageId);

    if (selectedPage && selectedPage.classList.contains("page-section")) {
        selectedPage.classList.add("active");
    } else {
        showPage("dashboard");
        return;
    }

    // Atur menu aktif
    menuLinks.forEach(link => {
        link.classList.remove("active");

        if (link.getAttribute("href") === "#" + pageId) {
            link.classList.add("active");
        }
    });

    // Kembali ke atas
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// KLIK MENU SIDEBAR
menuLinks.forEach(link => {

    link.addEventListener("click", function(event) {

        event.preventDefault();

        const pageId = this.getAttribute("href").substring(1);

        showPage(pageId);

        history.replaceState(null, "", "#" + pageId);
    });

});

// HALAMAN AWAL
const initialPage = window.location.hash.substring(1);

if (initialPage) {
    showPage(initialPage);
} else {
    showPage("dashboard");
}