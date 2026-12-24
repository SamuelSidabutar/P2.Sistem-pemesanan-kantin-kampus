import React, { useEffect, useMemo, useState } from "react";
import "./styles/kantinku.css";
import { kantinkuApi } from "./api/kantinkuApi";
import { MENU_FALLBACK_PHOTO, resolveMenuPhoto } from "./utils/media";

const ROLES = ["pembeli", "penjual", "kasir", "admin"];
const STATUS_FLOW = ["menunggu", "diproses", "siap", "selesai", "dibatalkan"];
const formatRp = (n) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(Number(n || 0));

export function App() {
  const [role, setRole] = useState("pembeli");
  const [token, setToken] = useState(localStorage.getItem("kantinku_token") || "");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [authMsg, setAuthMsg] = useState("");
  const [mejas, setMejas] = useState([]);
  const [kiosList, setKiosList] = useState([]);
  const [menus, setMenus] = useState([]);
  const [pesanans, setPesanans] = useState([]);
  const [rekap, setRekap] = useState(null);
  const [selectedMejaId, setSelectedMejaId] = useState("");
  const [selectedKiosId, setSelectedKiosId] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState([]);
  const [ulasanDraft, setUlasanDraft] = useState({});
  const [menuForm, setMenuForm] = useState({ nama: "", harga: "", kategori: "makanan", foto: "", tersedia: true, kios_id: "" });

  const ctx = useMemo(() => ({ token, role }), [token, role]);

  async function loadCatalog() {
    const [m, k, mn] = await Promise.all([
      kantinkuApi.getMejas(ctx).catch(() => []),
      kantinkuApi.getKios(ctx).catch(() => []),
      kantinkuApi.getMenus(ctx).catch(() => []),
    ]);
    setMejas(Array.isArray(m) ? m : []);
    setKiosList(Array.isArray(k) ? k : []);
    setMenus(Array.isArray(mn) ? mn : []);
    if (!selectedMejaId && Array.isArray(m) && m[0]) setSelectedMejaId(String(m[0].id));
    if (!menuForm.kios_id && Array.isArray(k) && k[0]) setMenuForm((p) => ({ ...p, kios_id: String(k[0].id) }));
  }

  async function loadOrders() {
    const list = await kantinkuApi.getPesanans(ctx).catch(() => []);
    setPesanans(Array.isArray(list) ? list : []);
    if (role === "penjual" || role === "admin") {
      const r = await kantinkuApi.getRekap(ctx).catch(() => null);
      setRekap(r);
    }
  }

  useEffect(() => {
    loadCatalog();
    loadOrders();
    const timer = setInterval(loadOrders, 6000);
    return () => clearInterval(timer);
  }, [role, token]);

  const filteredMenus = useMemo(() => menus.filter((item) => {
    const matchKios = !selectedKiosId || String(item.kios_id) === String(selectedKiosId);
    const matchKat = kategoriFilter === "semua" || (item.kategori || "").toLowerCase() === kategoriFilter;
    const matchQ = !searchQuery.trim() || (item.nama || "").toLowerCase().includes(searchQuery.toLowerCase());
    return matchKios && matchKat && matchQ;
  }), [menus, selectedKiosId, kategoriFilter, searchQuery]);

  const cartTotal = useMemo(() => cart.reduce((sum, r) => sum + Number(r.menu.harga || 0) * r.jumlah, 0), [cart]);

  function addToCart(menu) {
    if (menu.tersedia === false || menu.tersedia === 0) return;
    setCart((prev) => {
      const idx = prev.findIndex((r) => r.menu.id === menu.id);
      if (idx >= 0) { const copy = [...prev]; copy[idx] = { ...copy[idx], jumlah: copy[idx].jumlah + 1 }; return copy; }
      return [...prev, { menu, jumlah: 1, catatan: "" }];
    });
  }

  async function handleCheckout() {
    if (!cart.length) return;
    await kantinkuApi.createPesanan({
      meja_id: Number(selectedMejaId || 1),
      kios_id: Number(selectedKiosId || cart[0].menu.kios_id || 1),
      items: cart.map((r) => ({ menu_id: r.menu.id, jumlah: r.jumlah, catatan: r.catatan || "" })),
    }, ctx);
    setCart([]);
    await loadOrders();
  }

  async function handleLogin(e) {
    e.preventDefault();
    try {
      const res = await kantinkuApi.login(authForm.email, authForm.password);
      if (res.token) { localStorage.setItem("kantinku_token", res.token); setToken(res.token); }
      if (res.user?.role && ROLES.includes(res.user.role)) setRole(res.user.role);
      setAuthMsg("Login berhasil.");
    } catch (err) { setAuthMsg(`Gagal login: ${err.message}`); }
  }

  async function handleCreateMenu(e) {
    e.preventDefault();
    await kantinkuApi.createMenu({ ...menuForm, harga: Number(menuForm.harga), kios_id: Number(menuForm.kios_id || 1) }, ctx);
    setMenuForm((p) => ({ ...p, nama: "", harga: "", foto: "" }));
    await loadCatalog();
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1 className="brand-title">KantinKu</h1>
          <p className="brand-sub">Pemesanan Kantin Kampus Berkonsep Restoran • Mobile-First</p>
        </div>
        <form onSubmit={handleLogin} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input className="input" style={{ width: 170 }} placeholder="Email akun" value={authForm.email} onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })} />
          <input className="input" style={{ width: 140 }} type="password" placeholder="Password" value={authForm.password} onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })} />
          <button className="btn btn-primary" type="submit">Masuk</button>
          {token && <button className="btn btn-secondary" type="button" onClick={() => { localStorage.removeItem("kantinku_token"); setToken(""); }}>Keluar</button>}
          {authMsg && <span className="brand-sub">{authMsg}</span>}
        </form>
      </header>
      <nav className="role-tabs">
        {ROLES.map((r) => <button key={r} className={`role-tab ${role === r ? "active" : ""}`} onClick={() => setRole(r)}>{r}</button>)}
      </nav>
      {role === "pembeli" && (
        <>
          <section className="panel">
            <h3>1. Pilih Meja, Kios & Cari Menu</h3>
            <div className="filters-row">
              <select className="select" value={selectedMejaId} onChange={(e) => setSelectedMejaId(e.target.value)}>
                <option value="">Pilih Nomor Meja</option>
                {mejas.map((m) => <option key={m.id} value={m.id}>Meja {m.nomor_meja ?? m.id}</option>)}
              </select>
              <select className="select" value={selectedKiosId} onChange={(e) => setSelectedKiosId(e.target.value)}>
                <option value="">Semua Kios</option>
                {kiosList.map((k) => <option key={k.id} value={k.id}>{k.nama_kios ?? `Kios ${k.id}`}</option>)}
              </select>
              <select className="select" value={kategoriFilter} onChange={(e) => setKategoriFilter(e.target.value)}>
                <option value="semua">Semua Kategori</option>
                <option value="makanan">Makanan</option>
                <option value="minuman">Minuman</option>
              </select>
              <input className="input" placeholder="Cari nasi goreng, es teh..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
            <div className="menu-grid">
              {filteredMenus.map((menu) => {
                const tersedia = menu.tersedia !== false && menu.tersedia !== 0;
                return (
                  <article key={menu.id} className="menu-card">
                    <img className="menu-photo" src={resolveMenuPhoto(menu.foto, kantinkuApi.baseUrl)} alt={menu.nama} onError={(e) => { e.currentTarget.src = MENU_FALLBACK_PHOTO; }} />
                    <div className="menu-body">
                      <div className="menu-meta">
                        <span className="badge">{menu.kategori || "menu"}</span>
                        <span className={`badge ${tersedia ? "" : "habis"}`}>{tersedia ? "Tersedia" : "Habis"}</span>
                      </div>
                      <strong>{menu.nama}</strong>
                      <div className="price">{formatRp(menu.harga)}</div>
                      <button className="btn btn-primary" disabled={!tersedia} onClick={() => addToCart(menu)}>+ Tambah ke Keranjang</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          <section className="panel">
            <h3>2. Status Pesanan Saya (Auto-Refresh)</h3>
            {pesanans.map((p) => {
              const status = (p.status_pesanan || p.status || "menunggu").toLowerCase();
              const draft = ulasanDraft[p.id] || { rating: 5, komentar: "" };
              return (
                <div key={p.id} className="order-card">
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                    <strong>Pesanan #{p.id} • Meja {p.meja_id}</strong>
                    <span className="badge">{status}</span>
                  </div>
                  <p className="brand-sub">Total: {formatRp(p.total_harga ?? p.total)}</p>
                  {status === "menunggu" && <button className="btn btn-danger" onClick={async () => { await kantinkuApi.cancelPesanan(p.id, ctx); loadOrders(); }}>Batalkan Pesanan</button>}
                  {status === "selesai" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                      <select className="select" style={{ width: 110 }} value={draft.rating} onChange={(e) => setUlasanDraft({ ...ulasanDraft, [p.id]: { ...draft, rating: Number(e.target.value) } })}>
                        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Bintang</option>)}
                      </select>
                      <input className="input" style={{ flex: 1, minWidth: 180 }} placeholder="Tulis ulasan pesanan..." value={draft.komentar} onChange={(e) => setUlasanDraft({ ...ulasanDraft, [p.id]: { ...draft, komentar: e.target.value } })} />
                      <button className="btn btn-secondary" onClick={async () => { await kantinkuApi.createUlasan({ pesanan_id: p.id, ...draft }, ctx); }}>Kirim Ulasan</button>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        </>
      )}
      {role === "penjual" && (
        <>
          <section className="panel">
            <h3>Dashboard Pesanan Masuk (Penjual)</h3>
            {pesanans.map((p) => (
              <div key={p.id} className="order-card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                  <strong>Pesanan #{p.id} • Meja {p.meja_id} • {formatRp(p.total_harga ?? p.total)}</strong>
                  <select className="select" style={{ width: 170 }} value={(p.status_pesanan || p.status || "menunggu").toLowerCase()} onChange={async (e) => { await kantinkuApi.updatePesananStatus(p.id, e.target.value, ctx); loadOrders(); }}>
                    {STATUS_FLOW.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>
            ))}
          </section>
          <section className="panel">
            <h3>Kelola Menu & Foto</h3>
            <form onSubmit={handleCreateMenu} className="filters-row">
              <input className="input" placeholder="Nama menu" value={menuForm.nama} onChange={(e) => setMenuForm({ ...menuForm, nama: e.target.value })} required />
              <input className="input" type="number" placeholder="Harga" value={menuForm.harga} onChange={(e) => setMenuForm({ ...menuForm, harga: e.target.value })} required />
              <select className="select" value={menuForm.kategori} onChange={(e) => setMenuForm({ ...menuForm, kategori: e.target.value })}>
                <option value="makanan">makanan</option>
                <option value="minuman">minuman</option>
              </select>
              <input className="input" placeholder="URL / path foto (mis. /storage/menus/nasi.jpg)" value={menuForm.foto} onChange={(e) => setMenuForm({ ...menuForm, foto: e.target.value })} />
              <button className="btn btn-primary" type="submit">Simpan Menu</button>
            </form>
            {rekap && <p className="brand-sub">Rekap Penjualan Selesai: {formatRp(rekap.total_penjualan ?? rekap.total ?? 0)}</p>}
          </section>
        </>
      )}
      {role === "kasir" && (
        <section className="panel">
          <h3>Konfirmasi Pembayaran Manual (Kasir)</h3>
          {pesanans.map((p) => (
            <div key={p.id} className="order-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div>
                <strong>Pesanan #{p.id} • {formatRp(p.total_harga ?? p.total)}</strong>
                <div className="brand-sub">Status pesanan: {p.status_pesanan || p.status || "menunggu"}</div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn btn-primary" onClick={async () => { await kantinkuApi.confirmPembayaran(p.id, "tunai", ctx); loadOrders(); }}>Konfirmasi Lunas</button>
                <button className="btn btn-danger" onClick={async () => { await kantinkuApi.updatePesananStatus(p.id, "dibatalkan", ctx); loadOrders(); }}>Batalkan (Belum Bayar)</button>
              </div>
            </div>
          ))}
        </section>
      )}
      {role === "admin" && (
        <section className="panel">
          <h3>Panel Admin (Kios, Meja & Laporan Rekap)</h3>
          <p className="brand-sub">Total Kios: {kiosList.length} • Total Meja: {mejas.length} • Total Pesanan: {pesanans.length}</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Meja</th><th>Kios</th><th>Status</th><th>Total</th></tr></thead>
              <tbody>
                {pesanans.map((p) => <tr key={p.id}><td>#{p.id}</td><td>{p.meja_id}</td><td>{p.kios_id}</td><td>{p.status_pesanan || p.status}</td><td>{formatRp(p.total_harga ?? p.total)}</td></tr>)}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {role === "pembeli" && cart.length > 0 && (
        <div className="cart-bar">
          <div className="cart-inner">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {cart.map((row) => (
                <span key={row.menu.id} className="badge" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                  {row.menu.nama} x{row.jumlah}
                  <input style={{ width: 120, padding: "2px 6px", borderRadius: 6, border: "1px solid #ecd7be" }} placeholder="catatan..." value={row.catatan} onChange={(e) => setCart((prev) => prev.map((x) => x.menu.id === row.menu.id ? { ...x, catatan: e.target.value } : x))} />
                </span>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <strong>Total: {formatRp(cartTotal)}</strong>
              <button className="btn btn-primary" onClick={handleCheckout}>Kirim Pesanan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
