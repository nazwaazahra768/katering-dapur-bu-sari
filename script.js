// ===== DATA: array berisi object paket =====
const daftarPaket = [
  { id: 1, nama: "Nasi Kotak Ayam Bakar", kategori: "nasi", harga: 25000, isi: "Nasi, ayam bakar, lalapan, sambal" },
  { id: 2, nama: "Nasi Kotak Rendang", kategori: "nasi", harga: 30000, isi: "Nasi, rendang sapi, sayur, kerupuk" },
  { id: 3, nama: "Tumpeng Syukuran", kategori: "tumpeng", harga: 35000, isi: "Nasi kuning, ayam goreng, orek tempe" },
  { id: 4, nama: "Snack Box", kategori: "snack", harga: 15000, isi: "Risoles, kue lapis, pastel, air mineral" }
];
const KUNCI = "pesananKatering";

// ===== FUNCTION BANTUAN =====
function rupiah(angka) {
  return "Rp" + angka.toLocaleString("id-ID");
}
function cariPaket(id) {
  return daftarPaket.find(p => p.id === Number(id));
}
function ambilPesanan() {
  try { return JSON.parse(localStorage.getItem(KUNCI)) || []; }
  catch (e) { return []; }
}
function simpanPesanan(data) {
  localStorage.setItem(KUNCI, JSON.stringify(data));
}
// Diskon: 10% jika >= 100 porsi, 5% jika >= 50 porsi
function hitungTotal(harga, porsi) {
  const subtotal = harga * porsi;
  let persen = 0;
  if (porsi >= 100) persen = 10;
  else if (porsi >= 50) persen = 5;
  const diskon = subtotal * persen / 100;
  return { subtotal, persen, diskon, total: subtotal - diskon };
}

// ===== FITUR 1 & 2: KATALOG, PENCARIAN, FILTER (jQuery) =====
function tampilkanPaket() {
  const kata = $("#cari").val().toLowerCase();
  const kategori = $("#kategori").val();
  $("#daftar-paket").empty();
  let jumlah = 0;
  for (const p of daftarPaket) {
    const cocokKata = (p.nama + " " + p.isi).toLowerCase().includes(kata);
    const cocokKategori = kategori === "semua" || p.kategori === kategori;
    if (cocokKata && cocokKategori) {
      $("#daftar-paket").append(`<article>
        <h3>${p.nama}</h3><p>${p.isi}</p>
        <p class="harga">${rupiah(p.harga)} / porsi</p>
        <a class="tombol" href="pesan.html?paket=${p.id}">Pesan paket ini</a>
      </article>`);
      jumlah++;
    }
  }
  $("#kosong").prop("hidden", jumlah > 0);
}
if (document.getElementById("daftar-paket")) {
  $("#cari").on("input", tampilkanPaket);
  $("#kategori").on("change", tampilkanPaket);
  tampilkanPaket();
}

// ===== FITUR 3, 4, 5: PORSI & TOTAL, JADWAL, CATAT PESANAN =====
const form = document.getElementById("form-pesan");
if (form) {
  const el = id => document.getElementById(id);

  for (const p of daftarPaket) {
    el("paket").add(new Option(p.nama + " - " + rupiah(p.harga), p.id));
  }
  const dipilih = new URLSearchParams(location.search).get("paket");
  if (cariPaket(dipilih)) el("paket").value = dipilih;

  // Tanggal antar paling cepat lusa (H+2), memakai waktu lokal
  const lusa = new Date();
  lusa.setDate(lusa.getDate() + 2);
  const minTanggal = lusa.toLocaleDateString("en-CA"); // format YYYY-MM-DD
  el("tanggal").min = minTanggal;

  function tampilkanRingkasan() {
    const porsi = Number(el("porsi").value);
    const h = hitungTotal(cariPaket(el("paket").value).harga, porsi);
    el("ringkasan").textContent =
      `Subtotal ${rupiah(h.subtotal)}, diskon ${h.persen}% (${rupiah(h.diskon)}), total ${rupiah(h.total)}`;
  }

  // ===== VALIDASI FORM =====
  function validasi(d) {
    const error = [];
    if (!Number.isInteger(d.porsi) || d.porsi < 10) error.push("Porsi minimal 10 dan bilangan bulat.");
    if (d.nama.length < 3) error.push("Nama minimal 3 huruf.");
    if (!/^08\d{8,11}$/.test(d.telepon)) error.push("Nomor HP diawali 08, total 10 sampai 13 angka.");
    if (!d.tanggal || d.tanggal < minTanggal) error.push("Pilih tanggal antar minimal 2 hari lagi.");
    if (!d.jam || d.jam < "07:00" || d.jam > "19:00") error.push("Pilih jam antar antara 07.00 dan 19.00.");
    if (d.alamat.length < 10) error.push("Tulis alamat lengkap (minimal 10 karakter).");
    return error;
  }

  el("paket").addEventListener("change", tampilkanRingkasan);
  el("porsi").addEventListener("input", tampilkanRingkasan);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const paket = cariPaket(el("paket").value);
    const data = {
      id: Date.now(),
      paket: paket.nama,
      porsi: Number(el("porsi").value),
      nama: el("nama").value.trim(),
      telepon: el("telepon").value.trim(),
      tanggal: el("tanggal").value,
      jam: el("jam").value,
      alamat: el("alamat").value.trim()
    };
    const error = validasi(data);
    el("error").innerHTML = "";
    if (error.length > 0) {
      for (const pesan of error) {
        const li = document.createElement("li");
        li.textContent = pesan;
        el("error").appendChild(li);
      }
      return;
    }
    data.total = hitungTotal(paket.harga, data.porsi).total;
    simpanPesanan([...ambilPesanan(), data]);
    location.href = "riwayat.html";
  });
  tampilkanRingkasan();
}

// ===== DAFTAR PESANAN: tampil dan batalkan =====
function tampilkanRiwayat() {
  const data = ambilPesanan();
  const wadah = $("#daftar-pesanan").empty();
  $("#info").text(data.length ? `Ada ${data.length} pesanan.` : "Belum ada pesanan. Buka halaman Pesan untuk membuat pesanan.");
  data.forEach(d => {
    const kartu = $("<article>");
    // .text() membuat input pengguna tidak dibaca sebagai HTML
    kartu.append($("<h2>").text(`${d.paket}, ${d.porsi} porsi`));
    kartu.append($("<p>").text(`${d.nama} (${d.telepon})`));
    kartu.append($("<p>").text(`Antar ${d.tanggal} pukul ${d.jam} ke ${d.alamat}`));
    kartu.append($("<p class='harga'>").text("Total " + rupiah(d.total)));
    kartu.append($("<button class='hapus'>Batalkan pesanan</button>").on("click", () => {
      simpanPesanan(ambilPesanan().filter(x => x.id !== d.id));
      tampilkanRiwayat();
    }));
    wadah.append(kartu);
  });
}
if (document.getElementById("daftar-pesanan")) tampilkanRiwayat();
