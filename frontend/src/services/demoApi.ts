import { AxiosError, type AxiosAdapter } from 'axios';
export const DEMO_USER = { id: '000000000000000000000001', name: 'Demo Client', email: 'demo@pipelineos.example', role: 'Manager' as const, isVerified: true };
export const CONTACT_ADMIN = 'https://wa.me/917989335763?text=Hello%2C%20I%20would%20like%20to%20request%20access%20to%20PipelineOS.';
const users = [{ _id: DEMO_USER.id, name: DEMO_USER.name, email: DEMO_USER.email, role: DEMO_USER.role }, { _id: '000000000000000000000002', name: 'Alex Morgan', email: 'alex@example.test', role: 'Sales Executive' }];
const stages = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const date = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString();
const id = () => crypto.randomUUID();
type Row = Record<string, any>;
function seed(): Record<string, Row[]> {
  const customers = ['Northstar Studio','Summit Labs','Horizon Retail','Evergreen Tech'].map((company,i)=>({_id:'customer-'+i,company,industry:['Technology','Consulting','Retail','Technology'][i],contacts:[{name:['Jordan Lee','Casey Smith','Taylor Reed','Riley Chen'][i],email:'contact'+i+'@example.test',role:'Contact'}],address:{city:'Sample City',country:'India'},assignedTo:users[i%2],activityTimeline:[]}));
  return {
    customers,
    leads: customers.map((c,i)=>({_id:'lead-'+i,name:c.contacts[0].name,company:c.company,source:['Website','Referral','Email','Website'][i],status:['New','Contacted','Qualified','Qualified'][i],priority:['High','Medium','Low','High'][i],assignedTo:users[i%2],tags:['Sample'],notes:[]})),
    deals: ['New','Qualified','Proposal','Negotiation','Won'].map((stage,i)=>({_id:'deal-'+i,title:customers[i%4].company+' opportunity',customer:customers[i%4],stage,value:15000+i*10000,probability:[10,30,60,80,100][i],expectedCloseDate:date(i+7),assignedTo:users[i%2]})),
    tasks: ['Follow up with Northstar','Prepare proposal','Review account requirements','Send welcome email'].map((title,i)=>({_id:'task-'+i,title,dueDate:date(i),priority:i===0?'High':'Medium',status:i===3?'Completed':'Pending',assignedTo:users[i%2],recurrence:'None'})),
    meetings: ['Discovery call','Sales review','Client onboarding'].map((title,i)=>({_id:'meeting-'+i,title,datetime:date(i),participants:[users[0],users[1]],status:'Scheduled',notes:'Sample meeting'})),
    notifications: [],
  };
}
let records=seed();
export function resetDemoData(){ records=seed(); }
function sum(rows:Row[], key='value'){return rows.reduce((n,r)=>n+Number(r[key]||0),0);}
function normalize(body:Row) {
  const result={...body};
  if(typeof result.assignedTo==='string') result.assignedTo=users.find(u=>u._id===result.assignedTo);
  if(typeof result.customer==='string') result.customer=records.customers.find(r=>r._id===result.customer);
  if(Array.isArray(result.participants)) result.participants=result.participants.map(p=>typeof p==='string'?users.find(u=>u._id===p):p).filter(Boolean);
  return result;
}
export const demoAdapter: AxiosAdapter = async config => {
  const url=new URL(config.url || '/', 'https://demo.invalid');
  const path=url.pathname.replace(/^\/api\//,'/');
  const [kind,rowId,action]=path.split('/').filter(Boolean);
  const params={...Object.fromEntries(url.searchParams), ...config.params};
  const method=(config.method||'get').toLowerCase();
  const body:Row=typeof config.data==='string'?JSON.parse(config.data||'{}'):config.data||{};
  const respond=(data:any, raw=false)=>({data:raw?data:{success:true,data},status:200,statusText:'OK',headers:{},config});
  const deny=()=>{throw new AxiosError('This action is not available in the public sample workspace.','ERR_BAD_REQUEST',config,undefined,{data:{message:'This action is not available in the public sample workspace.'},status:403,statusText:'Forbidden',headers:{},config});};
  if(kind==='users'&&method==='get') return respond(users);
  if(kind==='auth'&&rowId==='me'&&method==='get') return respond(DEMO_USER);
  if(kind==='search'&&method==='get') {const q=String(params.q||'').toLowerCase();return respond(Object.fromEntries(['leads','customers','deals','tasks','meetings'].map(k=>[k,records[k].filter(r=>JSON.stringify(r).toLowerCase().includes(q)).slice(0,5)])));}
  const deals=records.deals, won=deals.filter(d=>d.stage==='Won');
  const distribution=stages.map(stage=>{const rows=deals.filter(d=>d.stage===stage);return {stage,value:sum(rows),count:rows.length};});
  if(kind==='dashboard'&&rowId==='stats'&&method==='get') return respond({kpis:{totalLeads:records.leads.length,totalCustomers:records.customers.length,dealsWon:won.length,dealsLost:deals.filter(d=>d.stage==='Lost').length,totalRevenue:sum(won),leadConversionRate:records.leads.length?Math.round(won.length/records.leads.length*100):0,weightedPipelineValue:deals.reduce((n,d)=>n+d.value*d.probability/100,0)},monthlySalesTrend:Array.from({length:6},(_,i)=>({month:new Date(new Date().getFullYear(),new Date().getMonth()-5+i,1).toLocaleString('en',{month:'short'}),revenue:i===5?sum(won):[8000,12000,10000,18000,24000][i]})),pipelineDistribution:distribution,upcomingMeetings:records.meetings.filter(m=>m.status==='Scheduled'),openTasks:records.tasks.filter(t=>t.status==='Pending'),recentActivities:[{_id:'activity-1',action:'Created',actorId:users[0],details:'Sample workspace opened',timestamp:date()}]});
  if(kind==='reports'&&rowId==='analytics'&&method==='get') return respond({salesByRep:users.map(u=>{const rows=won.filter(d=>d.assignedTo?._id===u._id);return {repName:u.name,totalSales:sum(rows),dealsCount:rows.length};}),leadsBySource:[...new Set(records.leads.map(l=>l.source))].map(source=>({source,count:records.leads.filter(l=>l.source===source).length})),stageConversions:distribution.map(d=>({_id:d.stage,count:d.count,totalValue:d.value}))});
  if(kind==='reports'&&rowId==='export'&&method==='get') {const rows=records[String(params.type)]||[];const keys=['_id','name','title','company','stage','status','value'];const esc=(v:any)=>'"'+String(v??'').replace(/"/g,'""')+'"';return respond([keys.join(','),...rows.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\n'),true);}
  if(!Object.prototype.hasOwnProperty.call(records,kind))return deny();
  const rows=records[kind];
  if(method==='get'){
    const filtered=rows.filter(r=>['status','priority','source','industry'].every(k=>!params[k]||params[k]==='All'||r[k]===params[k])&&(!params.search||JSON.stringify(r).toLowerCase().includes(String(params.search).toLowerCase())));
    if(kind==='deals'||kind==='notifications')return respond(filtered);
    const page=Math.max(1,Number(params.page)||1),limit=Math.max(1,Number(params.limit)||100);
    return respond({[kind]:filtered.slice((page-1)*limit,page*limit),pagination:{page,limit,total:filtered.length,pages:Math.ceil(filtered.length/limit)}});
  }
  if(method==='post'&&!rowId){ const row={_id:id(),notes:[],tags:[],contacts:[],activityTimeline:[],status:kind==='tasks'?'Pending':kind==='meetings'?'Scheduled':'New',...normalize(body)};rows.push(row);return respond(row);}
  const index=rows.findIndex(r=>r._id===rowId);
  if(index<0)return deny();
  if(kind==='leads'&&action==='notes'&&method==='post'){rows[index].notes.push({_id:id(),body:body.body,createdBy:users[0],createdAt:date()});return respond(rows[index]);}
  if(method==='put'){rows[index]={...rows[index],...normalize(body),...(action==='read'?{isRead:true}:{})};return respond(rows[index]);}
  if(method==='delete'){rows.splice(index,1);return respond(null);}
  return deny();
};
