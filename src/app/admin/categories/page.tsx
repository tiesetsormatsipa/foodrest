'use client';

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal, Input, Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { Plus, Pencil, Trash2, Loader2, Tags } from 'lucide-react';

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<{ open: boolean; category?: any }>({ open: false });
  const [deleting, setDeleting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { name: '', slug: '', icon: '', color: '', sortOrder: 0, isActive: true, description: '' },
  });

  const loadCategories = async () => {
    const res = await fetch('/api/admin/categories');
    const json = await res.json();
    if (json.success) setCategories(json.data);
    setLoading(false);
  };

  useEffect(() => { loadCategories(); }, []);

  const openModal = (category?: any) => {
    setModal({ open: true, category });
    reset(category || { name: '', slug: '', icon: '', color: '#E05A28', sortOrder: 0, isActive: true, description: '' });
  };

  const onSubmit = async (data: any) => {
    setSaving(true);
    try {
      // Auto-generate slug from name if empty
      if (!data.slug) data.slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const method = modal.category ? 'PATCH' : 'POST';
      const body = modal.category ? { ...data, id: modal.category.id } : data;
      const res = await fetch('/api/admin/categories', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(modal.category ? 'Category updated' : 'Category created');
      setModal({ open: false });
      loadCategories();
    } catch (err: any) { toast.error('Failed', err.message); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this category? Restaurants using it will be unassigned.')) return;
    setDeleting(id);
    try {
      const res = await fetch('/api/admin/categories', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success('Category deleted');
      loadCategories();
    } catch (err: any) { toast.error('Delete failed', err.message); }
    finally { setDeleting(null); }
  };

  return (
    <DashboardLayout title="Categories" subtitle="Manage food business categories and cuisine types">
      <div className="flex justify-end mb-5">
        <button onClick={() => openModal()} className="btn btn-primary btn-md"><Plus className="w-4 h-4" /> New Category</button>
      </div>

      {loading ? (
        <div className="card animate-pulse h-64" />
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 border-b border-border">
              <tr>
                {['Icon', 'Name', 'Slug', 'Color', 'Order', 'Status', 'Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-muted uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {categories.map((cat) => (
                <tr key={cat.id} className="hover:bg-stone-50">
                  <td className="px-4 py-3 text-2xl">{cat.icon || '🍽️'}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-stone-900">{cat.name}</p>
                    {cat.description && <p className="text-xs text-muted">{cat.description}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-muted">{cat.slug}</td>
                  <td className="px-4 py-3">
                    {cat.color && <div className="flex items-center gap-2"><div className="w-5 h-5 rounded-md border border-border" style={{ backgroundColor: cat.color }} /><span className="text-xs text-muted">{cat.color}</span></div>}
                  </td>
                  <td className="px-4 py-3 text-stone-600">{cat.sortOrder}</td>
                  <td className="px-4 py-3">
                    <span className={`badge text-[10px] ${cat.isActive ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'}`}>
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => openModal(cat)} className="p-1.5 text-muted hover:text-stone-700 hover:bg-stone-100 rounded-lg"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(cat.id)} disabled={deleting === cat.id} className="p-1.5 text-muted hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-40"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal.open && (
        <Modal isOpen onClose={() => setModal({ open: false })} title={modal.category ? 'Edit Category' : 'New Category'} size="sm">
          <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Name" placeholder="e.g. Kota & Sphatlo" {...register('name', { required: true })} />
              <Input label="Icon (emoji)" placeholder="🥪" {...register('icon')} />
            </div>
            <Input label="Slug (auto-generated)" placeholder="kota-sphatlo" {...register('slug')} hint="Leave blank to auto-generate from name" />
            <Input label="Description" placeholder="Short description…" {...register('description')} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Color (hex)</label>
                <div className="flex gap-2">
                  <input type="color" {...register('color')} className="w-10 h-10 rounded-lg border border-border cursor-pointer" />
                  <input type="text" {...register('color')} className="input flex-1 text-sm" placeholder="#E05A28" />
                </div>
              </div>
              <Input type="number" label="Sort Order" min="0" {...register('sortOrder', { valueAsNumber: true })} />
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setModal({ open: false })} className="btn btn-secondary btn-md flex-1">Cancel</button>
              <button type="submit" disabled={saving} className="btn btn-primary btn-md flex-1">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : modal.category ? 'Save' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </DashboardLayout>
  );
}
