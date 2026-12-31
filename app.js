(() => {
  "use strict";
  const cfg = window.APP_CONFIG || {};
  const $ = (s) => document.querySelector(s);
  const grid = $("#newsGrid"), statusEl = $("#newsStatus");
  const configured = typeof cfg.SUPABASE_URL === "string" &&
    /^https:\/\//.test(cfg.SUPABASE_URL) &&
    typeof cfg.SUPABASE_ANON_KEY === "string" &&
    cfg.SUPABASE_ANON_KEY.length > 20 &&
    !cfg.SUPABASE_ANON_KEY.includes("PASTE_YOUR_");
  const client = window.supabase && configured
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  let allNews = [], category = "All", shownCount = 18, editingId = null, session = null;

  $("#todayDate").textContent = new Date().toLocaleDateString(undefined,{dateStyle:"full"});
  $("#year").textContent = new Date().getFullYear();

  const esc = (s="") => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const validUrl = (value) => { try { const u = new URL(value); return ["http:","https:"].includes(u.protocol) ? u.href : ""; } catch { return ""; } };
  const dateText = (v) => { const d = new Date(v); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(); };

  function filteredNews() {
    const q = ($("#searchInput").value || "").trim().toLowerCase();
    return allNews.filter(n => (category==="All" || n.category===category) &&
      `${n.title||""} ${n.summary||""} ${n.source||""}`.toLowerCase().includes(q));
  }
  function render() {
    const items = filteredNews();
    statusEl.textContent = items.length ? `${items.length} headline${items.length===1?"":"s"} available` : "No headlines found. Add news in Admin or refresh.";
    grid.innerHTML = items.slice(0,shownCount).map(n => {
      const img = validUrl(n.image_url);
      const url = validUrl(n.url);
      return `<article class="story">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ""}
        <div class="story-body"><div class="meta"><span class="category">${esc(n.category||"News")}</span><span>${esc(dateText(n.published_at||n.created_at))}</span></div>
        ${n.is_breaking?'<div class="breaking-tag">● BREAKING NEWS</div>':""}
        <h2 class="story-title">${esc(n.title||"Untitled")}</h2><p class="story-summary">${esc(n.summary||"Read the full report at the publisher.")}</p>
        <div class="story-foot"><span>${esc(n.source||"THE WORLD NEWS")}</span>${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Read story ↗</a>`:""}</div></div></article>`;
    }).join("");
    $("#loadMoreButton").hidden = items.length <= shownCount;
    $("#breakingText").textContent = allNews.filter(n=>n.is_breaking).slice(0,4).map(n=>n.title).join(" • ") || "Latest headlines and updates from THE WORLD NEWS.";
  }

  async function loadNews() {
    statusEl.textContent = "Loading headlines…";
    if (!client) { statusEl.textContent = "Setup required: add your Supabase URL and public key in config.js."; render(); return; }
    const {data,error} = await client.from("news").select("*").order("published_at",{ascending:false}).limit(100);
    if (error) { statusEl.textContent = `Could not load news: ${error.message}. Check Supabase setup and table policies.`; allNews=[]; render(); return; }
    allNews = data || []; render();
  }
  $("#categoryNav").addEventListener("click",e=>{
    const b=e.target.closest("button[data-category]"); if(!b)return;
    category=b.dataset.category; shownCount=18;
    $("#categoryNav").querySelectorAll("button").forEach(x=>x.classList.toggle("active",x===b)); render();
  });
  $("#searchInput").addEventListener("input",()=>{shownCount=18;render();});
  $("#refreshButton").addEventListener("click",loadNews);
  $("#loadMoreButton").addEventListener("click",()=>{shownCount+=18;render();});
  $("#languageSelect").addEventListener("change",e=>{
    const lang=e.target.value;
    if(lang!=="en") statusEl.textContent=`Language set to ${e.target.selectedOptions[0].text}. Add a translation provider to translate article content automatically.`;
    else render();
  });

  const modal=$("#adminModal");
  $("#adminOpen").addEventListener("click",()=>{modal.hidden=false;syncAdmin();});
  $("#closeAdmin").addEventListener("click",()=>modal.hidden=true);
  modal.addEventListener("click",e=>{if(e.target===modal)modal.hidden=true;});
  async function syncAdmin(){
    $("#loginPanel").hidden=false;
    $("#dashboardPanel").hidden=true;
    if (!session || !client) return;
    const { data, error } = await client.from("admin_users")
      .select("user_id").eq("user_id", session.user.id).maybeSingle();
    if (error || !data) {
      session = null;
      await client.auth.signOut();
      $("#loginStatus").textContent = error
        ? `Admin verification failed: ${error.message}`
        : "This account does not have admin permission.";
      return;
    }
    $("#loginPanel").hidden=true;
    $("#dashboardPanel").hidden=false;
    await renderAdminList();
  }
  $("#loginForm").addEventListener("submit",async e=>{
    e.preventDefault();
    if(!client){$("#loginStatus").textContent="Configure Supabase in config.js first.";return;}
    $("#loginStatus").textContent="Signing in…";
    const {data,error}=await client.auth.signInWithPassword({email:$("#adminEmail").value,password:$("#adminPassword").value});
    if(error){$("#loginStatus").textContent=error.message;return;}
    session=data.session; await syncAdmin();
  });
  async function renderAdminList(){
    const {data,error}=await client.from("news").select("id,title,category").order("created_at",{ascending:false}).limit(50);
    $("#adminNewsList").innerHTML=error?`<p class="status">${esc(error.message)}</p>`:(data||[]).map(n=>
      `<div class="admin-item"><strong>${esc(n.title)} <small>(${esc(n.category)})</small></strong><span><button data-edit="${esc(n.id)}">Edit</button><button data-delete="${esc(n.id)}">Delete</button></span></div>`).join("") || "<p>No stories yet.</p>";
  }
  function clearForm(){editingId=null;$("#newsForm").reset();$("#editId").value="";}
  $("#cancelEdit").addEventListener("click",clearForm);
  $("#newsForm").addEventListener("submit",async e=>{
    e.preventDefault(); if(!session)return;
    const payload={title:$("#newsTitle").value.trim(),summary:$("#newsSummary").value.trim(),category:$("#newsCategory").value,
      image_url:validUrl($("#newsImage").value),url:validUrl($("#newsUrl").value),is_breaking:$("#newsBreaking").checked,
      published_at:new Date().toISOString(),source:"THE WORLD NEWS"};
    const result=editingId?await client.from("news").update(payload).eq("id",editingId):await client.from("news").insert(payload);
    if(result.error){alert(`Could not save: ${result.error.message}`);return;}
    clearForm(); await loadNews(); await renderAdminList(); alert("News saved.");
  });
  $("#adminNewsList").addEventListener("click",async e=>{
    const edit=e.target.closest("[data-edit]"), del=e.target.closest("[data-delete]");
    if(edit){
      const {data,error}=await client.from("news").select("*").eq("id",edit.dataset.edit).single();
      if(error){alert(error.message);return;}
      editingId=data.id;$("#newsTitle").value=data.title||"";$("#newsSummary").value=data.summary||"";
      $("#newsCategory").value=data.category||"World";$("#newsImage").value=data.image_url||"";
      $("#newsUrl").value=data.url||"";$("#newsBreaking").checked=!!data.is_breaking;
    } else if(del && confirm("Delete this news item?")){
      const {error}=await client.from("news").delete().eq("id",del.dataset.delete);
      if(error)alert(error.message);else{await loadNews();await renderAdminList();}
    }
  });
  $("#logoutButton").addEventListener("click",async()=>{if(client)await client.auth.signOut();session=null;syncAdmin();});
  if(client) client.auth.getSession().then(async ({data})=>{session=data.session;await syncAdmin();});
  loadNews();
})();