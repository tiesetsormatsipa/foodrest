'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal, Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatDate, cn } from '@/lib/utils';
import { Users, Plus, Trash2, Mail, Shield, Eye, Package, FileText, BarChart3, Settings, Loader2, Crown, User } from 'lucide-react';

const ROLE_CONFIG = {
  OWNER:   { label: 'Owner',   color: 'bg-purple-100 text-purple-800', icon: Crown },
  MANAGER: { label: 'Manager', color: 'bg-blue-100 text-blue-800',     icon: Shield },
  STAFF:   { label: 'Staff',   color: 'bg-stone-100 text-stone-700',   icon: User },
};

const PERMISSIONS = [
  { key: 'canManageOrders',   label: 'Manage Orders',     icon: Package,   desc: 'Confirm, reject, and update orders' },
  { key: 'canEditMenu',       label: 'Edit Menu',          icon: Settings,  desc: 'Add, edit, and delete menu items' },
  { key: 'canManageQuotes',   label: 'Handle Quotations',  icon: FileText,  desc: 'Respond to customer quotations' },
  { key: 'canViewAnalytics',  label: 'View Analytics',     icon: BarChart3, desc: 'See revenue and performance data' },
  { key: 'canManageSettings', label: 'Manage Settings',    icon: Settings,  desc: 'Update restaurant profile and settings' },
];

