/* DBA Virtual Assistant — Frontend (Vercel) */
/* API_BASE is injected by config.js loaded before this script */

const SID = 'sess-' + Math.random().toString(36).slice(2,9);
let curServer = 'PROD-DB-01';
let lastServers = [];

/* ── BOOT ──────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  setupNav(); setupQACards(); setupStandardsList();
  checkBackend(); refreshAll();
  setInterval(refreshAll, 20000);
});

async function checkBackend() {
  const pill = document.getElementById('backendStatus');
  try {
    pill.textContent = '⬤ Connecting…'; pill.className = 'status-pill connecting';
    const r = await fetch(`${API_BASE}/health`);
    if (r.ok) { pill.textContent = '⬤ Live'; pill.className = 'status-pill'; }
    else throw new Error();
  } catch { pill.textContent = '⬤ Offline'; pill.className = 'status-pill offline'; }
}

function refreshAll() { loadStats(); loadServers(); loadApprovals(); loadOnboarding(); }

/* ── NAV ───────────────────────────────────────── */
const PAGE_META = {
  'chat':              ['AI Chat Assistant','Ask anything about database administration'],
  'quick-actions':     ['Quick Actions','Common DBA tasks with one click'],
  'servers':           ['Server Status','Live metrics for all monitored servers'],
  'statement-builder': ['Statement Builder','Build SQL statements with AI assistance'],
  'approvals':         ['Approval Queue','Review and approve governance requests'],
  'audit-logs':        ['Audit Logs','Full trail of AI and user actions'],
  'onboarding':        ['Onboarding Guide','Structured learning path for new DBAs'],
  'standards':         ['DBA Standards','Client standards library powered by AI'],
};

function setupNav() {
  document.querySelectorAll('.nav-item').forEach(el =>
    el.addEventListener('click', e => { e.preventDefault(); navigateTo(el.dataset.page); }));
}

function navigateTo(id) {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.toggle('active', el.dataset.page===id));
  document.querySelectorAll('.page').forEach(el => el.classList.toggle('active', el.id===`page-${id}`));
  const [t,s] = PAGE_META[id]||['DBA Assistant',''];
  setText('pageTitle',t); setText('pageSub',s);
  if (id==='approvals')     loadApprovals(true);
  if (id==='audit-logs')    loadAuditLogs();
  if (id==='servers')       renderServersFull();
  if (id==='onboarding')    renderOnboardingFull();
  if (id==='statement-builder') sbUpdateTemplate();
}

function onServerChange(sel) {
  curServer = sel.value.split(' ')[0];
  setText('connectedServer', curServer);
  showToast(`Switched to ${curServer}`);
}

/* ── STATS ─────────────────────────────────────── */
async function loadStats() {
  try {
    const d = await api('/api/stats');
    setText('stat0', d.training_hours_saved+' hrs');
    setText('stat1', d.manual_tasks_reduced_pct+'%');
    setText('stat2', d.statements_generated);
    setText('stat3', d.pending_approvals);
  } catch(_) {}
}

/* ── SERVERS ───────────────────────────────────── */
async function loadServers() {
  try { lastServers = await api('/api/servers'); renderServersMini(lastServers); renderServersFull(); } catch(_) {}
}

function renderServersMini(servers) {
  const el = document.getElementById('serverListMini'); if(!el) return;
  el.innerHTML = servers.map(s => {
    const dot=s.status==='online'?'green':s.status==='warning'?'yellow':'red';
    const cpuC=s.metrics.cpu>75?'#f59e0b':'#3b82f6', memC=s.metrics.memory>80?'#ef4444':'#10b981';
    return `<div class="server-item">
      <div class="server-info"><div class="dot ${dot}"></div><div><div class="s-name">${s.name}</div><div class="s-meta">${s.type} &middot; ${s.ip}</div></div></div>
      <div class="s-metrics">
        <div class="metric"><div class="m-lbl">CPU</div><div class="m-bar"><div class="m-fill" style="width:${s.metrics.cpu}%;background:${cpuC}"></div></div><div class="m-val">${s.metrics.cpu}%</div></div>
        <div class="metric"><div class="m-lbl">MEM</div><div class="m-bar"><div class="m-fill" style="width:${s.metrics.memory}%;background:${memC}"></div></div><div class="m-val">${s.metrics.memory}%</div></div>
      </div></div>`;
  }).join('');
}

