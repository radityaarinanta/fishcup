# Fish Cup - Platform Lelang dan Pasar Ikan Modern

Fish Cup adalah platform e-commerce khusus perikanan yang menghubungkan pembeli langsung dengan tambak terverifikasi. Proyek ini merupakan implementasi dari rancangan Daily Project 6 yang berfokus pada transparansi, keamanan transaksi, dan logistik khusus hewan hidup.

## Fitur Utama (Implementasi DP 6)

*   **Register dan Login:** Sistem otentikasi menggunakan Firebase Auth untuk memisahkan peran Penjual (Admin) dan Pembeli.
*   **Geotagging Tambak (Verified Farm):** Integrasi koordinat GPS untuk menjamin lokasi fisik sumber ikan.
*   **Live Auction System:** Sistem lelang real-time dengan validasi penawaran harga tertinggi.
*   **Live Video Checking:** Fitur untuk memverifikasi kondisi kesehatan ikan secara visual sebelum pembelian.
*   **Specialized Logistics:** Pilihan pengiriman khusus ikan hidup dengan standar packing oksigen dan box sterofom.
*   **Inventory Management:** Pengelolaan stok otomatis (increment/decrement) untuk pasar ikan harga tetap.

## Teknologi yang Digunakan

*   **Frontend:** HTML5, Vanilla CSS3 (Premium UI Design), JavaScript (ES6 Modules).
*   **Backend:** Firebase Firestore (Real-time Database).
*   **Authentication:** Firebase Auth.
*   **Branding:** Custom Favicon dan FontAwesome 6.4.

---

## Pengujian Kualitas (Berdasarkan Use Case DP 6)

Berikut adalah tabel pengujian aplikasi Fish Cup untuk memastikan seluruh fungsionalitas telah sesuai dengan rancangan Use Case pada Daily Project 6:

| No | Use Case (Rancangan DP 6) | Skenario Pengujian (Implementasi DP 7) | Indikator Keberhasilan | Status |
|:---:|:---|:---|:---|:---:|
| 1 | UC 1: Register / Login | Masuk menggunakan akun Pembeli dan Penjual. | Berhasil akses dashboard sesuai hak akses (Role-based). | Pass |
| 2 | UC 2: Geotagging Tambak | Klik "Buka di Google Maps" pada kartu tambak. | Koordinat GPS akurat dan membuka lokasi tambak dengan benar. | Pass |
| 3 | UC 3: Membuka Lelang | Tambah produk lelang melalui Dashboard Admin. | Produk muncul di halaman utama dengan fitur hitung mundur. | Pass |
| 4 | UC 4: Bidding (Ikut Lelang) | Melakukan penawaran harga pada item aktif. | Harga terupdate real-time dan bid masuk ke database Firestore. | Pass |
| 5 | UC 5: Live Video Checking | Klik tombol video pada produk yang diminati. | Muncul modal pemutar video untuk verifikasi kondisi ikan. | Pass |
| 6 | UC 6: Kurir Khusus | Memilih opsi "Logistik Ikan Hidup" saat checkout. | Biaya packing standar perikanan terhitung otomatis dalam total. | Pass |

---

link publish web : https://fishcup-d5b81.web.app/index.html

 
