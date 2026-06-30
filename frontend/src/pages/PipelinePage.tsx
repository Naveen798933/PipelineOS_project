import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Download,
  Building,
} from 'lucide-react';

interface Deal {
  _id: string;
  title: string;
  customer: { _id: string; company: string };
  stage: 'New' | 'Qualified' | 'Proposal' | 'Negotiation' | 'Won' | 'Lost';
  value: number;
  probability: number;
  expectedCloseDate: string;
  assignedTo?: { _id: string; name: string };
}

const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] as const;
type Stage = typeof STAGES[number];

const STAGE_PROBABILITIES: Record<Stage, number> = {
  New: 10,
  Qualified: 30,
  Proposal: 60,
  Negotiation: 80,
  Won: 100,
  Lost: 0,
};

export const PipelinePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const isViewer = currentUser?.role === 'Viewer';

  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState<Deal | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formCustomer, setFormCustomer] = useState('');
  const [formStage, setFormStage] = useState<Stage>('New');
  const [formValue, setFormValue] = useState(0);
  const [formProbability, setFormProbability] = useState(10);
  const [formCloseDate, setFormCloseDate] = useState('');
  const [formAssignedTo, setFormAssignedTo] = useState('');

  // Queries
  const { data: deals, isLoading, isError } = useQuery<Deal[]>({
    queryKey: ['deals'],
    queryFn: async () => {
      const response = await api.get('/deals');
      return response.data.data;
    },
  });

  const { data: customers } = useQuery({
    queryKey: ['customersListAll'],
    queryFn: async () => {
      // fetch customers list for dropdowns (limit 100)
      const response = await api.get('/customers', { params: { limit: 100 } });
      return response.data.data.customers;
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
      return api.post('/deals', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      setCreateOpen(false);
      resetForm();
    },
  });

  const editMutation = useMutation({
    mutationFn: async (payload: any) => {
      return api.put(`/deals/${activeDeal?._id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      setEditOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/deals/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
    },
  });

  const moveStageMutation = useMutation({
    mutationFn: async ({ id, stage, probability }: { id: string; stage: Stage; probability: number }) => {
      return api.put(`/deals/${id}`, { stage, probability });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
    },
  });

  const resetForm = () => {
    setFormTitle('');
    setFormCustomer('');
    setFormStage('New');
    setFormValue(0);
    setFormProbability(10);
    setFormCloseDate('');
    setFormAssignedTo('');
  };

  const openEdit = (deal: Deal) => {
    setActiveDeal(deal);
    setFormTitle(deal.title);
    setFormCustomer(deal.customer?._id || '');
    setFormStage(deal.stage);
    setFormValue(deal.value);
    setFormProbability(deal.probability);
    setFormCloseDate(deal.expectedCloseDate.split('T')[0]);
    setFormAssignedTo(deal.assignedTo?._id || '');
    setEditOpen(true);
  };

  // Drag and drop event handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    if (isViewer) return;
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (isViewer) return;
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, targetStage: Stage) => {
    if (isViewer) return;
    e.preventDefault();
    const dealId = e.dataTransfer.getData('text/plain');
    if (!dealId) return;

    const defaultProb = STAGE_PROBABILITIES[targetStage];
    moveStageMutation.mutate({ id: dealId, stage: targetStage, probability: defaultProb });
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      title: formTitle,
      customer: formCustomer,
      stage: formStage,
      value: formValue,
      probability: formProbability,
      expectedCloseDate: formCloseDate,
      assignedTo: formAssignedTo || undefined,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    editMutation.mutate({
      title: formTitle,
      customer: formCustomer,
      stage: formStage,
      value: formValue,
      probability: formProbability,
      expectedCloseDate: formCloseDate,
      assignedTo: formAssignedTo || undefined,
    });
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get('/reports/export?type=deals', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'pipelineos_deals_export.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Failed to export deals:', error);
    }
  };

  // Calculations for Stage summaries
  const getStageStats = (stage: Stage) => {
    const stageDeals = deals?.filter((d) => d.stage === stage) || [];
    const count = stageDeals.length;
    const value = stageDeals.reduce((sum, d) => sum + d.value, 0);
    const weightedValue = stageDeals.reduce((sum, d) => sum + d.value * (d.probability / 100), 0);
    return { count, value, weightedValue };
  };

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* HEADER PANEL */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 flex-shrink-0">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-teal-700 dark:from-white dark:via-slate-100 dark:to-teal-400 bg-clip-text text-transparent">
            Deals Pipeline
          </h1>
          <p className="text-sm text-slate-400 mt-1">Drag and drop opportunities to transition sales stages</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2 border border-subtle hover:bg-slate-100 dark:hover:bg-slate-900 rounded-xl text-sm font-semibold transition"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          {!isViewer && (
            <button
              onClick={() => {
                resetForm();
                setCreateOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white rounded-xl text-sm font-semibold shadow-lg shadow-teal-500/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Deal
            </button>
          )}
        </div>
      </div>

      {/* PIPELINE KANBAN BOARD */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 flex-1 overflow-hidden animate-pulse-subtle">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-[70vh] glass-panel rounded-2xl"></div>
          ))}
        </div>
      ) : isError || !deals ? (
        <div className="glass-panel rounded-2xl p-8 text-center border-subtle">
          <p className="text-red-500 font-semibold">Failed to fetch pipeline deals.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto flex gap-4 pb-4 select-none">
          {STAGES.map((stage) => {
            const { count, value, weightedValue } = getStageStats(stage);
            const stageDeals = deals.filter((d) => d.stage === stage);

            return (
              <div
                key={stage}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, stage)}
                className="w-72 flex-shrink-0 flex flex-col glass-panel rounded-2xl border-subtle p-3 h-[70vh]"
              >
                {/* Column Header */}
                <div className="pb-3 border-b border-subtle flex-shrink-0">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm tracking-wide">{stage}</span>
                    <span className="text-xs bg-slate-100 dark:bg-slate-900 px-2 py-0.5 rounded-full font-bold">
                      {count}
                    </span>
                  </div>
                  <div className="mt-2 text-xs flex justify-between text-slate-400">
                    <span>Val: ${value.toLocaleString()}</span>
                    <span className="text-emerald-500 font-medium">
                      Wt: ${Math.round(weightedValue).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Cards List */}
                <div className="flex-1 overflow-y-auto mt-3.5 space-y-3 pr-1">
                  {stageDeals.length === 0 ? (
                    <div className="h-24 border-2 border-dashed border-subtle/50 rounded-xl flex items-center justify-center text-xs text-slate-400">
                      Drag deals here
                    </div>
                  ) : (
                    stageDeals.map((deal) => (
                      <div
                        key={deal._id}
                        draggable={!isViewer}
                        onDragStart={(e) => handleDragStart(e, deal._id)}
                        className={`p-4 bg-slate-100/40 dark:bg-slate-900/40 border border-subtle rounded-xl shadow-sm transition ${
                          !isViewer ? 'cursor-grab active:cursor-grabbing hover:border-teal-500/50 hover:shadow' : ''
                        }`}
                      >
                        <h4 className="font-bold text-xs leading-normal truncate">{deal.title}</h4>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-2.5 truncate">
                          <Building className="w-3 h-3 text-slate-500" />
                          <span>{deal.customer?.company || 'N/A'}</span>
                        </div>
                        <div className="flex justify-between items-center mt-3 border-t border-subtle/50 pt-2.5">
                          <span className="text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-400 font-bold px-1.5 py-0.5 rounded">
                            {deal.probability}%
                          </span>
                          <span className="text-xs font-semibold text-emerald-500">
                            ${deal.value.toLocaleString()}
                          </span>
                        </div>

                        {/* Actions (hover visible or small footer) */}
                        <div className="flex justify-end gap-2.5 mt-2.5 opacity-80 hover:opacity-100">
                          {!isViewer && (
                            <>
                              <button
                                onClick={() => openEdit(deal)}
                                className="text-[10px] text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1"
                              >
                                <Edit2 className="w-2.5 h-2.5" /> Edit
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm('Delete deal?')) {
                                    deleteMutation.mutate(deal._id);
                                  }
                                }}
                                className="text-[10px] text-red-500 hover:underline flex items-center gap-1"
                              >
                                <Trash2 className="w-2.5 h-2.5" /> Del
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE DEAL MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Add Opportunity Deal</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Deal Title</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Acme Corp Enterprise License"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Customer Company</label>
                  <select
                    required
                    value={formCustomer}
                    onChange={(e) => setFormCustomer(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Select Customer</option>
                    {customers?.map((c: any) => (
                      <option key={c._id} value={c._id}>
                        {c.company}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Pipeline Stage</label>
                  <select
                    value={formStage}
                    onChange={(e) => {
                      const newS = e.target.value as Stage;
                      setFormStage(newS);
                      setFormProbability(STAGE_PROBABILITIES[newS]);
                    }}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Deal Value ($)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formValue}
                    onChange={(e) => setFormValue(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Win Probability (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={formProbability}
                    onChange={(e) => setFormProbability(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Expected Close Date</label>
                  <input
                    type="date"
                    required
                    value={formCloseDate}
                    onChange={(e) => setFormCloseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Assigned Sales Executive</label>
                  <select
                    value={formAssignedTo}
                    onChange={(e) => setFormAssignedTo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {usersList?.map((u: any) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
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
                {createMutation.isPending ? 'Submitting opportunity...' : 'Add Deal'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DEAL MODAL */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setEditOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Edit Deal</h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Deal Title</label>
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
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Customer Company</label>
                  <select
                    required
                    value={formCustomer}
                    onChange={(e) => setFormCustomer(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Select Customer</option>
                    {customers?.map((c: any) => (
                      <option key={c._id} value={c._id}>
                        {c.company}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Pipeline Stage</label>
                  <select
                    value={formStage}
                    onChange={(e) => {
                      const newS = e.target.value as Stage;
                      setFormStage(newS);
                      setFormProbability(STAGE_PROBABILITIES[newS]);
                    }}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Deal Value ($)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formValue}
                    onChange={(e) => setFormValue(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Win Probability (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    required
                    value={formProbability}
                    onChange={(e) => setFormProbability(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Expected Close Date</label>
                  <input
                    type="date"
                    required
                    value={formCloseDate}
                    onChange={(e) => setFormCloseDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Assigned Sales Executive</label>
                  <select
                    value={formAssignedTo}
                    onChange={(e) => setFormAssignedTo(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Unassigned</option>
                    {usersList?.map((u: any) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.role})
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
