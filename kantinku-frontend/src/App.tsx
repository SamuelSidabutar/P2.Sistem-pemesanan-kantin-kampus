import { useMemo, useState } from 'react';
import './styles.css';
import { CheckoutForm, type CartEntry } from './features/orders/CheckoutForm';
import { OrderStatusPanel } from './features/orders/OrderStatusPanel';
import type { Role } from './types/models';

const DEMO_MENUS = [
  { id: 1, kios_id: 1, kios: 'Kios Bu Sari', nama_menu: 'Nasi Ayam Geprek', harga: 16000, tag: 'Best Seller' },
  { id: 2, kios_id: 1, kios: 'Kios Bu Sari', nama_menu: 'Es Teh Manis Jumbo', harga: 5000, tag: 'Segar' },
  { id: 3, kios_id: 2, kios: 'Warung Kampus', nama_menu: 'Mie Goreng Spesial', harga: 14000, tag: 'Favorit' },
  { id: 4, kios_id: 2, kios: 'Warung Kampus', nama_menu: 'Kopi Susu Gula Aren', harga: 12000, tag: 'Signature' },
];

export function App() {
  const [role, setRole] = useState<Role>('pembeli');
  const [token, setToken] = useState('');
  const [kiosFilter, setKiosFilter] = useState<number>(0);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [lastResponse, setLastResponse] = useState('');

  const visibleMenus = useMemo(
    () => (kiosFilter === 0 ? DEMO_MENUS : DEMO_MENUS.filter((m) => m.kios_id === kiosFilter)),
    [kiosFilter]
  );

  function addToCart(menu: (typeof DEMO_MENUS)[number]) {
    setCart((prev) => {
      const existing = prev.find((i) => i.menu_id === menu.id);
      if (existing) {
        return prev.map((i) => (i.menu_id === menu.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { menu_id: menu.id, nama_menu: menu.nama_menu, harga: menu.harga, kios_id: menu.kios_id, qty: 1 }];
    });
  }

  function changeQty(menuId: number, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.menu_id === menuId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <h1>KantinKu</h1>
          <p>Frontend terpisah • terhubung ke API Laravel (`backend/kantinku`)</p>
        </div>
        <div className="controls">
          <span className="role-pill">Role: {role}</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="pembeli">pembeli</option>
            <option value="penjual">penjual</option>
            <option value="kasir">kasir</option>
            <option value="admin">admin</option>
          </select>
          <input
            type="password"
            placeholder="Bearer token (opsional)"
            value={token}
            onChange={(e) => setToken(e.target.value)}
          />
        </div>
      </header>

      <div className="grid-main">
        <div style={{ display: 'grid', gap: 20 }}>
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Katalog Kantin</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { id: 0, label: 'Semua' },
                  { id: 1, label: 'Kios Bu Sari' },
                  { id: 2, label: 'Warung Kampus' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`btn ${kiosFilter === tab.id ? '' : 'btn-ghost'}`}
                    style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                    onClick={() => setKiosFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="menu-grid">
              {visibleMenus.map((menu) => (
                <article className="menu-item" key={menu.id}>
                  <span className="role-pill" style={{ width: 'fit-content' }}>{menu.tag}</span>
                  <strong>{menu.nama_menu}</strong>
                  <span className="muted">{menu.kios}</span>
                  <span className="price">Rp {menu.harga.toLocaleString('id-ID')}</span>
                  <button type="button" className="btn" onClick={() => addToCart(menu)}>
                    + Tambah
                  </button>
                </article>
              ))}
            </div>
          </section>

          <OrderStatusPanel role={role} token={token || undefined} onResponse={setLastResponse} />
        </div>

        <div style={{ display: 'grid', gap: 20, alignContent: 'start' }}>
          <CheckoutForm
            role={role}
            token={token || undefined}
            cart={cart}
            onChangeQty={changeQty}
            onClearCart={() => setCart([])}
            onResponse={setLastResponse}
          />

          {lastResponse && (
            <section className="card">
              <h3 style={{ margin: 0 }}>Respons API Terakhir</h3>
              <pre className="response-box">{lastResponse}</pre>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
