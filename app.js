import { db, auth, collection, getDocs, onSnapshot, updateDoc, doc, addDoc, query, where, increment, getDoc, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from './firebase-config.js';


function formatRupiah(angka) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
}


function formatWaktu(detikSisa) {
    if (detikSisa <= 0) return "Selesai";
    const jam = Math.floor(detikSisa / 3600);
    const menit = Math.floor((detikSisa % 3600) / 60);
    const detik = Math.floor(detikSisa % 60);
    
    if (jam > 0) {
        return `${jam}j ${menit.toString().padStart(2, '0')}m ${detik.toString().padStart(2, '0')}s`;
    }
    return `${menit.toString().padStart(2, '0')}:${detik.toString().padStart(2, '0')}`;
}


const LIMIT_TAMPIL = 6;


function terapkanLimit(grid) {
    const cards = grid.querySelectorAll('.auction-card');
    
    
    const section = grid.closest('.section');
    const viewAllLink = section ? section.querySelector('.view-all') : null;

    if (cards.length <= LIMIT_TAMPIL) {
        if (viewAllLink) viewAllLink.style.display = 'none';
        return; 
    }

    if (viewAllLink) {
        viewAllLink.style.display = 'inline-block';
        viewAllLink.onclick = (e) => {
            e.preventDefault();
            cards.forEach(card => card.style.display = '');
            viewAllLink.style.display = 'none';
            const extraBtn = document.getElementById(`expand-${grid.id}`);
            if (extraBtn) extraBtn.remove();
        };
    }

    
    cards.forEach((card, i) => {
        if (i >= LIMIT_TAMPIL) card.style.display = 'none';
    });

    
    if (document.getElementById(`expand-${grid.id}`)) return;

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'grid-column: 1/-1; text-align: center; margin-top: 10px;';
    wrapper.id = `expand-${grid.id}`;

    const btn = document.createElement('button');
    btn.className = 'btn btn-outline';
    btn.innerHTML = `<i class="fa-solid fa-chevron-down"></i> Tampilkan Semua (${cards.length})`;
    btn.style.cssText = 'padding: 10px 30px; border-color: var(--primary-color); color: var(--primary-color);';
    btn.onclick = () => {
        cards.forEach(card => card.style.display = '');
        wrapper.remove();
        if (viewAllLink) viewAllLink.style.display = 'none';
    };

    wrapper.appendChild(btn);
    grid.appendChild(wrapper);
}


let localAuctions = [];


