export type Role = 'pembeli' | 'penjual' | 'kasir' | 'admin';

export type PesananStatus =
  | 'pending'
  | 'menunggu_pembayaran'
  | 'diproses'
  | 'siap_diambil'
  | 'selesai'
  | 'dibatalkan';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Meja {
  id: number;
  nomor_meja: string;
  kapasitas?: number;
  status?: string;
}

export interface Kios {
  id: number;
  nama_kios: string;
  deskripsi?: string;
  status_buka?: boolean;
}

export interface MenuItem {
  id: number;
  kios_id: number;
  nama_menu: string;
  harga: number;
  stok?: number;
  tersedia?: boolean;
}

export interface DetailPesanan {
  id?: number;
  menu_id: number;
  qty: number;
  harga_satuan?: number;
}

export interface Pembayaran {
  id: number;
  pesanan_id: number;
  metode: string;
  status: string;
  jumlah: number;
}

export interface Ulasan {
  id: number;
  pesanan_id: number;
  rating: number;
  komentar?: string;
}

export interface Pesanan {
  id: number;
  user_id?: number;
  kios_id: number;
  meja_id?: number | null;
  catatan?: string;
  status: PesananStatus | string;
  total_harga?: number;
  details?: DetailPesanan[];
  pembayaran?: Pembayaran;
  ulasan?: Ulasan;
}
