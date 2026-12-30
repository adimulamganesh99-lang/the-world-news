/* THE WORLD — configure Supabase below before enabling admin publishing. */
const SUPABASE_URL = '';
const SUPABASE_ANON_KEY = '';
// For a native Android build, set this to your deployed API origin, e.g. https://your-site.vercel.app. Keep empty for the website.
const API_BASE_URL = ''; 
const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
const db = supabaseReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const sampleStories = [
 {category:'World',title:'Global headlines and international developments',summary:'Connect a trusted news feed to see current reporting from around the world.',source:'THE WORLD demo',url:'https://www.reuters.com/world/',publishedAt:new Date().toISOString()},
 {category:'India',title:'India news and national updates',summary:'Follow national affairs, public policy, business and community developments.',source:'THE WORLD demo',url:'https://www.thehindu.com/news/national/',publishedAt:new Date().toISOString()},
 {category:'Technology',title:'Technology, science and innovation',summary:'Explore developments in technology and the ideas shaping the future.',source:'THE WORLD demo',url:'https://www.bbc.com/news/technology',publishedAt:new Date().toISOString()}
];
let stories = [], activeCategory = 'All';
const $ = s => document.querySelector(s);
const safe = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function timeLabel(date){const d=new Date(date);return Number.isNaN(d.getTime())?'Recent':new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(d)}
function render(){const q=$('#search').value.trim().toLowerCase();const list=stories.filter(s=>(activeCategory==='All'||s.category===activeCategory)&&`${s.title} ${s.summary} ${s.source}`.toLowerCase().includes(q));$('#newsGrid').innerHTML=list.length?list.map(s=>`<article class="story"><div class="meta"><span class="category">${safe(s.category).toUpperCase()}</span><span>${safe(timeLabel(s.publishedAt))}</span></div><h3>${safe(s.title)}</h3><p>${safe(s.summary)}</p><div class="story-foot"><span>${safe(s.source||'News desk')}</span><a href="${safe(s.url||'#')}" target="_blank" rel="noopener noreferrer">READ SOURCE ↗</a></div></article>`).join(''):'<p class="muted">No stories found. Try another search or category.</p>';if(stories[0])$('#breakingText').textContent=stories[0].title}
async function loadNews(){
 const status=$('#feedStatus');
 status.textContent='Fetching current headlines…';
 try{
  // Use the deployed site's own API path. Add a timestamp to avoid stale intermediary responses.
  const endpoint=API_BASE_URL ? `${API_BASE_URL.replace(/\/$/,'')}/api/news` : '/api/news';
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),20000);
  let response;
  try { response=await fetch(`${endpoint}?_=${Date.now()}`,{method:'GET',headers:{Accept:'application/json'},cache:'no-store',signal:controller.signal}); }
  finally { clearTimeout(timeout); }
  if(!response.ok) throw new Error(`News API returned HTTP ${response.status}`);
  const data=await response.json();
  if(!Array.isArray(data.articles)||data.articles.length===0) throw new Error(data.error||'The news feed returned no articles');
  stories=data.articles.map(item=>({category:item.category||'World',title:item.title||'Untitled story',summary:item.summary||'',url:item.url||'',source:item.source||'News desk',publishedAt:item.publishedAt||new Date().toISOString()}));
  if(db){
   const {data:published,error}=await db.from('news').select('category,title,summary,source_url,published_at').order('published_at',{ascending:false}).limit(50);
   if(!error&&published?.length){const extra=published.map(x=>({category:x.category,title:x.title,summary:x.summary,url:x.source_url||'',source:'THE WORLD',publishedAt:x.published_at}));stories=[...extra,...stories]}
  }
  status.textContent=`Updated ${timeLabel(new Date())} · ${stories.length} headlines`;
 }catch(error){
  console.error('THE WORLD news loading failed:',error);
  stories=sampleStories;
  const reason=error.name==='AbortError'?'The news request timed out.':'Live headlines could not be loaded.';
  status.textContent=`${reason} Showing preview stories. Please refresh.`;
 }
 render();
}
document.querySelectorAll('.chip').forEach(b=>b.addEventListener('click',()=>{activeCategory=b.dataset.cat;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('selected',x===b));render()}));
document.querySelectorAll('[data-filter]').forEach(a=>a.addEventListener('click',()=>{activeCategory=a.dataset.filter;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('selected',x.dataset.cat===activeCategory));render()}));$('#search').addEventListener('input',render);
$('#notifyBtn').addEventListener('click',async()=>{if(!('Notification'in window)){alert('Notifications are not supported in this browser.');return}const p=await Notification.requestPermission();alert(p==='granted'?'Browser notification permission enabled. Server-side push delivery still needs to be configured.':'Notification permission was not enabled.')});
$('#language').addEventListener('change',e=>{localStorage.setItem('tw-language',e.target.value);alert('Display language preference saved. News translation requires a translation service integration.')});const lang=localStorage.getItem('tw-language');if(lang)$('#language').value=lang;
$('#loginBtn').addEventListener('click',async()=>{if(!db){$('#adminStatus').textContent='Supabase is not configured. Add your project URL and anon key in app.js first.';return}const {data,error}=await db.auth.signInWithPassword({email:$('#adminEmail').value,password:$('#adminPassword').value});if(error){$('#adminStatus').textContent=error.message;return}$('#publishFields').hidden=false;$('#adminStatus').textContent=`Signed in as ${data.user.email}`});
$('#logoutBtn').addEventListener('click',async()=>{if(db)await db.auth.signOut();$('#publishFields').hidden=true;$('#adminStatus').textContent='Signed out.'});
$('#adminForm').addEventListener('submit',async e=>{e.preventDefault();if(!db){$('#adminStatus').textContent='Supabase is not configured.';return}const {data:{user}}=await db.auth.getUser();if(!user){$('#adminStatus').textContent='Please sign in first.';return}const row={category:$('#adminCategory').value,title:$('#adminTitle').value.trim(),summary:$('#adminSummary').value.trim(),source_url:$('#adminUrl').value.trim()||null,published_at:new Date().toISOString()};const {error}=await db.from('news').insert(row);if(error){$('#adminStatus').textContent=error.message;return}$('#adminStatus').textContent='Story published.';e.target.reset();loadNews()});
loadNews();if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