export default function VendorStaffPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [restaurant, setRestaurant] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [inviteModal, setInviteModal] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('STAFF');
  const [invitePerms, setInvitePerms] = useState({ canManageOrders: true, canEditMenu: false, canManageQuotes: false, canViewAnalytics: false, canManageSettings: false });
  const [inviting, setInviting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const load = async () => {
    try {
      const [restRes, staffRes] = await Promise.all([
        fetch('/api/vendor/restaurant'),
        fetch('/api/vendor/staff'),
      ]);
      const [restJson, staffJson] = await Promise.all([restRes.json(), staffRes.json()]);
      if (restJson.success) setRestaurant(restJson.data);
      if (staffJson.success) setMembers(staffJson.data);
    } catch { toast.error('Failed to load staff'); }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleInvite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      const res = await fetch('/api/vendor/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole, ...invitePerms }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Invitation sent!', `${inviteEmail} will receive an email invite.`);
      setInviteModal(false);
      setInviteEmail('');
      load();
    } catch (err: any) { toast.error('Invite failed', err.message); }
    finally { setInviting(false); }
  };

  const handleRemove = async (memberId: string, name: string) => {
    if (!confirm(`Remove ${name} from your team?`)) return;
    setRemovingId(memberId);
    try {
      const res = await fetch(`/api/vendor/staff/${memberId}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Staff member removed');
      load();
    } catch (err: any) { toast.error('Remove failed', err.message); }
    finally { setRemovingId(null); }
  };

  const handleTogglePerm = async (memberId: string, perm: string, value: boolean) => {
    try {
      await fetch(`/api/vendor/staff/${memberId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [perm]: value }),
      });
      setMembers(prev => prev.map(m => m.id === memberId ? { ...m, [perm]: value } : m));
    } catch { toast.error('Failed to update permission'); }
  };

  return (
    <DashboardLayout title="Team & Staff" subtitle="Manage who can access your restaurant dashboard">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <p className="text-sm text-muted">{members.length} team member{members.length !== 1 ? 's' : ''}</p>
        <button onClick={() => setInviteModal(true)} className="btn btn-primary btn-md">
          <Plus className="w-4 h-4" /> Invite Staff Member
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6 text-sm text-blue-800">
        <p className="font-semibold mb-1">Multi-user access for your restaurant</p>
        <p className="text-xs text-blue-700">Invite staff members to help manage orders, menus, and quotations. Control exactly what each person can see and do.</p>
      </div>

      {/* Members list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => <div key={i} className="card h-24 animate-pulse" />)}
        </div>
      ) : members.length === 0 ? (
        <div className="card p-12 text-center">
          <Users className="w-14 h-14 text-stone-200 mx-auto mb-4" />
          <h2 className="font-semibold text-stone-700 mb-2">No staff members yet</h2>
          <p className="text-sm text-muted mb-6">Invite your team to help manage your restaurant.</p>
          <button onClick={() => setInviteModal(true)} className="btn btn-primary btn-md">Invite First Member</button>
        </div>
      ) : (
        <div className="space-y-4">
          {members.map((member) => {
            const roleConf = ROLE_CONFIG[member.role as keyof typeof ROLE_CONFIG] || ROLE_CONFIG.STAFF;
            const RoleIcon = roleConf.icon;
            return (
              <div key={member.id} className="card p-5">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-primary-100 text-primary rounded-full flex items-center justify-center font-bold flex-shrink-0">
                      {member.user?.name?.[0]?.toUpperCase() || member.inviteEmail?.[0]?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-stone-900">
                          {member.user?.name || member.inviteEmail || 'Pending invite'}
                        </p>
                        <span className={cn('badge text-[10px] flex items-center gap-1', roleConf.color)}>
                          <RoleIcon className="w-3 h-3" /> {roleConf.label}
                        </span>
                      </div>
                      <p className="text-xs text-muted">{member.user?.email || member.inviteEmail}</p>
                      {!member.acceptedAt && (
                        <p className="text-xs text-amber-600 mt-0.5">⏳ Invite pending — sent {formatDate(member.createdAt)}</p>
                      )}
                    </div>
                  </div>
                  {member.role !== 'OWNER' && (
                    <button
                      onClick={() => handleRemove(member.id, member.user?.name || member.inviteEmail)}
                      disabled={removingId === member.id}
                      className="p-1.5 text-muted hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      {removingId === member.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </button>
                  )}
                </div>

                {/* Permissions */}
                {member.role !== 'OWNER' && (
                  <div className="border-t border-border pt-3">
                    <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">Permissions</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PERMISSIONS.map(({ key, label, icon: Icon, desc }) => (
                        <div key={key} className="flex items-center justify-between p-2.5 bg-stone-50 rounded-xl">
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon className="w-3.5 h-3.5 text-muted flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-stone-800">{label}</p>
                            </div>
                          </div>
                          <Toggle
                            checked={member[key] || false}
                            onChange={(v) => handleTogglePerm(member.id, key, v)}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Invite Modal */}
      <Modal isOpen={inviteModal} onClose={() => setInviteModal(false)} title="Invite Staff Member" size="md">
        <div className="p-5 space-y-4">
          <div>
            <label className="label">Email Address <span className="text-red-500">*</span></label>
            <input
              type="email"
              value={inviteEmail}
              onChange={e => setInviteEmail(e.target.value)}
              placeholder="staff@example.com"
              className="input"
            />
          </div>

          <div>
            <label className="label">Role</label>
            <div className="grid grid-cols-2 gap-2">
              {(['MANAGER', 'STAFF'] as const).map(role => {
                const conf = ROLE_CONFIG[role];
                const Icon = conf.icon;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setInviteRole(role)}
                    className={cn('flex items-center gap-2 p-3 rounded-xl border-2 text-left transition-all text-sm font-medium', inviteRole === role ? 'border-primary bg-primary-50 text-primary' : 'border-border text-stone-700 hover:border-stone-300')}
                  >
                    <Icon className="w-4 h-4" /> {conf.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label">Permissions</label>
            <div className="space-y-2">
              {PERMISSIONS.map(({ key, label, desc }) => (
                <label key={key} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-stone-800">{label}</p>
                    <p className="text-xs text-muted">{desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={invitePerms[key as keyof typeof invitePerms]}
                    onChange={e => setInvitePerms(prev => ({ ...prev, [key]: e.target.checked }))}
                    className="accent-primary w-4 h-4"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={() => setInviteModal(false)} className="btn btn-secondary btn-md flex-1">Cancel</button>
            <button onClick={handleInvite} disabled={inviting || !inviteEmail.trim()} className="btn btn-primary btn-md flex-1">
              {inviting ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : <><Mail className="w-4 h-4" /> Send Invite</>}
            </button>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
