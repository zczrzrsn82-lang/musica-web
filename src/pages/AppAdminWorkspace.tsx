import { useLayoutEffect, useRef, useState } from 'react';
import { useFirebase } from '../context/FirebaseContext';
import template from './app-admin-workspace.html?raw';

type Input = Record<string, unknown>;
type Mapping = [string, ((input: Input) => Input)?];
const methods: Record<string, Mapping> = {
  musica_admin_report_counts: ['overview'],
  musica_admin_list_trusted_reports: ['portReports', a => ({status:a.p_status,query:a.p_search,offset:a.p_offset})],
  musica_admin_find_accounts: ['accounts',a => ({query:a.p_query})],
  musica_admin_list_feature_flags: ['flags'],
  musica_admin_list_access_audit: ['audit'],
  musica_admin_safety_queue_status: ['queue'],
  musica_admin_mi_trends: ['trends'],
  musica_admin_mi_policy_snapshot: ['policy'],
  musica_admin_list_whats_new: ['releases'],
  musica_admin_review_trusted_report: ['reviewReport',a => ({id:a.p_report_id,status:a.p_status,reason:a.p_reason,updatedAt:a.p_expected_updated_at})],
  musica_admin_set_experimental_feature_flag: ['updateFlag',a => ({key:a.p_feature_key,enabled:a.p_is_enabled,reason:a.p_reason})],
  musica_admin_product_analytics_summary: ['productAnalytics'],
  musica_admin_list_safety_submissions: ['safetyItems'],
  musica_admin_list_mi_photo_reviews: ['photoReviews'],
  musica_admin_get_mi_review_photo: ['photoEvidence', a=>({p_request_id:a.p_request_id})],
  musica_admin_decide_mi_photo: ['photoDecision', a=>({p_request_id:a.p_request_id,p_decision:a.p_decision,p_reason:a.p_reason})],
  musica_admin_publish_whats_new: ['publishRelease',a=>({p_target_version:a.p_target_version,p_eyebrow:a.p_eyebrow,p_title:a.p_title,p_summary:a.p_summary,p_primary_button_title:a.p_primary_button_title,p_primary_destination:a.p_primary_destination,p_items:a.p_items})],
  musica_admin_unpublish_whats_new: ['unpublishRelease',a=>({p_target_version:a.p_target_version})],
  musica_admin_create_mi_policy: ['createPolicy',a=>({p_version:a.p_version,p_policy_text:a.p_policy_text})],
  musica_admin_set_account_enforcement: ['enforceAccount',a=>({p_action:a.p_action,p_target_user_id:a.p_target_user_id,p_reason:a.p_reason})],
};
const endpoint = 'https://cazuvmmwpakisnfaltxe.supabase.co/functions/v1/musica-firebase-admin-workspace';

export function AppAdminWorkspace() {
  const { user, isAdmin } = useFirebase();
  const iframe = useRef<HTMLIFrameElement>(null);
  const [channel] = useState(()=>crypto.randomUUID());
  const srcDoc = template.replace('__MUSICA_CHANNEL__',channel).replace('__MUSICA_PARENT_ORIGIN__',window.location.origin);
  function start() {
    iframe.current?.contentWindow?.postMessage({channel,kind:'start'},'*');
  }
  useLayoutEffect(() => {
    const controller = new AbortController();
    async function receive(event: MessageEvent) {
      const sender = iframe.current?.contentWindow;
      if (!sender || event.source!==sender || event.origin!=='null' || event.data?.channel!==channel) return;
      if (event.data.kind==='ready') { start(); return; }
      if (!isAdmin || !user || event.data.kind!=='rpc') return;
      const {id,name,input} = event.data;
      if (!Number.isSafeInteger(id) || id<1 || typeof name!=='string') return;
      const reply = (data:unknown,error:unknown=null) => {
        if (!controller.signal.aborted && iframe.current?.contentWindow===sender) sender.postMessage({channel,kind:'reply',id,result:{data,error}},'*');
      };
      if (!Object.hasOwn(methods,name)) {
        reply(null,{code:'PGRST202',message:'This part of the original workspace is not connected yet.'});
        return;
      }
      const [operation, map] = methods[name];
      try {
        const payload = JSON.stringify({operation,input: map ? map(input && typeof input==='object' ? input : {}) : {}});
        const token = await user.getIdToken();
        const response = await fetch(endpoint,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
          body:payload,signal:controller.signal,cache:'no-store'});
        const result = await response.json();
        if (!response.ok) {
          const message = typeof result.error==='string' ? result.error : 'Could not load the app admin tools.';
          reply(null,{status:response.status,code:response.status===409?'40001':undefined,message});
        } else reply(result.data);
      } catch {
        reply(null,{message:'Could not reach the app admin service.'});
      }
    }
    window.addEventListener('message',receive);
    start();
    return () => { controller.abort(); window.removeEventListener('message',receive); };
  },[user,isAdmin,channel]);
  if (!isAdmin || !user) return null;
  return <section id="app-admin-workspace" role="tabpanel" aria-labelledby="app-admin-tab">
    <iframe ref={iframe} title="Musica App Admin Workspace" srcDoc={srcDoc}
      sandbox="allow-scripts allow-downloads" referrerPolicy="no-referrer" onLoad={start}
      className="w-full h-[80vh] min-h-[580px] rounded-xl border border-white/10 bg-[#120d18]" />
  </section>;
}
