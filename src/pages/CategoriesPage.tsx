import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FolderKanban, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/EmptyState';
import { useCategories } from '@/hooks/use-categories';
import { useAppToast } from '@/hooks/use-app-toast';
import { categorySchema, type CategoryFormValues } from '@/lib/validations';
import { createCategory, deleteCategory, updateCategory } from '@/services/todos';
import { CATEGORY_COLORS, type Category } from '@/types';
import { cn } from '@/lib/utils';

const COLORS = Object.keys(CATEGORY_COLORS);

export default function CategoriesPage() {
  const toast = useAppToast();
  const { categories, loading, reload } = useCategories();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', color: 'blue' },
  });

  const openCreate = () => { setEditing(null); form.reset({ name: '', color: 'blue' }); setOpen(true); };
  const openEdit = (c: Category) => { setEditing(c); form.reset({ name: c.name, color: c.color }); setOpen(true); };

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      if (editing) {
        await updateCategory(editing.id, values);
        toast.success('Category updated', values.name);
      } else {
        await createCategory(values.name, values.color);
        toast.success('Category created', values.name);
      }
      setOpen(false);
      reload();
    } catch (e) {
      toast.error('Could not save category', e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const onDelete = async (c: Category) => {
    setDeleting(c.id);
    try {
      await deleteCategory(c.id);
      toast.success('Category deleted', c.name);
      reload();
    } catch (e) {
      toast.error('Delete failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Categories</h1>
          <p className="mt-1 text-sm text-muted-foreground">Organize your tasks into meaningful groups.</p>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="h-4 w-4" /> New category
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 rounded-xl shimmer" />)}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-7 w-7" />}
          title="No categories yet"
          description="Create categories like Work, Personal, or Health to group your tasks."
          action={<Button onClick={openCreate} className="gap-2"><Plus className="h-4 w-4" /> Create category</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <Card key={c.id} className="glass glass-hover group flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg" style={{ background: `${CATEGORY_COLORS[c.color] ?? '#6366f1'}22`, color: CATEGORY_COLORS[c.color] ?? '#6366f1' }}>
                  <FolderKanban className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground capitalize">{c.color}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(c)} aria-label="Edit">
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => onDelete(c)} disabled={deleting === c.id} aria-label="Delete">
                  {deleting === c.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit category' : 'New category'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" placeholder="e.g. Work" autoFocus {...form.register('name')} />
              {form.formState.errors.name && <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => form.setValue('color', c)}
                    className={cn(
                      'h-9 w-9 rounded-lg ring-2 ring-offset-2 ring-offset-background transition',
                      form.watch('color') === c ? 'ring-foreground/40 scale-110' : 'ring-transparent',
                    )}
                    style={{ background: CATEGORY_COLORS[c] }}
                    aria-label={c}
                  />
                ))}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {editing ? 'Save' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
