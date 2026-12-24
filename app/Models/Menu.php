<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Menu extends Model
{
    protected $fillable = [
        'kios_id',
        'nama_menu',
        'deskripsi',
        'harga',
        'stok',
        'tersedia',
    ];

    protected $casts = [
        'harga'    => 'integer',
        'stok'     => 'integer',
        'tersedia' => 'boolean',
    ];

    public function kios(): BelongsTo
    {
        return $this->belongsTo(Kios::class);
    }

    public function detailPesanan(): HasMany
    {
        return $this->hasMany(DetailPesanan::class);
    }
}