function listenToPasar() {
    const grid = document.getElementById('pasarGrid');
    if(!grid) return;
    
    onSnapshot(collection(db, "pasar"), (snapshot) => {
        grid.innerHTML = ''; 
        
        if(snapshot.empty) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">Belum ada produk jualan biasa.</p>';
            return;
        }

        snapshot.forEach((docSnap) => {
            const item = docSnap.data();
            const card = document.createElement('div');
            card.className = 'auction-card';
            const isStokHabis = (item.stok !== undefined && item.stok <= 0);
            
            card.innerHTML = `
                <img src="${item.gambar || 'https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'}" alt="${item.nama}" class="card-image" style="${isStokHabis ? 'filter: grayscale(1);' : ''}">
                <div class="card-badges">
                    ${isStokHabis ? '<span class="badge" style="background: #dc3545;">Habis</span>' : `<span class="badge verified">Stok: ${item.stok || 0}</span>`}
                </div>
                <div class="card-content">
                    <h3 class="card-title">${item.nama}</h3>
                    <div class="card-seller">
                        <i class="fa-solid fa-store"></i> ${item.penjual}
                    </div>
                    
                    <div class="card-price-info" style="justify-content: center;">
                        <div class="price-col current" style="text-align: center;">
                            <span>Harga Beli Langsung</span>
                            <strong>${formatRupiah(item.harga)}</strong>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="btn ${isStokHabis ? 'btn-outline' : 'btn-primary'} btn-bid" 
                            ${isStokHabis ? 'disabled' : ''}
                            onclick="window.beliLangsung('${docSnap.id}', '${item.nama.replace(/'/g, "\\'")}', ${item.harga}, ${item.stok || 0}, 'pasar')">
                            <i class="fa-solid fa-cart-shopping"></i> ${isStokHabis ? 'Stok Habis' : 'Beli Sekarang'}
                        </button>
                        ${item.videoUrl ? `
                        <button class="btn btn-video" onclick="window.requestLiveVideo('${docSnap.id}', '${item.nama.replace(/'/g, "\\'")}', '${item.penjual.replace(/'/g, "\\'")}', '${item.videoUrl}')" title="Video Checking">
                            <i class="fa-solid fa-video"></i>
                        </button>
                        ` : ''}
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
        terapkanLimit(grid);
    }, (error) => {
        console.error("Gagal mendengarkan data pasar:", error);
    });
}


let previousAuctionPrices = {};
let isFirstAuctionLoad = true;


function listenToAuctions() {
    const grid = document.getElementById('auctionGrid');
    if(!grid) return;

    onSnapshot(collection(db, "lelang"), (snapshot) => {
        grid.innerHTML = '';
        localAuctions = []; 

        if(snapshot.empty) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">Belum ada lelang aktif.</p>';
            if(document.getElementById('statLelangAktif')) document.getElementById('statLelangAktif').innerText = '0';
            return;
        }

        if(document.getElementById('statLelangAktif')) {
            document.getElementById('statLelangAktif').innerText = snapshot.size;
        }

        snapshot.forEach((docSnap) => {
            const item = docSnap.data();
            const id = docSnap.id;
            
            
            const endTime = item.endTime ? item.endTime.toMillis() : Date.now() + 3600000;
            const now = Date.now();
            const waktuSisa = Math.max(0, (endTime - now) / 1000);

            
            if (!isFirstAuctionLoad && previousAuctionPrices[id] && item.hargaSaatIni > previousAuctionPrices[id]) {
                showToastNotification(`🔥 Bid Baru! <strong>${item.nama}</strong> naik menjadi <strong>${formatRupiah(item.hargaSaatIni)}</strong>`);
            }
            previousAuctionPrices[id] = item.hargaSaatIni;

            localAuctions.push({ id, endTime, nama: item.nama, hargaSaatIni: item.hargaSaatIni, pemenang: item.pemenang });

            const card = document.createElement('div');
            card.className = 'auction-card';
            card.id = `lelang-card-${id}`; 
            
            card.innerHTML = `
                <img src="${item.gambar || 'https://images.unsplash.com/photo-1524704796725-9fc3044a58b2?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=60'}" alt="${item.nama}" class="card-image">
                <div class="card-badges">
                    <span class="badge live"><i class="fa-solid fa-circle"></i> Live</span>
                    <span class="badge verified" style="background-color: var(--accent-color);">Stok: 1</span>
                </div>
                <div class="card-timer" id="timer-${id}">
                    <i class="fa-regular fa-clock"></i> <span>${formatWaktu(waktuSisa)}</span>
                </div>
                
                <div class="card-content">
                    <h3 class="card-title">${item.nama}</h3>
                    <div class="card-seller">
                        <i class="fa-solid fa-store"></i> ${item.penjual}
                    </div>
                    
                    <div class="card-price-info">
                        <div class="price-col">
                            <span>Harga Buka</span>
                            <strong>${formatRupiah(item.hargaBuka)}</strong>
                        </div>
                        <div class="price-col current">
                            <span>Bid Tertinggi (${item.bidders || 0} Bids)</span>
                            <strong>${formatRupiah(item.hargaSaatIni)}</strong>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="btn btn-primary btn-bid" onclick="window.ikutLelang('${id}', '${item.nama.replace(/'/g, "\\'")}', ${item.hargaSaatIni})">
                            <i class="fa-solid fa-gavel"></i> Bid Sekarang
                        </button>
                        ${item.videoUrl ? `
                        <button class="btn btn-video" onclick="window.requestLiveVideo('${id}', '${item.nama.replace(/'/g, "\\'")}', '${item.penjual.replace(/'/g, "\\'")}', '${item.videoUrl}')" title="Video Checking">
                            <i class="fa-solid fa-video"></i>
                        </button>
                        ` : ''}
                    </div>
                </div>
            `;
            grid.appendChild(card);
        });
        
        isFirstAuctionLoad = false;
        terapkanLimit(grid);
    }, (error) => {
        console.error("Gagal mendengarkan lelang:", error);
        grid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: red;">Error: Pastikan Firestore rules sudah diatur agar mengizinkan akses (test mode).</p>`;
    });
}


