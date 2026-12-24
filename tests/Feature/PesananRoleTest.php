<?php

namespace Tests\Feature;

use App\Models\Kios;
use App\Models\Menu;
use App\Models\Pesanan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PesananRoleTest extends TestCase
{
    use RefreshDatabase;

    private function buatKiosDanMenu(int $stok = 6, int $harga = 18000): array
    {
        $penjual = User::factory()->create(['role' => 'penjual']);
        $kios = Kios::create([
            'user_id'   => $penjual->id,
            'nama_kios' => 'Kios KantinKu ' . uniqid(),
            'status'    => 'buka',
        ]);
        $menu = Menu::create([
            'kios_id'   => $kios->id,
            'nama_menu' => 'Ayam Geprek',
            'harga'     => $harga,
            'stok'      => $stok,
            'tersedia'  => $stok > 0,
        ]);

        return [$penjual, $kios, $menu];
    }

    public function test_pembeli_can_create_order_and_stock_decrements(): void
    {
        [, $kios, $menu] = $this->buatKiosDanMenu(stok: 6, harga: 18000);
        $pembeli = User::factory()->create(['role' => 'pembeli']);

        $response = $this->actingAs($pembeli)->postJson('/api/pesanans', [
            'kios_id' => $kios->id,
            'items'   => [
                ['menu_id' => $menu->id, 'jumlah' => 2],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.total_harga', 36000)
            ->assertJsonPath('data.status_pesanan', 'menunggu_konfirmasi');

        $this->assertSame(4, $menu->fresh()->stok);
    }

    public function test_pembeli_is_forbidden_from_updating_order_status(): void
    {
        [$penjual, $kios] = $this->buatKiosDanMenu();
        $pembeli = User::factory()->create(['role' => 'pembeli']);

        $pesanan = Pesanan::create([
            'kode_pesanan'   => 'ORD-TEST-001',
            'user_id'        => $pembeli->id,
            'kios_id'        => $kios->id,
            'status_pesanan' => 'menunggu_konfirmasi',
            'total_harga'    => 18000,
        ]);

        $this->actingAs($pembeli)
            ->patchJson("/api/pesanans/{$pesanan->id}/status", [
                'status_pesanan' => 'diproses',
            ])
            ->assertForbidden();
    }

    public function test_penjual_can_transition_order_status(): void
    {
        [, $kios] = $this->buatKiosDanMenu();
        $pembeli = User::factory()->create(['role' => 'pembeli']);
        $penjual = User::factory()->create(['role' => 'penjual']);

        $pesanan = Pesanan::create([
            'kode_pesanan'   => 'ORD-TEST-002',
            'user_id'        => $pembeli->id,
            'kios_id'        => $kios->id,
            'status_pesanan' => 'menunggu_konfirmasi',
            'total_harga'    => 20000,
        ]);

        $this->actingAs($penjual)
            ->patchJson("/api/pesanans/{$pesanan->id}/status", [
                'status_pesanan' => 'diproses',
            ])
            ->assertOk()
            ->assertJsonPath('data.status_pesanan', 'diproses');
    }

    public function test_kasir_can_transition_order_status_but_cannot_create_order(): void
    {
        [, $kios, $menu] = $this->buatKiosDanMenu(stok: 5, harga: 15000);
        $pembeli = User::factory()->create(['role' => 'pembeli']);
        $kasir = User::factory()->create(['role' => 'kasir']);

        $pesanan = Pesanan::create([
            'kode_pesanan'   => 'ORD-TEST-003',
            'user_id'        => $pembeli->id,
            'kios_id'        => $kios->id,
            'status_pesanan' => 'menunggu_konfirmasi',
            'total_harga'    => 15000,
        ]);

        $this->actingAs($kasir)
            ->patchJson("/api/pesanans/{$pesanan->id}/status", [
                'status_pesanan' => 'diproses',
            ])
            ->assertOk()
            ->assertJsonPath('data.status_pesanan', 'diproses');

        $this->actingAs($kasir)
            ->postJson('/api/pesanans', [
                'kios_id' => $kios->id,
                'items'   => [
                    ['menu_id' => $menu->id, 'jumlah' => 1],
                ],
            ])
            ->assertForbidden();
    }

    public function test_admin_can_create_order_and_transition_order_status(): void
    {
        [, $kios, $menu] = $this->buatKiosDanMenu(stok: 10, harga: 12000);
        $admin = User::factory()->create(['role' => 'admin']);

        $createResponse = $this->actingAs($admin)->postJson('/api/pesanans', [
            'kios_id' => $kios->id,
            'items'   => [
                ['menu_id' => $menu->id, 'jumlah' => 2],
            ],
        ]);

        $createResponse->assertCreated()
            ->assertJsonPath('data.total_harga', 24000);

        $pesananId = $createResponse->json('data.id');

        $this->actingAs($admin)
            ->patchJson("/api/pesanans/{$pesananId}/status", [
                'status_pesanan' => 'diproses',
            ])
            ->assertOk()
            ->assertJsonPath('data.status_pesanan', 'diproses');
    }

    public function test_create_order_rejects_when_stock_insufficient_or_empty(): void
    {
        [, $kios, $menu] = $this->buatKiosDanMenu(stok: 0, harga: 18000);
        $pembeli = User::factory()->create(['role' => 'pembeli']);

        $this->actingAs($pembeli)
            ->postJson('/api/pesanans', [
                'kios_id' => $kios->id,
                'items'   => [
                    ['menu_id' => $menu->id, 'jumlah' => 1],
                ],
            ])
            ->assertStatus(422);

        $this->assertSame(0, $menu->fresh()->stok);
        $this->assertDatabaseCount('pesanans', 0);
    }
}