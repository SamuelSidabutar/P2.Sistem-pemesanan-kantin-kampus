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
      <section className="panel">
        <div className="panel__head">
          <h2 className="panel__title">Pembaruan Status</h2>
        </div>
        <p className="panel__meta">
          Ubah peran ke <strong>penjual</strong>, <strong>kasir</strong>, atau <strong>admin</strong> untuk memperbarui status pesanan.
        </p>
      </section>
    );
  }

  async function handleUpdate() {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await updateStatusPesanan(pesananId, { status }, token);
      setFeedback({ ok: true, text: `Pesanan #${pesananId} diperbarui menjadi ${status}.` });
      onResponse(JSON.stringify(res, null, 2));
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Gagal memperbarui status';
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
        <h2 className="panel__title">Pembaruan Status</h2>
        <span className="panel__meta">Alur operasional</span>
      </div>

      <div className="field" style={{ maxWidth: 180, marginBottom: 12 }}>
        <label htmlFor="pesanan-id">ID Pesanan</label>
        <input
          id="pesanan-id"
          className="input"
          type="number"
          min={1}
          value={pesananId}
          onChange={(e) => setPesananId(Number(e.target.value))}
        />
      </div>

      <div className="status-pills" role="group" aria-label="Pilih status pesanan">
        {STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            className="status-pill"
            aria-pressed={status === st}
            onClick={() => setStatus(st)}
          >
            {st}
          </button>
        ))}
      </div>

      <button className="btn btn--soft" type="button" onClick={handleUpdate} disabled={loading}>
        {loading ? 'Menyimpan...' : 'Simpan Status'}
      </button>

      {feedback && (
        <div className={`notice ${feedback.ok ? 'notice--ok' : 'notice--err'}`}>{feedback.text}</div>
      )}
    </section>
  );
}
