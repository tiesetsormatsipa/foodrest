'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Pencil, Trash2, Eye, EyeOff, Grip, Star, Loader2, Image as ImageIcon, ChevronDown, ChevronUp } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Modal, ConfirmDialog, Input, Textarea, Select, Toggle } from '@/components/ui/index';
import { toast } from '@/store/uiStore';
import { menuItemSchema, menuCategorySchema, type MenuItemInput, type MenuCategoryInput } from '@/lib/validations';
import { formatPrice, cn } from '@/lib/utils';

const SA_ALLERGENS = ['Gluten', 'Dairy', 'Eggs', 'Nuts', 'Peanuts', 'Soy', 'Fish', 'Shellfish', 'Sesame'];
const ITEM_TAGS = ['Popular', 'Spicy', 'Halal', 'Vegetarian', 'Vegan', 'Gluten-Free', 'New', 'Seasonal'];

export default function VendorMenuPage() {
  const { data: session } = useSession();
  const [restaurant, setRestaurant] = useState<any>(null);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({});
  const [itemModal, setItemModal] = useState<{ open: boolean; item?: any; categoryId?: string }>({ open: false });
  const [categoryModal, setCategoryModal] = useState<{ open: boolean; category?: any }>({ open: false });
  const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; type: string; id: string; name: string } | null>(null);

  const loadMenu = async () => {
    try {
      const res = await fetch('/api/vendor/restaurant');
      const json = await res.json();
      if (json.success) {
        setRestaurant(json.data);
        const menuRes = await fetch(`/api/menu/${json.data.id}`);
        const menuJson = await menuRes.json();
        if (menuJson.success) {
          setCategories(menuJson.data);
          const expanded: Record<string, boolean> = {};
          menuJson.data.forEach((c: any) => { expanded[c.id] = true; });
          setExpandedCats(expanded);
        }
      }
    } catch { toast.error('Failed to load menu'); }
    setLoading(false);
  };

  useEffect(() => { loadMenu(); }, []);

  const handleToggleAvailability = async (itemId: string, currentValue: boolean) => {
    if (!restaurant) return;
    try {
      await fetch(`/api/menu/${restaurant.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'item', id: itemId, isAvailable: !currentValue }),
      });
      loadMenu();
    } catch { toast.error('Failed to update'); }
  };

  const handleDelete = async () => {
    if (!deleteConfirm || !restaurant) return;
    try {
      await fetch(`/api/menu/${restaurant.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: deleteConfirm.type, id: deleteConfirm.id }),
      });
      toast.success(`${deleteConfirm.type === 'category' ? 'Category' : 'Item'} deleted`);
      setDeleteConfirm(null);
      loadMenu();
    } catch { toast.error('Delete failed'); }
  };

  return (
    <DashboardLayout title="Menu Management" subtitle="Manage your categories, items, prices, and availability">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <p className="text-sm text-muted">{categories.length} categories · {categories.reduce((s, c) => s + c.items.length, 0)} items</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setCategoryModal({ open: true })} className="btn btn-secondary btn-md">
            <Plus className="w-4 h-4" /> Add Category
          </button>
          {categories.length > 0 && (
            <button onClick={() => setItemModal({ open: true, categoryId: categories[0]?.id })} className="btn btn-primary btn-md">
              <Plus className="w-4 h-4" /> Add Item
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="card p-5 animate-pulse">
              <div className="h-5 bg-stone-200 rounded w-1/4 mb-4" />
              {[1, 2, 3].map(j => <div key={j} className="h-16 bg-stone-100 rounded-xl mb-2" />)}
            </div>
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">🍽️</div>
          <h2 className="font-semibold text-stone-700 mb-2">Your menu is empty</h2>
          <p className="text-sm text-muted mb-6">Start by creating a category, then add your dishes.</p>
          <button onClick={() => setCategoryModal({ open: true })} className="btn btn-primary btn-md">Create First Category</button>
        </div>
      ) : (
        <div className="space-y-4">
          {categories.map((cat) => (
            <div key={cat.id} className="card overflow-hidden">
              {/* Category header */}
              <div className="flex items-center justify-between px-5 py-4 bg-stone-50 border-b border-border">
                <button
                  onClick={() => setExpandedCats(prev => ({ ...prev, [cat.id]: !prev[cat.id] }))}
                  className="flex items-center gap-3 flex-1 text-left min-w-0"
                >
                  <span className="font-display font-semibold text-stone-900">{cat.name}</span>
                  <span className="text-xs text-muted bg-white border border-border px-2 py-0.5 rounded-full">{cat.items.length} items</span>
                  {expandedCats[cat.id] ? <ChevronUp className="w-4 h-4 text-muted ml-auto" /> : <ChevronDown className="w-4 h-4 text-muted ml-auto" />}
                </button>
                <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                  <button onClick={() => setItemModal({ open: true, categoryId: cat.id })} className="btn btn-secondary btn-sm">
                    <Plus className="w-3.5 h-3.5" /> Item
                  </button>
                  <button onClick={() => setCategoryModal({ open: true, category: cat })} className="p-1.5 text-muted hover:text-stone-700 rounded-lg hover:bg-stone-200 transition-colors">
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteConfirm({ open: true, type: 'category', id: cat.id, name: cat.name })} className="p-1.5 text-muted hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Items */}
              {expandedCats[cat.id] && (
                <div className="divide-y divide-stone-50">
                  {cat.items.length === 0 ? (
                    <p className="px-5 py-4 text-sm text-muted italic">No items yet. <button onClick={() => setItemModal({ open: true, categoryId: cat.id })} className="text-primary underline">Add the first item.</button></p>
                  ) : (
                    cat.items.map((item: any) => (
                      <div key={item.id} className={cn('flex items-start gap-4 px-5 py-4 transition-colors', !item.isAvailable && 'opacity-50 bg-stone-50/50')}>
                        {item.image && (
                          <div className="w-14 h-14 rounded-xl overflow-hidden flex-shrink-0 bg-stone-100">
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-sm font-semibold text-stone-900">{item.name}</p>
                            {item.isFeatured && <Star className="w-3.5 h-3.5 text-gold fill-gold" />}
                            {!item.isAvailable && <span className="badge bg-red-100 text-red-700 text-[10px]">Unavailable</span>}
                          </div>
                          {item.description && <p className="text-xs text-muted line-clamp-1 mt-0.5">{item.description}</p>}
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-sm font-bold text-primary">{formatPrice(item.price)}</span>
                            {item.variants?.length > 0 && <span className="text-xs text-muted">{item.variants.length} variant(s)</span>}
                            {item.addons?.length > 0 && <span className="text-xs text-muted">{item.addons.length} add-on(s)</span>}
                            <span className="text-xs text-muted">{item.totalSold} sold</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button onClick={() => handleToggleAvailability(item.id, item.isAvailable)} className={cn('p-1.5 rounded-lg transition-colors', item.isAvailable ? 'text-green-600 hover:bg-green-50' : 'text-muted hover:bg-stone-100')} title={item.isAvailable ? 'Mark unavailable' : 'Mark available'}>
                            {item.isAvailable ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                          <button onClick={() => setItemModal({ open: true, item })} className="p-1.5 text-muted hover:text-stone-700 rounded-lg hover:bg-stone-100 transition-colors">
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleteConfirm({ open: true, type: 'item', id: item.id, name: item.name })} className="p-1.5 text-muted hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Item Form Modal */}
      {itemModal.open && restaurant && (
        <ItemFormModal
          restaurantId={restaurant.id}
          categories={categories}
          item={itemModal.item}
          defaultCategoryId={itemModal.categoryId}
          onClose={() => setItemModal({ open: false })}
          onSaved={() => { setItemModal({ open: false }); loadMenu(); }}
        />
      )}

      {/* Category Form Modal */}
      {categoryModal.open && restaurant && (
        <CategoryFormModal
          restaurantId={restaurant.id}
          category={categoryModal.category}
          onClose={() => setCategoryModal({ open: false })}
          onSaved={() => { setCategoryModal({ open: false }); loadMenu(); }}
        />
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <ConfirmDialog
          isOpen={deleteConfirm.open}
          onClose={() => setDeleteConfirm(null)}
          onConfirm={handleDelete}
          title={`Delete ${deleteConfirm.type === 'category' ? 'Category' : 'Item'}?`}
          message={`Are you sure you want to delete "${deleteConfirm.name}"? ${deleteConfirm.type === 'category' ? 'All items in this category will also be removed.' : 'This cannot be undone.'}`}
          confirmLabel="Delete"
          variant="danger"
        />
      )}
    </DashboardLayout>
  );
}

function ItemFormModal({ restaurantId, categories, item, defaultCategoryId, onClose, onSaved }: any) {
  const isEditing = !!item;
  const [isLoading, setIsLoading] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>(item?.tags || []);
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>(item?.allergens || []);

  const { register, handleSubmit, formState: { errors } } = useForm<MenuItemInput>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      name: item?.name || '',
      description: item?.description || '',
      price: item?.price || 0,
      compareAtPrice: item?.compareAtPrice || undefined,
      menuCategoryId: item?.menuCategoryId || defaultCategoryId || categories[0]?.id || '',
      isAvailable: item?.isAvailable !== false,
      isFeatured: item?.isFeatured || false,
      sortOrder: item?.sortOrder || 0,
      calories: item?.calories || undefined,
      prepTime: item?.prepTime || undefined,
    },
  });

  const onSubmit = async (data: MenuItemInput) => {
    setIsLoading(true);
    try {
      const method = isEditing ? 'PATCH' : 'POST';
      const payload = { ...data, type: 'item', id: item?.id, tags: selectedTags, allergens: selectedAllergens };
      const res = await fetch(`/api/menu/${restaurantId}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(isEditing ? 'Item updated' : 'Item added');
      onSaved();
    } catch (err: any) {
      toast.error('Save failed', err.message);
    } finally { setIsLoading(false); }
  };

  const toggleTag = (tag: string) => setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  const toggleAllergen = (a: string) => setSelectedAllergens(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);

  return (
    <Modal isOpen onClose={onClose} title={isEditing ? 'Edit Menu Item' : 'Add Menu Item'} size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
        <Select label="Category" options={categories.map((c: any) => ({ value: c.id, label: c.name }))} {...register('menuCategoryId')} error={errors.menuCategoryId?.message} required />
        <Input label="Item Name" placeholder="e.g. Kota Special" {...register('name')} error={errors.name?.message} required />
        <Textarea label="Description" placeholder="Describe this item…" rows={3} {...register('description')} />
        <div className="grid grid-cols-2 gap-3">
          <Input type="number" label="Price (R)" placeholder="0.00" step="0.01" min="0" {...register('price', { valueAsNumber: true })} error={errors.price?.message} required />
          <Input type="number" label="Original Price (R)" placeholder="Leave blank if no sale" step="0.01" min="0" {...register('compareAtPrice', { valueAsNumber: true })} hint="Optional — shows as strikethrough" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input type="number" label="Calories" placeholder="e.g. 650" min="0" {...register('calories', { valueAsNumber: true })} />
          <Input type="number" label="Prep Time (mins)" placeholder="e.g. 10" min="0" {...register('prepTime', { valueAsNumber: true })} />
        </div>

        {/* Tags */}
        <div>
          <p className="label">Tags</p>
          <div className="flex flex-wrap gap-2">
            {ITEM_TAGS.map(tag => (
              <button key={tag} type="button" onClick={() => toggleTag(tag)} className={cn('px-3 py-1.5 rounded-full text-xs font-medium border transition-colors', selectedTags.includes(tag) ? 'bg-primary text-white border-primary' : 'border-border text-stone-600 hover:border-primary/40')}>
                {tag}
              </button>
            ))}
          </div>
        </div>

        {/* Allergens */}
        <div>
          <p className="label">Contains Allergens</p>
          <div className="flex flex-wrap gap-2">
            {SA_ALLERGENS.map(a => (
              <button key={a} type="button" onClick={() => toggleAllergen(a)} className={cn('px-3 py-1.5 rounded-full text-xs font-medium border transition-colors', selectedAllergens.includes(a) ? 'bg-red-100 text-red-700 border-red-200' : 'border-border text-stone-600 hover:border-stone-300')}>
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" {...register('isAvailable')} className="accent-primary rounded" />
            <span className="text-sm text-stone-700">Available</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" {...register('isFeatured')} className="accent-primary rounded" />
            <span className="text-sm text-stone-700">★ Featured</span>
          </label>
        </div>

        <div className="flex gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn btn-secondary btn-md flex-1">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary btn-md flex-1">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isEditing ? 'Save Changes' : 'Add Item'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CategoryFormModal({ restaurantId, category, onClose, onSaved }: any) {
  const isEditing = !!category;
  const [isLoading, setIsLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<MenuCategoryInput>({
    resolver: zodResolver(menuCategorySchema),
    defaultValues: { name: category?.name || '', description: category?.description || '', isActive: category?.isActive !== false },
  });

  const onSubmit = async (data: MenuCategoryInput) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/menu/${restaurantId}`, {
        method: isEditing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, type: 'category', id: category?.id }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      toast.success(isEditing ? 'Category updated' : 'Category created');
      onSaved();
    } catch (err: any) {
      toast.error('Save failed', err.message);
    } finally { setIsLoading(false); }
  };

  return (
    <Modal isOpen onClose={onClose} title={isEditing ? 'Edit Category' : 'New Category'} size="sm">
      <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
        <Input label="Category Name" placeholder="e.g. Mains, Sides, Drinks" {...register('name')} error={errors.name?.message} required />
        <Input label="Description (optional)" placeholder="Short description…" {...register('description')} />
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="btn btn-secondary btn-md flex-1">Cancel</button>
          <button type="submit" disabled={isLoading} className="btn btn-primary btn-md flex-1">
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isEditing ? 'Save' : 'Create'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
