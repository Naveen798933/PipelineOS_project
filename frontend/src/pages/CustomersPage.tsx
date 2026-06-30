import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Building,
  Mail,
  Phone,
  Briefcase,
  MapPin,
  Clock,
  Download,
} from 'lucide-react';

interface Contact {
  name: string;
  email: string;
  phone?: string;
  role?: string;
}

interface Address {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

interface CustomerActivity {
  _id?: string;
  action: string;
  timestamp: string;
  actorName: string;
}

interface Customer {
  _id: string;
  company: string;
  contacts: Contact[];
  industry?: string;
  address?: Address;
  assignedTo?: { _id: string; name: string };
  activityTimeline: CustomerActivity[];
}

export const CustomersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const isViewer = currentUser?.role === 'Viewer';

  // Filters
  const page = 1;
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('');

  // Modal states
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [activeCustomer, setActiveCustomer] = useState<Customer | null>(null);

  // Form states
  const [formCompany, setFormCompany] = useState('');
  const [formIndustry, setFormIndustry] = useState('');
  const [formAssignedTo, setFormAssignedTo] = useState('');
  // Address
  const [formStreet, setFormStreet] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formZip, setFormZip] = useState('');
  const [formCountry, setFormCountry] = useState('');
  // Contact list (can contain multiple contacts)
  const [contacts, setContacts] = useState<Contact[]>([{ name: '', email: '', phone: '', role: '' }]);

  // Fetch Customers
  const { data, isLoading, isError } = useQuery({
    queryKey: ['customers', page, search, industry],
    queryFn: async () => {
      const response = await api.get('/customers', {
        params: { page, limit: 10, search, industry },
      });
      return response.data.data;
    },
  });

  // Fetch Users
  const { data: usersList } = useQuery({
    queryKey: ['usersList'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data.data;
    },
  });

  const resetForm = () => {
    setFormCompany('');
    setFormIndustry('');
    setFormAssignedTo('');
    setFormStreet('');
    setFormCity('');
    setFormState('');
    setFormZip('');
    setFormCountry('');
    setContacts([{ name: '', email: '', phone: '', role: '' }]);
  };

  const openEdit = (customer: Customer) => {
    setActiveCustomer(customer);
    setFormCompany(customer.company);
    setFormIndustry(customer.industry || '');
    setFormAssignedTo(customer.assignedTo?._id || '');
    setFormStreet(customer.address?.street || '');
    setFormCity(customer.address?.city || '');
    setFormState(customer.address?.state || '');
    setFormZip(customer.address?.zip || '');
    setFormCountry(customer.address?.country || '');
    setContacts(
      customer.contacts.length > 0
        ? customer.contacts
        : [{ name: '', email: '', phone: '', role: '' }]
    );
    setEditOpen(true);
  };

  const createMutation = useMutation({
    mutationFn: async (payload: any) => {
      return api.post('/customers', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setCreateOpen(false);
      resetForm();
    },
  });

  const editMutation = useMutation({
    mutationFn: async (payload: any) => {
      return api.put(`/customers/${activeCustomer?._id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      setEditOpen(false);
      resetForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/customers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const handleContactChange = (index: number, key: keyof Contact, value: string) => {
    const updated = [...contacts];
    updated[index] = { ...updated[index], [key]: value };
    setContacts(updated);
  };

  const addContactRow = () => {
    setContacts([...contacts, { name: '', email: '', phone: '', role: '' }]);
  };

  const removeContactRow = (index: number) => {
    const updated = contacts.filter((_, i) => i !== index);
    setContacts(updated.length > 0 ? updated : [{ name: '', email: '', phone: '', role: '' }]);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      company: formCompany,
      industry: formIndustry,
      assignedTo: formAssignedTo || undefined,
      address: {
        street: formStreet,
        city: formCity,
        state: formState,
        zip: formZip,
        country: formCountry,
      },
      contacts: contacts.filter((c) => c.name && c.email),
    };
    createMutation.mutate(payload);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      company: formCompany,
      industry: formIndustry,
      assignedTo: formAssignedTo || undefined,
      address: {
        street: formStreet,
        city: formCity,
        state: formState,
        zip: formZip,
        country: formCountry,
      },
      contacts: contacts.filter((c) => c.name && c.email),
    };
    editMutation.mutate(payload);
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get('/reports/export?type=customers', {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'pipelineos_customers_export.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Failed to export customers:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-slate-900 via-slate-800 to-teal-700 dark:from-white dark:via-slate-100 dark:to-teal-400 bg-clip-text text-transparent">
            Customers Accounts
          </h1>
          <p className="text-sm text-slate-400 mt-1">Manage active corporate partnerships and relations histories</p>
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
              Add Customer
            </button>
          )}
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="glass-panel rounded-2xl p-4 border-subtle grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
          />
        </div>

        <select
          value={industry}
          onChange={(e) => setIndustry(e.target.value)}
          className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-transparent rounded-xl outline-none focus:border-teal-500 text-sm transition"
        >
          <option value="">All Industries</option>
          <option value="SaaS">SaaS / Software</option>
          <option value="Healthcare">Healthcare</option>
          <option value="Finance">Finance</option>
          <option value="E-commerce">E-commerce</option>
          <option value="Real Estate">Real Estate</option>
          <option value="Manufacturing">Manufacturing</option>
        </select>
      </div>

      {/* CUSTOMERS DATA GRID */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse-subtle">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-44 glass-panel rounded-2xl"></div>
          ))}
        </div>
      ) : isError || !data ? (
        <div className="glass-panel rounded-2xl p-8 text-center border-subtle">
          <p className="text-red-500 font-semibold">Failed to fetch customer directories.</p>
        </div>
      ) : data.customers.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center border-subtle">
          <Building className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold">No customers found</h3>
          <p className="text-sm text-slate-400 mt-1">Adjust search options or insert a new account record.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.customers.map((cust: Customer) => (
            <div
              key={cust._id}
              className="glass-card rounded-2xl p-5 border-subtle flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-lg truncate">{cust.company}</h3>
                    <span className="text-[10px] text-teal-600 dark:text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded font-bold uppercase mt-1 inline-block">
                      {cust.industry || 'General'}
                    </span>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center text-slate-400">
                    <Building className="w-5 h-5" />
                  </div>
                </div>

                {/* Main Contacts */}
                <div className="space-y-1.5 mt-4">
                  {cust.contacts.slice(0, 2).map((contact, idx) => (
                    <div key={idx} className="text-xs flex items-center gap-2 text-slate-500">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{contact.name}</span>
                      <span className="text-slate-400">({contact.role})</span>
                    </div>
                  ))}
                  {cust.contacts.length > 2 && (
                    <span className="text-[10px] text-slate-400 font-semibold block">
                      +{cust.contacts.length - 2} more contacts
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-subtle pt-4 mt-6 flex items-center justify-between">
                <span className="text-[10px] text-slate-400">
                  Rep: {cust.assignedTo?.name || 'Unassigned'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setActiveCustomer(cust);
                      setDetailsOpen(true);
                    }}
                    className="text-xs px-2.5 py-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-teal-600 dark:text-teal-400 font-semibold transition"
                  >
                    Details
                  </button>
                  {!isViewer && (
                    <>
                      <button
                        onClick={() => openEdit(cust)}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-teal-500 transition"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm('Delete this customer? All deals logs will remain.')) {
                            deleteMutation.mutate(cust._id);
                          }
                        }}
                        className="p-1 hover:bg-slate-100 dark:hover:bg-slate-900 rounded-lg text-slate-400 hover:text-red-500 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE CUSTOMER MODAL */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Add Customer Account</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Industry</label>
                  <select
                    value={formIndustry}
                    onChange={(e) => setFormIndustry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Select Industry</option>
                    <option value="SaaS">SaaS / Software</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Finance">Finance</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Real Estate">Real Estate</option>
                    <option value="Manufacturing">Manufacturing</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Assigned Executive Rep</label>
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

              {/* Address Fields */}
              <div className="border-t border-subtle pt-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Office Address</h3>
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Street Address"
                    value={formStreet}
                    onChange={(e) => setFormStreet(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="City"
                      value={formCity}
                      onChange={(e) => setFormCity(e.target.value)}
                      className="px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={formState}
                      onChange={(e) => setFormState(e.target.value)}
                      className="px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Country"
                      value={formCountry}
                      onChange={(e) => setFormCountry(e.target.value)}
                      className="px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Contact Rows */}
              <div className="border-t border-subtle pt-3">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase">Contact People</h3>
                  <button
                    type="button"
                    onClick={addContactRow}
                    className="text-xs text-teal-500 font-semibold hover:underline"
                  >
                    + Add Contact
                  </button>
                </div>
                <div className="space-y-2">
                  {contacts.map((contact, idx) => (
                    <div key={idx} className="p-2 border border-subtle rounded-xl bg-slate-100/30 dark:bg-slate-900/30 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Contact Name"
                          value={contact.name}
                          onChange={(e) => handleContactChange(idx, 'name', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Contact Email"
                          value={contact.email}
                          onChange={(e) => handleContactChange(idx, 'email', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Phone"
                          value={contact.phone || ''}
                          onChange={(e) => handleContactChange(idx, 'phone', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Role (e.g. CTO)"
                          value={contact.role || ''}
                          onChange={(e) => handleContactChange(idx, 'role', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs col-span-2"
                        />
                      </div>
                      {contacts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeContactRow(idx)}
                          className="text-[10px] text-red-500 hover:underline block text-right mt-1"
                        >
                          Remove Contact
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={createMutation.isPending}
                className="w-full py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow transition duration-200 cursor-pointer"
              >
                {createMutation.isPending ? 'Adding Customer...' : 'Submit Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT CUSTOMER MODAL */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setEditOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold mb-4">Edit Customer</h2>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={formCompany}
                    onChange={(e) => setFormCompany(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">Industry</label>
                  <select
                    value={formIndustry}
                    onChange={(e) => setFormIndustry(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-sm"
                  >
                    <option value="">Select Industry</option>
                    <option value="SaaS">SaaS / Software</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Finance">Finance</option>
                    <option value="E-commerce">E-commerce</option>
                    <option value="Real Estate">Real Estate</option>
                    <option value="Manufacturing">Manufacturing</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Assigned Executive Rep</label>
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

              {/* Address Fields */}
              <div className="border-t border-subtle pt-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase mb-2">Office Address</h3>
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Street Address"
                    value={formStreet}
                    onChange={(e) => setFormStreet(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="City"
                      value={formCity}
                      onChange={(e) => setFormCity(e.target.value)}
                      className="px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="State"
                      value={formState}
                      onChange={(e) => setFormState(e.target.value)}
                      className="px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Country"
                      value={formCountry}
                      onChange={(e) => setFormCountry(e.target.value)}
                      className="px-3 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl outline-none focus:border-teal-500 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Contact Rows */}
              <div className="border-t border-subtle pt-3">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-xs font-bold text-slate-400 uppercase">Contact People</h3>
                  <button
                    type="button"
                    onClick={addContactRow}
                    className="text-xs text-teal-500 font-semibold hover:underline"
                  >
                    + Add Contact
                  </button>
                </div>
                <div className="space-y-2">
                  {contacts.map((contact, idx) => (
                    <div key={idx} className="p-2 border border-subtle rounded-xl bg-slate-100/30 dark:bg-slate-900/30 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Contact Name"
                          value={contact.name}
                          onChange={(e) => handleContactChange(idx, 'name', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs"
                        />
                        <input
                          type="email"
                          required
                          placeholder="Contact Email"
                          value={contact.email}
                          onChange={(e) => handleContactChange(idx, 'email', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Phone"
                          value={contact.phone || ''}
                          onChange={(e) => handleContactChange(idx, 'phone', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Role (e.g. CTO)"
                          value={contact.role || ''}
                          onChange={(e) => handleContactChange(idx, 'role', e.target.value)}
                          className="px-2 py-1.5 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-lg outline-none text-xs col-span-2"
                        />
                      </div>
                      {contacts.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeContactRow(idx)}
                          className="text-[10px] text-red-500 hover:underline block text-right mt-1"
                        >
                          Remove Contact
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={editMutation.isPending}
                className="w-full mt-4 py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-semibold rounded-xl shadow transition duration-200 cursor-pointer"
              >
                {editMutation.isPending ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER DETAILS SIDEBAR (WITH TIMELINE) */}
      {detailsOpen && activeCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-xl glass-panel p-6 shadow-2xl h-full flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-250">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-subtle mb-6">
                <div>
                  <h2 className="text-xl font-bold">{activeCustomer.company}</h2>
                  <span className="text-[10px] text-teal-600 dark:text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded font-bold uppercase mt-1 inline-block">
                    {activeCustomer.industry || 'General'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setActiveCustomer(null);
                    setDetailsOpen(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Office Details */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-teal-500" />
                    Office Location
                  </h3>
                  <div className="p-3 bg-slate-100/50 dark:bg-slate-900/50 border border-subtle rounded-xl text-xs space-y-1">
                    <p className="font-semibold">{activeCustomer.address?.street || 'N/A'}</p>
                    <p className="text-slate-400">
                      {activeCustomer.address?.city || ''}, {activeCustomer.address?.state || ''} {activeCustomer.address?.zip || ''}
                    </p>
                    <p className="text-slate-400 font-medium">{activeCustomer.address?.country || ''}</p>
                  </div>
                </div>

                {/* Contact List */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-teal-500" />
                    Corporate Directory Contacts
                  </h3>
                  <div className="space-y-2">
                    {activeCustomer.contacts.map((contact, idx) => (
                      <div key={idx} className="p-3 border border-subtle rounded-xl bg-slate-100/30 dark:bg-slate-900/30 flex justify-between items-start gap-4">
                        <div className="min-w-0">
                          <h4 className="text-xs font-semibold truncate">{contact.name}</h4>
                          <span className="text-[10px] text-slate-400 font-bold uppercase block mt-0.5">{contact.role || 'Partner'}</span>
                        </div>
                        <div className="text-right text-[10px] space-y-1">
                          <div className="flex items-center justify-end gap-1.5 text-slate-400 hover:text-teal-500">
                            <Mail className="w-3 h-3" />
                            <span>{contact.email}</span>
                          </div>
                          {contact.phone && (
                            <div className="flex items-center justify-end gap-1.5 text-slate-400">
                              <Phone className="w-3 h-3" />
                              <span>{contact.phone}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Historical Activity Timeline */}
                <div>
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-teal-500" />
                    Chronological Timeline
                  </h3>
                  <div className="space-y-3 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-subtle pl-1 max-h-56 overflow-y-auto">
                    {activeCustomer.activityTimeline.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2 pl-4">No events logged yet.</p>
                    ) : (
                      activeCustomer.activityTimeline.map((item, idx) => (
                        <div key={idx} className="flex gap-4 relative">
                          <div className="w-7.5 h-7.5 rounded-full bg-slate-100 dark:bg-slate-900 border-2 border-subtle flex items-center justify-center flex-shrink-0 z-10">
                            <div className="w-2.5 h-2.5 rounded-full bg-teal-500"></div>
                          </div>
                          <div className="text-xs pt-0.5">
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{item.action}</p>
                            <span className="text-[9px] text-slate-400 mt-0.5 block">
                              By {item.actorName} • {new Date(item.timestamp).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-subtle pt-4 mt-6">
              <button
                onClick={() => {
                  setActiveCustomer(null);
                  setDetailsOpen(false);
                }}
                className="w-full py-2 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 text-slate-600 dark:text-slate-300 font-semibold rounded-xl text-xs transition"
              >
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
