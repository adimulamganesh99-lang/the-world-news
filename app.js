const SUPABASE_URL = 'https://atypnzczjzafuepinehe.supabase.co';

const SUPABASE_ANON_KEY = 'sb_publishable_QwP5vzNUCMOMhcW1CgLPkg_67T5jU7v';
const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const API_URL = '/api/news';
const categories = ['World', 'India', 'Business', 'Technology', 'Sports', 'Entertainment'];

const grid = document.querySelector('#newsGrid');
const statusEl = document.querySelector('#newsStatus');
const breakingText = document.querySelector('#breakingText');
const searchInput = document.querySelector('#searchInput');
const refreshButton = document.querySelector('#refreshButton');
const loadMoreButton = document.querySelector('#loadMoreButton');

let articles = [];
let activeCategory = 'All';
let visibleCount = 18;
let selectedLanguage = 'en';
let translationRun = 0;
const translationCache = new Map();
const languageNames = { te: 'Telugu', hi: 'Hindi' };

async function translateText(text, target) {
  if (!text || target === 'en') return text;
  const key = `${target}:${text}`;
  if (translationCache.has(key)) return translationCache.get(key);
  const params = new URLSearchParams({ q: text.slice(0, 450), langpair: `en|${target}` });
  const response = await fetch(`https://api.mymemory.translated.net/get?${params.toString()}`);
  if (!response.ok) throw new Error(`Translation service returned ${response.status}`);
  const data = await response.json();
  if (data.responseStatus !== 200 || !data.responseData?.translatedText) {
    throw new Error(data.responseDetails || 'Translation unavailable');
  }
  const translated = data.responseData.translatedText;
  translationCache.set(key, translated);
  return translated;
}

function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function renderNews() {
  const query = (searchInput?.value || '').trim().toLowerCase();
  const filtered = articles.filter(item => {
    const categoryMatch = activeCategory === 'All' || item.category === activeCategory;
    const text = `${item.title || ''} ${item.summary || ''} ${item.source || ''}`.toLowerCase();
    return categoryMatch && text.includes(query);
  });

  grid.innerHTML = '';
  if (!filtered.length) {
    statusEl.textContent = articles.length
      ? 'No headlines match this filter. Try another category or search.'
      : 'No headlines are available right now. Please refresh in a moment.';
    loadMoreButton.hidden = true;
    return;
  }

  statusEl.textContent = `${filtered.length} headline${filtered.length === 1 ? '' : 's'} available`;
  const currentRun = ++translationRun;
  const shown = filtered.slice(0, visibleCount);
  shown.forEach((item, index) => {
    const card = document.createElement('article');
    card.className = 'story';
    const safeUrl = (() => {
      try {
        const url = new URL(item.url || '');
        return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
      } catch { return ''; }
    })();
    card.innerHTML = `
      <div class="meta"><span class="category">${escapeHTML(item.category || 'NEWS')}</span><span>${escapeHTML(formatDate(item.publishedAt))}</span></div>
      <h3 class="story-title">${escapeHTML(item.title || 'Untitled')}</h3>
      <p class="story-summary">${escapeHTML(item.summary || 'Read the full report at the publisher.')}</p>
      <div class="story-foot"><span>${escapeHTML(item.source || 'News')}</span>
      ${safeUrl ? `<a href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer">Read story ↗</a>` : ''}</div>`;
    grid.appendChild(card);

    // Keep the free public translation quota modest: translate at most five stories per selection.
    if (selectedLanguage !== 'en' && index < 5) {
      const titleEl = card.querySelector('.story-title');
      const summaryEl = card.querySelector('.story-summary');
      titleEl.textContent = 'Translating…';
      summaryEl.textContent = '';
      (async () => {
        try {
          const title = await translateText(item.title || '', selectedLanguage);
          const summary = await translateText(item.summary || '', selectedLanguage);
          if (currentRun !== translationRun) return;
          titleEl.textContent = title;
          summaryEl.textContent = summary;
        } catch (error) {
          if (currentRun !== translationRun) return;
          titleEl.textContent = item.title || 'Untitled';
          summaryEl.textContent = item.summary || '';
          statusEl.textContent = `Showing original English for some stories: ${error.message}. Free translation may have reached its daily limit.`;
        }
      })();
    }
  });
  if (selectedLanguage !== 'en') {
    statusEl.textContent += ` • ${languageNames[selectedLanguage]} translation: first 5 stories (free daily limit applies)`;
  }
  loadMoreButton.hidden = filtered.length <= visibleCount;
}

function setCategory(category) {
  activeCategory = category;
  visibleCount = 18;
  document.querySelectorAll('[data-category]').forEach(el => {
    const selected = el.dataset.category === category;
    if (el.classList.contains('chip')) el.classList.toggle('selected', selected);
    if (el.matches('.nav a')) el.classList.toggle('active', selected);
  });
  renderNews();
}

async function loadNews() {
  statusEl.textContent = 'Loading headlines...';
  grid.innerHTML = '';
  refreshButton.disabled = true;
  try {
    const response = await fetch(`${API_URL}?t=${Date.now()}`, {
      method: 'GET',
      headers: { 'Accept': 'application/json' },
      cache: 'no-store'
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.error || `News API returned ${response.status}`);
    if (!Array.isArray(payload.articles)) throw new Error('News API response did not include an articles list.');
    articles = payload.articles.filter(item => item && item.title);
    if (!articles.length) throw new Error('News feeds returned no articles. Please try again later.');
    breakingText.textContent = articles.slice(0, 3).map(item => item.title).join(' • ');
    renderNews();
  } catch (error) {
    statusEl.textContent = `Could not load headlines: ${error.message}. Check /api/news and try Refresh.`;
    grid.innerHTML = '';
    console.error('THE WORLD News API error:', error);
  } finally {
    refreshButton.disabled = false;
  }
}

document.querySelectorAll('[data-category]').forEach(el => {
  el.addEventListener('click', event => {
    event.preventDefault();
    setCategory(el.dataset.category);
  });
});
searchInput?.addEventListener('input', renderNews);

refreshButton?.addEventListener('click', loadNews);
loadMoreButton?.addEventListener('click', () => { visibleCount += 18; renderNews(); });

document.querySelector('#adminForm')?.addEventListener('submit', async (event) => {
  event.preventDefault();

  const message = document.querySelector('#adminStatus');
  const email = document.querySelector('#adminEmail').value.trim();
  const password = document.querySelector('#adminPassword').value;

  message.textContent = 'Logging in...';

  const { data, error } =
    await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

  if (error) {
    message.textContent = error.message;
    return;
  }

  message.textContent = 'Login successful: ' + data.user.email;
});

 const message = document.querySelector('#adminStatus');
  const email = document.querySelector('#adminEmail').value.trim();
  const password = document.querySelector('#adminPassword').value;

  message.textContent = 'లాగిన్ అవుతోంది...';

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    message.textContent = 'లాగిన్ విఫలమైంది: ' + error.message;
    return;
  }

  message.textContent = 'లాగిన్ విజయవంతం: ' + data.user.email;
});

document.querySelector('#year').textContent = new Date().getFullYear();

loadNews();
