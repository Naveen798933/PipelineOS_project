import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const deals = [
  { name: 'Sample retail rollout', company: 'Demo Retail', stage: 'New Lead', amount: 25000 },
  { name: 'Sample onboarding', company: 'Demo Services', stage: 'Qualified', amount: 48000 },
  { name: 'Sample integration', company: 'Demo Systems', stage: 'Proposal', amount: 80000 },
  { name: 'Sample renewal', company: 'Demo Studio', stage: 'Negotiation', amount: 32000 },
  { name: 'Sample delivery', company: 'Demo Labs', stage: 'Won', amount: 56000 },
];
const stages = ['New Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
const currency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);

export const Demo: React.FC = () => {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All stages');
  const filtered = deals.filter(deal => (stageFilter === 'All stages' || deal.stage === stageFilter) &&
    (deal.name + ' ' + deal.company).toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <main className="min-h-screen bg-[var(--app-bg)] text-[var(--text-main)] font-sans">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--card-bg)]">
        <div className="mx-auto max-w-7xl px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 font-bold text-lg"><span className="bg-blue-600 text-white rounded-xl h-10 w-10 grid place-items-center text-xl">P</span> PipelineOS</div>
          <Link to="/login" className="ent-btn-primary px-4 py-2">Sign in to workspace</Link>
        </div>
      </header>
      <div className="max-w-7xl mx-auto p-5 sm:p-8 space-y-6">
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm">Read-only product demo. Every deal, company and monetary amount below is illustrative. No customer data, accounts or database changes are exposed.</div>
        <div><h1 className="text-3xl font-bold">Sales pipeline overview</h1><p className="text-[var(--text-soft)] mt-2">Explore the CRM's deal stages, opportunity values and search workflow.</p></div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="ent-card p-5"><p className="text-sm text-[var(--text-soft)]">Sample opportunities</p><p className="text-3xl font-bold mt-2">{deals.length}</p></div>
          <div className="ent-card p-5"><p className="text-sm text-[var(--text-soft)]">Open pipeline value</p><p className="text-3xl font-bold mt-2">{currency(deals.filter(d => d.stage !== 'Won').reduce((sum, d) => sum + d.amount, 0))}</p></div>
          <div className="ent-card p-5"><p className="text-sm text-[var(--text-soft)]">Won deals</p><p className="text-3xl font-bold mt-2">{deals.filter(d => d.stage === 'Won').length}</p></div>
        </div>
        <section className="ent-card p-5 space-y-5">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <h2 className="text-xl font-bold">Deal pipeline</h2>
            <div className="flex flex-wrap gap-2">
              <input aria-label="Search sample deals" placeholder="Search sample deals" value={search} onChange={e => setSearch(e.target.value)} className="ent-input px-3 py-2"/>
              <select aria-label="Filter stage" value={stageFilter} onChange={e => setStageFilter(e.target.value)} className="ent-input px-3 py-2">
                {['All stages', ...stages].map(stage => <option key={stage}>{stage}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {stages.filter(s => stageFilter === 'All stages' || s === stageFilter).map(stage => {
              const matching = filtered.filter(d => d.stage === stage);
              return <div key={stage} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--app-bg)] p-3 min-h-40">
                <h3 className="font-semibold mb-3">{stage} <span className="text-[var(--text-soft)] font-normal">({matching.length})</span></h3>
                {matching.length ? matching.map(deal => <article key={deal.name} className="ent-card p-3 mb-2 space-y-2"><p className="font-semibold text-sm">{deal.name}</p><p className="text-xs text-[var(--text-soft)]">{deal.company}</p><p className="font-bold text-blue-600">{currency(deal.amount)}</p></article>) : <p className="text-sm text-[var(--text-soft)]">No matching sample deals</p>}
              </div>;
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
