'use client';

import { useState, useEffect, useTransition } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatDate, cn } from '@/lib/utils';
import { Search, Users, ShieldCheck, Store, ChevronLeft, ChevronRight, UserCog } from 'lucide-react';

const ROLE_COLORS: Record<string, string> = {
  CUSTOMER: 'bg-stone-100 text-stone-700',
  VENDOR:   'bg-blue-100 text-blue-800',
  ADMIN:    'bg-purple-100 text-purple-800',
};

export default function AdminUsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const role = searchParams.get('role') || 'ALL';
  const page = parseInt(searchParams.get('page') || '1');

  const loadUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (role !== 'ALL') params.set('role', role);
      if (search) params.set('q', search);
      params.set('page', String(page));
      const res = await fetch(`/api/users?${params.toString()}`);
      const json = await res.json();
      if (json.success) { setUsers(json.data); setTotal(json.total); }
    } catch { toast.error('Failed to load users'); }
    setLoading(false);
  };

  useEffect(() => { loadUsers(); }, [role, page]);

  const setRoleFilter = (r: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (r === 'ALL') params.delete('role'); else params.set('role', r);
    params.delete('page');
    startTransition(() => router.push(`/admin/users?${params.toString()}`));
  };

  const handleAction = async (userId: string, action: string, newRole?: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/users`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action, role: newRole }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('User updated');
      setSelectedUser(null);
      loadUsers();
    } catch (err: any) { toast.error('Action failed', err.message); }
    finally { setActionLoading(false); }
  };

  const totalPages = Math.ceil(total / 25);

  return (
    <DashboardLayout title="User Management" subtitle={`${total} total users`}>
      {/* Role filter */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {['ALL', 'CUSTOMER', 'VENDOR', 'ADMIN'].map(r => (
          <button key={r} onClick={() => setRoleFilter(r)}
            className={cn('px-4 py-2 rounded-xl text-xs font-semibold border transition-colors',
              role === r ? 'bg-primary text-white border-primary' : 'bg-white border-border text-stone-600 hover:border-stone-300')}
          >
            {r === 'ALL' ? '👥 All' : r === 'CUSTOMER' ? '🙋 Customers' : r === 'VENDOR' ? '🏪 Vendors' : '🛡️ Admins'}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') loadUsers(); }} placeholder="Search by name or email…" className="input pl-10" />
        </div>
        <button onClick={loadUsers} className="btn btn-secondary btn-md">Search</button>
      </div>

      {/* Users table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-border">
              <tr>
                {['User', 'Role', 'Status', 'Orders', 'Restaurants', 'Joined', 'Last Login', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {Array.from({ length: 8 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-stone-100 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : users.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-muted">No users found</td></tr>
              ) : (
                users.map((user: any) => (
                  <tr key={user.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary-100 text-primary rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {user.name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-stone-900 truncate">{user.name || 'No name'}</p>
                          <p className="text-xs text-muted truncate">{user.email}</p>
                          {user.phone && <p className="text-xs text-stone-400">{user.phone}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', ROLE_COLORS[user.role])}>{user.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', user.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{user._count?.orders || 0}</td>
                    <td className="px-4 py-3 text-stone-600">{user._count?.restaurants || 0}</td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">{user.lastLoginAt ? formatDate(user.lastLoginAt) : '—'}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => setSelectedUser(user)} className="p-1.5 text-primary hover:bg-primary-50 rounded-lg transition-colors">
                        <UserCog className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <p className="text-xs text-muted">{total} users total</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => { const p = new URLSearchParams(searchParams.toString()); p.set('page', String(page - 1)); router.push(`/admin/users?${p.toString()}`); }} className="btn btn-secondary btn-sm disabled:opacity-40"><ChevronLeft className="w-4 h-4" /></button>
              <button disabled={page === totalPages} onClick={() => { const p = new URLSearchParams(searchParams.toString()); p.set('page', String(page + 1)); router.push(`/admin/users?${p.toString()}`); }} className="btn btn-secondary btn-sm disabled:opacity-40"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* User action modal */}
      {selectedUser && (
        <Modal isOpen onClose={() => setSelectedUser(null)} title={`Manage User: ${selectedUser.name}`} size="sm">
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-stone-50 rounded-xl p-3"><p className="text-xs text-muted">Role</p><p className="text-sm font-semibold">{selectedUser.role}</p></div>
              <div className="bg-stone-50 rounded-xl p-3"><p className="text-xs text-muted">Status</p><p className="text-sm font-semibold">{selectedUser.isActive ? 'Active' : 'Inactive'}</p></div>
              <div className="bg-stone-50 rounded-xl p-3"><p className="text-xs text-muted">Orders</p><p className="text-sm font-semibold">{selectedUser._count?.orders || 0}</p></div>
              <div className="bg-stone-50 rounded-xl p-3"><p className="text-xs text-muted">Joined</p><p className="text-sm font-semibold">{formatDate(selectedUser.createdAt)}</p></div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted uppercase tracking-wide">Actions</p>
              <div className="grid grid-cols-2 gap-2">
                {selectedUser.isActive
                  ? <button onClick={() => handleAction(selectedUser.id, 'deactivate')} disabled={actionLoading} className="btn btn-sm bg-red-50 text-red-700 border border-red-200 hover:bg-red-100">Deactivate</button>
                  : <button onClick={() => handleAction(selectedUser.id, 'activate')} disabled={actionLoading} className="btn btn-sm bg-green-50 text-green-700 border border-green-200 hover:bg-green-100">Activate</button>
                }
                {selectedUser.role !== 'VENDOR' && (
                  <button onClick={() => handleAction(selectedUser.id, 'change_role', 'VENDOR')} disabled={actionLoading} className="btn btn-sm bg-blue-50 text-blue-700 border border-blue-200">Make Vendor</button>
                )}
                {selectedUser.role !== 'CUSTOMER' && (
                  <button onClick={() => handleAction(selectedUser.id, 'change_role', 'CUSTOMER')} disabled={actionLoading} className="btn btn-sm bg-stone-100 text-stone-700">Make Customer</button>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
}
