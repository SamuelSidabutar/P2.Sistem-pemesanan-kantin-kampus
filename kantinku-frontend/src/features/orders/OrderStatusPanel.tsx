import { useState } from 'react';
import { updateStatusPesanan } from '../../api/pesanans';
import { canUpdateStatusPesanan } from '../../auth/guards';
import type { PesananStatus, Role } from '../../types/models';

const STATUSES: PesananStatus[] = [
  'menunggu_pembayaran',
  'diproses',
  'siap_diambil',
  'selesai',
  'dibatalkan',
];

export function OrderStatusPanel({
  role,
  token,
  onResponse,
}: {
  role: Role;
  token?: string;
  onResponse: (jsonText: string) => void;
}) {
  const [pesananId, setPesananId] = useState(1);
  const [status, setStatus] = useState<PesananStatus>('diproses');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!canUpdateStatusPesanan(role)) {
    return (
      <section className="card">
        <h3>Kontrol Status Pesanan</h3>
        <p className="muted">Switch role ke <strong>penjual</strong>, <strong>kasir</strong>, atau <strong>admin</strong> untuk menguji <code>PATCH /api/pesanans/&#123;id&#125;/status</code>.</p>
      </section>
    );
  }

  async function handleUpdate() {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await updateStatusPesanan(pesananId, { status }, token);
      setFeedback({ ok: true, text: `Pesanan #${pesananId} -> ${status}` });
      onResponse(JSON.stringify(res, null, 2));
    } catch (err) {
      setFeedback({ ok: false, text: err instanceof Error ? err.message : 'Gagal update status' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h3>Kontrol Status Pesanan</h3>
      <label style={{ display: 'grid', gap: 4 }}>
        <span className="muted">ID Pesanan</span>
        <input type="number" min={1} value={pesananId} onChange={(e) => setPesananId(Number(e.target.value))} />
      </label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            className={`btn ${status === st ? '' : 'btn-ghost'}`}
            style={{ padding: '6px 10px', fontSize: '0.8rem' }}
            onClick={() => setStatus(st)}
          >
            {st}
          </button>
        ))}
      </div>
      <button className="btn" type="button" onClick={handleUpdate} disabled={loading}>
        {loading ? 'Menyimpan...' : 'Update Status'}
      </button>
      {feedback && <div className={`toast ${feedback.ok ? '' : 'err'}`}>{feedback.text}</div>}
    </section>
  );
}
