<?php

namespace App\Services;

use App\Models\DetailPesanan;
use App\Models\Menu;
use App\Models\Pesanan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use RuntimeException;

class OrderService
{
    /**
     * Peta transisi status pesanan yang sah (state machine).
     *
     * @var array<string, array<int, string>>
     */
    private const ALLOWED_TRANSITIONS = [
        'menunggu_konfirmasi' => ['diproses', 'dibatalkan'],
        'diproses'            => ['siap', 'dibatalkan'],
        'siap'                => ['selesai'],
        'selesai'             => [],
        'dibatalkan'          => [],
    ];

    /**
     * Buat pesanan dengan kalkulasi harga server-side dan penguncian stok.
     *
     * @param  array<int, array{menu_id: int, jumlah: int}>  $items
     */
    public function createOrder(
        int $userId,
        int $kiosId,
        ?int $mejaId,
        array $items,
        ?string $catatan = null
    ): Pesanan {
        if ($items === []) {
            throw new InvalidArgumentException('Pesanan harus memiliki minimal 1 item menu.');
        }

        return DB::transaction(function () use ($userId, $kiosId, $mejaId, $items, $catatan): Pesanan {
            $totalHarga = 0;
            $rows = [];

            foreach ($items as $item) {
                $jumlah = (int) ($item['jumlah'] ?? 0);
                if ($jumlah <= 0) {
                    throw new InvalidArgumentException('Jumlah item pesanan harus lebih dari 0.');
                }

                /** @var Menu|null $menu */
                $menu = Menu::query()
                    ->where('id', $item['menu_id'])
                    ->where('kios_id', $kiosId)
                    ->lockForUpdate()
                    ->first();

                if (! $menu || ! $menu->tersedia) {
                    throw new RuntimeException('Menu tidak ditemukan atau sedang tidak tersedia.');
                }

                if ($menu->stok < $jumlah) {
                    throw new RuntimeException("Stok menu {$menu->nama_menu} tidak mencukupi.");
                }

                $hargaSatuan = (int) $menu->harga;
                $subtotal = $hargaSatuan * $jumlah;
                $totalHarga += $subtotal;

                $menu->decrement('stok', $jumlah);

                $rows[] = [
                    'menu_id'      => $menu->id,
                    'jumlah'       => $jumlah,
                    'harga_satuan' => $hargaSatuan,
                    'subtotal'     => $subtotal,
                ];
            }

            $pesanan = Pesanan::query()->create([
                'kode_pesanan'   => 'ORD-' . now()->format('YmdHis') . '-' . Str::upper(Str::random(4)),
                'user_id'        => $userId,
                'meja_id'        => $mejaId,
                'kios_id'        => $kiosId,
                'status_pesanan' => 'menunggu_konfirmasi',
                'total_harga'    => $totalHarga,
                'catatan'        => $catatan,
            ]);

            foreach ($rows as $row) {
                DetailPesanan::query()->create([
                    'pesanan_id'   => $pesanan->id,
                    'menu_id'      => $row['menu_id'],
                    'jumlah'       => $row['jumlah'],
                    'harga_satuan' => $row['harga_satuan'],
                    'subtotal'     => $row['subtotal'],
                ]);
            }

            return $pesanan->load('detailPesanan');
        });
    }

    /**
     * Ubah status pesanan sesuai aturan state machine.
     */
    public function transitionStatus(Pesanan $pesanan, string $nextStatus): Pesanan
    {
        $current = $pesanan->status_pesanan;
        $allowed = self::ALLOWED_TRANSITIONS[$current] ?? [];

        if (! in_array($nextStatus, $allowed, true)) {
            throw new RuntimeException("Transisi status dari '{$current}' ke '{$nextStatus}' tidak diizinkan.");
        }

        return DB::transaction(function () use ($pesanan, $nextStatus, $current): Pesanan {
            if ($nextStatus === 'dibatalkan' && $current !== 'dibatalkan') {
                $pesanan->loadMissing('detailPesanan');
                foreach ($pesanan->detailPesanan as $detail) {
                    Menu::query()
                        ->where('id', $detail->menu_id)
                        ->lockForUpdate()
                        ->increment('stok', $detail->jumlah);
                }
            }

            $pesanan->update(['status_pesanan' => $nextStatus]);

            return $pesanan->fresh(['detailPesanan']);
        });
    }
}