function listenToTambakVerified() {
    const grid = document.getElementById('tambakGrid');
    if(!grid) return;

    onSnapshot(collection(db, "tambakTerverifikasi"), (snapshot) => {
        grid.innerHTML = '';
        if(snapshot.empty) {
            grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-secondary);">Belum ada tambak yang terdaftar.</p>';
            if(document.getElementById('statTambakVerified')) document.getElementById('statTambakVerified').innerText = '0';
            return;
        }

        if(document.getElementById('statTambakVerified')) {
            document.getElementById('statTambakVerified').innerText = snapshot.size;
        }

        snapshot.forEach((docSnap) => {
            const tambak = docSnap.data();
            const card = document.createElement('div');
            card.className = 'auction-card';
            card.innerHTML = `
                <div class="card-img" style="background-image: url('${tambak.fotoTambak}'); height: 180px; background-size: cover; background-position: center; position: relative;">
                    <span class="live-badge" style="position: absolute; top: 10px; left: 10px; padding: 4px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 700; color: white; background-color: var(--secondary-color);"><i class="fa-solid fa-certificate"></i> Verified Farm</span>
                </div>
                <div class="card-content" style="display: flex; flex-direction: column; flex: 1;">
                    ${tambak.pemilik ? `<div class="seller-info" style="margin-bottom: 10px; display: block;">
                        <span style="font-weight: 600; font-size: 0.9rem; color: var(--text-secondary);"><i class="fa-solid fa-user-tie"></i> Nama Pemilik: <span style="color: var(--text-primary);">${tambak.pemilik}</span></span>
                    </div>` : ''}
                    <h3 style="font-size: 1.1rem; margin-bottom: 5px;">${tambak.namaTambak}</h3>
                    <p style="color: var(--text-secondary); font-size: 0.9rem; margin-bottom: 5px;"><i class="fa-solid fa-map-location-dot"></i> ${tambak.lokasi}</p>
                    <p style="color: var(--text-secondary); font-size: 0.8rem; margin-bottom: 12px;"><i class="fa-solid fa-location-crosshairs"></i> GPS: ${tambak.koordinatGps || 'Tidak tersedia'}</p>
                    ${tambak.koordinatGps ? `
                    <a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(tambak.koordinatGps)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="margin-top: auto; width: 100%; border-color: var(--secondary-color); color: var(--secondary-color); text-decoration: none; display: flex; align-items: center; justify-content: center; gap: 8px;">
                        <i class="fa-brands fa-google"></i> Buka di Google Maps
                    </a>` : ''}
                </div>
            `;
            grid.appendChild(card);
        });
        terapkanLimit(grid);
    });
}


setInterval(() => {
    const now = Date.now();
    localAuctions.forEach(auction => {
        const waktuSisa = Math.max(0, (auction.endTime - now) / 1000);
        const timerEl = document.querySelector(`#timer-${auction.id} span`);
        if (timerEl) {
            timerEl.textContent = formatWaktu(waktuSisa);

            
            if (waktuSisa <= 0) {
                const btnBid = document.querySelector(`#lelang-card-${auction.id} .btn-bid`);
                if (btnBid && !btnBid.classList.contains('status-ended')) {
                    btnBid.classList.add('status-ended');
                    
                    const isWinner = auth.currentUser && auth.currentUser.email === auction.pemenang;
                    
                    if (isWinner) {
                        btnBid.classList.replace('btn-primary', 'btn-secondary');
                        btnBid.innerHTML = '<i class="fa-solid fa-cart-shopping"></i> Checkout Pemenang';
                        btnBid.setAttribute('onclick', `window.beliLangsung('${auction.id}', 'Pemenang Lelang: ${auction.nama.replace(/'/g, "\\'")}', ${auction.hargaSaatIni}, 1, 'lelang')`);
                    } else {
                        btnBid.classList.replace('btn-primary', 'btn-outline');
                        btnBid.disabled = true;
                        btnBid.style.opacity = '0.6';
                        btnBid.innerHTML = '<i class="fa-solid fa-flag-checkered"></i> Lelang Selesai';
                        btnBid.removeAttribute('onclick');
                    }
                    
                    const badgeLive = document.querySelector(`#lelang-card-${auction.id} .badge.live`);
                    if (badgeLive) {
                        badgeLive.innerHTML = '<i class="fa-solid fa-flag-checkered"></i> Selesai';
                        badgeLive.style.backgroundColor = 'var(--text-secondary)';
                    }
                }
            }
        }
    });
}, 1000);

