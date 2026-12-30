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
  filtered.slice(0, visibleCount).forEach(item => {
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
      <h3>${escapeHTML(item.title || 'Untitled')}</h3>
      <p>${escapeHTML(item.summary || 'Read the full report at the publisher.')}</p>
      <div class="story-foot"><span>${escapeHTML(item.source || 'News')}</span>
      ${safeUrl ? `<a href="${escapeHTML(safeUrl)}" target="_blank" rel="noopener noreferrer">Read story ↗</a>` : ''}</div>`;
    grid.appendChild(card);
  });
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

document.querySelector('#adminForm')?.addEventListener('submit', event => {
  event.preventDefault();
  const message = document.querySelector('#adminStatus');
  message.textContent = 'Admin sign-in is not connected in this frontend build. Configure Supabase authentication before use.';
});

document.querySelector('#year').textContent = new Date().getFullYear();
loadNews();
