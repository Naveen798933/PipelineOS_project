import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  CheckSquare,
  Square,
  Calendar,
  RefreshCw,
} from 'lucide-react';

interface Task {
  _id: string;
  title: string;
  dueDate: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Pending' | 'Completed';
  assignedTo: { _id: string; name: string };
  recurrence: 'Daily' | 'Weekly' | 'Monthly' | 'None';
}

export const TasksPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const isViewer = currentUser?.role === 'Viewer';

  // Filters
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [priorityFilter, setPriorityFilter] = useState('');

  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formPriority, setFormPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [formAssignedTo, setFormAssignedTo] = useState('');
  const [formRecurrence, setFormRecurrence] = useState<'Daily' | 'Weekly' | 'Monthly' | 'None'>('None');

  // Queries
  const { data: tasksData, isLoading, isError } = useQuery({
    queryKey: ['tasks', statusFilter, priorityFilter],
    queryFn: async () => {
      const response = await api.get('/tasks', {
        params: { status: statusFilter || undefined, priority: priorityFilter || undefined },
      });
      return response.data.data;
    },
  });

  const { data: usersList } = useQuery({
    queryKey: ['usersList'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data.data;
    },
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      return api.post('/tasks', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setCreateOpen(false);
      resetForm();
    },
  });

  const editMutation = useMutation({
    mutationFn: async (payload: any) => {
      return api.put(`/tasks/${activeTask?._id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setEditOpen(false);
      resetForm();
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'Pending' | 'Completed' }) => {
      return api.put(`/tasks/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/tasks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const resetForm = () => {
    setFormTitle('');
    setFormDueDate('');
    setFormPriority('Medium');
    setFormAssignedTo('');
    setFormRecurrence('None');
  };

  const openEdit = (task: Task) => {
    setActiveTask(task);
    setFormTitle(task.title);
    setFormDueDate(task.dueDate.split('T')[0]);
    setFormPriority(task.priority);
    setFormAssignedTo(task.assignedTo?._id || '');
    setFormRecurrence(task.recurrence);
    setEditOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      title: formTitle,
      dueDate: formDueDate,
      priority: formPriority,
      assignedTo: formAssignedTo,
      recurrence: formRecurrence,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    editMutation.mutate({
      title: formTitle,
      dueDate: formDueDate,
      priority: formPriority,
      assignedTo: formAssignedTo,
      recurrence: formRecurrence,
    });
  };

  // Helper to check if task is overdue
  const isOverdue = (dueDateStr: string, status: string) => {
    if (status === 'Completed') return false;
    const due = new Date(dueDateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return due < today;
  };

  return (
    <div className="space-y-6">
      {/* HEADER PANEL */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-teal-700 dark:from-white dark:via-slate-100 dark:to-teal-400 bg-clip-text text-transparent">
            Task Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">Organize operational lists, deadlines and responsibilities</p>
        </div>

        <div>
          {!isViewer && (
            <button
              onClick={() => {
                resetForm();
                setCreateOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-teal-500/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </button>
          )}
        </div>
      </div>

      {/* FILTER BOX */}
      <div className="glass-panel rounded-2xl p-4 border-subtle grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        {/* Status Filter buttons */}
        <div className="flex gap-2">
          {['Pending', 'Completed', ''].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-1.5 rounded-xl text-xs font-semibold border transition ${
                statusFilter === st
                  ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30'
                  : 'border-subtle hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-500'
              }`}
            >
              {st === '' ? 'All Status' : st}
            </button>
          ))}
        </div>

        {/* Priority Filter select */}
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>
      </div>

      {/* TASKS LIST */}
      {isLoading ? (
        <div className="space-y-3.5 animate-pulse-subtle">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 glass-panel rounded-2xl"></div>
          ))}
        </div>
      ) : isError || !tasksData ? (
        <div className="glass-panel rounded-2xl p-8 text-center border-subtle">
          <p className="text-red-500 font-semibold">Failed to fetch task list.</p>
        </div>
      ) : tasksData.tasks.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border-subtle">
          <CheckSquare className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold">No tasks found</h3>
          <p className="text-sm text-slate-400 mt-1">Great job! You have cleared your task backlog.</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl border-subtle divide-y divide-subtle">
          {tasksData.tasks.map((task: Task) => {
            const overdue = isOverdue(task.dueDate, task.status);

            return (
              <div
                key={task._id}
                className="p-4 flex items-center justify-between gap-4 hover:bg-slate-100/10 dark:hover:bg-slate-900/10 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Status Toggle Box */}
                  {!isViewer ? (
                    <button
                      onClick={() =>
                        toggleStatusMutation.mutate({
                          id: task._id,
                          status: task.status === 'Pending' ? 'Completed' : 'Pending',
                        })
                      }
                      className="text-slate-400 hover:text-teal-500 transition-colors flex-shrink-0"
                    >
                      {task.status === 'Completed' ? (
                        <CheckSquare className="w-5 h-5 text-teal-500" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </button>
                  ) : (
                    <div className="text-slate-300 dark:text-slate-800">
                      {task.status === 'Completed' ? (
                        <CheckSquare className="w-5 h-5" />
                      ) : (
                        <Square className="w-5 h-5" />
                      )}
                    </div>
                  )}

                  <div className="min-w-0">
                    <p
                      className={`font-semibold text-sm truncate ${
                        task.status === 'Completed' ? 'line-through text-slate-400 font-medium' : ''
                      }`}
                    >
                      {task.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span className={overdue ? 'text-red-500 font-bold' : ''}>
                          Due {new Date(task.dueDate).toLocaleDateString()}
                          {overdue && ' (Overdue)'}
                        </span>
                      </span>
                      {task.recurrence !== 'None' && (
                        <span className="flex items-center gap-1 text-teal-600 dark:text-teal-400">
                          <RefreshCw className="w-3 h-3" />
                          <span>{task.recurrence}</span>
                        </span>
                      )}
                      <span>Assigned to {task.assignedTo?.name || 'Unassigned'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase ${
                      task.priority === 'High'
                        ? 'bg-red-500/10 text-red-500'
                        : task.priority === 'Medium'
                        ? 'bg-amber-500/10 text-amber-500'
                        : 'bg-slate-500/10 text-slate-500'
                    }`}
                  >
                    {task.priority}
                  </span>

                  {!isViewer && (
                    <div className="flex items-center gap-1 border-l border-subtle pl-3">
                      <button
                        onClick={() => openEdit(task)}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-teal-500 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Delete task?')) {
                            deleteMutation.mutate(task._id);
                          }
                        }}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-red-500 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE TASK MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Add Task Card</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Follow up on proposal contract"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Priority</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Recurrence Rule</label>
                  <select
                    value={formRecurrence}
                    onChange={(e) => setFormRecurrence(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="None">None (One-off)</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Assign User</label>
                  <select
                    required
                    value={formAssignedTo}
                    onChange={(e) => setFormAssignedTo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Select Rep</option>
                    {usersList?.map((u: any) => (
                      <option key={u._id} value={u._id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow transition duration-200 cursor-pointer"
              >
                {createMutation.isPending ? 'Adding task...' : 'Add Task'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TASK MODAL */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setEditOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Edit Task</h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Task Title</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={formDueDate}
                    onChange={(e) => setFormDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Priority</label>
                  <select
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Recurrence Rule</label>
                  <select
                    value={formRecurrence}
                    onChange={(e) => setFormRecurrence(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="None">None (One-off)</option>
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Assign User</label>
                  <select
                    required
                    value={formAssignedTo}
                    onChange={(e) => setFormAssignedTo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Select Rep</option>
                    {usersList?.map((u: any) => (
                      <option key={u._id} value={u._id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={editMutation.isPending}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow transition duration-200 cursor-pointer"
              >
                {editMutation.isPending ? 'Saving changes...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
