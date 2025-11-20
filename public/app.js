const BASE_URL = window.location.origin;

function formatTimestamp(timestamp) {
  if (!timestamp) return '-';
  return new Date(timestamp).toLocaleString();
}

function renderLinkRow(link) {
  const tr = document.createElement('tr');
  tr.dataset.code = link.code;
  tr.innerHTML = `
    <td><a href="/${link.code}" target="_blank" rel="noopener noreferrer">${link.code}</a></td>
    <td class="truncate"><a href="${link.url}" target="_blank" rel="noopener noreferrer">${link.url}</a></td>
    <td>${link.clicks}</td>
    <td>${formatTimestamp(link.last_clicked)}</td>
    <td class="actions-cell">
      <a class="btn btn-primary btn-sm" href="/code/${link.code}">Stats</a>
      <button class="btn btn-danger btn-sm delete-btn">Delete</button>
      <button class="btn btn-primary btn-sm copy-btn" data-copy="${BASE_URL}/${link.code}">Copy</button>
    </td>
  `;
  return tr;
}

function getCellValue(link, column) {
  switch (column) {
    case 'Short': return link.code;
    case 'Target': return link.url;
    case 'Clicks': return link.clicks;
    case 'Last clicked': return link.last_clicked ? new Date(link.last_clicked).getTime() : 0;
    case 'Created': return new Date(link.created_at).getTime();
    default: return '';
  }
}

function setupTableInteractions() {
  const linksContainer = document.getElementById('links-table-container');
  if (!linksContainer) return;

  // Load initial data
  window.linksData = window.linksData || [];
  // Normalize dates
  window.linksData = window.linksData.map(d => ({ ...d, created_at: d.created_at || new Date().toISOString() }));

  window.currentSort = window.currentSort || { column: 'Created', direction: 'desc' };
  window.searchTerm = '';

  window.renderTable = function renderTable(data) {
    // Filter data
    let filtered = data;
    if (window.searchTerm) {
      const term = window.searchTerm.toLowerCase();
      filtered = data.filter(l =>
        l.code.toLowerCase().includes(term) ||
        l.url.toLowerCase().includes(term)
      );
    }

    // Sort data
    const { column, direction } = window.currentSort;
    filtered.sort((a, b) => {
      let valA = getCellValue(a, column);
      let valB = getCellValue(b, column);

      if (column === 'Clicks' || column === 'Last clicked' || column === 'Created') {
        return direction === 'asc' ? valA - valB : valB - valA;
      }

      valA = String(valA || '').toLowerCase();
      valB = String(valB || '').toLowerCase();
      if (valA < valB) return direction === 'asc' ? -1 : 1;
      if (valA > valB) return direction === 'asc' ? 1 : -1;
      return 0;
    });

    // Empty state
    if (filtered.length === 0) {
      if (window.searchTerm) {
        linksContainer.innerHTML = '<p class="muted" style="text-align: center; padding: 2rem;">No links match your search.</p>';
      } else {
        linksContainer.innerHTML = '<p class="muted" style="text-align: center; padding: 2rem;">No links yet. Create one above.</p>';
      }
      return;
    }

    // Build table HTML
    linksContainer.innerHTML = `
      <div class="table-wrap">
        <table class="links-table">
          <thead>
            <tr>
              <th>Short</th>
              <th>Target</th>
              <th>Clicks</th>
              <th>Last clicked</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="links-body"></tbody>
        </table>
      </div>
    `;

    // Bind body
    const newBody = document.getElementById('links-body');
    filtered.forEach(link => {
      const row = renderLinkRow(link);
      newBody.appendChild(row);
    });

    // Re-bind headers
    bindHeaderListeners();
  };

  function bindHeaderListeners() {
    const headers = document.querySelectorAll('.links-table th');
    const { column, direction } = window.currentSort;

    headers.forEach(header => {
      // Set active class
      if (header.textContent === column) {
        header.classList.add(direction === 'asc' ? 'sort-asc' : 'sort-desc');
      } else {
        header.classList.remove('sort-asc', 'sort-desc');
      }

      // Attach listener (remove old one by cloning or just ensuring we don't duplicate? 
      // Actually, since we rebuild innerHTML in renderTable, we don't need to worry about duplicates there.
      // But for initial hydration, we do.)
      // A simple way is to assign onclick, or use a flag. 
      // But let's just use addEventListener and rely on the fact that renderTable rebuilds the DOM elements.
      // For the initial hydration, we just attach once.

      header.onclick = () => {
        const col = header.textContent;
        if (col === 'Actions') return;
        let dir = 'asc';
        if (window.currentSort.column === col) {
          dir = window.currentSort.direction === 'asc' ? 'desc' : 'asc';
        }
        window.currentSort = { column: col, direction: dir };
        window.renderTable(window.linksData);
      };
    });
  }

  // Search input listener
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      window.searchTerm = e.target.value.trim();
      window.renderTable(window.linksData);
    });
  }

  // Initial Hydration: Bind listeners to the server-rendered table without re-rendering
  bindHeaderListeners();
}

