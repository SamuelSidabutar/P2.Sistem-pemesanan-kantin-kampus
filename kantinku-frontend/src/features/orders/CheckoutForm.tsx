import { useState, type FormEvent } from 'react';
import { createPesanan } from '../../api/pesanans';
import { canCreatePesanan } from '../../auth/guards';
import type { Role } from '../../types/models';

export interface CartEntry {
  menu_id: number;
  nama_menu: string;
  harga: number;
  kios_id: number;
  qty: number;
}

interface Props {
  role: Role;
  token?: string;
  cart: CartEntry[];
  onChangeQty: (menuId: number, delta: number) => void;
  onClearCart: () => void;
  onResponse: (jsonText: string) => void;
}

export function CheckoutForm({ role, token, cart, onChangeQty, onClearCart, onResponse }: Props) {
  const [mejaId, setMejaId] = useState('4');
  const [catatan, setCatatan] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const total = cart.reduce((sum, item) => sum + item.harga * item.qty, 0);
  const kiosId = cart[0]?.kios_id ?? 1;

  if (!canCreatePesanan(role)) {
    return (
      <section className="card">
        <h3>Checkout</h3>
        <p className="muted">Role <strong>{role}</strong> tidak memiliki akses <code>POST /api/pesanans</code> (hanya pembeli/admin).</p>
      </section>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      setFeedback({ ok: false, text: 'Pilih minimal 1 menu dari katalog dulu.' });
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const res = await createPesanan(
        {
          kios_id: kiosId,
          meja_id: mejaId ? Number(mejaId) : null,
          catatan: catatan.trim() || undefined,
          items: cart.map(({ menu_id, qty }) => ({ menu_id, qty })),
        },
        token
      );
      setFeedback({ ok: true, text: 'Pesanan berhasil dikirim ke Laravel API.' });
      onResponse(JSON.stringify(res, null, 2));
      onClearCart();
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Gagal membuat pesanan' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h3>Keranjang & Checkout</h3>
      {cart.length === 0 ? (
        <p className="muted">Belum ada item dipilih. Klik <strong>+ Tambah</strong> di katalog.</p>
      ) : (
        <div style={{ display: 'grid', gap: 8 }}>
          {cart.map((item) => (
            <div className="cart-row" key={item.menu_id}>
              <div>
                <div><strong>{item.nama_menu}</strong></div>
                <div className="muted">Rp {(item.harga * item.qty).toLocaleString('id-ID')}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button type="button" className="btn btn-ghost" onClick={() => onChangeQty(item.menu_id, -1)}>-</button>
                <span>{item.qty}</span>
                <button type="button" className="btn btn-ghost" onClick={() => onChangeQty(item.menu_id, 1)}>+</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="muted">No. Meja (opsional)</span>
            <input type="number" value={mejaId} onChange={(e) => setMejaId(e.target.value)} placeholder="Contoh: 4" />
          </label>
          <label style={{ display: 'grid', gap: 4 }}>
            <span className="muted">Kios Aktif</span>
            <input type="number" value={kiosId} readOnly />
          </label>
        </div>
        <label style={{ display: 'grid', gap: 4 }}>
          <span className="muted">Catatan Pesanan</span>
          <input value={catatan} onChange={(e) => setCatatan(e.target.value)} placeholder="Pedas sedang, tanpa sayur..." />
        </label>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted">Estimasi Total</span>
          <strong className="price">Rp {total.toLocaleString('id-ID')}</strong>
        </div>
        <button className="btn" type="submit" disabled={loading || cart.length === 0}>
          {loading ? 'Mengirim...' : 'Checkout Pesanan'}
        </button>
      </form>
      {feedback && <div className={`toast ${feedback.ok ? '' : 'err'}`}>{feedback.text}</div>}
    </section>
  );
}