function renderServersFull() {
  const el = document.getElementById('serversFullGrid'); if(!el||!lastServers.length) return;
  el.innerHTML = lastServers.map(s => {
    const dot=s.status==='online'?'green':s.status==='warning'?'yellow':'red';
    const cpuC=s.metrics.cpu>75?'#f59e0b':'#3b82f6', memC=s.metrics.memory>80?'#ef4444':'#10b981', diskC=s.metrics.disk>85?'#ef4444':'#8b5cf6';
    return `<div class="server-card">
      <div class="server-card-hdr">
        <div><div class="server-card-name"><span class="dot ${dot}" style="display:inline-block;margin-right:6px;vertical-align:middle"></span>${s.name}</div><div class="server-card-type">${s.type} &middot; ${s.ip}</div></div>
        <span class="risk-badge ${dot==='green'?'low':dot==='yellow'?'medium':'high'}">${s.status.toUpperCase()}</span>
      </div>
      <div class="server-card-body">
        <div class="metric-row"><div class="m-lbl">CPU</div><div class="m-bar"><div class="m-fill" style="width:${s.metrics.cpu}%;background:${cpuC}"></div></div><div class="m-val">${s.metrics.cpu}%</div></div>
        <div class="metric-row"><div class="m-lbl">Memory</div><div class="m-bar"><div class="m-fill" style="width:${s.metrics.memory}%;background:${memC}"></div></div><div class="m-val">${s.metrics.memory}%</div></div>
        <div class="metric-row"><div class="m-lbl">Disk</div><div class="m-bar"><div class="m-fill" style="width:${s.metrics.disk}%;background:${diskC}"></div></div><div class="m-val">${s.metrics.disk}%</div></div>
        <div class="server-extras">
          <div class="extra-stat"><div class="extra-stat-val">${s.metrics.connections}</div><div class="extra-stat-lbl">Connections</div></div>
          <div class="extra-stat"><div class="extra-stat-val">${s.metrics.uptime_days}d</div><div class="extra-stat-lbl">Uptime</div></div>
        </div>
      </div></div>`;
  }).join('');
}

/* ── APPROVALS ─────────────────────────────────── */
async function loadApprovals(full=false) {
  try {
    const items = await api('/api/approvals');
    renderApprovalsMini(items);
    if(full) renderApprovalsTable(items);
    setText('approvalBadgeNav', items.length);
    setText('approvalCountBadge', `${items.length} Pending`);
  } catch(_) {}
}

function renderApprovalsMini(items) {
  const el = document.getElementById('approvalListMini'); if(!el) return;
  if(!items.length){el.innerHTML='<div class="loading-placeholder">✅ No pending approvals</div>';return;}
  const ri={high:'⚠️',medium:'📝',low:'🔑'}, rc={high:'red',medium:'yellow',low:'blue'};
  el.innerHTML = items.slice(0,4).map(a=>`
    <div class="approval-item" id="appr-mini-${a.id}">
      <div class="appr-icon ${rc[a.risk]||'blue'}">${ri[a.risk]||'📋'}</div>
      <div class="appr-body"><div class="appr-title">${esc(a.title)}</div><div class="appr-meta">${a.server} &middot; ${a.requested_by}</div></div>
      <div class="appr-btns">
        <button class="btn-approve" onclick="handleApproval('${a.id}','approve')">✓</button>
        <button class="btn-reject"  onclick="handleApproval('${a.id}','reject')">✗</button>
      </div></div>`).join('');
}