function handleCreateForm() {
  const form = document.getElementById('create-form');
  const msg = document.getElementById('create-message');
  const createBtn = document.getElementById('create-btn');
  const urlInput = document.getElementById('url');
  const codeInput = document.getElementById('code');

  if (!form) return;

  function clearErrors() {
    urlInput.classList.remove('error');
    codeInput.classList.remove('error');
    msg.className = '';
    msg.classList.remove('visible');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    createBtn.disabled = true;

    const url = urlInput.value.trim();
    const code = codeInput.value.trim();

    try {
      try { new URL(url); } catch (e) { throw { error: 'invalid url' }; }

      if (code && !/^[A-Za-z0-9]{6,8}$/.test(code)) {
        codeInput.classList.add('error');
        throw { error: 'Code must match [A-Za-z0-9]{6,8}' };
      }

      const res = await fetch('/api/links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, code: code || undefined })
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'invalid url') urlInput.classList.add('error');
        if (data.error && data.error.includes('code')) codeInput.classList.add('error');
        throw data;
      }

      msg.textContent = `Created: ${data.short}`;
      msg.className = 'success visible';
      form.reset();

      // Add to local data and re-render
      // Ensure created_at is present
      const newLink = { ...data, created_at: data.created_at || new Date().toISOString() };
      window.linksData.unshift(newLink); // Add to top
      window.renderTable(window.linksData);

    } catch (err) {
      msg.textContent = err && err.error ? err.error : 'Failed to create link.';
      msg.className = 'error visible';
    } finally {
      createBtn.disabled = false;
      setTimeout(() => {
        if (msg.className.includes('success')) {
          msg.classList.remove('visible');
        }
      }, 5000);
    }
  });
}

function handleDeleteAndCopy() {
  document.body.addEventListener('click', async (e) => {
    // Delete
    if (e.target.matches('.delete-btn')) {
      const tr = e.target.closest('tr');
      const code = tr && tr.dataset.code;
      if (!code) return;
      if (!confirm(`Are you sure you want to delete the link for code "${code}"?`)) return;

      e.target.disabled = true;
      try {
        const res = await fetch(`/api/links/${code}`, { method: 'DELETE' });
        if (res.ok) {
          window.linksData = window.linksData.filter(l => l.code !== code);
          window.renderTable(window.linksData);
        } else {
          const data = await res.json();
          alert(`Delete failed: ${data.error || 'Unknown error'}`);
          e.target.disabled = false;
        }
      } catch (err) {
        alert('Delete failed due to connection error.');
        e.target.disabled = false;
      }
    }

    // Copy
    if (e.target.matches('.copy-btn')) {
      const text = e.target.getAttribute('data-copy');
      try {
        await navigator.clipboard.writeText(text);
        const originalText = e.target.textContent;
        e.target.textContent = 'Copied!';
        setTimeout(() => e.target.textContent = originalText, 1200);
      } catch (err) {
        alert('Copy failed. Please enable clipboard access or copy manually.');
      }
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setupTableInteractions();
  handleCreateForm();
  handleDeleteAndCopy();

  // Skip initial render (SSR handled it)
  // setupTableInteractions now handles hydration.

  // Auto-refresh stats every 5 seconds
  setInterval(async () => {
    // Don't refresh if user is searching or interacting
    if (window.searchTerm) return;

    try {
      const res = await fetch('/api/links');
      if (res.ok) {
        const newData = await res.json();
        // Update data but preserve sort
        window.linksData = newData.map(d => ({ ...d, created_at: d.created_at || new Date().toISOString() }));
        // Refresh table
        window.renderTable(window.linksData);
      }
    } catch (err) {
      console.error('Auto-refresh failed', err);
    }
  }, 5000);
});
