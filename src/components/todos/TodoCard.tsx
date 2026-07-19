import { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Copy,
  Pencil,
  Star,
  Trash2,
  Clock,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PRIORITY_META, CATEGORY_COLORS, type Todo } from '@/types';
import { format, isPast, isToday, isTomorrow } from 'date-fns';

interface Props {
  todo: Todo;
  onEdit: (todo: Todo) => void;
  onToggleComplete: (todo: Todo) => void;
  onToggleFavorite: (todo: Todo) => void;
  onDuplicate: (todo: Todo) => void;
  onArchive: (todo: Todo) => void;
  onDelete: (todo: Todo) => void;
  onDragStart?: (todo: Todo) => void;
  onDragEnter?: (todo: Todo) => void;
  onDragEnd?: () => void;
  draggable?: boolean;
}

function formatDue(due: string | null): { label: string; tone: 'normal' | 'today' | 'tomorrow' | 'overdue' } {
  if (!due) return { label: '', tone: 'normal' };
  const d = new Date(due);
  if (isToday(d)) return { label: 'Today', tone: 'today' };
  if (isTomorrow(d)) return { label: 'Tomorrow', tone: 'tomorrow' };
  if (isPast(d)) return { label: format(d, 'MMM d, yyyy'), tone: 'overdue' };
  return { label: format(d, 'MMM d, yyyy'), tone: 'normal' };
}

export function TodoCard({
  todo,
  onEdit,
  onToggleComplete,
  onToggleFavorite,
  onDuplicate,
  onArchive,
  onDelete,
  onDragStart,
  onDragEnter,
  onDragEnd,
  draggable,
}: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const priority = PRIORITY_META[todo.priority];
  const due = formatDue(todo.due_date);
  const categoryColor = todo.category ? CATEGORY_COLORS[todo.category.color] ?? '#6366f1' : null;

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => {
        setIsDragging(true);
        e.dataTransfer.effectAllowed = 'move';
        onDragStart?.(todo);
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        onDragEnter?.(todo);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragEnd={() => {
        setIsDragging(false);
        onDragEnd?.();
      }}
      className={cn(
        'glass glass-hover group relative flex items-start gap-3 rounded-xl p-4',
        isDragging && 'dragging',
        todo.completed && 'opacity-70',
      )}
    >
      <div className="pt-0.5">
        <Checkbox
          checked={todo.completed}
          onCheckedChange={() => onToggleComplete(todo)}
          aria-label="Mark complete"
          className="data-[state=checked]:bg-success data-[state=checked]:border-success"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3
              className={cn(
                'truncate font-medium leading-snug',
                todo.completed && 'text-muted-foreground line-through',
              )}
            >
              {todo.title}
            </h3>
            {todo.description && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{todo.description}</p>
            )}
          </div>
          <button
            onClick={() => onToggleFavorite(todo)}
            className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted focus-ring"
            aria-label={todo.favorite ? 'Unfavorite' : 'Favorite'}
          >
            <Star
              className={cn('h-4 w-4', todo.favorite && 'fill-amber-400 text-amber-400')}
            />
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1', priority.bg, priority.color, priority.ring)}>
            {priority.label}
          </span>
          {todo.category && (
            <Badge variant="outline" className="gap-1.5 border-border/60">
              <span className="h-2 w-2 rounded-full" style={{ background: categoryColor ?? undefined }} />
              {todo.category.name}
            </Badge>
          )}
          {due.label && (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-xs',
                due.tone === 'overdue' && 'text-destructive',
                due.tone === 'today' && 'text-warning',
                due.tone === 'tomorrow' && 'text-primary',
                due.tone === 'normal' && 'text-muted-foreground',
              )}
            >
              <Calendar className="h-3 w-3" /> {due.label}
            </span>
          )}
          {todo.estimated_minutes != null && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" /> {todo.estimated_minutes}m
            </span>
          )}
          {todo.completed && (
            <span className="inline-flex items-center gap-1 text-xs text-success">
              <CheckCircle2 className="h-3 w-3" /> Done
            </span>
          )}
        </div>
      </div>

      {/* Action bar */}
      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(todo)} aria-label="Edit">
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onDuplicate(todo)} aria-label="Duplicate">
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onArchive(todo)} aria-label={todo.archived ? 'Restore' : 'Archive'}>
          {todo.archived ? <ArchiveRestore className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
        </Button>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => onDelete(todo)} aria-label="Delete">
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

export { Circle };
