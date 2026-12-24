<?php

namespace Tests\Unit;

use App\Models\Kios;
use App\Models\Menu;
use App\Models\User;
use App\Services\OrderService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use RuntimeException;
use Tests\TestCase;

class OrderServiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_create_order_calculates_total_server_side_and_decrements_stock(): void
    {
        $penjual = User::factory()->create(['role' => 'penjual']);
        $pembeli = User::factory()->create(['role' => 'pembeli']);
        $kios = Kios::create([
            'user_id'   => $penjual->id,
            'nama_kios' => 'Kios Uji',
            'status'    => 'buka',
        ]);
        $menu = Menu::create([
            'kios_id'   => $kios->id,
            'nama_menu' => 'Nasi Goreng',
            'harga'     => 15000,
            'stok'      => 10,
            'tersedia'  => true,
        ]);

        $service = new OrderService();
        $pesanan = $service->createOrder($pembeli->id, $kios->id, null, [
            ['menu_id' => $menu->id, 'jumlah' => 2],
        ]);

        $this->assertSame(30000, $pesanan->total_harga);
        $this->assertSame('menunggu_konfirmasi', $pesanan->status_pesanan);
        $this->assertSame(8, $menu->fresh()->stok);
    }

    public function test_create_order_rejects_when_stock_insufficient(): void
    {
        $penjual = User::factory()->create(['role' => 'penjual']);
        $pembeli = User::factory()->create(['role' => 'pembeli']);
        $kios = Kios::create([
            'user_id'   => $penjual->id,
            'nama_kios' => 'Kios Stok',
            'status'    => 'buka',
        ]);
        $menu = Menu::create([
            'kios_id'   => $kios->id,
            'nama_menu' => 'Es Teh',
            'harga'     => 5000,
            'stok'      => 1,
            'tersedia'  => true,
        ]);

        $this->expectException(RuntimeException::class);

        (new OrderService())->createOrder($pembeli->id, $kios->id, null, [
            ['menu_id' => $menu->id, 'jumlah' => 3],
        ]);
    }

    public function test_invalid_status_transition_throws_exception(): void
    {
        $penjual = User::factory()->create(['role' => 'penjual']);
        $pembeli = User::factory()->create(['role' => 'pembeli']);
        $kios = Kios::create([
            'user_id'   => $penjual->id,
            'nama_kios' => 'Kios Status',
            'status'    => 'buka',
        ]);
        $menu = Menu::create([
            'kios_id'   => $kios->id,
            'nama_menu' => 'Bakso',
            'harga'     => 12000,
            'stok'      => 5,
            'tersedia'  => true,
        ]);

        $service = new OrderService();
        $pesanan = $service->createOrder($pembeli->id, $kios->id, null, [
            ['menu_id' => $menu->id, 'jumlah' => 1],
        ]);

        $this->expectException(RuntimeException::class);
        $service->transitionStatus($pesanan, 'selesai');
    }
}