let currentBidId = null;
let currentBidMin = 0;
let currentCheckoutPrice = 0;
let currentCheckoutId = null;
let currentCheckoutStok = 0;
let currentCheckoutType = 'pasar'; 

document.getElementById('checkoutQty')?.addEventListener('input', () => {
    window.updateTotalCheckout();
});


let pendingOrderData = null;
let pendingBuktiBase64 = null;


window.ikutLelang = (id, nama, hargaSaatIni) => {
    if (!auth.currentUser) {
        alert("Silakan masuk (login) terlebih dahulu untuk melakukan Bid!");
        document.getElementById('modalOverlay').classList.add('active');
        return;
    }
    currentBidId = id;
    currentBidMin = hargaSaatIni;
    
    document.getElementById('bidItemName').textContent = nama;
    document.getElementById('bidCurrentPrice').textContent = formatRupiah(hargaSaatIni);
    document.getElementById('bidInput').value = '';
    document.getElementById('bidError').style.display = 'none';
    
    document.getElementById('modalBidding').classList.add('active');
};

document.getElementById('btnKirimBid')?.addEventListener('click', async () => {
    const inputVal = parseFloat(document.getElementById('bidInput').value);
    const errorEl = document.getElementById('bidError');
    const btn = document.getElementById('btnKirimBid');

    if(isNaN(inputVal) || inputVal <= currentBidMin) {
        errorEl.style.display = 'block';
        return;
    }
    errorEl.style.display = 'none';
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
    btn.disabled = true;

    try {
        const lelangRef = doc(db, "lelang", currentBidId);
        
        
        await updateDoc(lelangRef, {
            hargaSaatIni: inputVal,
            pemenang: auth.currentUser.email,
            bidders: increment(1)
        });
        alert('Bid berhasil dikirim! Harga terbaru akan muncul secara otomatis.');
        document.getElementById('modalBidding').classList.remove('active');
    } catch(e) {
        console.error("Error updating bid: ", e);
        alert("Gagal melakukan bid.");
    } finally {
        btn.innerHTML = '<i class="fa-solid fa-gavel"></i> Pasang Bid Sekarang';
        btn.disabled = false;
    }
});

window.beliLangsung = (id, nama, harga, stok = 1, type = 'pasar') => {
    if (!auth.currentUser) {
        alert("Silakan masuk (login) terlebih dahulu untuk melakukan pembelian!");
        document.getElementById('modalOverlay').classList.add('active');
        return;
    }
    currentCheckoutId = id;
    currentCheckoutPrice = harga;
    currentCheckoutStok = stok;
    currentCheckoutType = type;

    document.getElementById('checkoutItemName').textContent = nama;
    document.getElementById('checkoutItemPrice').textContent = formatRupiah(harga);
    
    const qtyInput = document.getElementById('checkoutQty');
    if (qtyInput) {
        qtyInput.value = 1;
        qtyInput.max = stok;
        qtyInput.parentElement.style.display = (type === 'lelang') ? 'none' : 'flex';
    }

    window.updateTotalCheckout();
    document.getElementById('modalCheckout').classList.add('active');
};

window.updateTotalCheckout = () => {
    const qty = parseInt(document.getElementById('checkoutQty').value) || 1;
    const ongkir = parseFloat(document.getElementById('courierSelect').value) || 0;
    const total = (currentCheckoutPrice * qty) + ongkir;
    document.getElementById('checkoutTotalAmount').textContent = formatRupiah(total);
};


const dataBank = {
    'BCA': { nama: 'Bank BCA', rek: '1234567890', icon: '🏦' },
    'Mandiri': { nama: 'Bank Mandiri', rek: '9876543210', icon: '🏦' },
    'BNI': { nama: 'Bank BNI', rek: '1122334455', icon: '🏦' },
    'BRI': { nama: 'Bank BRI', rek: '5544332211', icon: '🏦' }
};

window.updateInfoPembayaran = () => {
    const method = document.getElementById('paymentMethod').value;
    if (dataBank[method]) {
        document.getElementById('bankNama').textContent = dataBank[method].nama;
        document.getElementById('bankNoRek').textContent = dataBank[method].rek;
        document.getElementById('bankIcon').textContent = dataBank[method].icon;
    }
};

