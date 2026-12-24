<?php

namespace App\Http\Controllers;

use App\Models\Pesanan;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;
use RuntimeException;

class PesananController extends Controller
{
    public function __construct(private readonly OrderService $orderService) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'kios_id'         => ['required', 'integer', 'exists:kios,id'],
            'meja_id'         => ['nullable', 'integer', 'exists:mejas,id'],
            'catatan'         => ['nullable', 'string', 'max:500'],
            'items'           => ['required', 'array', 'min:1'],
            'items.*.menu_id' => ['required', 'integer', 'exists:menus,id'],
            'items.*.jumlah'  => ['required', 'integer', 'min:1'],
        ]);

        try {
            $pesanan = $this->orderService->createOrder(
                userId: $request->user()->id,
                kiosId: (int) $validated['kios_id'],
                mejaId: isset($validated['meja_id']) ? (int) $validated['meja_id'] : null,
                items: $validated['items'],
                catatan: $validated['catatan'] ?? null,
            );

            return response()->json([
                'message' => 'Pesanan berhasil dibuat.',
                'data'    => $pesanan,
            ], 201);
        } catch (InvalidArgumentException | RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function updateStatus(Request $request, Pesanan $pesanan): JsonResponse
    {
        $validated = $request->validate([
            'status_pesanan' => ['required', 'string'],
        ]);

        try {
            $updated = $this->orderService->transitionStatus($pesanan, $validated['status_pesanan']);

            return response()->json([
                'message' => 'Status pesanan diperbarui.',
                'data'    => $updated,
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}