(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const lazyImages=[...document.querySelectorAll('img[data-src]')];
 if(lazyImages.length){
  document.documentElement.classList.add('has-js');
  const load=img=>{if(img.dataset.src){img.src=img.dataset.src;img.removeAttribute('data-src');}};
  if('IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){load(entry.target);observer.unobserve(entry.target);}},{rootMargin:'160px 0px'});
   lazyImages.forEach(img=>observer.observe(img));
  }else lazyImages.forEach(load);
 }
 const toggle=document.querySelector('.menu-toggle'),nav=$('navigation');
 function setMenu(open,restore=false){
  if(!toggle||!nav)return;
  nav.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'Close':'Menu';
  if(restore)toggle.focus();
 }
 if(toggle&&nav){
  toggle.addEventListener('click',()=>setMenu(toggle.getAttribute('aria-expanded')!=='true'));
  nav.addEventListener('click',e=>{if(e.target instanceof Element&&e.target.closest('a'))setMenu(false,true);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true')setMenu(false,true);});
  document.addEventListener('click',e=>{if(toggle.getAttribute('aria-expanded')==='true'&&e.target instanceof Node&&!nav.contains(e.target)&&!toggle.contains(e.target))setMenu(false,true);});
  const desktop=window.matchMedia?.('(min-width:701px)');desktop?.addEventListener?.('change',e=>{if(e.matches)setMenu(false);});
 }
 const search=$('version-search'),rows=[...document.querySelectorAll('[data-version]')],count=$('version-count'),earlier=$('earlier-versions'),empty=$('no-versions');
 function filter(){
  if(!search)return;
  const query=search.value.trim().toLowerCase();let n=0,earlyMatches=0;
  for(const row of rows){row.hidden=!row.dataset.version.toLowerCase().includes(query);if(!row.hidden){n++;if(earlier?.contains(row))earlyMatches++;}}
  if(count)count.textContent=n+(n===1?' version':' versions');
  if(empty)empty.hidden=n!==0;
  if(earlier){earlier.hidden=Boolean(query)&&earlyMatches===0;earlier.open=Boolean(query)&&earlyMatches>0;}
 }
 if(search){search.addEventListener('input',filter);filter();}
 const form=$('support-form'),result=$('support-result');
 const topic=document.querySelector('select[name="topic"]');
 if(topic){
  const wrapper=document.createElement('div');wrapper.className='topic-select';
  const trigger=document.createElement('button');trigger.type='button';trigger.id='topic-picker';trigger.className='select-trigger';trigger.setAttribute('role','combobox');trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','topic-options');trigger.setAttribute('aria-labelledby','support-topic-label topic-value');
  const value=document.createElement('span');value.id='topic-value';
  trigger.append(value);trigger.insertAdjacentHTML('beforeend','<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>');
  const list=document.createElement('div');list.id='topic-options';list.className='topic-options';list.setAttribute('role','listbox');list.setAttribute('aria-labelledby','support-topic-label');list.hidden=true;
  let active=topic.selectedIndex;
  const options=[...topic.options].map((option,i)=>{
   const item=document.createElement('div');item.id='topic-option-'+i;item.className='topic-option';item.setAttribute('role','option');item.textContent=option.textContent;
   item.addEventListener('click',()=>choose(i));list.append(item);return item;
  });
  function highlight(index){active=(index+options.length)%options.length;options.forEach((item,i)=>item.classList.toggle('is-active',i===active));trigger.setAttribute('aria-activedescendant',options[active].id);}
  function sync(){value.textContent=topic.options[topic.selectedIndex]?.textContent||'';options.forEach((item,i)=>{item.setAttribute('aria-selected',String(i===topic.selectedIndex));item.querySelector('svg')?.remove();if(i===topic.selectedIndex)item.insertAdjacentHTML('beforeend','<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>');});}
  function close(restore=false){list.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.removeAttribute('aria-activedescendant');if(restore)trigger.focus();}
  function open(){list.hidden=false;trigger.setAttribute('aria-expanded','true');highlight(topic.selectedIndex);}
  function choose(index){topic.selectedIndex=index;topic.dispatchEvent(new Event('change',{bubbles:true}));close(true);}
  trigger.addEventListener('click',()=>list.hidden?open():close());
  trigger.addEventListener('keydown',e=>{
   if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();if(list.hidden){open();if(e.key==='Home')highlight(0);if(e.key==='End')highlight(options.length-1);}else highlight(e.key==='Home'?0:e.key==='End'?options.length-1:active+(e.key==='ArrowDown'?1:-1));}
   else if(e.key==='Enter'||e.key===' '){e.preventDefault();if(list.hidden)open();else choose(active);}
   else if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();close(true);}
   else if(e.key==='Tab')close();
   else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const index=[...topic.options].findIndex(o=>o.textContent.toLowerCase().startsWith(e.key.toLowerCase()));if(index>=0){e.preventDefault();if(list.hidden)open();highlight(index);}}
  });
  document.addEventListener('click',e=>{if(e.target instanceof Node&&!wrapper.contains(e.target))close();});
  wrapper.addEventListener('focusout',e=>{if(!(e.relatedTarget instanceof Node)||!wrapper.contains(e.relatedTarget))close();});
  topic.addEventListener('change',sync);form?.addEventListener('reset',()=>setTimeout(()=>{sync();close();},0));
  wrapper.append(trigger,list);topic.after(wrapper);topic.hidden=true;const label=$('support-topic-label');if(label)label.htmlFor=trigger.id;sync();
 }
 if(form&&result)form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const button=form.querySelector('button[type="submit"]');if(!button)return;
  button.disabled=true;result.className='';result.textContent='Sending…';
  try{
   const data=Object.fromEntries(new FormData(form));if(data.website)throw Error('Your request could not be sent.');
   const message=(data.version?.trim()?`Client version: ${data.version.trim()}\n\n`:'')+data.message;
   const response=await fetch('https://api.web3forms.com/submit',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({access_key:'68c38ffc-847b-4202-a1ae-e43e1ca09784',email:data.email,topic:data.topic,message,subject:'Bloxdy Client support: '+data.topic,from_name:'Bloxdy Client Support',botcheck:false})});
   const delivery=await response.json();
   if(!response.ok||delivery.success!==true)throw Error(response.status===429?'Please wait before sending another request.':'Your request could not be sent. Please try again.');
   result.className='form-success';result.textContent='Request sent. Thank you — we’ll reply to your email.';form.reset();
  }catch(error){result.className='form-error';result.textContent=error instanceof TypeError?'Connection failed. Please check your connection and try again.':error.message;}finally{button.disabled=false;}
 });
 const info=$('release-info');
 if(!info)return;
 const cacheKey='bloxdy-latest-release-v1',ttl=600000;
 function parseRelease(data){
  const asset=data?.assets?.find(a=>/Installer-x64\.exe$/.test(a.name)),version=data?.tag_name?.match(/\d+\.\d+\.\d+/)?.[0];
  if(!asset||!version||!Number.isFinite(asset.size)||asset.size<=0||!Number.isFinite(Date.parse(data.published_at)))throw Error('Incomplete release');
  return {version,date:data.published_at,size:asset.size};
 }
 async function latest(){
  try{const cached=JSON.parse(sessionStorage.getItem(cacheKey));const age=Date.now()-cached.time;if(age>=0&&age<ttl)return parseRelease(cached.data);}catch{}
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);
  try{
   const response=await fetch('https://api.github.com/repos/bloxdy-client/BloxdyClient/releases/latest',{headers:{Accept:'application/vnd.github+json'},signal:controller.signal});
   if(!response.ok)throw Error('Release unavailable');
   const data=await response.json(),release=parseRelease(data);
   try{sessionStorage.setItem(cacheKey,JSON.stringify({time:Date.now(),data}));}catch{}
   return release;
  }finally{clearTimeout(timer);}
 }
 latest().then(r=>{
  const date=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(r.date));
  if(info){
   const fields={'release-version':r.version,'release-date':date,'release-size':(r.size/1048576).toFixed(1)+' MB'};
   for(const [id,value] of Object.entries(fields)){const el=$(id);if(el)el.textContent=value;}info.hidden=false;
  }
 }).catch(()=>{});
})();
