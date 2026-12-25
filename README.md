# AI Task Tracker

Aplikasi web sederhana untuk merencanakan pekerjaan dengan asisten AI seperti ChatGPT, Devin, dan Codex. Dirancang sebagai proyek pembelajaran berbantuan AI.

## Fitur
- Menyimpan tugas, asisten, prioritas, dan instruksi.
- Memperbarui status: belum mulai, dikerjakan, atau selesai.
- Memfilter tugas dan melihat ringkasan progres.
- Menyalin brief untuk diteruskan ke asisten AI secara manual.
- Menyimpan data pada browser dan mengekspor cadangan JSON.

## Cara menjalankan
1. Unduh atau clone repositori ini.
2. Buka `index.html` di browser modern. Untuk akses clipboard yang lebih andal, jalankan server lokal dari folder proyek:
   ```bash
   python -m http.server 8000
   ```
3. Buka `http://localhost:8000` lalu tambahkan tugas.

Tidak perlu instalasi paket, API key, atau backend. Aplikasi ini **belum mengirim tugas langsung ke ChatGPT, Devin, atau Codex**; tombol salin brief membantu alur kerja manual. Data disimpan lokal dalam browser, bukan dikirim ke server. Jangan simpan rahasia atau token.

## Pengujian

Jalankan unit test dengan Node.js:

```bash
node --test app.test.cjs
```

Tes mencakup pembuatan tugas, validasi input, perubahan status, filter, hapus, penyimpanan yang rusak, dan pembuatan brief.

## Ide berikutnya
- Penyuntingan tugas dan impor cadangan JSON.
- Integrasi API dengan persetujuan pengguna dan pengelolaan kredensial yang aman.
- Penyimpanan antar perangkat.

Kontribusi awal disusun dengan bantuan AI.
