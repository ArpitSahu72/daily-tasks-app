import { useEffect, useRef, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Check, GripVertical, Pencil, Trash2, X } from 'lucide-react';

export function TaskRowContent({
  task,
  index,
  isOverlay = false,
  isDragging = false,
  dragHandleProps = {},
  onToggle,
  onEdit,
  onDelete,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const inputRef = useRef(null);

  useEffect(() => {
    setDraft(task.title);
  }, [task.title]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  async function commitEdit() {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft(task.title);
      setIsEditing(false);
      return;
    }
    setIsEditing(false);
    if (trimmed !== task.title) {
      await onEdit?.(task.quadrant, task.id, trimmed);
    }
  }

  function handleEditKeyDown(event) {
    event.stopPropagation();
    if (event.key === 'Enter') {
      event.preventDefault();
      commitEdit();
    } else if (event.key === 'Escape') {
      setDraft(task.title);
      setIsEditing(false);
    }
  }

  const completed = Boolean(task.is_completed);
  const pending = Boolean(task.isPending);

  return (
    <div
      className={`group flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-all ${
        isOverlay
          ? 'border-sky-300 bg-white shadow-[0_14px_34px_-12px_rgba(30,58,95,0.24)] ring-2 ring-sky-200/70'
          : isDragging
          ? 'border-dashed border-sky-300 bg-sky-50/70 opacity-45'
          : completed
          ? 'border-[#E2EEFA] bg-[#F7FBFF] hover:border-[#CFE2F7]'
          : 'border-[#DCEBFA] bg-white shadow-[0_1px_2px_rgba(30,58,95,0.03)] hover:border-sky-300/90 hover:shadow-[0_3px_10px_-6px_rgba(30,58,95,0.16)]'
      }`}
    >
      {/* Drag handle */}
      <button
        type="button"
        aria-label={`Reorder task ${index + 1}`}
        disabled={pending || isEditing}
        {...dragHandleProps}
        className={`flex h-6 w-5 shrink-0 items-center justify-center rounded-md text-[#9BB4CE] transition-colors ${
          pending || isEditing
            ? 'cursor-default opacity-35'
            : 'cursor-grab hover:bg-[#EEF6FF] hover:text-sky-600 active:cursor-grabbing'
        }`}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      {/* Auto-number starting from 1 */}
      <span
        className={`w-6 shrink-0 select-none text-right text-xs font-semibold tabular-nums ${
          completed ? 'text-[#9BB2C9]' : 'text-[#5A7B9E]'
        }`}
      >
        {index + 1}.
      </span>

      {/* Checkbox */}
      <button
        type="button"
        role="checkbox"
        aria-checked={completed}
        aria-label={completed ? `Mark "${task.title}" incomplete` : `Mark "${task.title}" complete`}
        disabled={pending}
        onClick={() => onToggle?.(task.quadrant, task.id)}
        className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[5px] border transition-colors focus:outline-none focus:ring-2 focus:ring-sky-200 ${
          completed
            ? 'border-sky-500 bg-sky-500 text-white'
            : 'border-[#BBD5F1] bg-white text-transparent hover:border-sky-400'
        } ${pending ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}
      >
        <Check className="h-3 w-3" strokeWidth={3} />
      </button>

      {/* Title or inline edit input */}
      <div className="min-w-0 flex-1">
        {isEditing ? (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleEditKeyDown}
            onBlur={commitEdit}
            aria-label="Edit task title"
            className="w-full rounded-lg border border-sky-300 bg-[#F8FBFF] px-2 py-0.5 text-sm text-[#1E3A5F] outline-none ring-2 ring-sky-100"
          />
        ) : (
          <p
            onDoubleClick={() => {
              if (!pending && !isOverlay) setIsEditing(true);
            }}
            className={`truncate text-sm leading-snug transition-colors ${
              completed ? 'text-[#8FA8C2] line-through decoration-[#9BB4CE]' : 'text-[#1E3A5F]'
            }`}
            title={task.title}
          >
            {task.title}
          </p>
        )}
      </div>

      {/* Inline Edit / Delete controls */}
      {!isOverlay && (
        <div
          className={`flex shrink-0 items-center gap-0.5 transition-opacity ${
            isEditing
              ? 'opacity-100'
              : 'opacity-75 sm:opacity-55 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
          }`}
        >
          {isEditing ? (
            <>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={commitEdit}
                aria-label="Save task"
                title="Save"
                className="rounded-lg p-1.5 text-sky-600 transition-colors hover:bg-sky-50"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setDraft(task.title);
                  setIsEditing(false);
                }}
                aria-label="Cancel editing"
                title="Cancel"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => setIsEditing(true)}
                aria-label={`Edit "${task.title}"`}
                title="Edit"
                className="rounded-lg p-1.5 text-[#6E8AA7] transition-colors hover:bg-[#EDF5FF] hover:text-sky-700 disabled:cursor-wait disabled:opacity-40"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => onDelete?.(task.quadrant, task.id)}
                aria-label={`Delete "${task.title}"`}
                title="Delete"
                className="rounded-lg p-1.5 text-[#859EB8] transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-wait disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function TaskItem({ task, index, onToggle, onEdit, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: Boolean(task.isPending),
    data: {
      type: 'task',
      quadrant: task.quadrant,
      task,
    },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <TaskRowContent
        task={task}
        index={index}
        isDragging={isDragging}
        dragHandleProps={{ ...attributes, ...listeners }}
        onToggle={onToggle}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </div>
  );
}
