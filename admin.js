import { db, collection, addDoc, onSnapshot, deleteDoc, doc, updateDoc } from './firebase-config.js';


function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
}

document.addEventListener('DOMContentLoaded', () => {
    const tipePenjualan = document.getElementById('tipePenjualan');
    const hargaBiasaGroup = document.getElementById('hargaBiasaGroup');
    const lelangFields = document.getElementById('lelangFields');
    const form = document.getElementById('formTambahProduk');
    const btnSubmit = document.getElementById('btnSubmit');
    const btnCancelEdit = document.getElementById('btnCancelEdit');
    const tabelProduk = document.getElementById('tabelProduk');

    
    let isEditing = false;
    let editId = null;
    let editKoleksi = null;
    let pendingFotoIkanBase64 = null;

    
    document.getElementById('fileFotoIkan')?.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(event) {
            pendingFotoIkanBase64 = event.target.result;
            const imgPreview = document.getElementById('imgPreviewIkan');
            imgPreview.src = pendingFotoIkanBase64;
            document.getElementById('previewFotoIkan').style.display = 'block';
        };
        reader.readAsDataURL(file);
    });

    
    tipePenjualan.addEventListener('change', (e) => {
        if (e.target.value === 'lelang') {
            hargaBiasaGroup.style.display = 'none';
            document.getElementById('stokIkanGroup').style.display = 'none';
            lelangFields.style.display = 'block';
        } else {
            hargaBiasaGroup.style.display = 'block';
            document.getElementById('stokIkanGroup').style.display = 'block';
            lelangFields.style.display = 'none';
        }
    });

    
    btnCancelEdit.addEventListener('click', () => {
        isEditing = false;
        editId = null;
        editKoleksi = null;
        form.reset();
        document.getElementById('previewFotoIkan').style.display = 'none';
        pendingFotoIkanBase64 = null;
        btnSubmit.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Simpan ke Cloud Database';
        btnCancelEdit.style.display = 'none';
        tipePenjualan.disabled = false; 
        tipePenjualan.dispatchEvent(new Event('change'));
    });

    
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        btnSubmit.disabled = true;
        const originalText = btnSubmit.innerHTML;
        btnSubmit.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Menyimpan...';

        try {
            const tipe = tipePenjualan.value;
            const nama = document.getElementById('namaIkan').value;
            const penjual = document.getElementById('namaPenjual').value;
            const videoUrl = document.getElementById('videoIkanUrl').value.trim();
            
            
            let gambarFinal = pendingFotoIkanBase64;
            if(!gambarFinal && !isEditing) {
                 gambarFinal = "https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60";
            }

            let dataToSave = {
                nama: nama,
                penjual: penjual,
                verified: true,
                videoUrl: videoUrl
            };

            
            if(gambarFinal) {
                dataToSave.gambar = gambarFinal;
            }

            if (tipe === 'pasar') {
                dataToSave.harga = parseFloat(document.getElementById('hargaBiasa').value) || 0;
                dataToSave.stok = parseInt(document.getElementById('stokIkan').value) || 1;
            } else {
                dataToSave.stok = 1; 
                dataToSave.hargaBuka = parseFloat(document.getElementById('hargaBuka').value) || 0;
                
                if(!isEditing) {
                    dataToSave.hargaSaatIni = dataToSave.hargaBuka;
                    dataToSave.bidders = 0;
                    const durasiMenit = parseInt(document.getElementById('durasiLelang').value) || 60;
                    dataToSave.endTime = new Date(Date.now() + (durasiMenit * 60000));
                }
            }

            if (isEditing) {
                
                await updateDoc(doc(db, editKoleksi, editId), dataToSave);
                alert("Produk berhasil diperbarui!");
                btnCancelEdit.click(); 
            } else {
                
                await addDoc(collection(db, tipe), dataToSave);
                alert("Produk berhasil ditambahkan ke Cloud Database!");
                form.reset();
                document.getElementById('previewFotoIkan').style.display = 'none';
                pendingFotoIkanBase64 = null;
                tipePenjualan.dispatchEvent(new Event('change'));
            }

        } catch (error) {
            console.error("Error saving document: ", error);
            alert("Terjadi kesalahan. Pastikan aturan keamanan (Security Rules) Firestore Anda mengizinkan penulisan (Test Mode).");
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = originalText;
        }
    });

    
    
    
    window.editProduk = (id, koleksi, dataString) => {
        const data = JSON.parse(decodeURIComponent(dataString));
        
        isEditing = true;
        editId = id;
        editKoleksi = koleksi;

        
        document.getElementById('tipePenjualan').value = koleksi;
        document.getElementById('tipePenjualan').disabled = true; 
        document.getElementById('tipePenjualan').dispatchEvent(new Event('change'));

        document.getElementById('namaIkan').value = data.nama;
        document.getElementById('namaPenjual').value = data.penjual;
        document.getElementById('videoIkanUrl').value = data.videoUrl || '';
        document.getElementById('stokIkan').value = data.stok || 1;
        
        
        if(data.gambar && data.gambar !== "https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60") {
            document.getElementById('imgPreviewIkan').src = data.gambar;
            document.getElementById('previewFotoIkan').style.display = 'block';
        } else {
            document.getElementById('previewFotoIkan').style.display = 'none';
        }
        pendingFotoIkanBase64 = null; 
        document.getElementById('fileFotoIkan').value = '';

        if (koleksi === 'pasar') {
            document.getElementById('hargaBiasa').value = data.harga;
        } else {
            document.getElementById('hargaBuka').value = data.hargaBuka;
            
        }

        btnSubmit.innerHTML = '<i class="fa-solid fa-save"></i> Simpan Perubahan';
        btnCancelEdit.style.display = 'inline-flex';
        
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    
    window.hapusProduk = async (id, koleksi) => {
        if(confirm("Apakah Anda yakin ingin menghapus ikan ini secara permanen?")) {
            try {
                await deleteDoc(doc(db, koleksi, id));
                
            } catch(e) {
                console.error("Gagal menghapus:", e);
                alert("Gagal menghapus produk.");
            }
        }
    };

    
    function muatTabel() {
        const tabelPasar = document.getElementById('tabelPasar');
        const tabelLelang = document.getElementById('tabelLelang');
        
        let dataPasar = [];
        let dataLelang = [];

        const renderTabelPasar = () => {
            if(!tabelPasar) return;
            tabelPasar.innerHTML = '';
            if(dataPasar.length === 0) {
                tabelPasar.innerHTML = '<tr><td colspan="4" style="text-align:center; padding:20px; color:var(--text-secondary);">Belum ada produk pasar.</td></tr>';
                return;
            }
            dataPasar.forEach(item => {
                const dataString = encodeURIComponent(JSON.stringify(item.data));
                const tr = document.createElement('tr');
                tr.style.borderBottom = "1px solid var(--border-color)";
                tr.innerHTML = `
                    <td style="padding: 10px;"><img src="${item.data.gambar}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;"></td>
                    <td style="padding: 10px;"><strong>${item.data.nama}</strong><br><small style="color:var(--text-secondary);">${item.data.penjual}</small></td>
                    <td style="padding: 10px;">${formatRupiah(item.data.harga)}</td>
                    <td style="padding: 10px;"><strong>${item.data.stok || 0}</strong></td>
                    <td style="padding: 10px;">
                        <button class="btn btn-outline" style="padding: 5px 10px; font-size: 0.8rem; margin-right: 5px;" onclick="window.editProduk('${item.id}', 'pasar', '${dataString}')">Edit</button>
                        <button class="btn btn-primary" style="background-color: #dc3545; padding: 5px 10px; font-size: 0.8rem;" onclick="window.hapusProduk('${item.id}', 'pasar')">Hapus</button>
                    </td>
                `;
                tabelPasar.appendChild(tr);
            });
        };

        const renderTabelLelang = () => {
            if(!tabelLelang) return;
            tabelLelang.innerHTML = '';
            if(dataLelang.length === 0) {
                tabelLelang.innerHTML = '<tr><td colspan="5" style="text-align:center; padding:20px; color:var(--text-secondary);">Belum ada produk lelang.</td></tr>';
                return;
            }
            dataLelang.forEach(item => {
                const dataString = encodeURIComponent(JSON.stringify(item.data));
                const tr = document.createElement('tr');
                tr.style.borderBottom = "1px solid var(--border-color)";
                tr.innerHTML = `
                    <td style="padding: 10px;"><img src="${item.data.gambar}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 6px;"></td>
                    <td style="padding: 10px;"><strong>${item.data.nama}</strong><br><small style="color:var(--text-secondary);">${item.data.penjual}</small></td>
                    <td style="padding: 10px; color: var(--accent-color); font-weight: 700;">${formatRupiah(item.data.hargaSaatIni)}</td>
                    <td style="padding: 10px; font-size: 0.85rem; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                        ${item.data.pemenang || '<span style="color:var(--text-secondary);">-</span>'}
                    </td>
                    <td style="padding: 10px;">
                        <button class="btn btn-outline" style="padding: 5px 10px; font-size: 0.8rem; margin-right: 5px;" onclick="window.editProduk('${item.id}', 'lelang', '${dataString}')">Edit</button>
                        <button class="btn btn-primary" style="background-color: #dc3545; padding: 5px 10px; font-size: 0.8rem;" onclick="window.hapusProduk('${item.id}', 'lelang')">Hapus</button>
                    </td>
                `;
                tabelLelang.appendChild(tr);
            });
        };

        onSnapshot(collection(db, "pasar"), (snapshot) => {
            dataPasar = [];
            snapshot.forEach(doc => dataPasar.push({ id: doc.id, data: doc.data() }));
            renderTabelPasar();
        });

        onSnapshot(collection(db, "lelang"), (snapshot) => {
            dataLelang = [];
            snapshot.forEach(doc => dataLelang.push({ id: doc.id, data: doc.data() }));
            renderTabelLelang();
        });
    }

    muatTabel();

    
    const kontenMenunggu   = document.getElementById('kontenMenunggu');
    const kontenSiap       = document.getElementById('kontenSiap');
    const kontenSelesai    = document.getElementById('kontenSelesai');

    if (kontenMenunggu) {
        
        const renderKartu = (pesanan, warna, container) => {
            const id = pesanan.id;
            const isBelumDikemas    = pesanan.status === "Belum Dikemas";
            const isMenungguVerifikasi = pesanan.status === "Menunggu Verifikasi Pembayaran";
            const isSelesai         = pesanan.status === "Selesai Dikemas";

            const div = document.createElement('div');
            div.style.cssText = `background: var(--bg-color); padding: 15px; border-radius: 8px; margin-bottom: 12px; border-left: 4px solid ${warna};`;

            div.innerHTML = `
                <div class="checkout-item" style="margin-bottom: 5px;">
                    <span><strong>${pesanan.namaIkan}</strong> <span style="color: var(--primary-color); font-weight: 800;">(x${pesanan.jumlah || 1})</span></span>
                    <span class="badge" style="background-color: ${warna};">${pesanan.status}</span>
                </div>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 5px;"><i class="fa-solid fa-user"></i> Pembeli: <strong>${pesanan.pembeli}</strong> (${pesanan.noHp || '-'})</p>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 5px;"><i class="fa-solid fa-map-location-dot"></i> Alamat: <strong>${pesanan.alamat || '-'}</strong></p>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 5px;"><i class="fa-solid fa-wallet"></i> Pembayaran: <strong>${pesanan.metodePembayaran || '-'}</strong> - Total: <strong>${formatRupiah(pesanan.totalHarga)}</strong></p>
                <p style="font-size: 0.85rem; color: var(--text-secondary);"><i class="fa-solid fa-box"></i> Tipe Packing: <strong>${pesanan.tipePacking}</strong></p>

                ${isMenungguVerifikasi ? `
                <div style="margin-top: 10px; display: flex; justify-content: flex-end; gap: 10px;">
                    ${pesanan.buktiPembayaran ? `
                    <button class="btn btn-outline" style="font-size: 0.8rem; padding: 5px 10px;" onclick="window.bukaBukti('${pesanan.buktiPembayaran}')">
                        <i class="fa-solid fa-image"></i> Lihat Bukti
                    </button>` : ''}
                    <button class="btn btn-outline" style="font-size: 0.8rem; padding: 5px 10px; border-color: var(--accent-color); color: var(--accent-color);" onclick="window.verifikasiPembayaran('${id}')">
                        <i class="fa-solid fa-check-double"></i> Verifikasi
                    </button>
                </div>` : ''}

                ${isBelumDikemas ? `
                <div style="margin-top: 10px; display: flex; justify-content: flex-end;">
                    <button class="btn btn-primary" style="font-size: 0.8rem; padding: 5px 10px;" onclick="window.tandaiDikemas('${id}')">
                        <i class="fa-solid fa-print"></i> Cetak Label & Kemas
                    </button>
                </div>` : ''}

                ${isSelesai ? `
                <div style="margin-top: 10px; display: flex; justify-content: flex-end;">
                    <button class="btn btn-outline" style="font-size: 0.8rem; padding: 5px 10px; border-color: #dc3545; color: #dc3545;" onclick="window.hapusPesanan('${id}')">
                        <i class="fa-solid fa-trash"></i> Hapus Pesanan
                    </button>
                </div>` : ''}
            `;
            container.appendChild(div);
        };

        onSnapshot(collection(db, "pesanan"), (snapshot) => {
            
            kontenMenunggu.innerHTML = '';
            kontenSiap.innerHTML     = '';
            kontenSelesai.innerHTML  = '';

            let cMenunggu = 0, cSiap = 0, cSelesai = 0;

            snapshot.forEach((docSnap) => {
                const pesanan = { ...docSnap.data(), id: docSnap.id };
                if (pesanan.status === "Menunggu Verifikasi Pembayaran") {
                    renderKartu(pesanan, 'var(--accent-color)', kontenMenunggu);
                    cMenunggu++;
                } else if (pesanan.status === "Belum Dikemas") {
                    renderKartu(pesanan, 'var(--primary-color)', kontenSiap);
                    cSiap++;
                } else {
                    renderKartu(pesanan, 'var(--secondary-color)', kontenSelesai);
                    cSelesai++;
                }
            });

            
            document.getElementById('badgeMenunggu').textContent = cMenunggu;
            document.getElementById('badgeSiap').textContent     = cSiap;
            document.getElementById('badgeSelesai').textContent  = cSelesai;

            
            if (cMenunggu === 0) kontenMenunggu.innerHTML = '<p style="text-align:center;color:var(--text-secondary);margin-top:20px;">Tidak ada pesanan.</p>';
            if (cSiap === 0)     kontenSiap.innerHTML     = '<p style="text-align:center;color:var(--text-secondary);margin-top:20px;">Tidak ada pesanan.</p>';
            if (cSelesai === 0)  kontenSelesai.innerHTML  = '<p style="text-align:center;color:var(--text-secondary);margin-top:20px;">Tidak ada pesanan.</p>';
        });
    }

    
    window.gantiTab = (tab) => {
        const tabs    = ['menunggu', 'siap', 'selesai'];
        const warna   = { menunggu: 'var(--accent-color)', siap: 'var(--primary-color)', selesai: 'var(--secondary-color)' };
        tabs.forEach(t => {
            const btn     = document.getElementById(`tab${t.charAt(0).toUpperCase() + t.slice(1)}`);
            const konten  = document.getElementById(`konten${t.charAt(0).toUpperCase() + t.slice(1)}`);
            const aktif   = t === tab;
            btn.style.background   = aktif ? warna[t] : 'transparent';
            btn.style.color        = aktif ? 'white'  : warna[t];
            konten.style.display   = aktif ? 'block'  : 'none';
        });
    };

    window.tandaiDikemas = async (id) => {
        try {
            await updateDoc(doc(db, "pesanan", id), {
                status: "Selesai Dikemas"
            });
            alert('Label pengiriman tercetak! Status pesanan kini menjadi "Selesai Dikemas".');
        } catch (error) {
            console.error(error);
            alert("Gagal memperbarui status pesanan.");
        }
    };

    window.verifikasiPembayaran = async (id) => {
        if(confirm("Apakah Anda yakin telah menerima pembayaran untuk pesanan ini?")) {
            try {
                await updateDoc(doc(db, "pesanan", id), {
                    status: "Belum Dikemas"
                });
                alert('Pembayaran terverifikasi! Silakan lanjut ke proses pengemasan.');
            } catch (error) {
                console.error(error);
                alert("Gagal memverifikasi pembayaran.");
            }
        }
    };

    window.hapusPesanan = async (id) => {
        if(confirm("Yakin ingin menghapus pesanan yang sudah selesai dikemas ini? Tindakan ini tidak bisa dibatalkan.")) {
            try {
                await deleteDoc(doc(db, "pesanan", id));
                alert('Pesanan berhasil dihapus dari daftar.');
            } catch (error) {
                console.error(error);
                alert("Gagal menghapus pesanan.");
            }
        }
    };

    window.bukaBukti = (base64) => {
        document.getElementById('imgBuktiTransfer').src = base64;
        document.getElementById('modalLihatBukti').classList.add('active');
    };

    
    window.tambahTambakDb = async (pemilik, nama, lokasi, koordinat, foto) => {
        try {
            await addDoc(collection(db, "tambakTerverifikasi"), {
                pemilik: pemilik,
                namaTambak: nama,
                lokasi: lokasi,
                koordinatGps: koordinat,
                fotoTambak: foto || "https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60",
                waktuDaftar: new Date()
            });
        } catch (error) {
            console.error("Gagal mendaftarkan tambak: ", error);
            throw error;
        }
    };

    window.editTambakDb = async (id, pemilik, nama, lokasi, koordinat, foto) => {
        try {
            const dataToUpdate = {
                pemilik: pemilik,
                namaTambak: nama,
                lokasi: lokasi,
                koordinatGps: koordinat
            };
            if(foto) {
                dataToUpdate.fotoTambak = foto;
            }
            await updateDoc(doc(db, "tambakTerverifikasi", id), dataToUpdate);
        } catch (error) {
            console.error("Gagal mengupdate tambak: ", error);
            throw error;
        }
    };

    window.hapusTambakDb = async (id) => {
        if(confirm("Apakah Anda yakin ingin menghapus tambak ini dari daftar Verified?")) {
            try {
                await deleteDoc(doc(db, "tambakTerverifikasi", id));
                alert("Tambak berhasil dihapus.");
            } catch (e) {
                alert("Gagal menghapus tambak.");
            }
        }
    };

    window.siapkanEditTambak = (id, pemilik, nama, lokasi, koordinat, foto) => {
        document.getElementById('editTambakId').value = id;
        document.getElementById('namaPemilikTambak').value = pemilik;
        document.getElementById('namaTambakVerified').value = nama;
        document.getElementById('lokasiTambak').value = lokasi;
        document.getElementById('koordinatTambak').value = koordinat;
        
        document.getElementById('judulModalTambak').innerText = 'Edit Tambak Terverifikasi';
        document.getElementById('btnDaftarTambak').innerHTML = '<i class="fa-solid fa-save"></i> Simpan Perubahan';
        
        if(foto && foto !== 'undefined') {
            document.getElementById('imgPreviewTambak').src = foto;
            document.getElementById('previewFotoTambak').style.display = 'block';
            
            
        }

        document.getElementById('modalManajemenTambak').classList.remove('active');
        document.getElementById('modalDaftarTambak').classList.add('active');
    };

    
    onSnapshot(collection(db, "tambakTerverifikasi"), (snapshot) => {
        const container = document.getElementById('daftarManajemenTambakContainer');
        if (!container) return;
        
        container.innerHTML = '';
        if (snapshot.empty) {
            container.innerHTML = '<p style="text-align: center; color: var(--text-secondary); margin-top: 20px;">Belum ada tambak yang terdaftar.</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const tambak = docSnap.data();
            const id = docSnap.id;
            
            const div = document.createElement('div');
            div.style.cssText = `background: var(--bg-color); padding: 15px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid var(--secondary-color); display: flex; justify-content: space-between; align-items: center;`;
            
            div.innerHTML = `
                <div>
                    <strong>${tambak.namaTambak}</strong>
                    ${tambak.pemilik ? `<p style="font-size: 0.85rem; color: var(--text-secondary); margin: 5px 0;"><i class="fa-solid fa-user"></i> ${tambak.pemilik}</p>` : ''}
                    <p style="font-size: 0.8rem; color: var(--text-secondary);"><i class="fa-solid fa-map-location-dot"></i> ${tambak.lokasi}</p>
                </div>
                <div style="display: flex; gap: 10px;">
                    <button class="btn btn-outline" style="padding: 5px 10px;" onclick="window.siapkanEditTambak('${id}', '${(tambak.pemilik || '').replace(/'/g, "\\'")}', '${tambak.namaTambak.replace(/'/g, "\\'")}', '${tambak.lokasi.replace(/'/g, "\\'")}', '${tambak.koordinatGps}', '${tambak.fotoTambak}')">
                        <i class="fa-solid fa-edit"></i>
                    </button>
                    <button class="btn btn-outline" style="padding: 5px 10px; color: var(--accent-color); border-color: var(--accent-color);" onclick="window.hapusTambakDb('${id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `;
            container.appendChild(div);
        });
    });
});

