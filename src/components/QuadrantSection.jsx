import { useRef, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { TaskItem } from './TaskItem';

export function QuadrantSection({
  quadrant,
  tasks,
  onAddTask,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  className = '',
}) {
  const [newTitle, setNewTitle] = useState('');
  const inputRef = useRef(null);

  const { setNodeRef, isOver } = useDroppable({
    id: quadrant.id,
    data: {
      type: 'quadrant',
      quadrant: quadrant.id,
    },
  });

  const completedCount = tasks.filter((task) => task.is_completed).length;

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setNewTitle('');
    onAddTask(quadrant.id, trimmed);
    inputRef.current?.focus();
  }

  return (
    <section
      aria-label={quadrant.title}
      className={`flex min-h-[280px] flex-col overflow-hidden bg-[#F4F9FF] transition-colors md:min-h-0 ${
        isOver ? 'bg-[#EAF3FF]' : ''
      } ${className}`}
    >
      {/* Quadrant header */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3.5 pb-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${quadrant.accentDot}`} />
          <h2 className="truncate text-[15px] font-semibold tracking-tight text-[#1E3A5F] sm:text-base">
            {quadrant.title}
          </h2>
        </div>

        <span
          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${quadrant.badgeBg}`}
        >
          {tasks.length === 0
            ? '0 tasks'
            : `${completedCount}/${tasks.length} done`}
        </span>
      </div>

      {/* Compact inline quick-add bar */}
      <form
        onSubmit={handleSubmit}
        className="flex shrink-0 items-center gap-2 px-4 pb-3 sm:px-5"
      >
        <input
          ref={inputRef}
          type="text"
          value={newTitle}
          onChange={(event) => setNewTitle(event.target.value)}
          placeholder={quadrant.placeholder}
          aria-label={`Add task to ${quadrant.title}`}
          className="h-9 min-w-0 flex-1 rounded-xl border border-[#D2E4F9] bg-white px-3 text-sm text-[#1E3A5F] placeholder-[#94ACC4] outline-none transition focus:border-sky-400 focus:ring-3 focus:ring-sky-100"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl border border-sky-500/20 bg-sky-600 px-3.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-sky-700 focus:outline-none focus:ring-3 focus:ring-sky-200 disabled:cursor-not-allowed disabled:bg-sky-200 disabled:text-white/90"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
          Add
        </button>
      </form>

      {/* Independently scrollable task list & droppable target */}
      <div
        ref={setNodeRef}
        className={`calm-scroll flex-1 overflow-y-auto px-4 pb-4 sm:px-5 ${
          isOver ? 'ring-2 ring-inset ring-sky-300/60' : ''
        }`}
      >
        <SortableContext
          items={tasks.map((task) => task.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.length === 0 ? (
            <div
              className={`flex h-full min-h-[110px] items-center justify-center rounded-xl border border-dashed px-4 py-6 text-center text-xs leading-relaxed transition-colors ${
                isOver
                  ? 'border-sky-400 bg-white/80 text-sky-700'
                  : 'border-[#CFE3F8] bg-white/55 text-[#7E99B4]'
              }`}
            >
              {isOver ? 'Drop task here' : quadrant.emptyText}
            </div>
          ) : (
            <div className="space-y-1.5">
              {tasks.map((task, index) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  index={index}
                  onToggle={onToggleTask}
                  onEdit={onEditTask}
                  onDelete={onDeleteTask}
                />
              ))}
            </div>
          )}
        </SortableContext>
      </div>
    </section>
  );
}