window.salinRekening = () => {
    const rek = document.getElementById('bankNoRek').textContent;
    navigator.clipboard.writeText(rek).then(() => {
        alert('Nomor rekening berhasil disalin!');
    });
};

document.getElementById('btnBayarSekarang')?.addEventListener('click', async () => {
    const btn = document.getElementById('btnBayarSekarang');
    if (!auth.currentUser) {
        alert("Silakan masuk (login) terlebih dahulu untuk membuat pesanan!");
        document.getElementById('modalCheckout').classList.remove('active');
        document.getElementById('modalOverlay').classList.add('active');
        return;
    }

    const namaIkan = document.getElementById('checkoutItemName').textContent;
    const qty = parseInt(document.getElementById('checkoutQty').value) || 1;
    const selectOngkir = document.getElementById('courierSelect');
    const tipeOngkir = selectOngkir.options[selectOngkir.selectedIndex].text;
    const ongkir = parseFloat(selectOngkir.value) || 0;
    const total = (currentCheckoutPrice * qty) + ongkir;

    const noHp = document.getElementById('checkoutPhone').value;
    const alamat = document.getElementById('checkoutAddress').value;
    const paymentMethod = document.getElementById('paymentMethod').value;

    if (!noHp || !alamat) {
        alert("Mohon lengkapi Nomor Handphone dan Alamat Pengiriman!");
        return;
    }

    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
    btn.disabled = true;

    try {
        
        const itemRef = doc(db, currentCheckoutType, currentCheckoutId);
        const itemSnap = await getDoc(itemRef);
        
        if (itemSnap.exists()) {
            const data = itemSnap.data();
            const stokTersedia = data.stok !== undefined ? data.stok : 1;
            
            if (stokTersedia < qty) {
                alert("Maaf, stok ikan tidak cukup! Stok saat ini: " + stokTersedia);
                return; 
            }
        }

        const orderData = {
            namaIkan: namaIkan,
            jumlah: qty,
            pembeli: auth.currentUser.email,
            noHp: noHp,
            alamat: alamat,
            metodePembayaran: paymentMethod,
            tipePacking: tipeOngkir,
            totalHarga: total,
            waktuPesanan: new Date()
        };

        if (paymentMethod === "COD") {
            orderData.status = "Belum Dikemas";
            await addDoc(collection(db, "pesanan"), orderData);
            
            
            await updateDoc(doc(db, currentCheckoutType, currentCheckoutId), {
                stok: increment(-qty)
            });

            alert('Pesanan COD Berhasil! Pesanan Anda akan segera dikemas dan dikirim.');
            document.getElementById('modalCheckout').classList.remove('active');
        } else {
            
            pendingOrderData = orderData;
            pendingBuktiBase64 = null;
            
            document.getElementById('totalPembayaranTeks').textContent = formatRupiah(total);
            window.updateInfoPembayaran();
            
            document.getElementById('previewBukti').style.display = 'none';
            document.getElementById('inputBuktiPembayaran').value = '';
            
            document.getElementById('modalCheckout').classList.remove('active');
            document.getElementById('modalPembayaran').classList.add('active');
        }
    } catch (e) {
        console.error("Gagal memproses pesanan:", e);
        alert("Gagal membuat pesanan. Silakan coba lagi.");
    } finally {
        btn.innerHTML = '<i class="fa-solid fa-shield-check"></i> Bayar Sekarang';
        btn.disabled = false;
    }
});


document.getElementById('inputBuktiPembayaran')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        pendingBuktiBase64 = event.target.result; 
        const imgPreview = document.getElementById('imgPreview');
        imgPreview.src = pendingBuktiBase64;
        document.getElementById('previewBukti').style.display = 'block';
    };
    reader.readAsDataURL(file); 
});


