<?php

use App\Http\Controllers\PesananController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth')->group(function () {
    Route::post('/pesanans', [PesananController::class, 'store'])
        ->middleware('role:pembeli,admin');

    Route::patch('/pesanans/{pesanan}/status', [PesananController::class, 'updateStatus'])
        ->middleware('role:penjual,kasir,admin');
});