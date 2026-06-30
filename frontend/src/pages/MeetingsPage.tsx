import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Plus,
  Edit2,
  Trash2,
  X,
  Calendar,
  Clock,
  Users,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

interface Meeting {
  _id: string;
  title: string;
  datetime: string;
  participants: { _id: string; name: string; email: string }[];
  notes?: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
}

export const MeetingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const isViewer = currentUser?.role === 'Viewer';

  // Selected date state for filtering
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeMeeting, setActiveMeeting] = useState<Meeting | null>(null);

  // Form states
  const [formTitle, setFormTitle] = useState('');
  const [formDateTime, setFormDateTime] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formStatus, setFormStatus] = useState<'Scheduled' | 'Completed' | 'Cancelled'>('Scheduled');
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);

  // Queries
  const { data: meetingsData, isLoading, isError } = useQuery({
    queryKey: ['meetings'],
    queryFn: async () => {
      const response = await api.get('/meetings');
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
      return api.post('/meetings', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      setCreateOpen(false);
      resetForm();
    },
  });

  const editMutation = useMutation({
    mutationFn: async (payload: any) => {
      return api.put(`/meetings/${activeMeeting?._id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
      setEditOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/meetings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meetings'] });
    },
  });

  const resetForm = () => {
    setFormTitle('');
    setFormDateTime('');
    setFormNotes('');
    setFormStatus('Scheduled');
    setSelectedParticipants([]);
  };

  const openEdit = (meet: Meeting) => {
    setActiveMeeting(meet);
    setFormTitle(meet.title);
    // Format ISO string to datetime-local representation (YYYY-MM-DDTHH:MM)
    const localDateTime = new Date(meet.datetime);
    localDateTime.setMinutes(localDateTime.getMinutes() - localDateTime.getTimezoneOffset());
    setFormDateTime(localDateTime.toISOString().slice(0, 16));
    setFormNotes(meet.notes || '');
    setFormStatus(meet.status);
    setSelectedParticipants(meet.participants.map((p) => p._id));
    setEditOpen(true);
  };

  const handleParticipantToggle = (userId: string) => {
    setSelectedParticipants((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      title: formTitle,
      datetime: formDateTime,
      notes: formNotes,
      status: formStatus,
      participants: selectedParticipants,
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    editMutation.mutate({
      title: formTitle,
      datetime: formDateTime,
      notes: formNotes,
      status: formStatus,
      participants: selectedParticipants,
    });
  };

  // Calendar Helpers
  const daysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const firstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const handleMonthChange = (direction: 'prev' | 'next') => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + (direction === 'next' ? 1 : -1), 1)
    );
  };

  const getMeetingsForDay = (day: number) => {
    if (!meetingsData?.meetings) return [];
    return meetingsData.meetings.filter((meet: Meeting) => {
      const meetDate = new Date(meet.datetime);
      return (
        meetDate.getDate() === day &&
        meetDate.getMonth() === currentMonth.getMonth() &&
        meetDate.getFullYear() === currentMonth.getFullYear()
      );
    });
  };

  const selectedDayMeetings = (() => {
    if (!meetingsData?.meetings) return [];
    return meetingsData.meetings.filter((meet: Meeting) => {
      const meetDate = new Date(meet.datetime);
      return (
        meetDate.getDate() === selectedDate.getDate() &&
        meetDate.getMonth() === selectedDate.getMonth() &&
        meetDate.getFullYear() === selectedDate.getFullYear()
      );
    });
  })();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-teal-700 dark:from-white dark:via-slate-100 dark:to-teal-400 bg-clip-text text-transparent">
            Meetings Schedule
          </h1>
          <p className="text-sm text-slate-400 mt-1">Coordinate calendars listings and schedule client pitches</p>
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
              Schedule Meeting
            </button>
          )}
        </div>
      </div>

      {/* DUAL WORKSPACE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT COLUMN: INTERACTIVE MONTHLY CALENDAR GRID */}
        <div className="glass-panel rounded-2xl p-5 border-subtle h-fit">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-sm">
              {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
            </h3>
            <div className="flex gap-1.5">
              <button
                onClick={() => handleMonthChange('prev')}
                className="p-1 border border-subtle hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleMonthChange('next')}
                className="p-1 border border-subtle hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">
            <div>Su</div>
            <div>Mo</div>
            <div>Tu</div>
            <div>We</div>
            <div>Th</div>
            <div>Fr</div>
            <div>Sa</div>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {/* Blank offset days */}
            {[...Array(firstDayOfMonth(currentMonth))].map((_, idx) => (
              <div key={`offset-${idx}`} className="h-10"></div>
            ))}

            {/* Days in Month */}
            {[...Array(daysInMonth(currentMonth))].map((_, idx) => {
              const day = idx + 1;
              const hasMeeting = getMeetingsForDay(day).length > 0;
              const isSelected =
                selectedDate.getDate() === day &&
                selectedDate.getMonth() === currentMonth.getMonth() &&
                selectedDate.getFullYear() === currentMonth.getFullYear();

              return (
                <button
                  key={`day-${day}`}
                  onClick={() =>
                    setSelectedDate(
                      new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day)
                    )
                  }
                  className={`h-10 rounded-xl relative flex flex-col items-center justify-center font-semibold text-xs border transition cursor-pointer ${
                    isSelected
                      ? 'bg-teal-500 text-white border-teal-500 shadow-md shadow-teal-500/25'
                      : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-900 hover:border-subtle'
                  }`}
                >
                  <span>{day}</span>
                  {hasMeeting && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${
                        isSelected ? 'bg-white' : 'bg-teal-500'
                      }`}
                    ></span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: AGENDA FOR THE SELECTED DAY */}
        <div className="glass-panel rounded-2xl p-5 border-subtle lg:col-span-2">
          <h3 className="font-bold text-sm tracking-wide mb-4 text-slate-400 uppercase">
            Agenda • {selectedDate.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </h3>

          {isLoading ? (
            <div className="space-y-3 animate-pulse-subtle">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 glass-panel rounded-2xl"></div>
              ))}
            </div>
          ) : isError || !meetingsData ? (
            <p className="text-red-500 text-xs">Failed to load meetings data.</p>
          ) : selectedDayMeetings.length === 0 ? (
            <div className="text-center py-16 border-2 border-dashed border-subtle/50 rounded-2xl">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <p className="text-xs text-slate-400">No client meetings scheduled on this day.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {selectedDayMeetings.map((meet: Meeting) => (
                <div
                  key={meet._id}
                  className="p-4 bg-slate-100/40 dark:bg-slate-900/40 border border-subtle rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <h4 className="font-bold text-sm leading-normal truncate">{meet.title}</h4>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-500">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(meet.datetime).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>{meet.participants.length} participants</span>
                      </span>
                      <span
                        className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                          meet.status === 'Completed'
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : meet.status === 'Cancelled'
                            ? 'bg-red-500/10 text-red-500'
                            : 'bg-teal-500/10 text-teal-500'
                        }`}
                      >
                        {meet.status}
                      </span>
                    </div>
                    {meet.notes && (
                      <p className="text-[11px] text-slate-500 mt-2 bg-slate-100/50 dark:bg-slate-900/50 p-2 rounded-xl border border-subtle/50">
                        {meet.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    {/* Participants List */}
                    <div className="flex -space-x-2">
                      {meet.participants.slice(0, 3).map((p) => (
                        <div
                          key={p._id}
                          className="w-7 h-7 rounded-full border border-white dark:border-slate-950 bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center text-[10px] font-bold"
                          title={p.name}
                        >
                          {p.name.charAt(0)}
                        </div>
                      ))}
                      {meet.participants.length > 3 && (
                        <div className="w-7 h-7 rounded-full border border-white dark:border-slate-950 bg-slate-100 dark:bg-slate-900 text-slate-400 flex items-center justify-center text-[10px] font-bold">
                          +{meet.participants.length - 3}
                        </div>
                      )}
                    </div>

                    {!isViewer && (
                      <div className="flex gap-2 border-l border-subtle pl-4">
                        <button
                          onClick={() => openEdit(meet)}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-teal-500 transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('Delete this scheduled meeting?')) {
                              deleteMutation.mutate(meet._id);
                            }
                          }}
                          className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-red-500 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CREATE MEETING MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Schedule Meeting</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Meeting Title</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Technical integration review"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={formDateTime}
                    onChange={(e) => setFormDateTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Participants Selector (Checkboxes) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Participants (Select at least one)</label>
                <div className="p-3 border border-subtle rounded-xl max-h-40 overflow-y-auto space-y-2 bg-slate-100/50 dark:bg-slate-900/50">
                  {usersList?.map((u: any) => (
                    <label key={u._id} className="flex items-center gap-2.5 text-xs cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={selectedParticipants.includes(u._id)}
                        onChange={() => handleParticipantToggle(u._id)}
                        className="w-4 h-4 text-teal-500 rounded border-slate-300 focus:ring-teal-500 focus:ring-1"
                      />
                      <span>{u.name} ({u.role})</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Meeting Notes / Agenda</label>
                <textarea
                  placeholder="Outline meeting details or agenda items..."
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={createMutation.isPending || selectedParticipants.length === 0}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow transition duration-200 cursor-pointer disabled:opacity-50"
              >
                {createMutation.isPending ? 'Scheduling meeting...' : 'Schedule Event'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MEETING MODAL */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setEditOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Edit Meeting Schedule</h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Meeting Title</label>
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
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={formDateTime}
                    onChange={(e) => setFormDateTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {/* Participants Selector (Checkboxes) */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2">Participants</label>
                <div className="p-3 border border-subtle rounded-xl max-h-40 overflow-y-auto space-y-2 bg-slate-100/50 dark:bg-slate-900/50">
                  {usersList?.map((u: any) => (
                    <label key={u._id} className="flex items-center gap-2.5 text-xs cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={selectedParticipants.includes(u._id)}
                        onChange={() => handleParticipantToggle(u._id)}
                        className="w-4 h-4 text-teal-500 rounded border-slate-300 focus:ring-teal-500"
                      />
                      <span>{u.name} ({u.role})</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Meeting Notes / Agenda</label>
                <textarea
                  placeholder="Outline meeting details..."
                  rows={3}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full p-3 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={editMutation.isPending || selectedParticipants.length === 0}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow transition duration-200 cursor-pointer disabled:opacity-50"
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