function renderApprovalsTable(items) {
  const tb=document.getElementById('approvalsBody'); if(!tb) return;
  if(!items.length){tb.innerHTML='<tr><td colspan="6" class="td-loading">✅ No pending approvals</td></tr>';return;}
  const ri={high:'⚠️',medium:'📝',low:'🔑'};
  tb.innerHTML = items.map(a=>`<tr id="appr-row-${a.id}">
    <td><span class="risk-badge ${a.risk}">${ri[a.risk]||''} ${a.risk.toUpperCase()}</span></td>
    <td style="max-width:200px">${esc(a.title)}</td><td>${a.server}</td><td>${a.requested_by}</td>
    <td style="font-size:11px;color:#64748b">${fmtDate(a.created_at)}</td>
    <td><div class="tbl-actions">
      <button class="btn-approve" onclick="handleApproval('${a.id}','approve')">✓</button>
      <button class="btn-reject"  onclick="handleApproval('${a.id}','reject')">✗</button>
    </div></td></tr>`).join('');
}

async function handleApproval(id, action) {
  try {
    await api(`/api/approvals/${id}`,'PATCH',{action,reviewed_by:'John DBA'});
    fadeRemove(`appr-mini-${id}`, action==='approve'?10:-10);
    fadeRemove(`appr-row-${id}`,  action==='approve'?10:-10);
    showToast(action==='approve'?'Request Approved ✓':'Request Rejected ✗');
    loadStats(); loadApprovals();
  } catch(_){showToast('Error processing request');}
}

async function sendToApprovalAPI(title) {
  try {
    await api('/api/approvals','POST',{title:title||'AI Generated Statement',description:'Sent from chat',server:curServer,requested_by:'John DBA',risk:'medium'});
    loadApprovals(); loadStats(); showToast('Sent to Approval Queue ✓');
  } catch(_){showToast('Sent to Approval Queue ✓');}
}

/* ── AUDIT LOGS ────────────────────────────────── */
async function loadAuditLogs() {
  try {
    const logs = await api('/api/audit-logs?limit=100');
    const tb=document.getElementById('auditBody'); if(!tb) return;
    if(!logs.length){tb.innerHTML='<tr><td colspan="4" class="td-loading">No events yet</td></tr>';return;}
    tb.innerHTML = logs.map(l=>`<tr>
      <td style="white-space:nowrap;color:#64748b;font-size:11.5px">${fmtDate(l.timestamp)}</td>
      <td>${esc(l.user_message||l.event||'—')}</td><td>${l.server||'—'}</td>
      <td>${l.requires_approval?'<span class="risk-badge high">YES</span>':'<span class="risk-badge low">NO</span>'}</td>
    </tr>`).join('');
  } catch(_) {}
}

function exportAuditLogs() {
  api('/api/audit-logs?limit=1000').then(logs=>{
    const csv='Timestamp,Event,Server,RequiresApproval\n'+
      logs.map(l=>`"${l.timestamp}","${l.user_message||l.event||''}","${l.server||''}","${l.requires_approval}"`).join('\n');
    dlFile('audit_logs.csv',csv,'text/csv'); showToast('Exported ✓');
  });
}

/* ── ONBOARDING ────────────────────────────────── */
async function loadOnboarding() {
  try { const d=await api('/api/onboarding'); renderOnboardingMini(d); renderOnboardingFull(d); } catch(_) {}
}
function renderOnboardingMini(d) {
  const bar=document.getElementById('onboardingBar'),pct=document.getElementById('onboardingPct'),list=document.getElementById('onboardingChecklist');
  if(bar) bar.style.width=d.progress_pct+'%'; if(pct) pct.textContent=d.progress_pct+'%';
  if(list) list.innerHTML=d.steps.map(s=>{
    if(s.done) return `<div class="check-item done">✅ ${s.title}</div>`;
    if(s.active) return `<div class="check-item active" onclick="completeStep(${s.id})">🔵 ${s.title}</div>`;
    return `<div class="check-item">⬜ ${s.title}</div>`;
  }).join('');
}
function renderOnboardingFull(d) {
  if(!d) return;
  const bar=document.getElementById('onboardingBarFull'),pct=document.getElementById('onboardingPctFull'),list=document.getElementById('onboardingStepsFull');
  if(bar) bar.style.width=d.progress_pct+'%'; if(pct) pct.textContent=d.progress_pct+'%';
  if(list) list.innerHTML=d.steps.map((s,i)=>{
    const cls=s.done?'done':s.active?'active':'', click=s.active?`onclick="completeStep(${s.id})"`:'';
    return `<div class="ob-step ${cls}" ${click}><div class="ob-num">${s.done?'✓':i+1}</div><div class="ob-title">${s.title}${s.active?' — click to complete':''}</div></div>`;
  }).join('');
}
async function completeStep(id) {
  try { await api(`/api/onboarding/${id}`,'PATCH'); loadOnboarding(); showToast('Step completed ✓'); } catch(_) {}
}
function askOnboardingTip(q) { navigateTo('chat'); setTimeout(()=>{document.getElementById('chatInput').value=q; sendMessage();},100); }