document.getElementById('btnSubmitPembayaran')?.addEventListener('click', async () => {
    const btn = document.getElementById('btnSubmitPembayaran');
    
    if (!pendingBuktiBase64) {
        alert('Mohon upload bukti pembayaran Anda terlebih dahulu!');
        return;
    }

    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Mengunggah...';
    btn.disabled = true;

    try {
        pendingOrderData.status = "Menunggu Verifikasi Pembayaran";
        pendingOrderData.buktiPembayaran = pendingBuktiBase64; 
        
        await addDoc(collection(db, "pesanan"), pendingOrderData);
        
        
        if (currentCheckoutId && currentCheckoutType) {
            try {
                await updateDoc(doc(db, currentCheckoutType, currentCheckoutId), {
                    stok: increment(-pendingOrderData.jumlah)
                });
            } catch(se) { console.error("Gagal potong stok:", se); }
        }

        alert('Bukti pembayaran berhasil diunggah! Admin akan segera memverifikasinya.');
        document.getElementById('modalPembayaran').classList.remove('active');
        pendingOrderData = null;
        pendingBuktiBase64 = null;
    } catch (e) {
        console.error(e);
        alert('Gagal mengunggah bukti pembayaran.');
    } finally {
        btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Konfirmasi & Upload Bukti';
        btn.disabled = false;
    }
});

window.requestLiveVideo = (id, nama, penjual, videoUrl) => {
    document.getElementById('videoSellerName').textContent = penjual;
    
    const container = document.getElementById('playerVideoContainer');
    container.innerHTML = ''; 
    
    if (videoUrl) {
        
        const ytMatch = videoUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/i);
        
        if (ytMatch && ytMatch[1]) {
            const ytId = ytMatch[1];
            
            container.innerHTML = `<iframe width="100%" height="100%" src="https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="border-radius: 8px;"></iframe>`;
        } else {
            
            container.innerHTML = `
                <video autoplay loop muted playsinline style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px;">
                    <source src="${videoUrl}" type="video/mp4">
                    Browser Anda tidak mendukung tag video.
                </video>`;
        }
    }
    
    document.getElementById('modalVideo').classList.add('active');
};

window.closeVideoModal = () => {
    document.getElementById('modalVideo').classList.remove('active');
    
    document.getElementById('playerVideoContainer').innerHTML = '';
};


document.addEventListener('DOMContentLoaded', () => {
    listenToPasar();
    listenToAuctions();
    listenToTambakVerified();

    
    const btnCloseModal = document.getElementById('btnCloseModal');
    const modalOverlay = document.getElementById('modalOverlay');

    if(btnCloseModal && modalOverlay) {
        btnCloseModal.addEventListener('click', () => {
            modalOverlay.classList.remove('active');
        });
    }

    if(modalOverlay) {
        modalOverlay.addEventListener('click', (e) => {
            if(e.target === modalOverlay) {
                modalOverlay.classList.remove('active');
            }
        });
    }
});


let isRegisterMode = false;

function toggleAuthMode(e) {
    if (e) e.preventDefault();
    isRegisterMode = !isRegisterMode;
    const title = document.getElementById('authTitle');
    const subtitle = document.getElementById('authSubtitle');
    const btnSubmit = document.getElementById('btnAuthSubmit');
    const toggleContainer = document.getElementById('btnToggleAuth').parentElement;

    if (isRegisterMode) {
        title.textContent = 'Daftar Akun Baru';
        subtitle.textContent = 'Buat akun Anda untuk mulai berbelanja dan berjualan.';
        btnSubmit.textContent = 'Daftar Sekarang';
        toggleContainer.innerHTML = `Sudah punya akun? <a href="#" id="btnToggleAuth" style="color: var(--primary-color); font-weight: 600;">Masuk di sini</a>`;
    } else {
        title.textContent = 'Masuk ke Fish Cup';
        subtitle.textContent = 'Gunakan email dan kata sandi Anda untuk masuk.';
        btnSubmit.textContent = 'Masuk Sekarang';
        toggleContainer.innerHTML = `Belum punya akun? <a href="#" id="btnToggleAuth" style="color: var(--primary-color); font-weight: 600;">Daftar di sini</a>`;
    }
    
    
    document.getElementById('btnToggleAuth').addEventListener('click', toggleAuthMode);
}

document.getElementById('btnToggleAuth')?.addEventListener('click', toggleAuthMode);

