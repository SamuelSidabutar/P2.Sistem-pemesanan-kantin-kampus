    CREATE DATABASE IF NOT EXISTS kantinku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE kantinku;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('pembeli', 'penjual', 'kasir', 'admin') NOT NULL DEFAULT 'pembeli',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE kios (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    nama_kios VARCHAR(120) NOT NULL,
    deskripsi TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_kios_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE menu (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    kios_id INT UNSIGNED NOT NULL,
    nama VARCHAR(120) NOT NULL,
    harga INT UNSIGNED NOT NULL,
    kategori VARCHAR(60) NOT NULL,
    foto VARCHAR(255) NULL,
    tersedia TINYINT(1) NOT NULL DEFAULT 1,
    CONSTRAINT fk_menu_kios FOREIGN KEY (kios_id) REFERENCES kios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE meja (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nomor_meja VARCHAR(30) NOT NULL UNIQUE,
    kode_qr VARCHAR(255) NULL
) ENGINE=InnoDB;

CREATE TABLE pesanan (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    kios_id INT UNSIGNED NOT NULL,
    meja_id INT UNSIGNED NOT NULL,
    total INT UNSIGNED NOT NULL DEFAULT 0,
    status ENUM('menunggu', 'diproses', 'siap', 'selesai', 'dibatalkan') NOT NULL DEFAULT 'menunggu',
    waktu DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pesanan_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT fk_pesanan_kios FOREIGN KEY (kios_id) REFERENCES kios(id) ON DELETE RESTRICT,
    CONSTRAINT fk_pesanan_meja FOREIGN KEY (meja_id) REFERENCES meja(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE detail_pesanan (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pesanan_id INT UNSIGNED NOT NULL,
    menu_id INT UNSIGNED NOT NULL,
    jumlah INT UNSIGNED NOT NULL,
    catatan VARCHAR(255) NULL,
    subtotal INT UNSIGNED NOT NULL,
    CONSTRAINT fk_detail_pesanan FOREIGN KEY (pesanan_id) REFERENCES pesanan(id) ON DELETE CASCADE,
    CONSTRAINT fk_detail_menu FOREIGN KEY (menu_id) REFERENCES menu(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE pembayaran (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pesanan_id INT UNSIGNED NOT NULL UNIQUE,
    metode VARCHAR(40) NOT NULL DEFAULT 'tunai',
    status ENUM('belum bayar', 'lunas') NOT NULL DEFAULT 'belum bayar',
    waktu_bayar DATETIME NULL,
    CONSTRAINT fk_pembayaran_pesanan FOREIGN KEY (pesanan_id) REFERENCES pesanan(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE ulasan (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    pesanan_id INT UNSIGNED NOT NULL UNIQUE,
    rating TINYINT UNSIGNED NOT NULL,
    komentar TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ulasan_pesanan FOREIGN KEY (pesanan_id) REFERENCES pesanan(id) ON DELETE CASCADE
) ENGINE=InnoDB;
'@ | Set-Content -Path .\database\migrations\001_init_kantinku.sql -Encoding UTF8