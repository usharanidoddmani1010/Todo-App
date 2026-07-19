import { useMemo, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/EmptyState';
import { TodoCard } from '@/components/todos/TodoCard';
import { TodoDialog } from '@/components/todos/TodoDialog';
import { useTodos } from '@/hooks/use-todos';
import { archiveTodo, deleteTodo, duplicateTodo, toggleComplete, toggleFavorite } from '@/services/todos';
import { useAppToast } from '@/hooks/use-app-toast';
import type { Todo } from '@/types';

export default function FavoritesPage() {
  const toast = useAppToast();
  const { todos, loading, reload } = useTodos({ status: 'favorite' });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Todo | null>(null);

  const handleAction = async (fn: () => Promise<unknown>, msg: string) => {
    try { await fn(); toast.success(msg); reload(); } catch (e) { toast.error('Action failed', e instanceof Error ? e.message : 'Unknown error'); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">Favorites</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tasks you&apos;ve starred for quick access.</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> New task
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}</div>
      ) : todos.length === 0 ? (
        <EmptyState
          icon={<Star className="h-7 w-7" />}
          title="No favorites yet"
          description="Tap the star icon on any task to pin it here."
          action={<Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="gap-2"><Plus className="h-4 w-4" /> Create task</Button>}
        />
      ) : (
        <div className="space-y-3">
          {todos.map((t) => (
            <TodoCard
              key={t.id}
              todo={t}
              onEdit={(todo) => { setEditing(todo); setDialogOpen(true); }}
              onToggleComplete={(todo) => handleAction(() => toggleComplete(todo.id, !todo.completed), todo.completed ? 'Marked incomplete' : 'Marked complete')}
              onToggleFavorite={(todo) => handleAction(() => toggleFavorite(todo.id, !todo.favorite), todo.favorite ? 'Removed favorite' : 'Added favorite')}
              onDuplicate={(todo) => handleAction(() => duplicateTodo(todo), 'Task duplicated')}
              onArchive={(todo) => handleAction(() => archiveTodo(todo.id, !todo.archived), todo.archived ? 'Task restored' : 'Task archived')}
              onDelete={(todo) => handleAction(() => deleteTodo(todo.id), 'Task deleted')}
            />
          ))}
        </div>
      )}

      <TodoDialog open={dialogOpen} onOpenChange={setDialogOpen} todo={editing} onSaved={reload} />
    </div>
  );
}
