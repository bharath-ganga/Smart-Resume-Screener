/* ──────────────────────────────────────────────────────────────────────────
   dashboard.js — Client-side search, filter, sort for the candidate table
   ────────────────────────────────────────────────────────────────────────── */

(function () {
  'use strict';

  const searchInput  = document.getElementById('searchInput');
  const filterStatus = document.getElementById('filterStatus');
  const sortField    = document.getElementById('sortField');
  const tableBody    = document.getElementById('tableBody');
  const visibleCount = document.getElementById('visibleCount');

  /**
   * Filter and sort the candidate table rows based on current controls.
   */
  function filterTable() {
    if (!tableBody) return;

    const search = (searchInput?.value || '').toLowerCase().trim();
    const status = filterStatus?.value || '';
    const sort   = sortField?.value || 'score-desc';

    const rows = Array.from(tableBody.querySelectorAll('.table-row'));

    // ── Filter ─────────────────────────────────────────────────────────────
    let visible = 0;
    rows.forEach(row => {
      const name     = row.dataset.name     || '';
      const rowStatus = row.dataset.status  || '';
      const filename = row.dataset.filename || '';

      const matchesSearch = !search || name.includes(search) || filename.includes(search);
      const matchesStatus = !status || rowStatus === status;

      if (matchesSearch && matchesStatus) {
        row.style.display = '';
        visible++;
      } else {
        row.style.display = 'none';
      }
    });

    if (visibleCount) visibleCount.textContent = visible;

    // ── Sort ───────────────────────────────────────────────────────────────
    const visibleRows = rows.filter(r => r.style.display !== 'none');
    visibleRows.sort((a, b) => {
      switch (sort) {
        case 'score-desc': return parseFloat(b.dataset.score || 0) - parseFloat(a.dataset.score || 0);
        case 'score-asc':  return parseFloat(a.dataset.score || 0) - parseFloat(b.dataset.score || 0);
        case 'name-asc':   return (a.dataset.name || '').localeCompare(b.dataset.name || '');
        case 'name-desc':  return (b.dataset.name || '').localeCompare(a.dataset.name || '');
        default:           return 0;
      }
    });

    // Re-append in sorted order; update rank numbers
    visibleRows.forEach((row, idx) => {
      const rankCell = row.querySelector('.rank-cell');
      if (rankCell) rankCell.textContent = idx + 1;
      tableBody.appendChild(row);
    });
  }

  // Attach events
  if (searchInput)  searchInput.addEventListener('input',  filterTable);
  if (filterStatus) filterStatus.addEventListener('change', filterTable);
  if (sortField)    sortField.addEventListener('change',   filterTable);

  /* ── JD Summary toggle ──────────────────────────────────────────────────── */
  window.toggleJD = function () {
    const body = document.getElementById('jdSummaryBody');
    if (!body) return;
    body.style.display = body.style.display === 'none' ? '' : 'none';
  };

  /* ── Animate score rings on load ──────────────────────────────────────────
     SVG rings use stroke-dasharray; we animate them from 0 to final value.
  */
  function animateRings() {
    document.querySelectorAll('.ring-fill').forEach(circle => {
      const finalDash = circle.getAttribute('stroke-dasharray');
      circle.setAttribute('stroke-dasharray', '0 100.53');
      // Slight delay so CSS transition kicks in
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          circle.style.transition = 'stroke-dasharray 1s ease';
          circle.setAttribute('stroke-dasharray', finalDash);
        });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', animateRings);

})();

// Expose filterTable globally so Jinja onchange attributes can call it
function filterTable() {
  const event = new Event('input');
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.dispatchEvent(event);
}
