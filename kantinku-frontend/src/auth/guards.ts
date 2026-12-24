import type { Role } from '../types/models';

export const canCreatePesanan = (role: Role): boolean =>
  role === 'pembeli' || role === 'admin';

export const canUpdateStatusPesanan = (role: Role): boolean =>
  role === 'penjual' || role === 'kasir' || role === 'admin';