/* ── QUICK ACTIONS ─────────────────────────────── */
const QA_CARDS = [
  {icon:'🔍',bg:'#eff6ff',title:'Long-Running Queries',desc:'Find queries exceeding threshold',tag:'blue',prompt:'Show me long-running queries on the current server with execution plan info'},
  {icon:'🗂️',bg:'#f0fdf4',title:'Index Fragmentation',desc:'Check and report index fragmentation',tag:'green',prompt:'Generate a complete index fragmentation report script with rebuild recommendations'},
  {icon:'💾',bg:'#fff7ed',title:'Full Backup Script',desc:'Full backup with compression',tag:'orange',prompt:'Generate a full database backup script with compression and checksum validation'},
  {icon:'🔒',bg:'#faf5ff',title:'Permissions Audit',desc:'Audit all user permissions and roles',tag:'purple',prompt:'Create a script to audit all database users, permissions and role memberships'},
  {icon:'⛔',bg:'#fef2f2',title:'Blocking Sessions',desc:'Identify blocking and blocked sessions',tag:'orange',prompt:'Show all blocking and blocked sessions with query text and wait types'},
  {icon:'📈',bg:'#eff6ff',title:'Top CPU Queries',desc:'Top 10 CPU-consuming queries',tag:'blue',prompt:'Generate a script to find top 10 CPU consuming queries from the plan cache'},
  {icon:'🧹',bg:'#f0fdf4',title:'Clean Old Backups',desc:'Remove old backup files safely',tag:'green',prompt:'Generate a script to clean up backup files older than 30 days with logging'},
  {icon:'📊',bg:'#fff7ed',title:'Database Size Report',desc:'Data and log file size report',tag:'orange',prompt:'Generate a database size report showing data file, log file, and free space for all databases'},
  {icon:'🔑',bg:'#faf5ff',title:'Create Login & User',desc:'New login and database user',tag:'purple',prompt:'Generate a script to create a new SQL Server login and database user with standard permissions'},
  {icon:'🔄',bg:'#eff6ff',title:'Rebuild Indexes',desc:'Rebuild or reorganize fragmented indexes',tag:'blue',prompt:'Generate a script to rebuild indexes >30% fragmentation and reorganize 5-30% for current database'},
  {icon:'📋',bg:'#f0fdf4',title:'Table Row Counts',desc:'Accurate row counts for all tables',tag:'green',prompt:'Create a script to get row counts for all tables in current database sorted by size'},
  {icon:'🛡️',bg:'#fff7ed',title:'Security Audit',desc:'Audit security vulnerabilities',tag:'orange',prompt:'Generate a security audit script checking SQL Server security vulnerabilities and misconfigurations'},
];
function setupQACards() {
  const g=document.getElementById('quickActionsGrid'); if(!g) return;
  g.innerHTML=QA_CARDS.map((c,i)=>`<div class="qa-card" onclick="qaRun(${i})"><div class="qa-icon" style="background:${c.bg}">${c.icon}</div><div class="qa-title">${c.title}</div><div class="qa-desc">${c.desc}</div><span class="qa-tag ${c.tag}">${c.tag.toUpperCase()}</span></div>`).join('');
}
function qaRun(i) { navigateTo('chat'); setTimeout(()=>{document.getElementById('chatInput').value=QA_CARDS[i].prompt; sendMessage();},100); }

