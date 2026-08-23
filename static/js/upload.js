/* ──────────────────────────────────────────────────────────────────────────
   upload.js — Handles drag-and-drop file uploads and the upload form
   ────────────────────────────────────────────────────────────────────────── */

(function () {
  'use strict';

  const dropZone   = document.getElementById('dropZone');
  const fileInput  = document.getElementById('resumeFiles');
  const fileList   = document.getElementById('fileList');
  const jdTextarea = document.getElementById('job_description');
  const charCount  = document.getElementById('jdCharCount');
  const submitBtn  = document.getElementById('submitBtn');
  const submitText = document.getElementById('submitText');
  const overlay    = document.getElementById('processingOverlay');
  const overlayMsg = document.getElementById('overlayMessage');
  const form       = document.getElementById('uploadForm');

  /** Tracks the currently selected File objects */
  let selectedFiles = [];

  /* ── Character counter ──────────────────────────────────────────────────── */
  if (jdTextarea && charCount) {
    jdTextarea.addEventListener('input', () => {
      charCount.textContent = jdTextarea.value.length.toLocaleString();
    });
  }

  /* ── Drag-and-drop events ───────────────────────────────────────────────── */
  if (dropZone) {
    ['dragenter', 'dragover'].forEach(evt => {
      dropZone.addEventListener(evt, e => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(evt => {
      dropZone.addEventListener(evt, e => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
      });
    });

    dropZone.addEventListener('drop', e => {
      const files = Array.from(e.dataTransfer.files);
      addFiles(files);
    });
  }

  /* ── File input change ──────────────────────────────────────────────────── */
  if (fileInput) {
    fileInput.addEventListener('change', () => {
      addFiles(Array.from(fileInput.files));
      // Reset input so the same file can be re-added after removal
      fileInput.value = '';
    });
  }

  /* ── Add files to the list ──────────────────────────────────────────────── */
  function addFiles(files) {
    const allowed = ['application/pdf', 'text/plain'];
    files.forEach(file => {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!['pdf', 'txt'].includes(ext)) {
        showError(`"${file.name}" is not a PDF or TXT file.`);
        return;
      }
      if (file.size > 16 * 1024 * 1024) {
        showError(`"${file.name}" exceeds the 16 MB size limit.`);
        return;
      }
      // Avoid duplicates
      if (selectedFiles.some(f => f.name === file.name && f.size === file.size)) return;
      selectedFiles.push(file);
    });
    renderFileList();
  }

  /* ── Render file list items ─────────────────────────────────────────────── */
  function renderFileList() {
    if (!fileList) return;
    fileList.innerHTML = '';
    selectedFiles.forEach((file, idx) => {
      const li = document.createElement('li');
      li.className = 'file-item';
      li.innerHTML = `
        <span class="file-item-icon">${file.name.endsWith('.pdf') ? '📕' : '📄'}</span>
        <span class="file-item-name">${escapeHtml(file.name)}</span>
        <span class="file-item-size">${formatSize(file.size)}</span>
        <button type="button" class="file-item-remove" data-idx="${idx}" title="Remove">✕</button>
      `;
      fileList.appendChild(li);
    });

    // Remove buttons
    fileList.querySelectorAll('.file-item-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = parseInt(btn.dataset.idx, 10);
        selectedFiles.splice(i, 1);
        renderFileList();
      });
    });
  }

  /* ── Form submission ────────────────────────────────────────────────────── */
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const jdText = jdTextarea ? jdTextarea.value.trim() : '';
      if (!jdText) { showError('Please enter a job description.'); return; }
      if (selectedFiles.length === 0) { showError('Please select at least one resume file.'); return; }

      // Build FormData manually from selectedFiles
      const formData = new FormData();
      formData.append('job_description', jdText);
      selectedFiles.forEach(file => formData.append('resumes[]', file));

      // Show overlay
      if (overlay) overlay.style.display = 'flex';
      if (submitBtn) submitBtn.disabled = true;
      if (submitText) submitText.textContent = 'Processing…';

      // Animated status messages
      const messages = [
        'Extracting text from PDFs…',
        'Parsing resume structure with AI…',
        'Analysing job requirements…',
        'Running semantic matching…',
        'Calculating match scores…',
        'Finalising results…',
      ];
      let msgIdx = 0;
      const msgInterval = setInterval(() => {
        if (overlayMsg && msgIdx < messages.length) {
          overlayMsg.textContent = messages[msgIdx++];
        }
      }, 2200);

      fetch('/upload', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        body: formData,
      })
        .then(res => res.json().then(data => ({ ok: res.ok, data })))
        .then(({ ok, data }) => {
          clearInterval(msgInterval);
          if (!ok || data.error) {
            if (overlay) overlay.style.display = 'none';
            if (submitBtn) submitBtn.disabled = false;
            if (submitText) submitText.textContent = 'Analyse Resumes';
            showError(data.error || 'Upload failed. Please try again.');
            return;
          }
          // Redirect to dashboard
          window.location.href = `/dashboard/${data.jd_id}`;
        })
        .catch(err => {
          clearInterval(msgInterval);
          if (overlay) overlay.style.display = 'none';
          if (submitBtn) submitBtn.disabled = false;
          if (submitText) submitText.textContent = 'Analyse Resumes';
          showError('Network error. Please check your connection and try again.');
          console.error(err);
        });
    });
  }

  /* ── Helpers ────────────────────────────────────────────────────────────── */
  function formatSize(bytes) {
    if (bytes < 1024)       return `${bytes} B`;
    if (bytes < 1024*1024)  return `${(bytes/1024).toFixed(1)} KB`;
    return `${(bytes/(1024*1024)).toFixed(1)} MB`;
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
  }

  function showError(msg) {
    // Remove existing error toasts
    document.querySelectorAll('.flash-container .flash-error').forEach(el => el.remove());

    const container = document.querySelector('.flash-container') || (() => {
      const c = document.createElement('div');
      c.className = 'flash-container';
      document.body.appendChild(c);
      return c;
    })();

    const div = document.createElement('div');
    div.className = 'flash flash-error';
    div.innerHTML = `<span>${escapeHtml(msg)}</span><button onclick="this.parentElement.remove()" class="flash-close">&times;</button>`;
    container.appendChild(div);
    setTimeout(() => div.remove(), 8000);
  }

})();
