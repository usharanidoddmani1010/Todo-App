import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { TodoCard } from '@/components/todos/TodoCard';
import { TodoDialog } from '@/components/todos/TodoDialog';
import { useTodos } from '@/hooks/use-todos';
import { useCategories } from '@/hooks/use-categories';
import {
  archiveTodo,
  deleteTodo,
  duplicateTodo,
  reorderTodos,
  toggleComplete,
  toggleFavorite,
  type TodoFilters,
} from '@/services/todos';
import { useAppToast } from '@/hooks/use-app-toast';
import type { Priority, Todo } from '@/types';

const PAGE_SIZE = 10;

export default function TodosPage() {
  const [params, setParams] = useSearchParams();
  const toast = useAppToast();
  const { categories } = useCategories();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priority, setPriority] = useState<Priority | 'all'>('all');
  const [status, setStatus] = useState<TodoFilters['status']>('all');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Todo | null>(null);
  const dragId = useRef<string | null>(null);

  // Reflect status param + new=1
  useEffect(() => {
    const s = params.get('status') as TodoFilters['status'] | null;
    if (s) setStatus(s);
    if (params.get('new') === '1') {
      setEditing(null);
      setDialogOpen(true);
      params.delete('new');
      setParams(params, { replace: true });
    }
  }, [params, setParams]);

  const filters: TodoFilters = useMemo(
    () => ({ search, category_id: categoryId, priority, status }),
    [search, categoryId, priority, status],
  );

  const { todos, loading, reload } = useTodos(filters);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return todos.slice(start, start + PAGE_SIZE);
  }, [todos, page]);
  const totalPages = Math.max(1, Math.ceil(todos.length / PAGE_SIZE));

  const handleAction = async (fn: () => Promise<unknown>, msg: string) => {
    try {
      await fn();
      toast.success(msg);
      reload();
    } catch (e) {
      toast.error('Action failed', e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const handleDragStart = (todo: Todo) => { dragId.current = todo.id; };
  const handleDragEnter = (todo: Todo) => {
    if (dragId.current === todo.id) return;
    const fromIdx = todos.findIndex((t) => t.id === dragId.current);
    const toIdx = todos.findIndex((t) => t.id === todo.id);
    if (fromIdx < 0 || toIdx < 0) return;
    const reordered = [...todos];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    reorderTodos(reordered.map((t) => t.id)).catch((e) => toast.error('Reorder failed', e.message));
    reload();
  };
  const handleDragEnd = () => { dragId.current = null; };

  const clearFilters = () => {
    setSearch(''); setCategoryId(null); setPriority('all'); setStatus('all'); setPage(1);
  };

  const hasFilters = search || categoryId || priority !== 'all' || status !== 'all';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">All Tasks</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {todos.length} {todos.length === 1 ? 'task' : 'tasks'} {hasFilters ? 'matching filters' : 'in your workspace'}
          </p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> New task
        </Button>
      </div>

      {/* Filters */}
      <div className="glass rounded-2xl p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex-1 space-y-1.5">
            <Label className="flex items-center gap-1.5 text-xs"><Search className="h-3 w-3" /> Search</Label>
            <Input
              placeholder="Search by title or description…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:flex">
            <div className="space-y-1.5">
              <Label className="text-xs">Status</Label>
              <Select value={status} onValueChange={(v) => { setStatus(v as TodoFilters['status']); setPage(1); }}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This week</SelectItem>
                  <SelectItem value="month">This month</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                  <SelectItem value="favorite">Favorites</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Priority</Label>
              <Select value={priority} onValueChange={(v) => { setPriority(v as Priority | 'all'); setPage(1); }}>
                <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Category</Label>
              <Select value={categoryId ?? 'none'} onValueChange={(v) => { setCategoryId(v === 'none' ? null : v); setPage(1); }}>
                <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">All categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-1.5 text-muted-foreground">
              <X className="h-4 w-4" /> Clear
            </Button>
          )}
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : paged.length === 0 ? (
        <EmptyState
          icon={hasFilters ? <SlidersHorizontal className="h-7 w-7" /> : <Plus className="h-7 w-7" />}
          title={hasFilters ? 'No matching tasks' : 'No tasks yet'}
          description={hasFilters ? 'Try adjusting your filters or search.' : 'Create your first task to get started.'}
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>Clear filters</Button>
            ) : (
              <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="gap-2">
                <Plus className="h-4 w-4" /> Create task
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {paged.map((t) => (
              <TodoCard
                key={t.id}
                todo={t}
                draggable
                onEdit={(todo) => { setEditing(todo); setDialogOpen(true); }}
                onToggleComplete={(todo) => handleAction(() => toggleComplete(todo.id, !todo.completed), todo.completed ? 'Marked incomplete' : 'Marked complete')}
                onToggleFavorite={(todo) => handleAction(() => toggleFavorite(todo.id, !todo.favorite), todo.favorite ? 'Removed favorite' : 'Added favorite')}
                onDuplicate={(todo) => handleAction(() => duplicateTodo(todo), 'Task duplicated')}
                onArchive={(todo) => handleAction(() => archiveTodo(todo.id, !todo.archived), todo.archived ? 'Task restored' : 'Task archived')}
                onDelete={(todo) => handleAction(() => deleteTodo(todo.id), 'Task deleted')}
                onDragStart={handleDragStart}
                onDragEnter={handleDragEnter}
                onDragEnd={handleDragEnd}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button variant="outline" size="sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <TodoDialog open={dialogOpen} onOpenChange={setDialogOpen} todo={editing} onSaved={reload} />
    </div>
  );
}