/* ── STATEMENT BUILDER ─────────────────────────── */
const SB_TPL = {
  SELECT:'SELECT {columns}\nFROM   {schema}.{table}\nWHERE  {where}\nORDER  BY 1;',
  INSERT:'INSERT INTO {schema}.{table} ({columns})\nVALUES (/* values */);',
  UPDATE:'UPDATE {schema}.{table}\nSET    /* col = val */\nWHERE  {where};',
  DELETE:'-- WARNING: Review before running\nDELETE FROM {schema}.{table}\nWHERE  {where};',
  CREATE_INDEX:'CREATE NONCLUSTERED INDEX IX_{table}_{col}\nON {schema}.{table} ({columns})\nINCLUDE (/* include_cols */);',
  CREATE_TABLE:'CREATE TABLE {schema}.{table} (\n    id    INT  IDENTITY(1,1) NOT NULL,\n    {columns}\n    CONSTRAINT PK_{table} PRIMARY KEY (id)\n);',
  BACKUP:"BACKUP DATABASE [YourDatabase]\nTO DISK = N'\\\\Server\\Backups\\DB_'+CONVERT(VARCHAR,GETDATE(),112)+'.bak'\nWITH FORMAT, INIT, COMPRESSION, CHECKSUM, STATS=10;",
  GRANT:'GRANT {columns} ON {schema}.{table} TO [{where}];',
};
function sbUpdateTemplate() {
  const op=val('sbOperation'), tbl=val('sbTable')||'dbo.table_name', col=val('sbColumns')||'*', whr=val('sbWhere')||'1=1';
  const [schema,table]=tbl.includes('.')?tbl.split('.'):[' dbo',tbl];
  const sql=(SB_TPL[op]||'').replace(/{schema}/g,schema).replace(/{table}/g,table).replace(/{columns}/g,col).replace(/{where}/g,whr).replace(/{col}/g,col.split(',')[0].trim());
  const out=document.getElementById('sbOutput'); if(out) out.innerHTML=mkCode(sql,'SQL');
}
async function sbGenerate() {
  const out=document.getElementById('sbOutput');
  if(out) out.innerHTML='<div class="loading-placeholder">🤖 Generating with AI…</div>';
  try {
    const d=await api('/api/chat','POST',{message:`Generate a ${val('sbOperation')} SQL for ${val('sbPlatform')}. Table: ${val('sbTable')||'dbo.table'}, Columns: ${val('sbColumns')||'*'}${val('sbWhere')?', WHERE: '+val('sbWhere'):''}${val('sbNotes')?'. Context: '+val('sbNotes'):''}. Enterprise DBA standards with error handling.`,session_id:SID,server_context:curServer});
    if(out) out.innerHTML=renderMD(d.reply);
    if(d.requires_approval) showToast('⚠️ Added to Approval Queue');
  } catch(e){ if(out) out.innerHTML=`<div class="info-box warn">⚠️ Backend error: ${e.message}</div>`; }
}
function sbSendToApproval(){ sendToApprovalAPI(`${val('sbOperation')} on ${val('sbTable')||'table'}`); }
function sbCopy(){ const el=document.getElementById('sbOutput'); navigator.clipboard.writeText(el?.querySelector('code')?.textContent||el?.textContent||'').then(()=>showToast('Copied ✓')); }

