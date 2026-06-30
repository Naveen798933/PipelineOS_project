import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Download,
  X,
  MessageSquare,
  Users,
} from 'lucide-react';

interface Note {
  _id?: string;
  body: string;
  createdBy: { _id: string; name: string };
  createdAt: string;
}

interface Lead {
  _id: string;
  name: string;
  company: string;
  source: string;
  status: 'New' | 'Contacted' | 'Qualified' | 'Lost';
  priority: 'Low' | 'Medium' | 'High';
  assignedTo?: { _id: string; name: string };
  tags: string[];
  notes: Note[];
}

export const LeadsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const isViewer = currentUser?.role === 'Viewer';

  // State filters
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [source, setSource] = useState('');

  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeLead, setActiveLead] = useState<Lead | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteBody, setNoteBody] = useState('');

  // Form states
  const [formName, setFormName] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formSource, setFormSource] = useState('Direct');
  const [formStatus, setFormStatus] = useState<'New' | 'Contacted' | 'Qualified' | 'Lost'>('New');
  const [formPriority, setFormPriority] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [formAssignedTo, setFormAssignedTo] = useState('');
  const [formTags, setFormTags] = useState('');

  // Fetch Leads
  const { data, isLoading, isError } = useQuery({
    queryKey: ['leads', page, search, status, priority, source],
    queryFn: async () => {
      const response = await api.get('/leads', {
        params: { page, limit, search, status, priority, source },
      });
      return response.data.data;
    },
  });

  // Fetch Users for dropdowns
  const { data: usersList } = useQuery({
    queryKey: ['usersList'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data.data;
    },
  });

  // Reset Form fields
  const resetForm = () => {
    setFormName('');
    setFormCompany('');
    setFormSource('Direct');
    setFormStatus('New');
    setFormPriority('Medium');
    setFormAssignedTo('');
    setFormTags('');
  };

  // Populate form for Edit
  const openEdit = (lead: Lead) => {
    setActiveLead(lead);
    setFormName(lead.name);
    setFormCompany(lead.company);
    setFormSource(lead.source);
    setFormStatus(lead.status);
    setFormPriority(lead.priority);
    setFormAssignedTo(lead.assignedTo?._id || '');
    setFormTags(lead.tags.join(', '));
    setEditOpen(true);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: async (newLead: any) => {
      return api.post('/leads', newLead);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setCreateOpen(false);
      resetForm();
    },
  });

  const editMutation = useMutation({
    mutationFn: async (updatedLead: any) => {
      return api.put(`/leads/${activeLead?._id}`, updatedLead);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setEditOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: async (body: string) => {
      return api.post(`/leads/${activeLead?._id}/notes`, { body });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      setActiveLead(res.data.data);
      setNoteBody('');
    },
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const tagsArr = formTags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    createMutation.mutate({
      name: formName,
      company: formCompany,
      source: formSource,
      status: formStatus,
      priority: formPriority,
      assignedTo: formAssignedTo || undefined,
      tags: tagsArr,
    });
  };

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const tagsArr = formTags
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    editMutation.mutate({
      name: formName,
      company: formCompany,
      source: formSource,
      status: formStatus,
      priority: formPriority,
      assignedTo: formAssignedTo || undefined,
      tags: tagsArr,
    });
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteBody.trim()) return;
    addNoteMutation.mutate(noteBody);
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get('/reports/export?type=leads', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'pipelineos_leads_export.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Failed to export leads:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-teal-700 dark:from-white dark:via-slate-100 dark:to-teal-400 bg-clip-text text-transparent">
            Leads Management
          </h1>
          <p className="text-sm text-slate-400 mt-1">Convert qualified listings into deals opportunities</p>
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
              Add Lead
            </button>
          )}
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="glass-panel rounded-2xl p-4 border-subtle grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search name, company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
          />
        </div>

        {/* Status */}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
        >
          <option value="">All Statuses</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Qualified">Qualified</option>
          <option value="Lost">Lost</option>
        </select>

        {/* Priority */}
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
        </select>

        {/* Source */}
        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
        >
          <option value="">All Sources</option>
          <option value="Direct">Direct</option>
          <option value="Website">Website</option>
          <option value="Referral">Referral</option>
          <option value="Partner">Partner</option>
          <option value="Cold Call">Cold Call</option>
        </select>
      </div>

      {/* LEADS DATA TABLE */}
      {isLoading ? (
        <div className="space-y-3.5 animate-pulse-subtle">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 glass-panel rounded-2xl"></div>
          ))}
        </div>
      ) : isError || !data ? (
        <div className="glass-panel rounded-2xl p-8 text-center border-subtle">
          <p className="text-red-500 font-semibold">Failed to fetch leads list.</p>
        </div>
      ) : data.leads.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border-subtle">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold">No leads found</h3>
          <p className="text-sm text-slate-400 mt-1">Adjust search parameters or insert a new record.</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl border-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-slate-100/30 dark:bg-slate-900/30 border-b border-subtle text-slate-400 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Company</th>
                  <th className="px-6 py-4">Source</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Assigned To</th>
                  <th className="px-6 py-4">Tags</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {data.leads.map((lead: Lead) => (
                  <tr key={lead._id} className="hover:bg-slate-100/10 dark:hover:bg-slate-900/10 transition-colors">
                    <td className="px-6 py-4 font-semibold">{lead.name}</td>
                    <td className="px-6 py-4 text-slate-400">{lead.company}</td>
                    <td className="px-6 py-4 text-xs font-medium text-slate-400 capitalize">{lead.source}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          lead.status === 'Qualified'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : lead.status === 'Contacted'
                            ? 'bg-blue-500/10 text-blue-500'
                            : lead.status === 'Lost'
                            ? 'bg-red-500/10 text-red-500'
                            : 'bg-slate-500/10 text-slate-500'
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          lead.priority === 'High'
                            ? 'bg-red-500/10 text-red-500'
                            : lead.priority === 'Medium'
                            ? 'bg-amber-500/10 text-amber-500'
                            : 'bg-slate-500/10 text-slate-500'
                        }`}
                      >
                        {lead.priority}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {lead.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {lead.tags.map((t, idx) => (
                          <span key={idx} className="bg-slate-100 dark:bg-slate-900 text-slate-400 text-[9px] px-1.5 py-0.5 rounded">
                            {t}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2.5">
                        <button
                          onClick={() => {
                            setActiveLead(lead);
                            setNotesOpen(true);
                          }}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-teal-500 transition"
                          title="Notes"
                        >
                          <MessageSquare className="w-4 h-4" />
                        </button>
                        {!isViewer && (
                          <>
                            <button
                              onClick={() => openEdit(lead)}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-teal-500 transition"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm('Delete this lead record?')) {
                                  deleteMutation.mutate(lead._id);
                                }
                              }}
                              className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-red-500 transition"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINATION PANEL */}
          <div className="p-4 border-t border-subtle flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Showing Page {page} of {data.pagination.pages || 1} ({data.pagination.total} total leads)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 border border-subtle hover:bg-slate-100 dark:hover:bg-slate-900 text-xs font-semibold rounded-xl disabled:opacity-50 transition cursor-pointer"
              >
                Previous
              </button>
              <button
                disabled={page >= data.pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border border-subtle hover:bg-slate-100 dark:hover:bg-slate-900 text-xs font-semibold rounded-xl disabled:opacity-50 transition cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE LEAD MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Create New Lead</h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Company / Organization</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Lead Source</label>
                  <select
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="Direct">Direct</option>
                    <option value="Website">Website</option>
                    <option value="Referral">Referral</option>
                    <option value="Partner">Partner</option>
                    <option value="Cold Call">Cold Call</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Assigned Account Manager</label>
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Lead Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Qualified">Qualified</option>
                    <option value="Lost">Lost</option>
                  </select>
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
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Tags (separated by commas)</label>
                <input
                  type="text"
                  placeholder="Enterprise, Hot Lead, Partner Lead"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow-lg shadow-teal-500/25 transition duration-200 cursor-pointer"
              >
                {createMutation.isPending ? 'Creating Lead...' : 'Submit Lead'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT LEAD MODAL */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setEditOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Edit Lead</h2>
            <form onSubmit={handleEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Contact Name</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Company / Organization</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Lead Source</label>
                  <select
                    value={formSource}
                    onChange={(e) => setFormSource(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="Direct">Direct</option>
                    <option value="Website">Website</option>
                    <option value="Referral">Referral</option>
                    <option value="Partner">Partner</option>
                    <option value="Cold Call">Cold Call</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Assigned Account Manager</label>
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Lead Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="New">New</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Qualified">Qualified</option>
                    <option value="Lost">Lost</option>
                  </select>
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
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Tags (separated by commas)</label>
                <input
                  type="text"
                  placeholder="Enterprise, Hot Lead, Partner Lead"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={editMutation.isPending}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow-lg shadow-teal-500/25 transition duration-200 cursor-pointer"
              >
                {editMutation.isPending ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* NOTES PANEL (RIGHT SIDEBAR MODAL) */}
      {notesOpen && activeLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md glass-panel p-6 shadow-2xl h-full flex flex-col justify-between animate-in slide-in-from-right duration-250">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-subtle mb-6">
                <div>
                  <h2 className="text-xl font-bold truncate">{activeLead.name}</h2>
                  <p className="text-xs text-slate-400 truncate">{activeLead.company}</p>
                </div>
                <button
                  onClick={() => {
                    setActiveLead(null);
                    setNotesOpen(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* NOTES LIST */}
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Notes & Feed</h3>
              <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
                {activeLead.notes.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No notes written for this lead.</p>
                ) : (
                  activeLead.notes.map((n, idx) => (
                    <div key={idx} className="p-3 bg-slate-100/50 dark:bg-slate-900/50 rounded-xl border border-subtle">
                      <p className="text-xs text-slate-700 dark:text-slate-300">{n.body}</p>
                      <div className="flex items-center justify-between mt-2 text-[10px] text-slate-400">
                        <span>By {n.createdBy?.name || 'Unknown'}</span>
                        <span>{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* ADD NOTE FORM */}
            {!isViewer && (
              <form onSubmit={handleAddNote} className="border-t border-subtle pt-4 mt-6">
                <textarea
                  placeholder="Write a status update or note..."
                  required
                  rows={3}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs resize-none"
                />
                <button
                  type="submit"
                  disabled={addNoteMutation.isPending}
                  className="w-full mt-2 py-2 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl text-xs shadow transition duration-200 cursor-pointer"
                >
                  {addNoteMutation.isPending ? 'Saving...' : 'Add Note'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
