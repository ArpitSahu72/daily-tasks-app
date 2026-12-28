import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Bell, BellOff, CheckSquare, Loader2, LogOut } from 'lucide-react';
import { ALL_QUADRANT_IDS, QUADRANT_IDS, QUADRANT_MAP } from '../constants/quadrants';
import { useTasks } from '../hooks/useTasks';
import { supabase } from '../lib/supabase';
import { QuadrantSection } from './QuadrantSection';
import { TaskRowContent } from './TaskItem';

function customCollisionDetection(args) {
  const pointerCollisions = pointerWithin(args);
  if (pointerCollisions.length > 0) {
    // Prefer colliding directly with a task item inside a quadrant
    const taskCollision = pointerCollisions.find(
      (collision) => !ALL_QUADRANT_IDS.includes(collision.id)
    );
    if (taskCollision) {
      return [taskCollision];
    }
    return pointerCollisions;
  }

  const rectCollisions = rectIntersection(args);
  if (rectCollisions.length > 0) {
    return rectCollisions;
  }

  return closestCenter(args);
}

export function Dashboard({ user, onSignOut, onNotify }) {
  const handleError = useCallback(
    (message) => {
      onNotify?.({ type: 'error', message });
    },
    [onNotify]
  );

  const {
    tasksByQuadrant,
    loading,
    isSyncing,
    addTask,
    toggleTask,
    editTaskTitle,
    deleteTask,
    startDrag,
    previewDragMove,
    finishDrag,
    cancelDrag,
  } = useTasks(user?.id, handleError);

  const [activeTaskId, setActiveTaskId] = useState(null);
  const [signingOut, setSigningOut] = useState(false);
  const [remindersEnabled, setRemindersEnabled] = useState(
    user?.user_metadata?.email_reminders !== false
  );
  const [updatingReminders, setUpdatingReminders] = useState(false);

  useEffect(() => {
    setRemindersEnabled(user?.user_metadata?.email_reminders !== false);
  }, [user?.user_metadata?.email_reminders]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeTaskMeta = useMemo(() => {
    if (!activeTaskId) return null;
    for (const quadrant of ALL_QUADRANT_IDS) {
      const idx = tasksByQuadrant[quadrant].findIndex((t) => t.id === activeTaskId);
      if (idx !== -1) {
        return { task: tasksByQuadrant[quadrant][idx], index: idx };
      }
    }
    return null;
  }, [activeTaskId, tasksByQuadrant]);

  function handleDragStart(event) {
    setActiveTaskId(event.active.id);
    startDrag();
  }

  function handleDragOver(event) {
    const { active, over } = event;
    if (!over) return;

    const translated = active.rect.current.translated;
    const activeCenterY = translated
      ? translated.top + translated.height / 2
      : 0;
    const isBelowOverItem =
      activeCenterY > over.rect.top + over.rect.height / 2;

    previewDragMove(active.id, over.id, isBelowOverItem);
  }

  async function handleDragEnd(event) {
    const { active, over } = event;
    setActiveTaskId(null);
    await finishDrag(active.id, over?.id ?? null);
  }

  function handleDragCancel() {
    setActiveTaskId(null);
    cancelDrag();
  }

  async function handleToggleReminders() {
    if (!supabase) {
      onNotify?.({
        type: 'error',
        message: 'Supabase is not configured. Unable to update reminder settings.',
      });
      return;
    }

    const nextEnabled = !remindersEnabled;
    setUpdatingReminders(true);
    setRemindersEnabled(nextEnabled);

    try {
      const { error } = await supabase.auth.updateUser({
        data: { email_reminders: nextEnabled },
      });

      if (error) {
        setRemindersEnabled(!nextEnabled);
        onNotify?.({
          type: 'error',
          message: error.message || 'Failed to update email reminder preference.',
        });
        return;
      }

      onNotify?.({
        type: 'success',
        message: nextEnabled
          ? 'Daily email reminders turned on.'
          : 'Daily email reminders turned off.',
      });
    } catch (err) {
      setRemindersEnabled(!nextEnabled);
      onNotify?.({
        type: 'error',
        message: err?.message || 'Failed to update email reminder preference.',
      });
    } finally {
      setUpdatingReminders(false);
    }
  }

  async function handleLogoutClick() {
    setSigningOut(true);
    try {
      const { error } = await onSignOut();
      if (error) {
        onNotify?.({ type: 'error', message: error.message || 'Failed to log out.' });
      }
    } finally {
      setSigningOut(false);
    }
  }

  const userName = user?.user_metadata?.name?.trim();

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F9FF] text-[#1E3A5F] md:h-screen md:overflow-hidden">
      {/* Thin top bar */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-[#C8E0F8] bg-white px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 ring-1 ring-sky-200/80">
            <CheckSquare className="h-3.5 w-3.5 text-sky-600" strokeWidth={2.4} />
          </div>
          <span className="truncate text-sm font-semibold tracking-tight text-[#1E3A5F] sm:text-[15px]">
            Daily Task
          </span>
          {isSyncing && (
            <span className="hidden items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-600 sm:inline-flex">
              <Loader2 className="h-3 w-3 animate-spin" />
              Saving…
            </span>
          )}
        </div>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span
            className="max-w-[140px] truncate text-xs font-medium text-[#355477] sm:max-w-[240px]"
            title={user?.email}
          >
            {userName ? `Hey ${userName}` : user?.email}
          </span>
          <button
            type="button"
            onClick={handleToggleReminders}
            disabled={updatingReminders}
            aria-pressed={remindersEnabled}
            aria-label={
              remindersEnabled
                ? 'Daily email reminders are on. Click to turn off.'
                : 'Daily email reminders are off. Click to turn on.'
            }
            title={
              remindersEnabled
                ? 'Daily email reminders: ON (click to turn off)'
                : 'Daily email reminders: OFF (click to turn on)'
            }
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:opacity-60 ${
              remindersEnabled
                ? 'border-sky-200 bg-sky-50 text-sky-700 hover:border-sky-300 hover:bg-sky-100/80'
                : 'border-[#D0E3F8] bg-[#F7FBFF] text-[#5A7592] hover:border-sky-300 hover:bg-[#EAF3FF] hover:text-[#2A4A6E]'
            }`}
          >
            {updatingReminders ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : remindersEnabled ? (
              <Bell className="h-3.5 w-3.5" />
            ) : (
              <BellOff className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {remindersEnabled ? 'Reminders on' : 'Reminders off'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleLogoutClick}
            disabled={signingOut}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D0E3F8] bg-[#F7FBFF] px-3 py-1.5 text-xs font-medium text-[#2A4A6E] transition hover:border-sky-300 hover:bg-[#EAF3FF] focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </header>

      {/* Main 3-quadrant full-viewport workspace */}
      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm text-[#5A7592]">
          <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
          <span>Loading your tasks…</span>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={customCollisionDetection}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <main className="flex min-h-0 flex-1 flex-col">
            {/* Top half (50% height, full width): Most Important */}
            <QuadrantSection
              quadrant={QUADRANT_MAP[QUADRANT_IDS.MOST_IMPORTANT]}
              tasks={tasksByQuadrant[QUADRANT_IDS.MOST_IMPORTANT]}
              onAddTask={addTask}
              onToggleTask={toggleTask}
              onEditTask={editTaskTitle}
              onDeleteTask={deleteTask}
              className="border-b border-[#C8E0F8] md:basis-1/2"
            />

            {/* Bottom half (50% height, split vertically down the middle) */}
            <div className="grid min-h-0 flex-1 grid-cols-1 md:basis-1/2 md:grid-cols-2">
              <QuadrantSection
                quadrant={QUADRANT_MAP[QUADRANT_IDS.LESS_IMPORTANT]}
                tasks={tasksByQuadrant[QUADRANT_IDS.LESS_IMPORTANT]}
                onAddTask={addTask}
                onToggleTask={toggleTask}
                onEditTask={editTaskTitle}
                onDeleteTask={deleteTask}
                className="border-b border-[#C8E0F8] md:border-r md:border-b-0"
              />
              <QuadrantSection
                quadrant={QUADRANT_MAP[QUADRANT_IDS.CAN_SKIP]}
                tasks={tasksByQuadrant[QUADRANT_IDS.CAN_SKIP]}
                onAddTask={addTask}
                onToggleTask={toggleTask}
                onEditTask={editTaskTitle}
                onDeleteTask={deleteTask}
              />
            </div>
          </main>

          <DragOverlay dropAnimation={{ duration: 160, easing: 'ease' }}>
            {activeTaskMeta ? (
              <div className="max-w-xl cursor-grabbing">
                <TaskRowContent
                  task={activeTaskMeta.task}
                  index={activeTaskMeta.index}
                  isOverlay
                />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}
    </div>
  );
}
