// The database is disposable. Refuse to run against any remote/live database.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { once } = require('node:events');

const dbUri = process.env.CI_MONGODB_URI || 'mongodb://127.0.0.1:27017/pipelineos_ci';
assert.match(dbUri, /^mongodb:\/\/(127\.0\.0\.1|localhost):27017\/pipelineos_ci$/);
const random = () => crypto.randomBytes(40).toString('hex');
const ownerEmail = 'owner@pipelineos.example';
const repEmail = 'rep@pipelineos.example';
const password = 'Test!A1' + crypto.randomBytes(12).toString('hex');
const adminCode = random();
const staffCode = random();
const port = 5057;
const base = 'http://127.0.0.1:' + port + '/api';
const server = spawn(process.execPath, ['dist/server.js'], {
  env: { ...process.env, PORT: String(port), NODE_ENV: 'production', MONGODB_URI: dbUri,
    JWT_ACCESS_SECRET: random(), JWT_REFRESH_SECRET: random(), FRONTEND_URL: 'http://127.0.0.1:' + port,
    ADMIN_SETUP_EMAIL: ownerEmail, ADMIN_SETUP_TOKEN: adminCode, WORKSPACE_INVITE_CODE: staffCode },
  stdio: ['ignore', 'pipe', 'pipe']
});
let output = '';
server.stdout.on('data', chunk => { output += chunk; });
server.stderr.on('data', chunk => { output += chunk; });
let steps = 0;
async function request(path, { method='GET', body, token, cookie, expected=200, raw=false }={}) {
  const response = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(cookie ? { Cookie: cookie } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = raw ? await response.text() : await response.json();
  assert.equal(response.status, expected, method + ' ' + path + ' status: ' + (data.message || response.status));
  steps++;
  return { data: raw ? data : data.data, cookie: response.headers.get('set-cookie')?.split(';')[0], result: data };
}
async function main() {
  for(let i=0; i<60; i++) {
    if (server.exitCode !== null) throw Error('Server exited before health became ready');
    try { const r=await fetch(base+'/health'); if(r.ok) break; } catch {}
    await new Promise(resolve=>setTimeout(resolve,1000));
  }
  assert.equal((await request('/health')).result.database,'connected');
  await request('/dashboard/stats',{expected:401});
  await request('/auth/signup',{method:'POST',body:{name:'Outside User',email:'outside@pipelineos.example',password,inviteCode:'invalid'},expected:403});
  const owner = (await request('/auth/signup',{method:'POST',body:{name:'CI Owner',email:ownerEmail,password,inviteCode:adminCode},expected:201})).data;
  assert.equal(owner.role,'Admin');
  await request('/auth/signup',{method:'POST',body:{name:'CI Owner',email:ownerEmail,password,inviteCode:adminCode},expected:403});
  const rep = (await request('/auth/signup',{method:'POST',body:{name:'CI Sales',email:repEmail,password,inviteCode:staffCode},expected:201})).data;
  assert.equal(rep.role,'Sales Executive');
  const ownerLogin = await request('/auth/login',{method:'POST',body:{email:ownerEmail,password}});
  assert.equal(ownerLogin.data.user.role,'Admin'); assert.ok(ownerLogin.cookie);
  let token = ownerLogin.data.accessToken;
  const repLogin = await request('/auth/login',{method:'POST',body:{email:repEmail,password}});
  const rt=repLogin.data.accessToken;
  assert.equal((await request('/auth/me',{token})).data.id,owner.id);
  await request('/auth/login',{method:'POST',body:{email:ownerEmail,password:'incorrect'},expected:401});
  await request('/admin/overview',{expected:401});
  await request('/admin/overview',{token:rt,expected:403});
  await request('/admin/overview',{token,expected:403});
  await request('/admin/login',{method:'POST',body:{email:repEmail,password},expected:401});
  const adminLogin=await request('/admin/login',{method:'POST',body:{email:ownerEmail,password}});
  assert.equal(adminLogin.data.user.role,'Admin');
  assert.match(adminLogin.cookie,/^adminRefresh=/);
  const at=adminLogin.data.accessToken;
  await request('/admin/overview',{token:at});
  const team=(await request('/admin/team',{token:at})).data;
  assert.equal(team.users.length,2);
  assert.ok(!JSON.stringify(team).includes('passwordHash'));
  await request('/admin/invites',{method:'POST',token:rt,body:{email:'viewer@pipelineos.example',role:'Viewer'},expected:403});
  const inv=(await request('/admin/invites',{method:'POST',token:at,body:{email:'viewer@pipelineos.example',role:'Viewer'},expected:201})).data;
  await request('/auth/signup',{method:'POST',body:{name:'Wrong Email',email:'wrong@pipelineos.example',password,inviteCode:inv.code},expected:403});
  const viewer=(await request('/auth/signup',{method:'POST',body:{name:'CI Viewer',email:inv.email,password,inviteCode:inv.code},expected:201})).data;
  assert.equal(viewer.role,'Viewer');
  const vlogin=await request('/auth/login',{method:'POST',body:{email:inv.email,password}});
  await request('/leads',{method:'POST',token:vlogin.data.accessToken,body:{name:'No',company:'No'},expected:403});
  await request('/admin/team/'+viewer.id+'/role',{method:'PATCH',token:at,body:{role:'Manager'}});
  assert.equal((await request('/auth/me',{token:vlogin.data.accessToken})).data.role,'Manager');
  await request('/admin/team/'+owner.id+'/role',{method:'PATCH',token:at,body:{role:'Viewer'},expected:403});
  const adminRef=await request('/admin/refresh',{method:'POST',cookie:adminLogin.cookie});
  assert.ok(adminRef.cookie!==adminLogin.cookie);
  await request('/admin/refresh',{method:'POST',cookie:adminLogin.cookie,expected:401});
  await request('/auth/me',{token});
  await request('/admin/logout',{method:'POST',token:adminRef.data.accessToken});
  await request('/admin/refresh',{method:'POST',cookie:adminRef.cookie,expected:401});
  const lead=(await request('/leads',{method:'POST',token,expected:201,body:{name:'CI Prospect',company:'CI Company',assignedTo:owner.id,tags:['QA']}})).data;
  await request('/leads/'+lead._id,{token:rt,expected:403});
  const repLead=(await request('/leads',{method:'POST',token:rt,expected:201,body:{name:'CI Rep Prospect',company:'CI Rep Company',assignedTo:owner.id}})).data;
  assert.equal(repLead.assignedTo,rep.id);
  await request('/leads/'+repLead._id,{token:rt});
  await request('/leads/'+repLead._id,{method:'PUT',token:rt,body:{assignedTo:owner.id},expected:403});
  await request('/leads/'+lead._id,{method:'PUT',token,body:{status:'Qualified'}});
  await request('/leads/'+lead._id+'/notes',{method:'POST',token,body:{body:'E2E note'}});
  const customer=(await request('/customers',{method:'POST',token,expected:201,body:{company:'CI Company',contacts:[{name:'QA Contact',email:'contact@pipelineos.example'}],assignedTo:owner.id}})).data;
  await request('/customers/'+customer._id,{method:'PUT',token,body:{industry:'Software'}});
  const dealBody={title:'CI Deal',customer:customer._id,value:1234,probability:40,expectedCloseDate:new Date().toISOString(),assignedTo:owner.id};
  await request('/deals',{method:'POST',token:rt,body:dealBody,expected:403});
  const deal=(await request('/deals',{method:'POST',token,body:dealBody,expected:201})).data;
  const stats=(await request('/dashboard/stats',{token})).data;
  assert.equal(stats.kpis.weightedPipelineValue,493.6);
  await request('/deals/'+deal._id,{method:'PUT',token,body:{stage:'Won',probability:100}});
  const task=(await request('/tasks',{method:'POST',token,expected:201,body:{title:'CI Task',dueDate:new Date().toISOString(),assignedTo:owner.id}})).data;
  await request('/tasks/'+task._id,{method:'PUT',token,body:{status:'Completed'}});
  const meeting=(await request('/meetings',{method:'POST',token,expected:201,body:{title:'CI Meeting',datetime:new Date(Date.now()+86400000).toISOString(),participants:[owner.id,rep.id]}})).data;
  await request('/meetings/'+meeting._id,{token:rt});
  await request('/meetings/'+meeting._id,{method:'PUT',token,body:{status:'Completed'}});
  const notifications=(await request('/notifications',{token})).data;
  assert.ok(notifications.length>0);
  await request('/notifications/'+notifications[0]._id+'/read',{method:'PUT',token});
  await request('/reports/analytics',{token});
  const csv=(await request('/reports/export?type=deals',{token,raw:true})).data;
  assert.match(csv,/CI Deal/);
  await request('/leads?limit=9999',{token});
  const refreshed=await request('/auth/refresh',{method:'POST',cookie:ownerLogin.cookie});
  assert.ok(refreshed.cookie && refreshed.cookie!==ownerLogin.cookie);
  await request('/auth/refresh',{method:'POST',cookie:ownerLogin.cookie,expected:401});
  token=refreshed.data.accessToken;
  await request('/auth/me',{token});
  // The recovery endpoint is deliberately explicit when no email service is configured.
  await request('/auth/forgot-password',{method:'POST',body:{email:ownerEmail},expected:503});
  for (const [route,id] of [['meetings',meeting._id],['tasks',task._id],['deals',deal._id],['customers',customer._id],['leads',lead._id],['leads',repLead._id]]) {
    await request('/'+route+'/'+id,{method:'DELETE',token});
    await request('/'+route+'/'+id,{token,expected:404});
  }
  await request('/auth/logout',{method:'POST',token});
  await request('/auth/refresh',{method:'POST',cookie:refreshed.cookie,expected:401});
  console.log('PipelineOS integration passed: '+steps+' API responses verified');
}
main().catch(error=>{console.error(error.message);console.error(output.split('\n').filter(line=>/Status:|connection failed|initialization|Error/i.test(line)).slice(-15).join('\n'));process.exitCode=1;}).finally(async()=>{server.kill('SIGTERM');if(server.exitCode===null) await Promise.race([once(server,'exit'),new Promise(resolve=>setTimeout(resolve,3000))]);});
