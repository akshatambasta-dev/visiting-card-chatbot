(function () {
  'use strict';

  const SESSION_KEY = 'buddhi_crm_admin_key';
  const STAGES = ['New', 'Contacted', 'Session Booked', 'Proposal', 'Won / Closed'];
  const PILLAR_LABELS = {
    finance: 'Finance',
    marketing: 'Marketing',
    solar: 'Solar',
    it_ai: 'IT & AI',
    mentoring: 'Mentoring',
    careers: 'Careers',
    book: 'Book',
    general: 'General'
  };

  const state = {
    adminKey: '',
    leads: [],
    activities: [],
    view: 'kanban',
    selectedRef: null,
    deleteConfirmTimer: null
  };

  const el = {
    headerActions: document.getElementById('crm-header-actions'),
    setupBanner: document.getElementById('crm-setup-banner'),
    gate: document.getElementById('crm-gate'),
    gateForm: document.getElementById('crm-gate-form'),
    gateInput: document.getElementById('crm-passcode'),
    gateError: document.getElementById('crm-gate-error'),
    gateSubmit: document.getElementById('crm-gate-submit'),
    dashboard: document.getElementById('crm-dashboard'),
    statusBar: document.getElementById('crm-status-bar'),
    kpiTotal: document.getElementById('kpi-total'),
    kpiActive: document.getElementById('kpi-active'),
    kpiPaid: document.getElementById('kpi-paid'),
    kpiDue: document.getElementById('kpi-due'),
    search: document.getElementById('crm-search'),
    pillarFilter: document.getElementById('crm-pillar-filter'),
    stageFilter: document.getElementById('crm-stage-filter'),
    viewKanbanBtn: document.getElementById('view-kanban-btn'),
    viewTableBtn: document.getElementById('view-table-btn'),
    kanban: document.getElementById('crm-kanban'),
    tableWrap: document.getElementById('crm-table-wrap'),
    tableBody: document.getElementById('crm-table-body'),
    refreshBtn: document.getElementById('crm-refresh-btn'),
    exportBtn: document.getElementById('crm-export-btn'),
    addBtn: document.getElementById('crm-add-btn'),
    logoutBtn: document.getElementById('crm-logout-btn'),
    drawerOverlay: document.getElementById('crm-drawer-overlay'),
    drawer: document.getElementById('crm-drawer'),
    drawerClose: document.getElementById('drawer-close-btn'),
    drawerRef: document.getElementById('drawer-ref'),
    drawerTitle: document.getElementById('drawer-title'),
    drawerSub: document.getElementById('drawer-sub'),
    drawerQuickLinks: document.getElementById('drawer-quick-links'),
    drawerChallenge: document.getElementById('drawer-challenge'),
    drawerChatSection: document.getElementById('drawer-chat-section'),
    drawerChatSummary: document.getElementById('drawer-chat-summary'),
    drawerForm: document.getElementById('drawer-form'),
    dStage: document.getElementById('d-stage'),
    dFee: document.getElementById('d-fee'),
    dPriority: document.getElementById('d-priority'),
    dPillar: document.getElementById('d-pillar'),
    dAssignee: document.getElementById('d-assignee'),
    dFollowup: document.getElementById('d-followup'),
    dNotes: document.getElementById('d-notes'),
    drawerSaveBtn: document.getElementById('drawer-save-btn'),
    drawerDeleteBtn: document.getElementById('drawer-delete-btn'),
    activityForm: document.getElementById('activity-form'),
    activityInput: document.getElementById('activity-note-input'),
    drawerTimeline: document.getElementById('drawer-timeline'),
    modalOverlay: document.getElementById('crm-modal-overlay'),
    addModal: document.getElementById('crm-add-modal'),
    addModalClose: document.getElementById('add-modal-close'),
    addModalCancel: document.getElementById('add-modal-cancel'),
    addLeadForm: document.getElementById('add-lead-form'),
    addModalError: document.getElementById('add-modal-error'),
    addModalSubmit: document.getElementById('add-modal-submit')
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  }

  function formatDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function showStatus(kind, msg) {
    el.statusBar.className = `crm-status-bar is-${kind}`;
    el.statusBar.textContent = msg;
    el.statusBar.hidden = false;
    window.clearTimeout(showStatus._t);
    showStatus._t = window.setTimeout(() => {
      el.statusBar.hidden = true;
    }, 4500);
  }

  async function api(action, payload = {}, keyOverride) {
    const key = keyOverride !== undefined ? keyOverride : state.adminKey;
    const res = await fetch('/api/crm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-crm-admin-key': key
      },
      body: JSON.stringify({ action, ...payload })
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, status: res.status, data };
  }

  function showScreen(name) {
    el.setupBanner.hidden = name !== 'setup';
    el.gate.hidden = name !== 'gate';
    el.dashboard.hidden = name !== 'dashboard';
    el.headerActions.hidden = name !== 'dashboard';
  }

  async function boot() {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const health = await res.json().catch(() => ({}));
      if (!health.crmConfigured) {
        showScreen('setup');
        return;
      }
    } catch {
      showScreen('gate');
      return;
    }

    const saved = sessionStorage.getItem(SESSION_KEY) || '';
    if (saved) {
      const check = await api('list', {}, saved);
      if (check.ok) {
        state.adminKey = saved;
        state.leads = check.data.leads || [];
        state.activities = check.data.activities || [];
        showScreen('dashboard');
        render();
        return;
      }
      sessionStorage.removeItem(SESSION_KEY);
    }

    showScreen('gate');
    el.gateInput.focus();
  }

  async function refreshLeads() {
    const result = await api('list');
    if (result.status === 401) {
      sessionStorage.removeItem(SESSION_KEY);
      state.adminKey = '';
      showScreen('gate');
      return;
    }
    if (!result.ok) {
      showStatus('error', result.data.error || 'Could not load leads.');
      return;
    }
    state.leads = result.data.leads || [];
    state.activities = result.data.activities || [];
    render();
    if (state.selectedRef) {
      const exists = state.leads.find((l) => l.ref_code === state.selectedRef);
      if (exists) populateDrawer(exists);
      else closeDrawer();
    }
  }

  function getFilteredLeads() {
    const q = (el.search.value || '').trim().toLowerCase();
    const pillar = el.pillarFilter.value;
    const stage = el.stageFilter.value;

    return state.leads.filter((lead) => {
      if (pillar && lead.pillar !== pillar) return false;
      if (stage && lead.stage !== stage) return false;
      if (q) {
        const hay = `${lead.ref_code} ${lead.name} ${lead.company} ${lead.email} ${lead.phone} ${lead.challenge}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderKpis() {
    const today = new Date().toISOString().slice(0, 10);
    const total = state.leads.length;
    const active = state.leads.filter((l) => l.stage !== 'Won / Closed').length;
    const paid = state.leads.filter((l) => String(l.fee_status || '').includes('Paid')).length;
    const due = state.leads.filter((l) => l.follow_up_date && l.follow_up_date <= today && l.stage !== 'Won / Closed').length;

    el.kpiTotal.textContent = String(total);
    el.kpiActive.textContent = String(active);
    el.kpiPaid.textContent = String(paid);
    el.kpiDue.textContent = String(due);
  }

  function renderKanban(leads) {
    el.kanban.innerHTML = STAGES.map((stage) => {
      const items = leads.filter((l) => (l.stage || 'New') === stage);
      const cards = items.length
        ? items.map((lead) => {
          const prioClass = lead.priority === 'high' ? 'is-high' : '';
          const feeClass = String(lead.fee_status || '').includes('Paid') ? 'is-paid' : '';
          return `
            <button type="button" class="crm-card" data-ref="${esc(lead.ref_code)}">
              <div class="crm-card-top">
                <span class="crm-ref-badge">${esc(lead.ref_code)}</span>
                <span class="crm-pill ${prioClass}">${esc(lead.priority || 'medium')}</span>
              </div>
              <div class="crm-card-name">${esc(lead.name || 'Unnamed')}</div>
              ${lead.company ? `<div class="crm-card-company">${esc(lead.company)}</div>` : ''}
              <div class="crm-card-challenge">${esc(lead.challenge || '')}</div>
              <div class="crm-card-meta">
                <span class="crm-pill">${esc(PILLAR_LABELS[lead.pillar] || lead.pillar || 'General')}</span>
                ${feeClass ? `<span class="crm-pill ${feeClass}">Paid</span>` : ''}
              </div>
            </button>
          `;
        }).join('')
        : '<div class="crm-col-empty">No leads</div>';

      return `
        <section class="crm-col" aria-label="${esc(stage)}">
          <div class="crm-col-head">
            <span class="crm-col-title">${esc(stage)}</span>
            <span class="crm-col-count">${items.length}</span>
          </div>
          ${cards}
        </section>
      `;
    }).join('');
  }

  function renderTable(leads) {
    if (!leads.length) {
      el.tableBody.innerHTML = '<tr><td colspan="8" style="color:var(--ink-muted);text-align:center;padding:24px;">No matching leads.</td></tr>';
      return;
    }

    el.tableBody.innerHTML = leads.map((lead) => {
      const prioClass = lead.priority === 'high' ? 'is-high' : '';
      const feeClass = String(lead.fee_status || '').includes('Paid') ? 'is-paid' : '';
      return `
        <tr data-ref="${esc(lead.ref_code)}" tabindex="0">
          <td><span class="crm-ref-badge">${esc(lead.ref_code)}</span></td>
          <td>
            <div class="crm-table-lead-name">${esc(lead.name || 'Unnamed')}</div>
            <div class="crm-table-lead-sub">${esc(lead.company || lead.email || lead.phone || '')}</div>
          </td>
          <td>${esc(PILLAR_LABELS[lead.pillar] || lead.pillar || 'General')}</td>
          <td><span class="crm-pill ${prioClass}">${esc(lead.priority || 'medium')}</span></td>
          <td>${esc(lead.stage || 'New')}</td>
          <td><span class="crm-pill ${feeClass}">${esc(lead.fee_status || 'Pending')}</span></td>
          <td>${esc(lead.follow_up_date || '—')}</td>
          <td>${esc(formatDate(lead.created_at))}</td>
        </tr>
      `;
    }).join('');
  }

  function render() {
    renderKpis();
    const filtered = getFilteredLeads();
    if (state.view === 'kanban') {
      el.kanban.hidden = false;
      el.tableWrap.hidden = true;
      renderKanban(filtered);
    } else {
      el.kanban.hidden = true;
      el.tableWrap.hidden = false;
      renderTable(filtered);
    }
  }

  function populateDrawer(lead) {
    state.selectedRef = lead.ref_code;
    el.drawerRef.textContent = lead.ref_code;
    el.drawerTitle.textContent = lead.name || 'Unnamed lead';
    el.drawerSub.textContent = [lead.company, lead.source, formatDateTime(lead.created_at)].filter(Boolean).join(' · ');
    el.drawerChallenge.textContent = lead.challenge || 'No challenge text recorded.';

    if (lead.chat_summary) {
      el.drawerChatSection.hidden = false;
      el.drawerChatSummary.textContent = lead.chat_summary;
    } else {
      el.drawerChatSection.hidden = true;
      el.drawerChatSummary.textContent = '';
    }

    const links = [];
    const digits = String(lead.phone || '').replace(/\D/g, '');
    if (digits) {
      const waNum = digits.length === 10 ? `91${digits}` : digits;
      const waText = encodeURIComponent(`Hello ${lead.name}, following up on your inquiry (${lead.ref_code}) to Deepak Jain's office.`);
      links.push(`<a class="btn btn-primary btn-sm" href="https://wa.me/${esc(waNum)}?text=${waText}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`);
      links.push(`<a class="btn btn-secondary btn-sm" href="tel:${esc(lead.phone)}">Call</a>`);
    }
    if (lead.email) {
      const subject = encodeURIComponent(`Following up on your inquiry (${lead.ref_code})`);
      links.push(`<a class="btn btn-secondary btn-sm" href="mailto:${esc(lead.email)}?subject=${subject}">Email</a>`);
    }
    el.drawerQuickLinks.innerHTML = links.join('');

    el.dStage.value = lead.stage || 'New';
    el.dFee.value = lead.fee_status || 'Pending';
    el.dPriority.value = lead.priority || 'medium';
    el.dPillar.value = lead.pillar || 'general';
    el.dAssignee.value = lead.assignee || '';
    el.dFollowup.value = lead.follow_up_date || '';
    el.dNotes.value = lead.notes || '';

    resetDeleteButton();

    const items = state.activities.filter((a) => a.ref_code === lead.ref_code);
    el.drawerTimeline.innerHTML = items.length
      ? items.map((a) => `
          <li>
            <div class="crm-timeline-meta">${esc(a.actor || 'System')} · ${esc(formatDateTime(a.created_at))}</div>
            <div>${esc(a.note || '')}</div>
          </li>
        `).join('')
      : '<li style="color:var(--ink-muted);">No activity yet.</li>';
  }

  function openDrawer(refCode) {
    const lead = state.leads.find((l) => l.ref_code === refCode);
    if (!lead) return;
    populateDrawer(lead);
    el.drawerOverlay.hidden = false;
    el.drawer.hidden = false;
    requestAnimationFrame(() => {
      el.drawerOverlay.classList.add('is-open');
      el.drawer.classList.add('is-open');
    });
  }

  function closeDrawer() {
    state.selectedRef = null;
    resetDeleteButton();
    el.drawerOverlay.classList.remove('is-open');
    el.drawer.classList.remove('is-open');
    window.setTimeout(() => {
      if (!state.selectedRef) {
        el.drawerOverlay.hidden = true;
        el.drawer.hidden = true;
      }
    }, 240);
  }

  function resetDeleteButton() {
    window.clearTimeout(state.deleteConfirmTimer);
    el.drawerDeleteBtn.classList.remove('is-confirm');
    el.drawerDeleteBtn.removeAttribute('data-confirm');
    el.drawerDeleteBtn.textContent = 'Delete lead';
  }

  function openAddModal() {
    el.addLeadForm.reset();
    el.addModalError.hidden = true;
    el.modalOverlay.hidden = false;
    el.addModal.hidden = false;
    requestAnimationFrame(() => {
      el.modalOverlay.classList.add('is-open');
      el.addModal.classList.add('is-open');
      document.getElementById('m-name').focus();
    });
  }

  function closeAddModal() {
    el.modalOverlay.classList.remove('is-open');
    el.addModal.classList.remove('is-open');
    window.setTimeout(() => {
      el.modalOverlay.hidden = true;
      el.addModal.hidden = true;
    }, 200);
  }

  function csvSafeCell(value) {
    let str = String(value == null ? '' : value);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  }

  function exportCsv() {
    const leads = getFilteredLeads();
    const cols = ['ref_code', 'created_at', 'name', 'company', 'email', 'phone', 'pillar', 'priority', 'stage', 'fee_status', 'assignee', 'follow_up_date', 'source', 'challenge', 'notes'];
    const lines = [
      cols.join(','),
      ...leads.map((l) => cols.map((c) => csvSafeCell(l[c])).join(','))
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `buddhi-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    showStatus('success', `Exported ${leads.length} lead(s) to CSV.`);
  }

  // Event bindings
  el.gateForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const key = el.gateInput.value.trim();
    if (!key) return;
    el.gateError.hidden = true;
    el.gateSubmit.disabled = true;
    el.gateSubmit.textContent = 'Checking...';

    const check = await api('list', {}, key);
    el.gateSubmit.disabled = false;
    el.gateSubmit.textContent = 'Unlock CRM';

    if (check.status === 503) {
      showScreen('setup');
      return;
    }
    if (!check.ok) {
      el.gateError.textContent = check.data.error || 'Invalid passcode.';
      el.gateError.hidden = false;
      el.gateInput.focus();
      return;
    }

    state.adminKey = key;
    sessionStorage.setItem(SESSION_KEY, key);
    state.leads = check.data.leads || [];
    state.activities = check.data.activities || [];
    el.gateInput.value = '';
    showScreen('dashboard');
    render();
  });

  el.logoutBtn.addEventListener('click', () => {
    sessionStorage.removeItem(SESSION_KEY);
    state.adminKey = '';
    state.leads = [];
    state.activities = [];
    closeDrawer();
    showScreen('gate');
    el.gateInput.focus();
  });

  el.refreshBtn.addEventListener('click', () => refreshLeads());
  el.exportBtn.addEventListener('click', () => exportCsv());
  el.addBtn.addEventListener('click', () => openAddModal());

  [el.search, el.pillarFilter, el.stageFilter].forEach((node) => {
    node.addEventListener('input', render);
    node.addEventListener('change', render);
  });

  el.viewKanbanBtn.addEventListener('click', () => {
    state.view = 'kanban';
    el.viewKanbanBtn.classList.add('is-active');
    el.viewKanbanBtn.setAttribute('aria-selected', 'true');
    el.viewTableBtn.classList.remove('is-active');
    el.viewTableBtn.setAttribute('aria-selected', 'false');
    render();
  });

  el.viewTableBtn.addEventListener('click', () => {
    state.view = 'table';
    el.viewTableBtn.classList.add('is-active');
    el.viewTableBtn.setAttribute('aria-selected', 'true');
    el.viewKanbanBtn.classList.remove('is-active');
    el.viewKanbanBtn.setAttribute('aria-selected', 'false');
    render();
  });

  el.kanban.addEventListener('click', (event) => {
    const card = event.target.closest('[data-ref]');
    if (card) openDrawer(card.getAttribute('data-ref'));
  });

  el.tableBody.addEventListener('click', (event) => {
    const row = event.target.closest('[data-ref]');
    if (row) openDrawer(row.getAttribute('data-ref'));
  });

  el.tableBody.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      const row = event.target.closest('[data-ref]');
      if (row) {
        event.preventDefault();
        openDrawer(row.getAttribute('data-ref'));
      }
    }
  });

  el.drawerClose.addEventListener('click', closeDrawer);
  el.drawerOverlay.addEventListener('click', closeDrawer);

  el.drawerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.selectedRef) return;
    el.drawerSaveBtn.disabled = true;
    el.drawerSaveBtn.textContent = 'Saving...';

    const result = await api('updateLead', {
      ref_code: state.selectedRef,
      updates: {
        stage: el.dStage.value,
        fee_status: el.dFee.value,
        priority: el.dPriority.value,
        pillar: el.dPillar.value,
        assignee: el.dAssignee.value.trim(),
        follow_up_date: el.dFollowup.value,
        notes: el.dNotes.value.trim()
      }
    });

    el.drawerSaveBtn.disabled = false;
    el.drawerSaveBtn.textContent = 'Save changes';

    if (!result.ok) {
      showStatus('error', result.data.error || 'Could not update lead.');
      return;
    }

    const idx = state.leads.findIndex((l) => l.ref_code === state.selectedRef);
    if (idx >= 0 && result.data.lead) state.leads[idx] = result.data.lead;
    if (result.data.activity) state.activities.unshift(result.data.activity);
    render();
    populateDrawer(result.data.lead);
    showStatus('success', `Saved changes to ${state.selectedRef}.`);
  });

  el.drawerDeleteBtn.addEventListener('click', async () => {
    if (!state.selectedRef) return;
    if (el.drawerDeleteBtn.getAttribute('data-confirm') !== 'true') {
      el.drawerDeleteBtn.setAttribute('data-confirm', 'true');
      el.drawerDeleteBtn.classList.add('is-confirm');
      el.drawerDeleteBtn.textContent = 'Confirm delete?';
      window.clearTimeout(state.deleteConfirmTimer);
      state.deleteConfirmTimer = window.setTimeout(resetDeleteButton, 4000);
      return;
    }

    const refToDelete = state.selectedRef;
    resetDeleteButton();
    const result = await api('deleteLead', { ref_code: refToDelete });
    if (!result.ok) {
      showStatus('error', result.data.error || 'Could not delete lead.');
      return;
    }
    state.leads = state.leads.filter((l) => l.ref_code !== refToDelete);
    state.activities = state.activities.filter((a) => a.ref_code !== refToDelete);
    closeDrawer();
    render();
    showStatus('success', `Deleted ${refToDelete}.`);
  });

  el.activityForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!state.selectedRef) return;
    const note = el.activityInput.value.trim();
    if (!note) return;

    const result = await api('addActivity', {
      ref_code: state.selectedRef,
      note,
      type: 'note',
      actor: 'Admin'
    });
    if (!result.ok) {
      showStatus('error', result.data.error || 'Could not add note.');
      return;
    }
    if (result.data.activity) {
      state.activities.unshift(result.data.activity);
    }
    el.activityInput.value = '';
    const lead = state.leads.find((l) => l.ref_code === state.selectedRef);
    if (lead) populateDrawer(lead);
  });

  el.addModalClose.addEventListener('click', closeAddModal);
  el.addModalCancel.addEventListener('click', closeAddModal);
  el.modalOverlay.addEventListener('click', closeAddModal);

  el.addLeadForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    el.addModalError.hidden = true;

    const name = document.getElementById('m-name').value.trim();
    const company = document.getElementById('m-company').value.trim();
    const email = document.getElementById('m-email').value.trim();
    const phone = document.getElementById('m-phone').value.trim();
    const pillar = document.getElementById('m-pillar').value;
    const priority = document.getElementById('m-priority').value;
    const challenge = document.getElementById('m-challenge').value.trim();

    if (name.length < 2) {
      el.addModalError.textContent = 'Enter a lead name.';
      el.addModalError.hidden = false;
      return;
    }
    if (!email && !phone) {
      el.addModalError.textContent = 'Provide an email or phone number.';
      el.addModalError.hidden = false;
      return;
    }
    if (challenge.length < 2) {
      el.addModalError.textContent = 'Add a short challenge or note.';
      el.addModalError.hidden = false;
      return;
    }

    el.addModalSubmit.disabled = true;
    el.addModalSubmit.textContent = 'Creating...';
    const result = await api('createLead', {
      lead: { name, company, email, phone, pillar, priority, challenge, source: 'admin-dashboard' }
    });
    el.addModalSubmit.disabled = false;
    el.addModalSubmit.textContent = 'Create lead';

    if (!result.ok) {
      el.addModalError.textContent = result.data.error || 'Could not create lead.';
      el.addModalError.hidden = false;
      return;
    }

    if (result.data.lead) state.leads.unshift(result.data.lead);
    if (result.data.activity) state.activities.unshift(result.data.activity);
    closeAddModal();
    render();
    showStatus('success', `Added ${result.data.lead ? result.data.lead.ref_code : 'lead'}.`);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!el.addModal.hidden) closeAddModal();
      else if (!el.drawer.hidden) closeDrawer();
    }
  });

  boot();
})();
