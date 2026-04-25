# Fish Cup - Platform Digitalisasi Lelang dan Pasar Ikan Modern

## Latar Belakang
Fish Cup adalah solusi e-commerce yang dirancang untuk mengatasi masalah transparansi dan keamanan dalam transaksi perikanan. Proyek ini merupakan realisasi dari desain sistem pada **Daily Project 6**, yang mengintegrasikan fitur lelang real-time, validasi lokasi tambak, dan sistem logistik khusus hewan hidup.

---

## Laporan Kesesuaian Desain (DP 6) vs Implementasi (DP 7)

Berdasarkan dokumen Rekayasa Kebutuhan pada Daily Project 6, berikut adalah laporan hasil pengujian kualitas fungsionalitas website:

| No | Use Case (Rancangan DP 6) | Alur Utama Desain (DP 6) | Hasil Implementasi (DP 7) | Status |
|:---:|:---|:---|:---|:---:|
| 1 | **Register / Login** | Validasi Email/Password melalui sistem untuk akses dashboard. | Implementasi Firebase Auth dengan pemisahan akses User dan Admin. | ✅ Pass |
| 2 | **Geotagging Tambak** | Mencatat koordinat GPS dan memberikan label "Verified Farm". | Fitur input koordinat di Admin dan tampilan "Verified Farm" di User terhubung ke Google Maps. | ✅ Pass |
| 3 | **Membuka Lelang** | Memasukkan harga buka dan durasi lelang otomatis. | Form Admin mendukung input durasi, harga buka, dan timer hitung mundur otomatis. | ✅ Pass |
| 4 | **Bidding (Ikut Lelang)** | Memperbarui harga tertinggi dan memberi notifikasi ke penawar lain. | Sinkronisasi real-time via Firestore dan notifikasi Toast saat ada bid baru. | ✅ Pass |
| 5 | **Live Video Checking** | Menampilkan kondisi ikan secara visual sebelum konfirmasi pembelian. | Tombol "Video" membuka modal player video (YouTube/MP4) secara instan. | ✅ Pass |
| 6 | **Kurir Khusus** | Menghitung estimasi biaya berdasarkan standar keamanan (oksigen/packing). | Opsi logistik khusus terintegrasi di modal checkout dengan kalkulasi harga dinamis. | ✅ Pass |

---

## Fitur Tambahan (Peningkatan Kualitas)
Selain Use Case utama di atas, website ini juga telah dilengkapi dengan fitur tambahan untuk meningkatkan aspek kualitas website:
*   **Inventory Management:** Sistem stok otomatis (increment/decrement) untuk menjamin ketersediaan barang.
*   **Real-time Stock Update:** User akan melihat perubahan stok secara langsung tanpa perlu melakukan refresh halaman.
*   **Atomic Transactions:** Menjamin integritas data saat terjadi transaksi bersamaan pada item lelang yang sama.

## Teknologi Utama
*   **Frontend:** Vanilla JavaScript (ES6 Modules), CSS3 (Custom Design System).
*   **Backend & Database:** Google Cloud Firestore (Real-time).
*   **Authentication:** Firebase Authentication.
*   **Hosting:** Firebase Hosting (24/7 Accessibility).

## Akses Website
*   **Link Publish Web:** [https://fishcup-d5b81.web.app/index.html](https://fishcup-d5b81.web.app/index.html)


