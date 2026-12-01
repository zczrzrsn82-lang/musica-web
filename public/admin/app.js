/* Musica admin: all privileged access is checked again by database RPCs. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const labels = {overview:'Overview',reports:'Reports',ads:'Ad review',accounts:'Accounts',activity:'Activity log',analytics:'Analytics',automation:'Monitoring & email',features:'Feature controls',whatsnew:"What's New",mi:'MI intelligence',connections:'Connections',safety:'Safety processing'};
  let client = null, admin = false, generation = 0, rows = [], counts = null, page = 0, selected = null, action = null, busy = false, reportRequest = 0, countsRequest = 0, accountRequest = 0;
  const size = 50;
  const text = (selector, value) => { $(selector).textContent = value; };
  const node = (tag, content, className) => { const n = document.createElement(tag); if(content != null) n.textContent = String(content); if(className) n.className = className; return n; };
  const date = value => value ? new Date(value).toLocaleString('en-IE',{dateStyle:'medium',timeStyle:'short'}) : 'Not recorded';
  function notice(message) { text('#notice',message); $('#notice').hidden = !message; }
  function route() {
    const key = location.hash.slice(1) in labels ? location.hash.slice(1) : 'overview';
    document.querySelectorAll('.page').forEach(n => n.hidden = n.id !== key);
    document.querySelectorAll('nav a').forEach(n => { if(n.hash === '#'+key) n.setAttribute('aria-current','page'); else n.removeAttribute('aria-current'); });
    text('#breadcrumb',labels[key]); document.title = `Musica · ${labels[key]}`;
  }
  const safetyLink=node('a'); safetyLink.href='#safety'; safetyLink.append(node('span','Safety processing'));
  document.querySelector('nav[aria-label="Workspace"]').append(safetyLink);
  const safetyPage=node('section',null,'page'); safetyPage.id='safety'; safetyPage.hidden=true;
  const safetyHeading=node('div',null,'heading'); const safetyTitle=node('div');
  safetyTitle.append(node('p','BACKEND PROCESSING','eyebrow'),node('h1','Safety processing'),node('p','Submitted content and advisory model results. Decisions are recorded server-side and audited.','muted'));
  const safetyLoad=node('button','Load processing queue','secondary'); safetyHeading.append(safetyTitle,safetyLoad);
  const safetyStatus=node('p','Sign in to inspect the backend queue.','status');
  const safetyList=node('div'); safetyPage.append(safetyHeading,safetyStatus,safetyList); $('#workspace').append(safetyPage);
  const analyticsLink=node('a'); analyticsLink.href='#analytics'; analyticsLink.append(node('span','Analytics'));
  document.querySelector('nav[aria-label="Workspace"]').append(analyticsLink);
  const analyticsPage=node('section',null,'page'); analyticsPage.id='analytics'; analyticsPage.hidden=true;
  const analyticsHeading=node('div',null,'heading'); const analyticsTitle=node('div');
  analyticsTitle.append(node('p','CONSENTED AGGREGATES','eyebrow'),node('h1','Analytics'),node('p','Only aggregate metrics from eligible, consenting accounts. Small cohorts are suppressed.','muted'));
  const analyticsLoad=node('button','Load analytics','secondary'); analyticsHeading.append(analyticsTitle,analyticsLoad);
  const analyticsStatus=node('p','Sign in to load aggregate analytics.','status');
  const analyticsMetrics=node('div',null,'metrics'); const analyticsSections=node('div',null,'plain');
  analyticsSections.append(node('h2','Feature usage'),node('p','Views and active time by broad app section. No individual listening histories or account-level timelines are shown.'));
  const analyticsSectionRows=node('div'); analyticsSections.append(analyticsSectionRows);
  const analyticsProviderRows=node('div',null,'plain');
  analyticsProviderRows.append(node('h2','Aggregate qualified listening'),node('p','Provider totals are included only where the user separately opted into music statistics. Cohorts below three listeners are suppressed.'));
  const analyticsProviderList=node('div'); analyticsProviderRows.append(analyticsProviderList);
  const analyticsTasteRows=node('div',null,'plain');
  analyticsTasteRows.append(node('h2','Popular genres'),node('p','Combined, opted-in listening trends. No individual taste profiles or listening histories are available here. Groups smaller than three listeners are suppressed.'));
  const analyticsTasteList=node('div'); analyticsTasteRows.append(analyticsTasteList);
  const analyticsSocialRows=node('div',null,'plain');
  analyticsSocialRows.append(node('h2','Social adoption'),node('p','Aggregate active friendships and group memberships among product-analytics participants. Message content and individual networks are not included.'));
  const analyticsSocialList=node('div'); analyticsSocialRows.append(analyticsSocialList);
  const analyticsDailyRows=node('div',null,'plain');
  analyticsDailyRows.append(node('h2','Daily activity · 14 days'));
  const analyticsDailyList=node('div'); analyticsDailyRows.append(analyticsDailyList);
  const analyticsRetentionRows=node('div',null,'plain');
  analyticsRetentionRows.append(node('h2','Weekly activity and retention'));
  const analyticsRetentionList=node('div'); analyticsRetentionRows.append(analyticsRetentionList);
  analyticsPage.append(analyticsHeading,analyticsStatus,analyticsMetrics,analyticsSections,analyticsProviderRows,analyticsTasteRows,analyticsSocialRows,analyticsDailyRows,analyticsRetentionRows); $('#workspace').append(analyticsPage);
  const whatsNewDestinations=[['dashboard','Home'],['connections','Connect'],['groups','Friends & Groups'],['sound_map','Sound Map'],['settings','Settings']];
  const whatsNewLink=node('a'); whatsNewLink.href='#whatsnew'; whatsNewLink.append(node('span',"What's New"));
  document.querySelector('nav[aria-label="Management"]').append(whatsNewLink);
  const whatsNewPage=node('section',null,'page'); whatsNewPage.id='whatsnew'; whatsNewPage.hidden=true;
  const whatsNewHeading=node('div',null,'heading'), whatsNewTitle=node('div');
  whatsNewTitle.append(node('p','APP RELEASES','eyebrow'),node('h1',"What's New"),node('p','Publish the update card shown inside the matching version of Musica.','muted'));
  const whatsNewReload=node('button','↻ Load releases','secondary'); whatsNewHeading.append(whatsNewTitle,whatsNewReload);
  const whatsNewStatus=node('p','Sign in to manage update cards.','status'); whatsNewStatus.setAttribute('aria-live','polite');
  const whatsNewForm=node('form',null,'release-builder'); whatsNewForm.id='whats-new-form';
  const releaseField=(labelText,id,{value='',placeholder='',maxLength=0,pattern='',kind='input'}={})=>{
    const label=node('label'), caption=node('span',labelText), control=document.createElement(kind);
    if(id)control.id=id; control.required=true; control.value=value; if(placeholder)control.placeholder=placeholder;
    if(maxLength)control.maxLength=maxLength; if(pattern)control.pattern=pattern; label.append(caption,control); return label;
  };
  const releaseGrid=node('div',null,'release-grid');
  releaseGrid.append(
    releaseField('App version','whats-new-version',{placeholder:'3.4.0',pattern:'[0-9]+\\.[0-9]+\\.[0-9]+'}),
    releaseField('Heading','whats-new-eyebrow',{value:'Musica',maxLength:40}),
    releaseField('Title','whats-new-title',{value:"What's New",maxLength:60}),
    releaseField('Button label','whats-new-button',{value:'Explore Now',maxLength:40})
  );
  const primaryLabel=node('label'), primaryDestination=document.createElement('select'); primaryDestination.id='whats-new-primary';
  whatsNewDestinations.forEach(([value,label])=>{const option=node('option',label);option.value=value;primaryDestination.append(option);}); primaryLabel.append(node('span','Main button opens'),primaryDestination); releaseGrid.append(primaryLabel);
  const summaryField=releaseField('Summary','whats-new-summary',{placeholder:'A fresh update with new features and improvements.',maxLength:240,kind:'textarea'}); summaryField.className='release-wide'; summaryField.querySelector('textarea').rows=3;
  const itemHeading=node('div',null,'section-heading'), addItem=node('button','Add row','secondary'); addItem.type='button'; itemHeading.append(node('h2','Feature rows'),addItem);
  const whatsNewItems=node('div',null,'release-items'), formActions=node('div',null,'decision-buttons');
  const publish=node('button','Publish update','primary'); publish.type='submit'; const unpublish=node('button','Unpublish version','danger'); unpublish.type='button'; formActions.append(publish,unpublish);
  whatsNewForm.append(releaseGrid,summaryField,itemHeading,whatsNewItems,formActions);
  const whatsNewList=node('div'); whatsNewPage.append(whatsNewHeading,whatsNewStatus,whatsNewForm,node('div','Publishing the same app version again creates a new revision, so the card can be shown again after a correction.','footnote'),whatsNewList); $('#workspace').append(whatsNewPage);

  function whatsNewDestinationSelect(value='dashboard'){
    const select=document.createElement('select');select.className='release-destination';
    whatsNewDestinations.forEach(([key,label])=>{const option=node('option',label);option.value=key;option.selected=key===value;select.append(option);});return select;
  }
  function addWhatsNewRow(item={}){
    if(whatsNewItems.children.length>=6){whatsNewStatus.textContent='A release can contain up to six rows.';return;}
    const row=node('fieldset',null,'release-item'), legend=node('legend',`Feature ${whatsNewItems.children.length+1}`);
    const title=releaseField('Title','',{value:item.title||'',maxLength:60}), symbol=releaseField('SF Symbol','',{value:item.symbol_name||'sparkles',maxLength:80});
    title.querySelector('input').className='release-title';symbol.querySelector('input').className='release-symbol';
    const body=releaseField('Description','',{value:item.body||'',maxLength:180});body.className='release-wide';body.querySelector('input').className='release-body';
    const badge=releaseField('Badge','',{value:item.badge||'',maxLength:20});badge.querySelector('input').required=false;badge.querySelector('input').className='release-badge';
    const destination=node('label');destination.append(node('span','Opens'),whatsNewDestinationSelect(item.destination));
    const remove=node('button','Remove row','danger');remove.type='button';remove.onclick=()=>row.remove();
    row.append(legend,title,symbol,body,badge,destination,remove);whatsNewItems.append(row);
  }
  function currentWhatsNewItems(){return [...whatsNewItems.children].map((row,index)=>({id:`feature-${index+1}`,title:row.querySelector('.release-title').value.trim(),body:row.querySelector('.release-body').value.trim(),symbol_name:row.querySelector('.release-symbol').value.trim(),badge:row.querySelector('.release-badge').value.trim()||null,destination:row.querySelector('.release-destination').value}));}
  function editWhatsNew(release){
    $('#whats-new-version').value=release.target_version||'';$('#whats-new-eyebrow').value=release.eyebrow||'Musica';$('#whats-new-title').value=release.title||"What's New";$('#whats-new-button').value=release.primary_button_title||'Explore Now';$('#whats-new-primary').value=release.primary_destination||'dashboard';$('#whats-new-summary').value=release.summary||'';
    whatsNewItems.replaceChildren();(release.items||[]).forEach(addWhatsNewRow);location.hash='#whatsnew';
  }
  async function loadWhatsNew(){
    if(!requireAdmin())return;const g=generation;whatsNewStatus.textContent='Loading releases…';whatsNewList.replaceChildren();
    const {data,error}=await client.rpc('musica_admin_list_whats_new');if(g!==generation||!admin)return;
    if(error){whatsNewStatus.textContent=failMessage(error);return;}whatsNewStatus.textContent=data.length?`${data.length} release card${data.length===1?'':'s'}`:'No update cards have been published yet.';
    data.forEach(release=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',`${release.target_version} · revision ${release.revision}`),node('small',`${release.is_published?'Published':'Unpublished'} · ${release.title}`));const edit=node('button','Edit','secondary');edit.type='button';edit.onclick=()=>editWhatsNew(release);row.append(info,edit);whatsNewList.append(row);});
  }
  addItem.onclick=()=>addWhatsNewRow();addWhatsNewRow({title:'New feature',body:'Tell people what changed.',symbol_name:'sparkles',badge:'New',destination:'dashboard'});whatsNewReload.onclick=loadWhatsNew;
  whatsNewForm.onsubmit=async event=>{
    event.preventDefault();if(!requireAdmin())return;const items=currentWhatsNewItems();if(!items.length){whatsNewStatus.textContent='Add at least one feature row.';return;}
    publish.disabled=true;whatsNewStatus.textContent='Publishing…';const g=generation;
    const {error}=await client.rpc('musica_admin_publish_whats_new',{p_target_version:$('#whats-new-version').value.trim(),p_eyebrow:$('#whats-new-eyebrow').value.trim(),p_title:$('#whats-new-title').value.trim(),p_summary:$('#whats-new-summary').value.trim(),p_primary_button_title:$('#whats-new-button').value.trim(),p_primary_destination:$('#whats-new-primary').value,p_items:items});
    publish.disabled=false;if(g!==generation||!admin)return;if(error){whatsNewStatus.textContent=failMessage(error);return;}whatsNewStatus.textContent='Update card published.';await loadWhatsNew();
  };
  unpublish.onclick=async()=>{
    if(!requireAdmin())return;const version=$('#whats-new-version').value.trim();if(!version){whatsNewStatus.textContent='Enter the app version to unpublish.';return;}
    unpublish.disabled=true;const g=generation,{data,error}=await client.rpc('musica_admin_unpublish_whats_new',{p_target_version:version});unpublish.disabled=false;if(g!==generation||!admin)return;
    whatsNewStatus.textContent=error?failMessage(error):(data?`${version} was unpublished.`:`${version} was not found.`);if(!error)await loadWhatsNew();
  };
  analyticsLoad.onclick=async()=>{
    if(!requireAdmin())return; const g=generation; analyticsStatus.textContent='Loading aggregate metrics…';
    analyticsMetrics.replaceChildren(); analyticsSectionRows.replaceChildren(); analyticsProviderList.replaceChildren(); analyticsTasteList.replaceChildren(); analyticsSocialList.replaceChildren(); analyticsDailyList.replaceChildren(); analyticsRetentionList.replaceChildren();
    const [product,music]=await Promise.all([
      client.rpc('musica_admin_product_analytics_summary'),
      client.rpc('musica_admin_personalisation_insights')
    ]);
    if(g!==generation || !admin)return;
    if(product.error || music.error){analyticsStatus.textContent=failMessage(product.error||music.error);return;}
    const d=product.data||{}, m=music.data||{}; analyticsStatus.textContent=`Last 30 days · generated ${date(m.generated_at)}`;
    const values=[['Active users',d.active_users_suppressed?'Suppressed':(d.active_users??'—')],['Consenting users',d.consenting_users??'Suppressed'],['Sessions',d.sessions??'Suppressed'],['Average session',Number.isFinite(Number(d.average_session_seconds))?`${Math.round(Number(d.average_session_seconds)/60)} min`:'Suppressed']];
    values.forEach(([label,value])=>{const card=node('div');card.append(node('span',label),node('strong',value));analyticsMetrics.append(card);});
    (d.sections||[]).forEach(item=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',String(item.section||'').replaceAll('_',' ')),node('small',`${item.views||0} views · ${Math.round((item.active_seconds||0)/60)} active minutes · ${item.people||0} people`));row.append(info);analyticsSectionRows.append(row);});
    (d.providers||[]).forEach(item=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',String(item.provider||'').replaceAll('_',' ')),node('small',`${item.qualified_listens||0} qualified listens · ${item.people||0} people`));row.append(info);analyticsProviderList.append(row);});
    (m.genre_trends||[]).forEach(item=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',item.genre||'Genre'),node('small',`${item.qualified_listens||0} qualified listens · ${item.listeners||0} listeners`));row.append(info);analyticsTasteList.append(row);});
    const social=m.social||{};
    if(social.suppressed){analyticsSocialList.append(node('p','Suppressed until at least three eligible participants are represented.','status'));}
    else {
      const friendshipRow=node('article',null,'data-row'), friendshipInfo=node('div'); friendshipInfo.append(node('strong',`${social.active_friendships||0} active friendships`),node('small',`${social.participants||0} eligible participants`)); friendshipRow.append(friendshipInfo); analyticsSocialList.append(friendshipRow);
      const membershipRow=node('article',null,'data-row'), membershipInfo=node('div'); membershipInfo.append(node('strong',`${social.active_group_memberships||0} active group memberships`)); membershipRow.append(membershipInfo); analyticsSocialList.append(membershipRow);
    }
    (m.daily_active||[]).forEach(item=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',date(item.day)),node('small',item.people==null?'Suppressed':`${item.people} active users`));row.append(info);analyticsDailyList.append(row);});
    (m.weekly_active||[]).forEach(item=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',date(item.week_start)),node('small',item.people==null?'Suppressed':`${item.people} active users`));row.append(info);analyticsRetentionList.append(row);});
    analyticsRetentionList.append(node('p',m.weekly_retention==null?'Weekly retention suppressed until cohort thresholds are met.':`${m.weekly_retention}% returned from the prior week.`,'status'));
    if(!(d.sections||[]).length)analyticsSectionRows.append(node('p','No reportable feature-use cohorts yet.','status'));
    if(!(d.providers||[]).length)analyticsProviderList.append(node('p','No reportable opted-in listening cohorts yet.','status'));
    if(!(m.genre_trends||[]).length)analyticsTasteList.append(node('p','No reportable opted-in genre cohorts yet.','status'));
    if(!(m.daily_active||[]).length)analyticsDailyList.append(node('p','No reportable opted-in daily activity yet.','status'));
    if(!(m.weekly_active||[]).length)analyticsRetentionList.prepend(node('p','No reportable opted-in weekly activity yet.','status'));
  };
  safetyLoad.onclick=async()=>{
    if(!requireAdmin())return; const g=generation; safetyList.replaceChildren(); safetyStatus.textContent='Loading processing queue…';
    const [status,items,photoReviews]=await Promise.all([
      client.rpc('musica_admin_safety_queue_status'),
      client.rpc('musica_admin_list_safety_submissions',{p_limit:50}),
      client.rpc('musica_admin_list_mi_photo_reviews')
    ]);
    if(g!==generation || !admin)return;
    if(status.error || items.error){safetyStatus.textContent=failMessage(status.error||items.error);return;}
    const s=status.data; safetyStatus.textContent=`Queued: ${s.queued} · Processing: ${s.processing} · Needs review: ${s.review_required} · Failed: ${s.failed} · Urgent alerts awaiting delivery: ${s.urgent_awaiting_delivery}. Model service uptime and email delivery are not verified.`;
    if(photoReviews.error){
      safetyStatus.textContent += ` Photo review records could not be loaded: ${failMessage(photoReviews.error)}`;
    }
    (items.data||[]).forEach(item=>{
      const entry=node('details',null,'plain'); entry.append(node('summary',`${item.kind.replaceAll('_',' ')} · ${item.state} · ${date(item.created_at)}`));
      entry.append(node('p',`Submission ${item.id} · Attempts: ${item.attempt_count} · Model: ${item.model_version||'No model result'}${item.content_fingerprint?' · Fingerprint: '+item.content_fingerprint:''}`,'footnote'));
      entry.append(node('div',JSON.stringify(safeSafetyContent(item.content),null,2),'evidence'));
      if(item.model_result)entry.append(node('h3','Advisory model result'),node('div',JSON.stringify(item.model_result,null,2),'evidence'));
      if(item.failure_code)entry.append(node('p',`Processing issue: ${item.failure_code}`,'status'));
      if(item.state==='review_required'){
        const actions=node('div',null,'decision-buttons');
        [['approve','Approve content','secondary'],['reject','Reject content','danger'],['escalate','Escalate for human review','secondary']].forEach(([decision,label,style])=>{
          const button=node('button',label,style); button.onclick=()=>confirmAction(label,'This records the safety decision and keeps the evidence in the audit trail.',async reason=>{
            const result=await client.rpc('musica_admin_resolve_safety_submission',{p_submission_id:item.id,p_decision:decision,p_reason:reason}); if(result.error)throw result.error; await safetyLoad.onclick();
          }); actions.append(button);
        }); entry.append(actions);
      }
      safetyList.append(entry);
    });
    for(const review of (photoReviews.data||[])){
      if(g!==generation || !admin) return;
      const entry=node('details',null,'plain');
      entry.append(node('summary',`Profile photo · ${review.decision} · ${date(review.created_at)}`));
      entry.append(node('p',`Review ${review.request_id} · Decision: ${review.decision} · Created: ${date(review.created_at)}`,'footnote'));
      if(review.decision==='pending'){
        const image=await client.rpc('musica_admin_get_mi_review_photo',{p_request_id:review.request_id});
        if(image.error){
          entry.append(node('p',`The protected image could not be loaded: ${failMessage(image.error)}`,'status'));
        }else if(image.data){
          const preview=new Image();
          preview.alt='Flagged profile photo under moderation review';
          preview.src=`data:image/jpeg;base64,${image.data}`;
          preview.style.cssText='display:block;max-width:100%;max-height:420px;border-radius:8px;border:1px solid var(--line);margin:12px 0;object-fit:contain;background:#110f16';
          entry.append(preview);
        }
        const actions=node('div',null,'decision-buttons');
        [['approved','Approve photo','secondary'],['declined','Reject photo','danger']].forEach(([decision,label,style])=>{
          const button=node('button',label,style);
          button.onclick=()=>confirmAction(label,'This records the photo decision and removes protected evidence according to the server retention policy.',async reason=>{
            const result=await client.rpc('musica_admin_decide_mi_photo',{p_request_id:review.request_id,p_decision:decision,p_reason:reason});
            if(result.error) throw result.error;
            await safetyLoad.onclick();
          });
          actions.append(button);
        });
        entry.append(actions);
      }
      if(review.reason) entry.append(node('p',`Moderator note: ${review.reason}`,'status'));
      safetyList.append(entry);
    }
  };
  function safeSafetyContent(content){
    const hidden=new Set(['image_data','base64','bytes','raw_image','raw_audio','private_object_path','token','access_token','authorization']);
    const keep=(value,depth=0)=>{
      if(depth>3 || value===null || typeof value!=='object') return value;
      if(Array.isArray(value)) return value.slice(0,20).map(item=>keep(item,depth+1));
      return Object.fromEntries(Object.entries(value).filter(([key])=>!hidden.has(key.toLowerCase())).map(([key,value])=>[key,keep(value,depth+1)]));
    };
    return keep(content||{});
  }
  addEventListener('hashchange',route); route();
  text('#return-address',location.protocol === 'file:' ? 'http://127.0.0.1:8765/' : location.origin+location.pathname);
  function login() { $('#login-dialog').showModal(); }
  $('#sign-in').onclick = login;
  document.querySelectorAll('.login-trigger').forEach(n => n.onclick = login);
  document.querySelectorAll('.close').forEach(n => n.onclick = () => n.closest('dialog').close());
  $('#action-dialog').addEventListener('close', () => { if(!busy) action = null; });
  function failMessage(error) {
    if(error?.code === 'PGRST202' || error?.code === '42883') return 'This backend endpoint is not available. Apply the matching backend migration included in this package, then refresh.';
    if(error?.code === '42501' || error?.status === 403) return 'The server did not authorise this request. An active Musica admin account is required.';
    return 'Could not reach the admin service. Check the connection and try again.';
  }
  function requireAdmin() { if(admin && client) return true; notice('Sign in with an active Musica admin account to access this service.'); return false; }
  function resetData() {
    rows = []; counts = null; page = 0; selected = null; reportRequest++; countsRequest++; accountRequest++;
    $('#connection').className='badge';
    text('#open-count','—'); text('#report-count','—'); text('#queue-scope','Sign in to load the queue');
    text('#trusted-state','Not checked'); $('#trusted-state').className='badge'; text('#trusted-detail','Awaiting admin sign-in');
    text('#last-sync','No data loaded'); $('#summary').disabled = true;
    ['#report-list','#account-results','#feature-flags','#activity-list'].forEach(s => $(s).replaceChildren()); whatsNewList.replaceChildren();
    text('#reports-status','Sign in to load reports.'); text('#account-status','Admin sign-in is required.');
    text('#activity-status','Sign in to load the activity log.'); text('#feature-status','Sign in to load current settings.'); whatsNewStatus.textContent='Sign in to manage update cards.';
    text('#detail','Select a report to inspect the evidence.'); text('#inbox','Sign in to load the connected review queue.');
    text('#page-number','Page 1'); $('#prev').disabled = true; $('#next').disabled = true;
    $('#action-dialog').close(); action = null;
    safetyList.replaceChildren(); safetyStatus.textContent='Sign in to inspect the backend queue.';
  }
  function markCountsUnavailable(message) {
    counts = null; text('#open-count','—'); text('#report-count','—'); text('#queue-scope','Queue totals unavailable');
    text('#trusted-state','Unavailable'); $('#trusted-state').className='badge warning'; text('#trusted-detail',message);
    text('#inbox','The connected queue is unavailable. No totals can be shown.'); $('#summary').disabled=true;
  }
  async function loadCounts() {
    if(!requireAdmin()) return;
    const g = generation, request = ++countsRequest;
    const {data,error} = await client.rpc('musica_admin_report_counts');
    if(g !== generation || !admin || request !== countsRequest) return;
    if(error) { markCountsUnavailable(failMessage(error)); return; }
    counts = data;
    const open = Number(data.open || 0) + Number(data.triaged || 0);
    text('#open-count',open); text('#report-count',open); text('#queue-scope','Open + triaged · Supabase trusted reports only');
    text('#trusted-state','Connected'); $('#trusted-state').className='badge ok'; text('#trusted-detail',`Checked ${date(new Date())}`);
    text('#last-sync',`Queue totals checked ${date(new Date())}`); $('#summary').disabled=false;
    const box=$('#inbox'); box.replaceChildren();
    box.append(node('span','⚑','empty-icon'),node('h3',open ? `${open} trusted report${open===1?'':'s'} awaiting review` : 'No open trusted reports'),node('p','This total excludes user safety reports and ads stored in CloudKit.'));
    const link=node('a','Review connected reports ↗','button secondary'); link.href='#reports'; box.append(link);
  }
  async function loadReports() {
    if(!requireAdmin()) return;
    const g=generation, request=++reportRequest;
    text('#reports-status','Loading reports…'); $('#prev').disabled=true; $('#next').disabled=true;
    selected=null; rows=[]; $('#report-list').replaceChildren(); text('#detail','Select a report to inspect the evidence.');
    const {data,error}=await client.rpc('musica_admin_list_trusted_reports',{p_status:$('#status').value || null,p_search:$('#query').value.trim(),p_limit:size+1,p_offset:page*size});
    if(g!==generation || !admin || request!==reportRequest) return;
    if(error) { text('#reports-status',failMessage(error)); return; }
    rows=data.slice(0,size); $('#next').disabled=data.length<=size; $('#prev').disabled=page===0; text('#page-number',`Page ${page+1}`);
    text('#reports-status',rows.length ? `${rows.length} reports on this page · order reflects staff priority, not assessed danger` : 'No matching trusted reports. User safety reports are not included.');
    renderReports();
  }
  function renderReports() {
    const list=$('#report-list'); list.replaceChildren();
    rows.forEach(report => {
      const row=node('button',null,'report-row'); row.type='button'; row.setAttribute('aria-pressed',String(selected===report.id));
      const heading=node('div',null,'row-heading'); heading.append(node('strong',report.category || 'Report'),node('span',report.status,'badge'));
      row.append(heading,node('p',report.description),node('small',`${report.affected_feature || 'General'} · ${date(report.created_at)}`));
      row.onclick=()=>{ selected=report.id; renderReports(); renderDetail(report); }; list.append(row);
    });
  }
  function renderDetail(report) {
    const panel=$('#detail'); panel.replaceChildren(node('p','TRUSTED REPORT','eyebrow'),node('h2',report.category || 'Report'));
    const dl=node('dl');
    [['Status',report.status],['Reporter role',report.reporter_role],['Reporter ID',report.reporter_user_id],['Feature',report.affected_feature || 'General'],['Submitted',date(report.created_at)],['Report ID',report.id],['App / platform',`${report.app_version || 'Unknown'} · ${report.platform || 'Unknown'}`]].forEach(([k,v])=>dl.append(node('dt',k),node('dd',v)));
    panel.append(dl,node('h3','Submitted content'),node('div',report.description,'evidence'));
    const refs=report.evidence_references || [];
    if(refs.length) panel.append(node('h3','Evidence references'),node('div',JSON.stringify(refs,null,2),'evidence'));
    if(report.diagnostics && Object.keys(report.diagnostics).length) panel.append(node('h3','Diagnostics'),node('div',JSON.stringify(report.diagnostics,null,2),'evidence'));
    panel.append(node('h3','Record a decision'));
    const buttons=node('div',null,'decision-buttons');
    if(report.category==='ban_appeal'){
      [['approve','Approve appeal and restore access'],['reject','Reject appeal']].forEach(([decision,label])=>{
        const b=node('button',label,decision==='approve'?'secondary':'danger'); b.onclick=()=>confirmAction(label,'This updates the account enforcement state and records the appeal decision.',async reason=>{
          const result=await client.rpc('musica_admin_resolve_moderation_appeal',{p_report_id:report.id,p_decision:decision,p_reason:reason}); if(result.error)throw result.error; await refresh();
        }); buttons.append(b);
      });
    }
    ['triaged','reviewed','dismissed','actioned','open'].filter(status=>status!==report.status).forEach(status=>{
      const b=node('button',status==='open'?'Reopen':`Mark ${status}`,'secondary'); b.onclick=()=>confirmAction(`Mark report ${status}`, 'This records the report status only. It does not remove content or ban an account.',async reason=>{
        const {error}=await client.rpc('musica_admin_review_trusted_report',{p_report_id:report.id,p_status:status,p_reason:reason,p_expected_updated_at:report.updated_at}); if(error) throw error;
        await refresh();
      }); buttons.append(b);
    }); panel.append(buttons,node('p','Submitted content is shown as text. Links are not fetched or opened automatically.','footnote'));
  }
  async function refresh() {
    if(!requireAdmin()) return;
    await Promise.allSettled([loadCounts(),loadReports()]);
  }
  document.querySelectorAll('.refresh').forEach(n=>n.onclick=refresh);
  $('#filter').onsubmit=e=>{e.preventDefault();page=0;loadReports();};
  $('#prev').onclick=()=>{if(page>0) page--;loadReports();}; $('#next').onclick=()=>{page++;loadReports();};
  function confirmAction(title,description,run) {
    if(!requireAdmin() || busy) return; action={run,generation}; text('#action-title',title);text('#action-description',description);text('#action-message','');$('#reason').value='';$('#action-dialog').showModal();$('#reason').focus();
  }
  $('#action-form').onsubmit=async e=>{
    e.preventDefault(); const pending=action, reason=$('#reason').value.trim();
    if(!pending || busy || !requireAdmin() || pending.generation!==generation) return;
    if(reason.length<3){text('#action-message','Add a reason with at least three characters.');return;}
    busy=true;$('#action-submit').disabled=true;$('#action-dialog').querySelectorAll('.close').forEach(b=>b.disabled=true);
    try { await pending.run(reason); if(pending.generation===generation && admin){$('#action-dialog').close();notice('The server saved your decision.');} }
    catch(error){if(pending.generation===generation)text('#action-message',error?.code==='40001'?'This report changed since you opened it. Cancel, refresh and review the latest version.':failMessage(error));}
    finally{busy=false;$('#action-submit').disabled=false;$('#action-dialog').querySelectorAll('.close').forEach(b=>b.disabled=false);}
  };
  $('#action-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  $('#account-search').onsubmit=async e=>{
    e.preventDefault();if(!requireAdmin())return;const g=generation,request=++accountRequest,q=$('#account-query').value.trim();if(q.length<2)return;
    text('#account-status','Searching…');$('#account-results').replaceChildren();
    const {data,error}=await client.rpc('musica_admin_find_accounts',{p_query:q,p_limit:20});if(g!==generation || !admin || request!==accountRequest)return;
    if(error){text('#account-status',failMessage(error));return;}text('#account-status',data.length?`${data.length} accounts found`:'No accounts found.');
    data.forEach(account=>{
      const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',account.username?'@'+account.username:account.display_name || 'Musica account'),node('small',`${account.account_status} · ${account.role} · ${account.musica_user_id}`));
      const restricted=['suspended','banned'].includes(account.account_status);
      const actions=node('div',null,'data-actions');
      const restore=node('button','Restore access','secondary'); restore.hidden=!restricted;
      restore.onclick=()=>confirmAction('Restore account access',`${account.username || account.musica_user_id}: restore access after reviewing the enforcement.`,async reason=>{
        const {error}=await client.rpc('musica_admin_set_account_enforcement',{p_target_user_id:account.musica_user_id,p_action:'restore',p_reason:reason,p_duration_days:null,p_guideline:'',p_decision_source:'human_reviewed'});if(error)throw error;
        if(g!==generation || !admin)return;
        $('#account-results').replaceChildren();text('#account-status','Account decision saved. Search again to load its current status.');
      });
      const suspend=node('button','Suspend 7 days','secondary'); suspend.hidden=restricted;
      suspend.onclick=()=>confirmAction('Suspend account for 7 days',`${account.username || account.musica_user_id}: temporary access restriction with automatic expiry.`,async reason=>{
        const {error}=await client.rpc('musica_admin_set_account_enforcement',{p_target_user_id:account.musica_user_id,p_action:'suspend',p_reason:reason,p_duration_days:7,p_guideline:'',p_decision_source:'human_reviewed'});if(error)throw error;$('#account-results').replaceChildren();text('#account-status','Temporary suspension saved.');
      });
      const ban=node('button','Permanent ban','danger'); ban.hidden=restricted;
      ban.onclick=()=>confirmAction('Permanently ban account',`${account.username || account.musica_user_id}: permanent access restriction.`,async reason=>{
        const {error}=await client.rpc('musica_admin_set_account_enforcement',{p_target_user_id:account.musica_user_id,p_action:'ban',p_reason:reason,p_duration_days:null,p_guideline:'',p_decision_source:'human_reviewed'});if(error)throw error;$('#account-results').replaceChildren();text('#account-status','Permanent ban saved.');
      });
      actions.append(restore,suspend,ban);row.append(info,actions);$('#account-results').append(row);
    });
  };
  async function loadFeatures(){
    if(!requireAdmin())return;const g=generation;text('#feature-status','Loading current controls…');$('#feature-flags').replaceChildren();
    const {data,error}=await client.rpc('musica_admin_list_feature_flags');if(g!==generation || !admin)return;
    if(error){text('#feature-status',failMessage(error));return;}text('#feature-status',data.length?'Current server settings':'No feature controls returned.');
    data.forEach(flag=>{const row=node('article',null,'data-row'),info=node('div'),actions=node('div',null,'data-actions');info.append(node('strong',flag.feature_key.replaceAll('_',' ')),node('small',`${flag.is_enabled?'Enabled':'Disabled'}${flag.disabled_automatically?' · Automatically paused':''}${flag.decision_reason?' · '+flag.decision_reason:''}`));
      const enabled=!flag.is_enabled,b=node('button',enabled?'Enable':'Disable','secondary');b.onclick=()=>confirmAction(`${enabled?'Enable':'Disable'} ${flag.feature_key.replaceAll('_',' ')}`, 'This changes experimental access globally.',async reason=>{const {error}=await client.rpc('musica_admin_set_experimental_feature_flag',{p_feature_key:flag.feature_key,p_is_enabled:enabled,p_reason:reason});if(error)throw error;await loadFeatures();});actions.append(b);row.append(info,actions);$('#feature-flags').append(row);});
  }
  $('#load-features').onclick=loadFeatures;
  $('#load-mi').onclick=async()=>{
    if(!requireAdmin())return;
    const g=generation; text('#mi-status','Loading MI status…'); $('#mi-metrics').replaceChildren(); $('#mi-actions').replaceChildren();
    const [trend, queue, policy]=await Promise.all([client.rpc('musica_admin_mi_trends'),client.rpc('musica_admin_safety_queue_status'),client.rpc('musica_admin_mi_policy_snapshot')]);
    if(g!==generation || !admin)return;
    if(trend.error || queue.error || policy.error){text('#mi-status',failMessage(trend.error||queue.error||policy.error));return;}
    const t=trend.data||{}, q=queue.data||{}; text('#mi-status',`Checked ${date(t.generated_at)} · queue: ${q.queued||0} queued, ${q.review_required||0} awaiting review`);
    [['Requests (24h)',t.requests_24h||0],['Critical incidents (30d)',t.critical_incidents_30d||0],['Open appeals',t.open_appeals||0],['Active protective holds',t.active_protective_actions||0]].forEach(([label,value])=>{const card=node('div');card.append(node('span',label),node('strong',value));$('#mi-metrics').append(card);});
    const row=node('div','Protective holds are listed through the existing safety-processing review route.','status'); $('#mi-actions').append(row);
    $('#mi-policy').textContent=JSON.stringify(policy.data||{},null,2);
  };
  $('#mi-policy-form').onsubmit=async e=>{e.preventDefault();if(!requireAdmin())return;const version=$('#mi-policy-version').value.trim(),policyText=$('#mi-policy-text').value.trim();const {error}=await client.rpc('musica_admin_create_mi_policy',{p_version:version,p_policy_text:policyText});if(error){text('#mi-status',failMessage(error));return;}$('#mi-policy-form').reset();text('#mi-status','Draft MI policy created. Load MI status to review it.');};
  $('#load-activity').onclick=async()=>{
    if(!requireAdmin())return;const g=generation;text('#activity-status','Loading recent activity…');$('#activity-list').replaceChildren();
    const {data,error}=await client.rpc('musica_admin_list_access_audit',{p_limit:100});if(g!==generation || !admin)return;
    if(error){text('#activity-status',failMessage(error));return;}text('#activity-status',`${data.length} recent actions`);
    data.forEach(entry=>{const row=node('article',null,'data-row'),info=node('div');info.append(node('strong',entry.action.replaceAll('_',' ')),node('small',`Actor: ${entry.actor_user_id || 'System'}${entry.target_user_id?' · Target: '+entry.target_user_id:''}`));if(entry.after_state?.reason)info.append(node('small',entry.after_state.reason));row.append(info,node('small',date(entry.created_at)));$('#activity-list').append(row);});
  };
  $('#summary').onclick=()=>{
    if(!requireAdmin() || !counts)return;
    const body=`Musica connected queue summary\nDownloaded: ${new Date().toISOString()}\nDatabase snapshot: ${counts.generated_at || 'Not recorded'}\nSource: Supabase trusted reports only\n\n${['open','triaged','reviewed','dismissed','actioned'].map(k=>`${k}: ${Number(counts[k]||0)}`).join('\n')}\n\nCoverage gaps: CloudKit user safety reports and ads are not connected.\nAI classification and automatic emails are not active.\nThis is a factual database summary, not an AI assessment.\n`;
    const url=URL.createObjectURL(new Blob([body],{type:'text/plain'})),link=node('a');link.href=url;link.download=`musica-queue-${new Date().toISOString().slice(0,10)}.txt`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  const config=window.MUSICA_ADMIN_CONFIG;
  let valid=false;try{valid=new URL(config?.supabaseUrl).protocol==='https:' && new URL(config.supabaseUrl).hostname==='cazuvmmwpakisnfaltxe.supabase.co' && config.supabasePublishableKey.startsWith('sb_publishable_') && config.supabasePublishableKey !== 'sb_publishable_REPLACE_ME';}catch{}
  text('#config-status',valid?'Musica public project URL and publishable key loaded':'Missing or invalid public project configuration');
  if(!valid || !window.supabase){$('#google-login').disabled=true;text('#login-message',!valid?'Copy config.example.js to config.js and add the public Musica values.':'The bundled sign-in library could not load. Reopen the complete dashboard folder.');return;}
  if(location.protocol==='file:'){$('#google-login').disabled=true;text('#login-message','Open the admin workspace over HTTPS to sign in.');return;}
  client=window.supabase.createClient(config.supabaseUrl,config.supabasePublishableKey,{auth:{storage:sessionStorage,storageKey:'musica-local-admin',persistSession:true,detectSessionInUrl:true,flowType:'pkce'}});
  $('#google-login').onclick=async()=>{text('#login-message','Opening Google sign-in…');const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)text('#login-message','Google sign-in could not start. Check the allowed return address and try again.');};
  $('#sign-out').onclick=async()=>{generation++;admin=false;resetData();text('#connection','Signed out');text('#access-status','Signed out');$('#sign-in').hidden=false;$('#sign-out').hidden=true;await client.auth.signOut({scope:'local'});notice('Signed out of this browser.');};
  async function renderSession(session){
    const g=++generation;admin=false;resetData();$('#sign-in').hidden=!!session;$('#sign-out').hidden=!session;notice('');
    if(!session){text('#connection','Signed out');text('#access-status','Not checked');return;}
    text('#connection','Checking access…');text('#access-status','Checking with server…');$('#login-dialog').close();
    const {data:{user},error:userError}=await client.auth.getUser();if(g!==generation)return;
    if(userError || !user){text('#connection','Access not verified');text('#access-status','Verification unavailable');notice('Your sign-in could not be verified. Check your connection, then reopen the dashboard. If this continues, sign out and sign in again.');return;}
    const {data,error}=await client.rpc('musica_my_internal_access');if(g!==generation)return;
    const access=Array.isArray(data)?data[0]:data;
    if(error || access?.role!=='admin' || access?.account_status!=='active'){text('#connection','Admin access required');text('#access-status','Not authorised');notice(error?failMessage(error):'This Musica account does not have active admin access. No admin data has been loaded.');return;}
    admin=true;text('#connection','Admin connected');$('#connection').className='badge ok';text('#access-status','Active admin verified by Supabase');await refresh();
  }
  client.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>renderSession(session),0);});
})();
