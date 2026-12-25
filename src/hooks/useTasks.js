import { useCallback, useEffect, useRef, useState } from 'react';
import { arrayMove } from '@dnd-kit/sortable';
import { ALL_QUADRANT_IDS, QUADRANT_IDS } from '../constants/quadrants';
import {
  deleteTaskRecord,
  fetchTasks,
  insertTask,
  persistTaskPositions,
  updateTaskRecord,
} from '../lib/tasksApi';

export function createEmptyGroups() {
  return {
    [QUADRANT_IDS.MOST_IMPORTANT]: [],
    [QUADRANT_IDS.LESS_IMPORTANT]: [],
    [QUADRANT_IDS.CAN_SKIP]: [],
  };
}

function groupAndReindexTasks(rows) {
  const groups = createEmptyGroups();

  for (const row of rows) {
    const targetQuadrant = ALL_QUADRANT_IDS.includes(row.quadrant)
      ? row.quadrant
      : QUADRANT_IDS.MOST_IMPORTANT;
    groups[targetQuadrant].push(row);
  }

  for (const quadrant of ALL_QUADRANT_IDS) {
    groups[quadrant] = groups[quadrant]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((task, idx) => ({ ...task, quadrant, position: idx + 1 }));
  }

  return groups;
}

function reindexQuadrant(list, quadrant) {
  return list.map((task, index) => ({
    ...task,
    quadrant,
    position: index + 1,
  }));
}

function cloneGroups(groups) {
  return {
    [QUADRANT_IDS.MOST_IMPORTANT]: groups[QUADRANT_IDS.MOST_IMPORTANT].map((t) => ({ ...t })),
    [QUADRANT_IDS.LESS_IMPORTANT]: groups[QUADRANT_IDS.LESS_IMPORTANT].map((t) => ({ ...t })),
    [QUADRANT_IDS.CAN_SKIP]: groups[QUADRANT_IDS.CAN_SKIP].map((t) => ({ ...t })),
  };
}

function findTaskQuadrant(groups, id) {
  if (ALL_QUADRANT_IDS.includes(id)) return id;
  for (const quadrant of ALL_QUADRANT_IDS) {
    if (groups[quadrant].some((task) => task.id === id)) {
      return quadrant;
    }
  }
  return null;
}

function getChangedPositionUpdates(previousGroups, nextGroups) {
  const previousMap = new Map();
  for (const quadrant of ALL_QUADRANT_IDS) {
    for (const task of previousGroups[quadrant]) {
      if (!task.isPending) {
        previousMap.set(task.id, { quadrant: task.quadrant, position: task.position });
      }
    }
  }

  const updates = [];
  for (const quadrant of ALL_QUADRANT_IDS) {
    for (const task of nextGroups[quadrant]) {
      if (task.isPending) continue;
      const prev = previousMap.get(task.id);
      if (!prev || prev.quadrant !== task.quadrant || prev.position !== task.position) {
        updates.push({
          id: task.id,
          quadrant: task.quadrant,
          position: task.position,
        });
      }
    }
  }

  return updates;
}