document.getElementById('btnAuthSubmit')?.addEventListener('click', async () => {
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;
    const btn = document.getElementById('btnAuthSubmit');

    if (!email || !password) {
        alert("Email dan kata sandi harus diisi!");
        return;
    }

    const originalText = btn.textContent;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Memproses...';
    btn.disabled = true;

    try {
        if (isRegisterMode) {
            await createUserWithEmailAndPassword(auth, email, password);
            alert("Pendaftaran berhasil! Anda otomatis masuk.");
        } else {
            await signInWithEmailAndPassword(auth, email, password);
            alert("Berhasil masuk!");
        }
        document.getElementById('modalOverlay').classList.remove('active');
        document.getElementById('authEmail').value = '';
        document.getElementById('authPassword').value = '';
    } catch (error) {
        console.error("Auth error:", error);
        alert("Error: " + error.message);
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
});


window.resetPassword = async () => {
    const emailInput = document.getElementById('authEmail').value.trim();
    if (!emailInput) {
        alert("Silakan masukkan alamat email Anda di kolom email terlebih dahulu, lalu klik Lupa Password.");
        return;
    }
    
    try {
        await sendPasswordResetEmail(auth, emailInput);
        alert(`Link untuk mengatur ulang kata sandi telah dikirim ke email: ${emailInput}\nSilakan cek kotak masuk atau folder spam Anda.`);
    } catch (error) {
        console.error("Error reset password:", error);
        alert("Gagal mengirim link reset. Pastikan email terdaftar atau format email benar.\nKode Error: " + error.code);
    }
};


onAuthStateChanged(auth, (user) => {
    const userProfile = document.getElementById('userProfile');
    const navDashboard = document.getElementById('navDashboard');
    const navPesananSaya = document.getElementById('navPesananSaya');
    
    if(!userProfile) return;

    if (user) {
        
        const displayName = user.email.split('@')[0]; 
        
        
        userProfile.innerHTML = `
            <div style="display: flex; align-items: center; gap: 12px;">
                <span style="font-weight: 600; font-size: 0.9rem; color: var(--text-main); display: flex; align-items: center; gap: 6px;">
                    <i class="fa-solid fa-circle-user" style="color: var(--primary-color); font-size: 1.2rem;"></i> ${displayName}
                </span>
                <button class="btn btn-outline" id="btnLogout" style="padding: 6px 12px; font-size: 0.8rem; border-color: #dc3545; color: #dc3545;">
                    <i class="fa-solid fa-right-from-bracket"></i> Keluar
                </button>
            </div>
        `;

        
        document.getElementById('btnLogout').onclick = async () => {
            if(confirm("Apakah Anda yakin ingin keluar?")) {
                await signOut(auth);
            }
        };

        
        if(navDashboard && navPesananSaya) {
            if (user.email && user.email.toLowerCase().includes('admin')) {
                navDashboard.style.display = 'inline-block';
                navPesananSaya.style.display = 'none';
            } else {
                navDashboard.style.display = 'none';
                navPesananSaya.style.display = 'inline-block';
                listenToPesananUser(user.email);
            }
        }
    } else {
        
        userProfile.innerHTML = `<button class="btn btn-outline" id="btnLogin">Masuk / Daftar</button>`;
        
        const btnLogin = document.getElementById('btnLogin');
        btnLogin.onclick = (e) => {
            e.preventDefault();
            document.getElementById('modalOverlay').classList.add('active');
        };

        if(navDashboard) navDashboard.style.display = 'none';
        if(navPesananSaya) navPesananSaya.style.display = 'none';
    }
});


document.getElementById('navPesananSaya')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('modalPesananSaya').classList.add('active');
});

