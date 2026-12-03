import { useEffect, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';

type Row = Record<string, unknown>;
type Panel = 'overview' | 'reports' | 'accounts' | 'flags' | 'audit' | 'safety' | 'releases';
const panels: Array<[Panel,string]> = [['overview','Overview'],['reports','Reports'],['accounts','Accounts'],['flags','Feature Controls'],['audit','Activity Log'],['safety','Safety & MI'],['releases','App Updates']];
const statuses = ['open','triaged','reviewed','dismissed','actioned'];
const endpoint = 'https://cazuvmmwpakisnfaltxe.supabase.co/functions/v1/musica-firebase-admin-workspace';
const control = 'rounded-lg border border-white/15 bg-[#241527] px-3 py-2 text-sm text-white disabled:opacity-45';
const card = 'space-y-3 rounded-xl border border-white/10 bg-white/[0.03] p-4';
const str = (v: unknown) => typeof v === 'string' || typeof v === 'number' ? String(v) : '';
const rows = (v: unknown) => Array.isArray(v) ? v as Row[] : [];
const human = (v: unknown) => str(v).replaceAll('_',' ');
const formatDate = (v: unknown) => Number.isFinite(Date.parse(str(v))) ? new Date(str(v)).toLocaleString() : '—';

export function AppAdminWorkspace() {
  const { user, isAdmin } = useFirebase();
  const [panel,setPanel] = useState<Panel>('overview');
  const [data,setData] = useState<unknown>(null);
  const [query,setQuery] = useState('');
  const [status,setStatus] = useState('');
  const [offset,setOffset] = useState(0);
  const [input,setInput] = useState<Row>({});
  const [revision,setRevision] = useState(0);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [notice,setNotice] = useState('');
  const [error,setError] = useState('');
  const [selection,setSelection] = useState<Row|null>(null);
  const [decision,setDecision] = useState('');
  const [reason,setReason] = useState('');
  async function call(operation:string, args:Row, signal?:AbortSignal) {
    if (!user || !isAdmin) throw new Error('Admin access is required.');
    const token = await user.getIdToken();
    const res = await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({operation,input:args}),signal,cache:'no-store'});
    const payload = await res.json();
    if (!res.ok) throw new Error(typeof payload.error==='string' ? payload.error : 'App admin service unavailable.');
    return payload.data;
  }
  useEffect(() => {
    const controller = new AbortController();
    setError(''); setLoading(panel !== 'accounts' || Boolean(input.query));
    if (panel === 'accounts' && !input.query) return () => controller.abort();
    const request = panel === 'safety'
      ? Promise.all([call('queue',{},controller.signal),call('trends',{},controller.signal),call('policy',{},controller.signal)])
      : call(panel,input,controller.signal);
    request.then(value=>{if(!controller.signal.aborted) setData(value);})
      .catch(e=>{if(!controller.signal.aborted) setError(e instanceof Error?e.message:'Could not load this section.');})
      .finally(()=>{if(!controller.signal.aborted) setLoading(false);});
    return () => controller.abort();
  },[user,isAdmin,panel,input,revision]);
  function go(next:Panel) {
    if(next===panel || saving) return;
    setPanel(next); setQuery(''); setStatus(''); setOffset(0); setInput({});
    setData(null); setNotice(''); setError(''); setSelection(null); setReason(''); setDecision('');
  }
  function search(nextOffset = 0) {
    setSelection(null); setData(null); setOffset(nextOffset);
    setInput(panel==='accounts' ? {query:query.trim()} : {query:query.trim(),status,offset:nextOffset});
  }
  function choose(row:Row) {setSelection(row);setDecision('');setReason('');setNotice('');}
  async function saveDecision() {
    if (!selection || !reason.trim() || !decision || saving) return;
    setSaving(true);setError('');setNotice('');
    try {
      if(panel==='reports') await call('reviewReport',{id:selection.id,status:decision,reason:reason.trim(),updatedAt:selection.updated_at});
      else if(panel==='flags') await call('updateFlag',{key:selection.feature_key,enabled:decision==='enable',reason:reason.trim()});
      else return;
      setSelection(null);setData(null);setRevision(x=>x+1);setNotice('Change saved.');
    } catch (e) {setError(e instanceof Error?e.message:'Could not save your change.');}
    finally {setSaving(false);}
  }
  const visible = rows(data);
  const stats = data && typeof data==='object' && !Array.isArray(data) ? data as Row : {};
  return <section className="space-y-5" id="app-admin-workspace" role="tabpanel" aria-labelledby="app-admin-tab">
    <div><h2 className="text-xl font-semibold text-white">Musica App Admin</h2>
      <p className="text-sm text-white/65">Uses your existing Google sign-in. Only active Musica app admins can view this workspace.</p></div>
    <nav aria-label="App admin sections" className="flex flex-wrap gap-2">
      {panels.map(([key,label])=><button type="button" className={control} disabled={saving} aria-pressed={key===panel} onClick={()=>go(key)} key={key}>{label}</button>)}
    </nav>
    <div className={card}>
      {(panel==='reports'||panel==='accounts')&&<form className="flex flex-wrap items-end gap-3" onSubmit={e=>{e.preventDefault();search();}}>
        <label className="flex flex-col gap-1">{panel==='accounts'?'Username, name, or account ID':'Search trusted reports'}
          <input className={control} type="search" value={query} onChange={e=>setQuery(e.currentTarget.value)} maxLength={120} required={panel==='accounts'} minLength={panel==='accounts'?2:undefined}/></label>
        {panel==='reports'&&<label className="flex flex-col gap-1">Status<select className={control} value={status} onChange={e=>setStatus(e.currentTarget.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>}
        <button className={control} disabled={saving}>Search</button>
      </form>}
      <p role="status" className="text-white/70">{loading?'Loading…':notice}</p>
      {error&&<p role="alert" className="text-rose-200">{error}</p>}
      {!loading&&!error&&<>
        {panel==='overview'&&data!==null&&<><h3 className="font-semibold">Trusted reports</h3><dl className="flex flex-wrap gap-4">{statuses.map(s=><div key={s}><dt className="capitalize text-white/65">{s}</dt><dd className="text-xl">{str(stats[s])||'—'}</dd></div>)}</dl><p className="text-sm text-white/60">Music ad submissions and automated email alerts are not connected in this workspace.</p></>}
        {panel==='reports'&&<><div className="grid gap-3">{visible.slice(0,25).map(r=><button type="button" disabled={saving} className={control+' text-left'} key={str(r.id)} onClick={()=>choose(r)}><strong>{str(r.category)||'Report'}</strong> · {human(r.status)}<br/><span className="line-clamp-2 text-white/75">{str(r.description)}</span></button>)}</div>
          {data!==null&&!visible.length&&<p>No reports match.</p>}
          <div className="flex gap-2"><button className={control} type="button" disabled={offset===0||saving} onClick={()=>search(Math.max(0,offset-25))}>Previous</button><button className={control} type="button" disabled={visible.length<26||saving} onClick={()=>search(offset+25)}>Next</button></div></>}
        {panel==='accounts'&&<>{data!==null&&!visible.length&&<p>No accounts match.</p>}{visible.map(r=><article className={card} key={str(r.musica_user_id)}><strong>{str(r.username)?'@'+str(r.username):str(r.display_name)||'Musica account'}</strong><p>{human(r.account_status)} · {human(r.role)}</p><p className="text-sm text-white/65">{str(r.musica_user_id)}</p></article>)}<p className="text-sm text-white/60">Account search only. The imported enforcement actions aren’t connected here.</p></>}
        {panel==='flags'&&<>{!visible.length&&<p>No feature flags.</p>}{visible.map(r=><article className={card} key={str(r.feature_key)}><strong className="capitalize">{human(r.feature_key)}</strong><p>{r.is_enabled===true?'Enabled':'Disabled'}</p><button className={control} type="button" disabled={saving} onClick={()=>{choose(r);setDecision(r.is_enabled===true?'disable':'enable');}}>{r.is_enabled===true?'Disable':'Enable'}</button></article>)}</>}
        {panel==='audit'&&<>{!visible.length&&<p>No activity entries.</p>}{visible.map((r,i)=><article className={card} key={str(r.id)||i}><strong>{human(r.action ?? r.action_type) || 'Admin activity'}</strong><p>{formatDate(r.created_at)}</p><p className="whitespace-pre-wrap break-words text-sm text-white/75">{str(r.reason)}</p></article>)}</>}
        {panel==='releases'&&<>{!visible.length&&<p>No app update cards.</p>}{visible.map((r,i)=><article className={card} key={str(r.target_version)||i}><strong>{str(r.title)||'App update'}</strong><p>{str(r.target_version)} · {r.is_published===true?'Published':'Unpublished'}</p><p>{str(r.summary)}</p></article>)}</>}
        {panel==='safety'&&Array.isArray(data)&&data.map((v,i)=><details className={card} key={i}><summary>{['Safety queue','Moderation trends','Policy snapshot'][i]}</summary><pre className="whitespace-pre-wrap break-words text-xs text-white/75">{JSON.stringify(v,null,2)}</pre></details>)}
      </>}
      {selection&&(panel==='reports'||panel==='flags')&&<form className={card} onSubmit={e=>{e.preventDefault();void saveDecision();}}>
        <h3 className="font-semibold">{panel==='reports'?str(selection.category)||'Report decision':human(selection.feature_key)}</h3>
        {panel==='reports'?<><p className="whitespace-pre-wrap break-words">{str(selection.description)}</p><p className="text-sm text-white/60">Reported {formatDate(selection.created_at)}. Changing status does not ban an account or remove content.</p>
         <label className="flex flex-col gap-1">New status<select className={control} required value={decision} onChange={e=>setDecision(e.currentTarget.value)}><option value="">Choose a status</option>{statuses.filter(s=>s!==selection.status).map(s=><option key={s}>{s}</option>)}</select></label></>:<p className="capitalize">{decision} this flag for the app.</p>}
        <label className="flex flex-col gap-1">Reason<input className={control} required value={reason} onChange={e=>setReason(e.currentTarget.value)} maxLength={500}/></label>
        <div className="flex gap-2"><button className={control} disabled={saving||!decision||!reason.trim()}>{saving?'Saving…':'Confirm change'}</button><button className={control} type="button" disabled={saving} onClick={()=>setSelection(null)}>Cancel</button></div>
      </form>}
    </div>
  </section>;
}
