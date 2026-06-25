'use client';

import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { formatDate, cn } from '@/lib/utils';
import { Eye, Pencil, Trash2, Ban, Download, Loader2, ShieldCheck } from 'lucide-react';

const TYPE_ICONS: Record<string, any> = { ACCESS: Eye, CORRECTION: Pencil, DELETION: Trash2, OBJECTION: Ban, PORTABILITY: Download };

const STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800',
  IN_PROGRESS: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

export default function AdminDataRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [notes, setNotes] = useState('');
  const [updating, setUpdating] = useState(false);

  const load = async () => {
    const res = await fetch('/api/legal/data-request');
    const json = await res.json();
    if (json.success) setRequests(json.data);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleUpdate = async (status: string) => {
    if (!selected) return;
    setUpdating(true);
    try {
      const res = await fetch(`/api/legal/data-request/${selected.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolutionNotes: notes }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(`Marked as ${status.replace('_', ' ').toLowerCase()}`);
      setSelected(null);
      setNotes('');
      load();
    } catch (err: any) {
      toast.error('Update failed', err.message);
    } finally { setUpdating(false); }
  };

  return (
    <DashboardLayout title="POPIA Data Requests" subtitle={`${requests.length} data subject requests`}>
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm text-blue-800">
          Requests submitted via the public Data Rights page. POPIA requires a response within a reasonable
          time, and in any event within 30 days where applicable.
        </p>
      </div>

      {loading ? (
        <div className="card h-64 animate-pulse" />
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center">
          <ShieldCheck className="w-14 h-14 text-stone-200 mx-auto mb-4" />
          <p className="text-muted">No data subject requests yet.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-border">
              <tr>
                {['Requester', 'Type', 'Details', 'Status', 'Submitted', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {requests.map((r: any) => {
                const Icon = TYPE_ICONS[r.type] || Eye;
                return (
                  <tr key={r.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-900">{r.requesterName}</p>
                      <p className="text-xs text-muted">{r.requesterEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1.5 text-stone-700"><Icon className="w-3.5 h-3.5" /> {r.type}</span>
                    </td>
                    <td className="px-4 py-3 text-stone-600 max-w-xs truncate">{r.details || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn('badge text-[10px]', STATUS_COLORS[r.status])}>{r.status.replace('_', ' ')}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">{formatDate(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => setSelected(r)} className="btn btn-secondary btn-sm">View</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <Modal isOpen onClose={() => setSelected(null)} title={`${selected.type} Request`} size="sm">
          <div className="p-5 space-y-4">
            <div className="bg-stone-50 rounded-xl p-3 text-sm">
              <p><strong>From:</strong> {selected.requesterName} ({selected.requesterEmail})</p>
              <p className="mt-1"><strong>Submitted:</strong> {formatDate(selected.createdAt)}</p>
              {selected.details && <p className="mt-2 text-stone-600">{selected.details}</p>}
            </div>
            <div>
              <label className="label">Resolution Notes</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="input text-sm resize-none" placeholder="Internal notes on how this was handled..." />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => handleUpdate('IN_PROGRESS')} disabled={updating} className="btn btn-sm bg-blue-100 text-blue-800">Mark In Progress</button>
              <button onClick={() => handleUpdate('COMPLETED')} disabled={updating} className="btn btn-sm bg-green-100 text-green-800">Mark Completed</button>
            </div>
          </div>
        </Modal>
      )}
    </DashboardLayout>
  );
}