function listenToPesananUser(userEmail) {
    const kMenunggu = document.getElementById('kontenUserMenunggu');
    const kDikemas  = document.getElementById('kontenUserDikemas');
    const kSelesai  = document.getElementById('kontenUserSelesai');
    
    if (!kMenunggu) return;

    const q = query(collection(db, "pesanan"), where("pembeli", "==", userEmail));
    
    onSnapshot(q, (snapshot) => {
        
        kMenunggu.innerHTML = '';
        kDikemas.innerHTML  = '';
        kSelesai.innerHTML  = '';
        
        let countM = 0, countD = 0, countS = 0;

        snapshot.forEach((docSnap) => {
            const pesanan = docSnap.data();
            let warna = 'var(--secondary-color)';
            let targetContainer = kSelesai;

            if (pesanan.status === "Menunggu Verifikasi Pembayaran") {
                warna = 'var(--accent-color)';
                targetContainer = kMenunggu;
                countM++;
            } else if (pesanan.status === "Belum Dikemas") {
                warna = 'var(--primary-color)';
                targetContainer = kDikemas;
                countD++;
            } else {
                countS++;
            }
            
            const div = document.createElement('div');
            div.style.cssText = `background: var(--bg-color); padding: 15px; border-radius: 8px; margin-bottom: 12px; border-left: 4px solid ${warna};`;
            
            div.innerHTML = `
                <div class="checkout-item" style="margin-bottom: 5px;">
                    <span><strong>${pesanan.namaIkan}</strong> <span style="color: var(--primary-color); font-weight: 800;">(x${pesanan.jumlah || 1})</span></span>
                    <span class="badge" style="background-color: ${warna};">${pesanan.status}</span>
                </div>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 5px;"><i class="fa-solid fa-box"></i> Ekspedisi: <strong>${pesanan.tipePacking}</strong></p>
                <p style="font-size: 0.85rem; color: var(--text-secondary);"><i class="fa-solid fa-wallet"></i> Total: <strong>${formatRupiah(pesanan.totalHarga)}</strong> via ${pesanan.metodePembayaran}</p>
            `;
            targetContainer.appendChild(div);
        });

        
        if (countM === 0) kMenunggu.innerHTML = '<p style="text-align:center;color:var(--text-secondary);margin-top:20px;">Tidak ada pesanan.</p>';
        if (countD === 0) kDikemas.innerHTML  = '<p style="text-align:center;color:var(--text-secondary);margin-top:20px;">Tidak ada pesanan.</p>';
        if (countS === 0) kSelesai.innerHTML  = '<p style="text-align:center;color:var(--text-secondary);margin-top:20px;">Tidak ada pesanan.</p>';
    });
}

window.gantiTabUser = (tab) => {
    const tabs = ['menunggu', 'dikemas', 'selesai'];
    const warna = { menunggu: 'var(--accent-color)', dikemas: 'var(--primary-color)', selesai: 'var(--secondary-color)' };
    
    tabs.forEach(t => {
        const btn = document.getElementById(`tabUser${t.charAt(0).toUpperCase() + t.slice(1)}`);
        const konten = document.getElementById(`kontenUser${t.charAt(0).toUpperCase() + t.slice(1)}`);
        const aktif = t === tab;
        
        if (btn && konten) {
            btn.style.background = aktif ? warna[t] : 'transparent';
            btn.style.color = aktif ? 'white' : warna[t];
            konten.style.display = aktif ? 'block' : 'none';
        }
    });
};


window.kirimPesanLiveChat = () => {
    const input = document.getElementById('inputLiveChat');
    const chatBox = document.getElementById('liveChatBox');
    const pesan = input.value.trim();
    
    if (pesan === "") return;
    
    
    const divUser = document.createElement('div');
    divUser.style.cssText = 'color: white; font-size: 0.85rem;';
    divUser.innerHTML = `<strong>Anda:</strong> ${pesan}`;
    chatBox.appendChild(divUser);
    
    
    chatBox.scrollTop = chatBox.scrollHeight;
    
    input.value = '';
};


function showToastNotification(pesan) {
    
    let toastContainer = document.getElementById('toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.id = 'toast-container';
        toastContainer.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px;';
        document.body.appendChild(toastContainer);
    }

    const toast = document.createElement('div');
    toast.style.cssText = 'background: linear-gradient(135deg, var(--accent-color), #f76b1c); color: white; padding: 15px 20px; border-radius: 8px; box-shadow: 0 10px 20px rgba(253,126,20,0.3); transform: translateX(120%); transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); display: flex; align-items: center; gap: 10px; font-size: 0.95rem;';
    toast.innerHTML = `<i class="fa-solid fa-bell fa-shake"></i> <span>${pesan}</span>`;

    toastContainer.appendChild(toast);

    
    setTimeout(() => {
        toast.style.transform = 'translateX(0)';
    }, 10);

    
    setTimeout(() => {
        toast.style.transform = 'translateX(120%)';
        setTimeout(() => {
            if (toastContainer.contains(toast)) {
                toastContainer.removeChild(toast);
            }
        }, 300);
    }, 4000);
}


window.addEventListener('scroll', () => {
    const sections = document.querySelectorAll('header, section');
    const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    
    let current = '';
    
    sections.forEach(section => {
        const sectionTop = section.offsetTop;
        const sectionHeight = section.clientHeight;
        if (pageYOffset >= (sectionTop - 150)) {
            current = section.getAttribute('id');
        }
    });

    navLinks.forEach(a => {
        a.classList.remove('active');
        if (a.getAttribute('href') === `#${current}`) {
            a.classList.add('active');
        }
    });
});