export function useTasks(userId, onError) {
  const [tasksByQuadrant, setTasksByQuadrant] = useState(createEmptyGroups);
  const [loading, setLoading] = useState(Boolean(userId));
  const [syncingCount, setSyncingCount] = useState(0);

  const tasksRef = useRef(tasksByQuadrant);
  const dragSnapshotRef = useRef(null);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const commitGroups = useCallback((nextGroups) => {
    tasksRef.current = nextGroups;
    setTasksByQuadrant(nextGroups);
  }, []);

  const reportError = useCallback((message, error) => {
    console.error(message, error);
    const detail = error?.message ? `: ${error.message}` : '';
    onErrorRef.current?.(`${message}${detail}`);
  }, []);

  const withSyncing = useCallback(async (work) => {
    setSyncingCount((count) => count + 1);
    try {
      return await work();
    } finally {
      setSyncingCount((count) => Math.max(0, count - 1));
    }
  }, []);

  const loadTasks = useCallback(async () => {
    if (!userId) {
      commitGroups(createEmptyGroups());
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const rows = await fetchTasks(userId);
      commitGroups(groupAndReindexTasks(rows));
    } catch (error) {
      reportError('Could not load your tasks', error);
    } finally {
      setLoading(false);
    }
  }, [userId, commitGroups, reportError]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const addTask = useCallback(
    async (quadrant, rawTitle) => {
      const title = rawTitle.trim();
      if (!title || !userId) return false;

      const tempId = `temp-${crypto.randomUUID ? crypto.randomUUID() : Date.now() + Math.random()}`;
      const current = tasksRef.current;
      const position = current[quadrant].length + 1;

      const optimisticTask = {
        id: tempId,
        user_id: userId,
        title,
        quadrant,
        is_completed: false,
        position,
        created_at: new Date().toISOString(),
        isPending: true,
      };

      const nextGroups = {
        ...current,
        [quadrant]: [...current[quadrant], optimisticTask],
      };
      commitGroups(nextGroups);

      try {
        const saved = await withSyncing(() =>
          insertTask({ userId, title, quadrant, position })
        );

        const latest = tasksRef.current;
        const replaced = {
          ...latest,
          [quadrant]: latest[quadrant].map((task) =>
            task.id === tempId ? { ...saved, position: task.position } : task
          ),
        };
        commitGroups(replaced);
        return true;
      } catch (error) {
        const latest = tasksRef.current;
        const reverted = {
          ...latest,
          [quadrant]: reindexQuadrant(
            latest[quadrant].filter((task) => task.id !== tempId),
            quadrant
          ),
        };
        commitGroups(reverted);
        reportError('Failed to save task', error);
        return false;
      }
    },
    [userId, commitGroups, withSyncing, reportError]
  );

  const toggleTask = useCallback(
    async (quadrant, taskId) => {
      if (!userId) return;
      const current = tasksRef.current;
      const target = current[quadrant]?.find((t) => t.id === taskId);
      if (!target || target.isPending) return;

      const nextCompleted = !target.is_completed;
      const nextGroups = {
        ...current,
        [quadrant]: current[quadrant].map((t) =>
          t.id === taskId ? { ...t, is_completed: nextCompleted } : t
        ),
      };
      commitGroups(nextGroups);

      try {
        await withSyncing(() =>
          updateTaskRecord(taskId, userId, { is_completed: nextCompleted })
        );
      } catch (error) {
        const latest = tasksRef.current;
        const reverted = {
          ...latest,
          [quadrant]: latest[quadrant].map((t) =>
            t.id === taskId ? { ...t, is_completed: target.is_completed } : t
          ),
        };
        commitGroups(reverted);
        reportError('Failed to update task status', error);
      }
    },
    [userId, commitGroups, withSyncing, reportError]
  );

  const editTaskTitle = useCallback(
    async (quadrant, taskId, rawTitle) => {
      const title = rawTitle.trim();
      if (!userId || !title) return false;

      const current = tasksRef.current;
      const target = current[quadrant]?.find((t) => t.id === taskId);
      if (!target || target.isPending) return false;
      if (target.title === title) return true;

      const nextGroups = {
        ...current,
        [quadrant]: current[quadrant].map((t) =>
          t.id === taskId ? { ...t, title } : t
        ),
      };
      commitGroups(nextGroups);

      try {
        await withSyncing(() => updateTaskRecord(taskId, userId, { title }));
        return true;
      } catch (error) {
        const latest = tasksRef.current;
        const reverted = {
          ...latest,
          [quadrant]: latest[quadrant].map((t) =>
            t.id === taskId ? { ...t, title: target.title } : t
          ),
        };
        commitGroups(reverted);
        reportError('Failed to update task title', error);
        return false;
      }
    },
    [userId, commitGroups, withSyncing, reportError]
  );

  const deleteTask = useCallback(
    async (quadrant, taskId) => {
      if (!userId) return;
      const current = tasksRef.current;
      const target = current[quadrant]?.find((t) => t.id === taskId);
      if (!target || target.isPending) return;

      const snapshot = cloneGroups(current);
      const nextList = reindexQuadrant(
        current[quadrant].filter((t) => t.id !== taskId),
        quadrant
      );
      const nextGroups = {
        ...current,
        [quadrant]: nextList,
      };
      commitGroups(nextGroups);

      const positionUpdates = getChangedPositionUpdates(snapshot, nextGroups).filter(
        (u) => u.id !== taskId
      );

      try {
        await withSyncing(async () => {
          await deleteTaskRecord(taskId, userId);
          if (positionUpdates.length > 0) {
            await persistTaskPositions(userId, positionUpdates);
          }
        });
      } catch (error) {
        commitGroups(snapshot);
        reportError('Failed to delete task', error);
      }
    },
    [userId, commitGroups, withSyncing, reportError]
  );

  const startDrag = useCallback(() => {
    dragSnapshotRef.current = cloneGroups(tasksRef.current);
  }, []);

  const previewDragMove = useCallback(
    (activeId, overId, isBelowOverItem = false) => {
      if (!overId || activeId === overId) return;
      const current = tasksRef.current;
      const sourceQuadrant = findTaskQuadrant(current, activeId);
      const destQuadrant = findTaskQuadrant(current, overId);

      if (!sourceQuadrant || !destQuadrant || sourceQuadrant === destQuadrant) {
        return;
      }

      const sourceItems = current[sourceQuadrant];
      const destItems = current[destQuadrant];
      const activeIndex = sourceItems.findIndex((item) => item.id === activeId);
      if (activeIndex === -1) return;

      const [movedItem] = sourceItems.slice(activeIndex, activeIndex + 1);
      const nextSource = reindexQuadrant(
        sourceItems.filter((item) => item.id !== activeId),
        sourceQuadrant
      );

      let insertIndex;
      if (ALL_QUADRANT_IDS.includes(overId)) {
        insertIndex = destItems.length;
      } else {
        const overIndex = destItems.findIndex((item) => item.id === overId);
        if (overIndex === -1) {
          insertIndex = destItems.length;
        } else {
          insertIndex = overIndex + (isBelowOverItem ? 1 : 0);
        }
      }

      const nextDestRaw = [
        ...destItems.slice(0, insertIndex),
        { ...movedItem, quadrant: destQuadrant },
        ...destItems.slice(insertIndex),
      ];
      const nextDest = reindexQuadrant(nextDestRaw, destQuadrant);

      commitGroups({
        ...current,
        [sourceQuadrant]: nextSource,
        [destQuadrant]: nextDest,
      });
    },
    [commitGroups]
  );

  const finishDrag = useCallback(
    async (activeId, overId) => {
      const snapshot = dragSnapshotRef.current;
      dragSnapshotRef.current = null;

      if (!snapshot) return;

      let nextGroups = tasksRef.current;

      if (overId) {
        const activeQuadrant = findTaskQuadrant(nextGroups, activeId);
        const overQuadrant = findTaskQuadrant(nextGroups, overId);

        if (activeQuadrant && overQuadrant && activeQuadrant === overQuadrant) {
          const items = nextGroups[activeQuadrant];
          const oldIndex = items.findIndex((item) => item.id === activeId);
          const newIndex = ALL_QUADRANT_IDS.includes(overId)
            ? items.length - 1
            : items.findIndex((item) => item.id === overId);

          if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
            nextGroups = {
              ...nextGroups,
              [activeQuadrant]: reindexQuadrant(
                arrayMove(items, oldIndex, newIndex),
                activeQuadrant
              ),
            };
            commitGroups(nextGroups);
          }
        }
      }

      const updates = getChangedPositionUpdates(snapshot, nextGroups);
      if (!updates.length || !userId) return;

      try {
        await withSyncing(() => persistTaskPositions(userId, updates));
      } catch (error) {
        commitGroups(snapshot);
        reportError('Failed to save task order', error);
      }
    },
    [userId, commitGroups, withSyncing, reportError]
  );

  const cancelDrag = useCallback(() => {
    if (dragSnapshotRef.current) {
      commitGroups(dragSnapshotRef.current);
      dragSnapshotRef.current = null;
    }
  }, [commitGroups]);

  return {
    tasksByQuadrant,
    loading,
    isSyncing: syncingCount > 0,
    loadTasks,
    addTask,
    toggleTask,
    editTaskTitle,
    deleteTask,
    startDrag,
    previewDragMove,
    finishDrag,
    cancelDrag,
  };
}
