import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { hasDemoSession, signOutDemo } from '../services/demoAccess';

const deals = [
  { name: 'Retail rollout', company: 'Demo Retail', stage: 'New Lead', amount: 25000, probability: 15 },
  { name: 'Customer onboarding', company: 'Demo Services', stage: 'Qualified', amount: 48000, probability: 35 },
  { name: 'Systems integration', company: 'Demo Systems', stage: 'Proposal', amount: 80000, probability: 60 },
  { name: 'Annual renewal', company: 'Demo Studio', stage: 'Negotiation', amount: 32000, probability: 80 },
  { name: 'Initial delivery', company: 'Demo Labs', stage: 'Won', amount: 56000, probability: 100 },
];
const leads = [
  ['Retail expansion','Demo Retail','Website','New','High'],
  ['Onboarding enquiry','Demo Services','Referral','Qualified','Medium'],
  ['Integration opportunity','Demo Systems','Direct','Qualified','High'],
  ['Renewal discussion','Demo Studio','Referral','Contacted','Medium'],
  ['Delivery follow-up','Demo Labs','Website','Qualified','Low'],
];
const customers = [
  ['Demo Retail','Retail','Sample Contact A','Active'],
  ['Demo Services','Professional services','Sample Contact B','Active'],
  ['Demo Systems','Technology','Sample Contact C','Active'],
  ['Demo Studio','Design','Sample Contact D','Active'],
  ['Demo Labs','Research','Sample Contact E','Active'],
];
const tasks = [
  ['Review requirements','Demo Retail','High','Pending'],
  ['Prepare onboarding plan','Demo Services','Medium','Pending'],
  ['Send sample proposal','Demo Systems','High','In progress'],
  ['Confirm renewal scope','Demo Studio','Medium','Completed'],
];
const meetings = [
  ['Discovery call','Demo Retail','Scheduled','Sample sales team'],
  ['Proposal walkthrough','Demo Systems','Scheduled','Sample delivery team'],
  ['Project review','Demo Labs','Completed','Sample account team'],
];
const stages = ['New Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
const currency = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
const openPipeline = deals.filter(d => d.stage !== 'Won').reduce((sum,d)=>sum+d.amount,0);
const weightedPipeline = deals.filter(d => d.stage !== 'Won').reduce((sum,d)=>sum+d.amount*d.probability/100,0);
const won = deals.filter(d=>d.stage==='Won');
const tabs = ['Dashboard','Leads','Customers','Sales Pipeline','Tasks','Meetings','Reports'] as const;
type Tab = typeof tabs[number];
const tableData: Record<string,{headers:string[],rows:string[][]}> = {
  Leads:{headers:['Lead','Company','Source','Status','Priority'],rows:leads},
  Customers:{headers:['Company','Industry','Contact','Status'],rows:customers},
  Tasks:{headers:['Task','Company','Priority','Status'],rows:tasks},
  Meetings:{headers:['Meeting','Company','Status','Participants'],rows:meetings},
};
const SampleTable:React.FC<{headers:string[],rows:string[][]}> = ({headers,rows}) => (
  <div className="overflow-x-auto"><table className="w-full text-left text-sm whitespace-nowrap">
    <thead className="border-b border-[var(--border-subtle)]"><tr>{headers.map(h=><th key={h} scope="col" className="px-4 py-3 font-semibold text-[var(--text-soft)]">{h}</th>)}</tr></thead>
    <tbody>{rows.map((row,i)=><tr key={i} className="border-b border-[var(--border-subtle)]">{row.map((col,j)=><td key={j} className="px-4 py-4">{col}</td>)}</tr>)}
    {!rows.length&&<tr><td colSpan={headers.length} className="p-6 text-center text-[var(--text-soft)]">No matching sample records.</td></tr>}</tbody>
  </table></div>
);
const Metric:React.FC<{label:string,value:string|number}> = ({label,value})=><div className="ent-card p-5"><p className="text-sm text-[var(--text-soft)]">{label}</p><p className="text-2xl font-bold mt-2">{value}</p></div>;

export const Demo: React.FC = () => {
  const navigate = useNavigate();
  const [active, setActive] = useState<Tab>('Dashboard');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('All stages');
  if (!hasDemoSession()) return <Navigate to="/login?demo=1" replace />;
  const filtered = deals.filter(deal => (stageFilter === 'All stages' || deal.stage === stageFilter) &&
    (deal.name + ' ' + deal.company).toLowerCase().includes(search.trim().toLowerCase()));
  const matchingRows=(rows:string[][])=>rows.filter(r=>r.join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  return (
    <main className="min-h-screen bg-[var(--app-bg)] text-[var(--text-main)] font-sans">
      <header className="border-b border-[var(--border-subtle)] bg-[var(--card-bg)]">
        <div className="mx-auto max-w-7xl px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 font-bold text-lg"><span className="bg-blue-600 text-white rounded-xl h-10 w-10 grid place-items-center text-xl">P</span> PipelineOS <span className="rounded-full bg-blue-500/10 text-blue-600 px-3 py-1 text-xs">Client demo</span></div>
          <div className="flex items-center flex-wrap gap-3"><Link to="/signup" className="text-sm font-semibold text-[var(--color-primary-500)]">Request real access</Link><button onClick={()=>{signOutDemo();navigate('/login',{replace:true});}} className="ent-btn-primary px-4 py-2">Sign out</button></div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl p-4 sm:p-8">
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-sm mb-6"><strong>Public sample workspace.</strong> Explore CRM client features using illustrative data. This demo is read-only and isolated from production accounts, admin operations and live data.</div>
        <div className="grid grid-cols-1 lg:grid-cols-[210px_1fr] gap-5">
          <nav aria-label="Client demo navigation" className="ent-card p-3 flex lg:flex-col gap-2 overflow-x-auto self-start">
            {tabs.map(tab=><button type="button" key={tab} aria-current={active===tab?'page':undefined} onClick={()=>{setActive(tab);setSearch('');setStageFilter('All stages');}} className={'whitespace-nowrap rounded-lg px-4 py-3 text-left text-sm font-semibold transition '+(active===tab?'bg-blue-600 text-white':'text-[var(--text-soft)] hover:bg-blue-500/10')}>{tab}</button>)}
          </nav>
          <div className="min-w-0 space-y-5">
            <div><h1 className="text-3xl font-bold">{active}</h1><p className="text-[var(--text-soft)] mt-2">{active==='Dashboard'?'Your sample CRM workspace at a glance.':active==='Reports'?'Sample sales and conversion analytics.':'Explore sample '+active.toLowerCase()+' records.'}</p></div>
            {active==='Dashboard'&&<>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3"><Metric label="Leads" value={leads.length}/><Metric label="Customers" value={customers.length}/><Metric label="Open pipeline" value={currency(openPipeline)}/><Metric label="Won revenue" value={currency(won.reduce((s,d)=>s+d.amount,0))}/></div>
              <section className="ent-card p-5"><h2 className="text-lg font-bold mb-3">Sales pipeline</h2><SampleTable headers={['Opportunity','Company','Stage','Value']} rows={deals.map(d=>[d.name,d.company,d.stage,currency(d.amount)])}/></section>
              <div className="grid md:grid-cols-2 gap-4"><section className="ent-card p-5"><h2 className="font-bold mb-3">Tasks</h2><SampleTable headers={['Task','Status']} rows={tasks.map(x=>[x[0],x[3]])}/></section><section className="ent-card p-5"><h2 className="font-bold mb-3">Meetings</h2><SampleTable headers={['Meeting','Status']} rows={meetings.map(x=>[x[0],x[2]])}/></section></div>
            </>}
            {tableData[active]&&<section className="ent-card p-5"><input aria-label={'Search '+active} placeholder={'Search '+active.toLowerCase()} value={search} onChange={e=>setSearch(e.target.value)} className="ent-input px-3 py-2 mb-4 w-full sm:w-64"/><SampleTable headers={tableData[active].headers} rows={matchingRows(tableData[active].rows)}/></section>}
            {active==='Sales Pipeline'&&<>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3"><Metric label="Opportunities" value={deals.length}/><Metric label="Open pipeline" value={currency(openPipeline)}/><Metric label="Weighted value" value={currency(weightedPipeline)}/></div>
              <section className="ent-card p-4 space-y-5"><div className="flex flex-wrap gap-2"><input aria-label="Search sample deals" placeholder="Search sample deals" value={search} onChange={e=>setSearch(e.target.value)} className="ent-input px-3 py-2"/><select aria-label="Filter stage" value={stageFilter} onChange={e=>setStageFilter(e.target.value)} className="ent-input px-3 py-2">{['All stages',...stages].map(stage=><option key={stage}>{stage}</option>)}</select></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">{stages.filter(s=>stageFilter==='All stages'||s===stageFilter).map(s=><div key={s} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--app-bg)] p-3 min-h-32"><h3 className="font-semibold mb-3">{s}</h3>{filtered.filter(d=>d.stage===s).map(d=><article key={d.name} className="ent-card p-3 mb-2 space-y-1"><p className="font-semibold text-sm">{d.name}</p><p className="text-xs text-[var(--text-soft)]">{d.company}</p><p className="font-bold text-blue-600">{currency(d.amount)}</p></article>)}{!filtered.some(d=>d.stage===s)&&<p className="text-sm text-[var(--text-soft)]">No matching sample deals</p>}</div>)}</div>
              </section></>}
            {active==='Reports'&&<>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3"><Metric label="Weighted pipeline" value={currency(weightedPipeline)}/><Metric label="Won deals" value={won.length}/><Metric label="Qualified leads" value={leads.filter(l=>l[3]==='Qualified').length}/></div>
              <section className="ent-card p-5"><h2 className="font-bold mb-4">Opportunity value by stage</h2>{stages.map(stage=>{const value=deals.filter(d=>d.stage===stage).reduce((s,d)=>s+d.amount,0);return <div key={stage} className="mb-4"><div className="flex justify-between gap-2 text-sm mb-2"><span>{stage}</span><strong>{currency(value)}</strong></div><div className="h-2 rounded-full bg-blue-500/10 overflow-hidden"><div className="h-full rounded-full bg-blue-600" style={{width:(value/Math.max(...deals.map(x=>x.amount))*100)+'%'}}/></div></div>})}</section>
            </>}
          </div>
        </div>
      </div>
    </main>
  );
};