/* ── DBA STANDARDS ─────────────────────────────── */
const STANDARDS=[
  {icon:'📛',title:'Naming Conventions',prompt:'Explain enterprise SQL Server naming conventions for tables, columns, indexes, stored procedures and constraints'},
  {icon:'🔐',title:'Security Standards',prompt:'What are the security standards for DBAs? Cover logins, users, roles, schemas and least-privilege access'},
  {icon:'💾',title:'Backup & Recovery',prompt:'What are backup and recovery standards? Cover full, differential, log backups, RPO/RTO and verification'},
  {icon:'📈',title:'Performance Standards',prompt:'Performance tuning standards: indexing strategy, query standards, statistics and maintenance plans'},
  {icon:'🔄',title:'Change Management',prompt:'Change management standards for database changes: testing, approval, rollback and documentation'},
  {icon:'📝',title:'Scripting Standards',prompt:'T-SQL scripting standards: header comments, error handling, transactions and formatting rules'},
  {icon:'🏗️',title:'Schema Design',prompt:'Database schema design standards: normalization, data types, constraints and partitioning guidelines'},
  {icon:'🔍',title:'Monitoring Standards',prompt:'Monitoring standards for SQL Server: alerts, thresholds, DMVs to watch and escalation procedures'},
  {icon:'📦',title:'Deployment Standards',prompt:'Database deployment standards: pre-deployment checks, migration scripts and post-deployment validation'},
];
function setupStandardsList(){
  const el=document.getElementById('standardsList'); if(!el) return;
  el.innerHTML=STANDARDS.map((s,i)=>`<div class="std-item" onclick="loadStandard(${i})" id="std-item-${i}"><span class="std-icon">${s.icon}</span> ${s.title}</div>`).join('');
}
async function loadStandard(i){
  const s=STANDARDS[i];
  document.querySelectorAll('.std-item').forEach((el,j)=>el.classList.toggle('active',j===i));
  setText('standardTitle',s.title);
  const c=document.getElementById('standardContent'); c.innerHTML='<div class="loading-placeholder">🤖 Loading AI guidance…</div>';
  try { const d=await api('/api/chat','POST',{message:s.prompt,session_id:'standards',server_context:curServer}); c.innerHTML=renderMD(d.reply); }
  catch(e){ c.innerHTML=`<div class="info-box warn">⚠️ ${e.message}</div>`; }
}

/* ── CHAT ──────────────────────────────────────── */
async function sendMessage(){
  const input=document.getElementById('chatInput'), text=input.value.trim(); if(!text) return;
  addMsg(`<div class="msg-bubble user-bubble">${esc(text)}</div><div class="msg-av user-av">JD</div>`,'user');
  input.value=''; showTyping();
  try {
    const d=await api('/api/chat','POST',{message:text,session_id:SID,server_context:curServer});
    removeTyping();
    const note=d.requires_approval?`<div class="info-box warn">⚠️ <strong>Governance flag:</strong> Added to Approval Queue.${d.approval_item?` ID: <code class="ic">${d.approval_item.id}</code> · Risk: <strong>${d.approval_item.risk}</strong>`:''}</div>`:'';
    addMsg(`<div class="msg-av bot-av">🤖</div><div class="msg-bubble">${renderMD(d.reply)}${note}<div class="msg-actions"><button class="btn-sm blue" onclick="sendToApprovalAPI('${esc(text.slice(0,50))}')">🔒 Approval</button><button class="btn-sm ghost" onclick="navigator.clipboard.writeText(this.closest('.msg-bubble').querySelector('code,pre')?.textContent||'').then(()=>showToast('Copied ✓'))">📋 Copy</button></div></div>`,'bot');
    if(d.requires_approval){loadApprovals();loadStats();}
  } catch(e){removeTyping();addMsg(`<div class="msg-av bot-av">🤖</div><div class="msg-bubble"><div class="info-box warn">⚠️ Backend unreachable: ${e.message}</div></div>`,'bot');}
}
function sendChip(btn){document.getElementById('chatInput').value=btn.textContent.trim();sendMessage();}
function handleKey(e){if(e.key==='Enter') sendMessage();}
function addMsg(html,role){const msgs=document.getElementById('chatMessages'),div=document.createElement('div');div.className=`message ${role}`;div.innerHTML=html;msgs.appendChild(div);msgs.scrollTop=msgs.scrollHeight;}
function showTyping(){const div=document.createElement('div');div.className='message bot';div.id='typingInd';div.innerHTML='<div class="msg-av bot-av">🤖</div><div class="msg-bubble"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>';const msgs=document.getElementById('chatMessages');msgs.appendChild(div);msgs.scrollTop=msgs.scrollHeight;}
function removeTyping(){document.getElementById('typingInd')?.remove();}
async function clearChat(){try{await api(`/api/chat/${SID}`,'DELETE');}catch(_){}document.getElementById('chatMessages').innerHTML='';addMsg('<div class="msg-av bot-av">🤖</div><div class="msg-bubble"><p>Chat cleared. How can I help?</p></div>','bot');}
function exportChat(){const t=[...document.querySelectorAll('.msg-bubble')].map(e=>e.textContent.trim()).join('\n\n---\n\n');dlFile('chat.txt',t,'text/plain');showToast('Exported ✓');}

