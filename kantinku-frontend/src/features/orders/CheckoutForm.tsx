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
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Ringkasan Pesanan</h2>
        </div>
        <p className="panel__meta">
          Checkout hanya tersedia untuk peran <strong>pembeli</strong> atau <strong>admin</strong>.
        </p>
      </section>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      setFeedback({ ok: false, text: 'Pilih minimal satu menu terlebih dahulu.' });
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
      setFeedback({ ok: true, text: 'Pesanan berhasil dikirim.' });
      onResponse(JSON.stringify(res, null, 2));
      onClearCart();
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Gagal membuat pesanan';
      const friendly = raw.includes('Failed to fetch')
        ? 'Tidak dapat terhubung ke server API. Pastikan Laravel aktif dan CORS mengizinkan origin ini.'
        : raw;
      setFeedback({ ok: false, text: friendly });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel__head">
        <h2 className="panel__title">Ringkasan Pesanan</h2>
        <span className="panel__meta">{cart.length} jenis</span>
      </div>

      {cart.length === 0 ? (
        <p className="panel__meta" style={{ marginBottom: 14 }}>
          Keranjang masih kosong. Klik <strong>Tambah</strong> pada daftar menu.
        </p>
      ) : (
        <div className="cart-items">
          {cart.map((item) => (
            <div className="cart-item" key={item.menu_id}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.nama_menu}</div>
                <div className="panel__meta">Rp {(item.harga * item.qty).toLocaleString('id-ID')}</div>
              </div>
              <div className="qty-group">
                <button type="button" className="btn btn--soft" onClick={() => onChangeQty(item.menu_id, -1)}>-</button>
                <span style={{ minWidth: 20, textAlign: 'center', fontWeight: 600 }}>{item.qty}</span>
                <button type="button" className="btn btn--soft" onClick={() => onChangeQty(item.menu_id, 1)}>+</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="stack" style={{ gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div className="field">
            <label htmlFor="meja">No. Meja</label>
            <input id="meja" className="input" type="number" value={mejaId} onChange={(e) => setMejaId(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="kios">Kios</label>
            <input id="kios" className="input" type="number" value={kiosId} readOnly />
          </div>
        </div>

        <div className="field">
          <label htmlFor="catatan">Catatan</label>
          <input
            id="catatan"
            className="input"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Contoh: pedas sedang"
          />
        </div>

        <div className="summary-row">
          <span className="panel__meta">Total Perkiraan</span>
          <strong className="price" style={{ fontSize: '1.05rem' }}>Rp {total.toLocaleString('id-ID')}</strong>
        </div>

        <button className="btn btn--primary" type="submit" disabled={loading || cart.length === 0}>
          {loading ? 'Mengirim...' : 'Buat Pesanan'}
        </button>
      </form>

      {feedback && (
        <div className={`notice ${feedback.ok ? 'notice--ok' : 'notice--err'}`}>{feedback.text}</div>
      )}
    </section>
  );
}
