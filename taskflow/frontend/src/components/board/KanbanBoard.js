import React, { useState, useCallback } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus } from 'lucide-react';
import { taskAPI } from '../../services/api';
import TaskCard from './TaskCard';
import TaskModal from './TaskModal';
import CreateTaskModal from './CreateTaskModal';
import toast from 'react-hot-toast';
import './KanbanBoard.css';

export default function KanbanBoard({ project, tasks: initialTasks, onTasksChange, members }) {
  const [tasks, setTasks]             = useState(initialTasks);
  const [selectedTask, setSelectedTask] = useState(null);
  const [createCol, setCreateCol]     = useState(null); // column id to create task in

  // Keep in sync when parent refreshes
  React.useEffect(() => { setTasks(initialTasks); }, [initialTasks]);

  // Group tasks by column
  const tasksByColumn = (project.columns || []).reduce((acc, col) => {
    acc[col.id] = tasks
      .filter((t) => t.status === col.id)
      .sort((a, b) => a.order - b.order);
    return acc;
  }, {});

  const onDragEnd = useCallback(async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    // Build new task list with updated statuses and orders
    const newTasks = [...tasks];
    const draggedIdx = newTasks.findIndex((t) => t._id === draggableId);
    if (draggedIdx === -1) return;

    const dragged = { ...newTasks[draggedIdx], status: destination.droppableId };
    newTasks.splice(draggedIdx, 1);

    // Insert at the right position in the destination column
    const destColTasks = newTasks
      .filter((t) => t.status === destination.droppableId)
      .sort((a, b) => a.order - b.order);
    destColTasks.splice(destination.index, 0, dragged);

    // Re-assign orders for the affected column
    const reordered = destColTasks.map((t, i) => ({ ...t, order: i }));

    // Merge back into full task list
    const merged = newTasks.filter((t) => t.status !== destination.droppableId);
    const final  = [...merged, ...reordered].sort((a, b) => a.order - b.order);

    setTasks(final);
    onTasksChange && onTasksChange(final);

    // Persist reorder to backend
    try {
      await taskAPI.reorder({
        projectId: project._id,
        tasks: reordered.map(({ _id, status, order }) => ({ _id, status, order })),
      });
    } catch {
      toast.error('Failed to save task order');
      setTasks(initialTasks); // revert
    }
  }, [tasks, initialTasks, project._id, onTasksChange]);

  const handleTaskCreated = (task) => {
    setTasks((prev) => [...prev, task]);
    onTasksChange && onTasksChange([...tasks, task]);
    setCreateCol(null);
  };

  const handleTaskUpdated = (updatedTask) => {
    setTasks((prev) => prev.map((t) => t._id === updatedTask._id ? updatedTask : t));
  };

  const handleTaskDeleted = (taskId) => {
    setTasks((prev) => prev.filter((t) => t._id !== taskId));
    setSelectedTask(null);
  };

  return (
    <>
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="kanban-board">
          {(project.columns || []).map((col) => (
            <div key={col.id} className="kanban-column">
              {/* Column header */}
              <div className="column-header">
                <div className="column-title-row">
                  <span className="column-dot" style={{ background: col.color }} />
                  <h3 className="column-title">{col.name}</h3>
                  <span className="column-count">{tasksByColumn[col.id]?.length || 0}</span>
                </div>
                <button
                  className="btn btn-ghost btn-icon column-add-btn"
                  title="Add task"
                  onClick={() => setCreateCol(col.id)}
                >
                  <Plus size={15} />
                </button>
              </div>

              {/* Droppable task list */}
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    className={`column-tasks ${snapshot.isDraggingOver ? 'drag-over' : ''}`}
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                  >
                    {(tasksByColumn[col.id] || []).map((task, index) => (
                      <Draggable key={task._id} draggableId={task._id} index={index}>
                        {(prov, snap) => (
                          <div
                            ref={prov.innerRef}
                            {...prov.draggableProps}
                            {...prov.dragHandleProps}
                            className={`task-drag-wrapper ${snap.isDragging ? 'dragging' : ''}`}
                          >
                            <TaskCard
                              task={task}
                              onClick={() => setSelectedTask(task)}
                            />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}

                    {/* Inline "add task" at bottom of empty column */}
                    {(tasksByColumn[col.id] || []).length === 0 && (
                      <button
                        className="column-empty-add"
                        onClick={() => setCreateCol(col.id)}
                      >
                        <Plus size={14} /> Add a task
                      </button>
                    )}
                  </div>
                )}
              </Droppable>
            </div>
          ))}
        </div>
      </DragDropContext>

      {/* Create task modal */}
      {createCol && (
        <CreateTaskModal
          projectId={project._id}
          defaultStatus={createCol}
          members={members}
          onClose={() => setCreateCol(null)}
          onCreated={handleTaskCreated}
        />
      )}

      {/* Task detail modal */}
      {selectedTask && (
        <TaskModal
          task={selectedTask}
          project={project}
          members={members}
          onClose={() => setSelectedTask(null)}
          onUpdated={handleTaskUpdated}
          onDeleted={handleTaskDeleted}
        />
      )}
    </>
  );
}