/* ── MARKDOWN ──────────────────────────────────── */
function renderMD(text){
  if(!text) return '';
  text=text.replace(/```(\w*)\n?([\s\S]*?)```/g,(_,lang,code)=>mkCode(code.trim(),lang));
  text=text.replace(/`([^`\n]+)`/g,'<code class="ic">$1</code>');
  text=text.replace(/\*\*\*(.+?)\*\*\*/g,'<strong><em>$1</em></strong>');
  text=text.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
  text=text.replace(/\*(.+?)\*/g,'<em>$1</em>');
  text=text.replace(/^### (.+)$/gm,'<h4 class="md-h4">$1</h4>');
  text=text.replace(/^## (.+)$/gm,'<h3 class="md-h3">$1</h3>');
  text=text.replace(/^# (.+)$/gm,'<h2 class="md-h2">$1</h2>');
  text=text.replace(/((?:^[ \t]*[-*] .+\n?)+)/gm,m=>'<ul>'+m.replace(/^[ \t]*[-*] (.+)$/gm,'<li>$1</li>')+'</ul>');
  text=text.replace(/((?:^[ \t]*\d+\. .+\n?)+)/gm,m=>'<ol>'+m.replace(/^[ \t]*\d+\. (.+)$/gm,'<li>$1</li>')+'</ol>');
  text=text.replace(/\n{2,}/g,'</p><p>'); text=`<p>${text}</p>`;
  text=text.replace(/<p>\s*<\/p>/g,'');
  return text;
}
function mkCode(code,lang){return `<div class="code-block"><div class="code-hdr"><span>${lang?lang.toUpperCase():'CODE'}</span><button class="copy-btn" onclick="this.closest('.code-block').querySelector('code').textContent&&navigator.clipboard.writeText(this.closest('.code-block').querySelector('code').textContent).then(()=>{this.textContent='✅ Copied';setTimeout(()=>this.textContent='📋 Copy',2000)})">📋 Copy</button></div><pre><code>${esc(code)}</code></pre></div>`;}

/* ── MODAL ─────────────────────────────────────── */
function openModal(title,html){setText('modalTitle',title);document.getElementById('modalBody').innerHTML=html;document.getElementById('modalBackdrop').classList.add('open');}
function closeModal(){document.getElementById('modalBackdrop').classList.remove('open');}

/* ── TOAST ─────────────────────────────────────── */
let _tt;
function showToast(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(_tt);_tt=setTimeout(()=>el.classList.remove('show'),3000);}

/* ── UTILS ─────────────────────────────────────── */
async function api(path,method='GET',body=null){
  const opts={method,headers:{}};
  if(body){opts.body=JSON.stringify(body);opts.headers['Content-Type']='application/json';}
  const r=await fetch(API_BASE+path,opts);
  if(!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  if(r.status===204) return null;
  return r.json();
}
function esc(t){if(!t)return'';return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function val(id){return document.getElementById(id)?.value||'';}
function setText(id,v){const el=document.getElementById(id);if(el)el.textContent=v;}
function fmtDate(iso){try{return new Date(iso).toLocaleString();}catch{return iso;}}
function fadeRemove(id,dx){const el=document.getElementById(id);if(!el)return;el.style.transition='all .3s';el.style.opacity='0';el.style.transform=`translateX(${dx}px)`;setTimeout(()=>el.remove(),320);}
function dlFile(name,content,type){const a=document.createElement('a'),bl=new Blob([content],{type});a.href=URL.createObjectURL(bl);a.download=name;a.click();}
