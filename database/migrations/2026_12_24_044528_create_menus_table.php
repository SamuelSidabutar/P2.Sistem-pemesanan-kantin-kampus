<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('menus', function (Blueprint $table) {
            $table->id();
            $table->foreignId('kios_id')->constrained('kios')->cascadeOnDelete();
            $table->string('nama_menu', 120);
            $table->text('deskripsi')->nullable();
            $table->unsignedInteger('harga');
            $table->unsignedInteger('stok')->default(0);
            $table->boolean('tersedia')->default(true)->index();
            $table->timestamps();

            $table->unique(['kios_id', 'nama_menu']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menus');
    }
};
