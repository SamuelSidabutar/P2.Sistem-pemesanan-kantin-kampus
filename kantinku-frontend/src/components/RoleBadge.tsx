import type { Role } from '../types/models';

export function RoleBadge({ role }: { role: Role }) {
  return (
    <span style={{ padding: '4px 10px', border: '1px solid #888', borderRadius: 6 }}>
      Role aktif: <strong>{role}</strong>
    </span>
  );
}
