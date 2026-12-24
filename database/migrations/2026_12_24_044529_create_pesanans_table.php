<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pesanans', function (Blueprint $table) {
            $table->id();
            $table->string('kode_pesanan', 40)->unique();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('meja_id')->nullable()->constrained('mejas')->nullOnDelete();
            $table->foreignId('kios_id')->constrained('kios')->restrictOnDelete();
            $table->string('status_pesanan', 30)->default('menunggu_konfirmasi')->index();
            $table->unsignedInteger('total_harga')->default(0);
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pesanans');
    }
};
