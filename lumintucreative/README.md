# LUMINTU Creative Visual

Struktur:
- index.html        -> halaman utama (website company profile)
- style.css, script.js, partials/, data/, assets/, fonts/
- linktree/         -> halaman link (WhatsApp, Instagram, TikTok), dibuka lewat /linktree/

Karena section dimuat memakai `fetch()`, jalankan lewat local server
(Live Server / `python -m http.server`), jangan buka lewat `file://`.

Vercel: Root Directory menunjuk ke folder ini (yang berisi index.html).

Website template terpisah (dibuka dari menu Layanan > Website Kami):
- event/      -> template halaman Event
- yearbook/   -> template halaman Yearbook
- agency/     -> template halaman Agency
Gaya bersama ada di assets/template-sites.css. Edit teks/foto langsung di index.html masing-masing.
