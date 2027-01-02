(() => {
  'use strict';

  const STORAGE_KEY = 'taskflow_data_v1';
  const $ = (id) => document.getElementById(id);
  const state = {
    projects: [],
    activeProjectId: null,
    nextTicketId: 1,
    editingTicketId: null,
    editingProjectId: null,
    search: '',
    filter: 'All',
    confirmAction: null
  };

  const els = {
    projectList: $('projectList'), workspaceTitle: $('workspaceTitle'),
    workspaceSubtitle: $('workspaceSubtitle'), breadcrumbProject: $('breadcrumbProject'),
    projectActions: $('projectActions'), addProjectBtn: $('addProjectBtn'),
    emptyAddProjectBtn: $('emptyAddProjectBtn'), addTicketBtn: $('addTicketBtn'),
    renameProjectBtn: $('renameProjectBtn'), deleteProjectBtn: $('deleteProjectBtn'),
    ticketList: $('ticketList'), ticketCount: $('ticketCount'),
    searchInput: $('searchInput'), priorityFilter: $('priorityFilter'),
    totalStat: $('totalStat'), completedStat: $('completedStat'), pendingStat: $('pendingStat'),
    projectModal: $('projectModal'), projectForm: $('projectForm'), projectName: $('projectName'),
    projectError: $('projectError'), projectModalTitle: $('projectModalTitle'),
    projectModalDescription: $('projectModalDescription'), projectSubmit: $('projectSubmit'),
    ticketModal: $('ticketModal'), ticketForm: $('ticketForm'), ticketTitle: $('ticketTitle'),
    ticketDescription: $('ticketDescription'), ticketPriority: $('ticketPriority'),
    titleError: $('titleError'), descriptionError: $('descriptionError'), priorityError: $('priorityError'),
    ticketModalTitle: $('ticketModalTitle'), ticketSubmit: $('ticketSubmit'),
    confirmModal: $('confirmModal'), confirmTitle: $('confirmTitle'),
    confirmMessage: $('confirmMessage'), confirmAccept: $('confirmAccept'),
    confirmCancel: $('confirmCancel'), toast: $('toast')
  };

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.projects)) return;
      state.projects = data.projects.map(p => ({
        id: String(p.id || makeId('project')),
        name: String(p.name || 'Untitled project'),
        tickets: Array.isArray(p.tickets) ? p.tickets.map(t => ({
          id: Number(t.id),
          title: String(t.title || ''),
          description: String(t.description || ''),
          priority: ['High','Medium','Low'].includes(t.priority) ? t.priority : 'Medium',
          status: t.status === 'Completed' ? 'Completed' : 'Pending'
        })) : []
      }));
      state.nextTicketId = Math.max(Number(data.nextTicketId) || 1,
        ...state.projects.flatMap(p => p.tickets.map(t => (Number(t.id) || 0) + 1)), 1);
      state.activeProjectId = state.projects.some(p => p.id === data.activeProjectId) ? data.activeProjectId : null;
    } catch (error) {
      console.warn('Saved TaskFlow data could not be read.', error);
      state.projects = [];
    }
  }

  function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      projects: state.projects, activeProjectId: state.activeProjectId, nextTicketId: state.nextTicketId
    }));
  }

  function makeId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function activeProject() {
    return state.projects.find(p => p.id === state.activeProjectId) || null;
  }
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => els.toast.classList.remove('show'), 2600);
  }
  function openModal(modal) { modal.classList.remove('hidden'); }
  function closeModal(modal) {
    modal.classList.add('hidden');
    if (modal === els.projectModal) resetProjectForm();
    if (modal === els.ticketModal) resetTicketForm();
  }
  function resetProjectForm() {
    els.projectForm.reset(); els.projectError.textContent = ''; state.editingProjectId = null;
    els.projectModalTitle.textContent = 'Create a project';
    els.projectModalDescription.textContent = 'Give your project a clear, memorable name.';
    els.projectSubmit.textContent = 'Create project';
  }
  function resetTicketForm() {
    els.ticketForm.reset(); els.titleError.textContent = ''; els.descriptionError.textContent = ''; els.priorityError.textContent = '';
    state.editingTicketId = null; els.ticketModalTitle.textContent = 'Create ticket'; els.ticketSubmit.textContent = 'Create ticket';
  }
  function validateProjectName(raw, excludedId = null) {
    const name = raw.trim();
    if (!name) return { error: 'Project name cannot be empty.' };
    if (name.length < 3 || name.length > 30) return { error: 'Project name must be 3–30 characters long.' };
    if (state.projects.some(p => p.id !== excludedId && p.name.toLowerCase() === name.toLowerCase())) {
      return { error: 'A project with this name already exists.' };
    }
    return { name };
  }
  function render() {
    renderProjects();
    renderWorkspace();
  }
  function renderProjects() {
    els.projectList.replaceChildren();
    state.projects.forEach(project => {
      const button = document.createElement('button');
      button.className = 'project-item' + (project.id === state.activeProjectId ? ' active' : '');
      button.type = 'button'; button.dataset.projectId = project.id;
      const dot = document.createElement('span'); dot.className = 'project-dot';
      const name = document.createElement('span'); name.className = 'project-name'; name.textContent = project.name;
      button.append(dot, name); els.projectList.append(button);
    });
  }
  function renderWorkspace() {
    const project = activeProject();
    const hasProject = Boolean(project);
    els.projectActions.classList.toggle('hidden', !hasProject);
    els.addTicketBtn.disabled = !hasProject;
    els.searchInput.disabled = !hasProject;
    els.priorityFilter.disabled = !hasProject;
    if (!hasProject) {
      els.workspaceTitle.textContent = 'Welcome to TaskFlow';
      els.workspaceSubtitle.textContent = state.projects.length ? 'Choose a project from the sidebar to view its tickets.' : 'Create a project to start organising your work.';
      els.breadcrumbProject.textContent = 'Overview';
      els.totalStat.textContent = '0'; els.completedStat.textContent = '0'; els.pendingStat.textContent = '0';
      els.ticketCount.textContent = 'Select a project to view tickets';
      els.ticketList.innerHTML = '<div class="welcome-empty"><div class="empty-illustration">▤</div><h3>' +
        (state.projects.length ? 'Choose a project' : 'Your workspace starts here') +
        '</h3><p>' + (state.projects.length ? 'Select a project in the sidebar to get started.' : 'Create a project from the sidebar to add and manage tickets.') +
        '</p>' + (state.projects.length ? '' : '<button class="button button-primary" id="emptyAddProjectBtn">Create a project</button>') + '</div>';
      const emptyBtn = $('emptyAddProjectBtn'); if (emptyBtn) emptyBtn.addEventListener('click', openCreateProject);
      return;
    }
    els.workspaceTitle.textContent = project.name;
    els.workspaceSubtitle.textContent = 'Here’s an overview of the work in this project.';
    els.breadcrumbProject.textContent = project.name;
    const all = project.tickets;
    const completed = all.filter(t => t.status === 'Completed').length;
    els.totalStat.textContent = all.length;
    els.completedStat.textContent = completed;
    els.pendingStat.textContent = all.length - completed;
    const query = state.search.trim().toLowerCase();
    const visible = all.filter(t => {
      const matchesSearch = !query || t.title.toLowerCase().includes(query) || t.description.toLowerCase().includes(query);
      const matchesPriority = state.filter === 'All' || t.priority === state.filter;
      return matchesSearch && matchesPriority;
    });
    els.ticketCount.textContent = `Showing ${visible.length} of ${all.length} tickets · ${completed} of ${all.length} completed`;
    renderTickets(visible, all.length);
  }
  function renderTickets(tickets, total) {
    els.ticketList.replaceChildren();
    if (!tickets.length) {
      const empty = document.createElement('div'); empty.className = 'empty-state';
      const title = state.search.trim() ? 'No matching tickets found' :
        (state.filter !== 'All' ? `No ${state.filter.toLowerCase()} priority tickets` : 'No tickets yet');
      const message = state.search.trim() ? 'Try another search term or clear the search.' :
        (state.filter !== 'All' ? 'Try another priority filter to see more tickets.' : 'Add a ticket to keep track of work in this project.');
      empty.innerHTML = '<div class="empty-illustration">✓</div><h3></h3><p></p>';
      empty.querySelector('h3').textContent = title; empty.querySelector('p').textContent = message;
      if (!total && !state.search.trim() && state.filter === 'All') {
        const button = document.createElement('button'); button.className = 'button button-primary'; button.textContent = 'Add your first ticket';
        button.addEventListener('click', openCreateTicket); empty.append(button);
      }
      els.ticketList.append(empty); return;
    }
    tickets.forEach(ticket => {
      const card = document.createElement('article');
      card.className = 'ticket-card' + (ticket.status === 'Completed' ? ' completed' : '');
      card.dataset.ticketId = ticket.id;
      const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.className = 'ticket-check';
      checkbox.checked = ticket.status === 'Completed'; checkbox.setAttribute('aria-label', `Mark ${ticket.title} as ${checkbox.checked ? 'pending' : 'completed'}`);
      checkbox.addEventListener('change', () => toggleTicketStatus(ticket.id));
      const content = document.createElement('div'); content.className = 'ticket-content';
      const titleRow = document.createElement('div'); titleRow.className = 'ticket-title-row';
      const title = document.createElement('h3'); title.className = 'ticket-title'; title.textContent = ticket.title;
      titleRow.append(title);
      const description = document.createElement('p'); description.className = 'ticket-description'; description.textContent = ticket.description;
      const meta = document.createElement('div'); meta.className = 'ticket-meta';
      const priority = document.createElement('span'); priority.className = `priority ${ticket.priority}`; priority.textContent = ticket.priority;
      const status = document.createElement('span'); status.className = 'status-label'; status.textContent = ticket.status;
      meta.append(priority, status); content.append(titleRow, description, meta);
      const actions = document.createElement('div'); actions.className = 'ticket-actions';
      const edit = document.createElement('button'); edit.className = 'small-action'; edit.textContent = 'Edit'; edit.type = 'button';
      edit.addEventListener('click', () => openEditTicket(ticket.id));
      const del = document.createElement('button'); del.className = 'small-action delete'; del.textContent = 'Delete'; del.type = 'button';
      del.addEventListener('click', () => requestDeleteTicket(ticket.id));
      actions.append(edit, del); card.append(checkbox, content, actions); els.ticketList.append(card);
    });
  }

  function openCreateProject() {
    resetProjectForm(); openModal(els.projectModal); els.projectName.focus();
  }
  function openRenameProject() {
    const project = activeProject(); if (!project) return;
    resetProjectForm(); state.editingProjectId = project.id;
    els.projectModalTitle.textContent = 'Rename project';
    els.projectModalDescription.textContent = 'Choose a new name for this project.';
    els.projectSubmit.textContent = 'Save changes'; els.projectName.value = project.name;
    openModal(els.projectModal); els.projectName.focus();
  }
  function openCreateTicket() {
    if (!activeProject()) return;
    resetTicketForm(); openModal(els.ticketModal); els.ticketTitle.focus();
  }
  function openEditTicket(ticketId) {
    const project = activeProject(); if (!project) return;
    const ticket = project.tickets.find(t => t.id === ticketId); if (!ticket) return;
    resetTicketForm(); state.editingTicketId = ticket.id;
    els.ticketModalTitle.textContent = 'Edit ticket'; els.ticketSubmit.textContent = 'Save changes';
    els.ticketTitle.value = ticket.title; els.ticketDescription.value = ticket.description; els.ticketPriority.value = ticket.priority;
    openModal(els.ticketModal); els.ticketTitle.focus();
  }

  els.projectForm.addEventListener('submit', event => {
    event.preventDefault();
    const validation = validateProjectName(els.projectName.value, state.editingProjectId);
    if (validation.error) { els.projectError.textContent = validation.error; return; }
    if (state.editingProjectId) {
      const project = state.projects.find(p => p.id === state.editingProjectId);
      if (project) project.name = validation.name;
      showToast('Project renamed successfully.');
    } else {
      const project = { id: makeId('project'), name: validation.name, tickets: [] };
      state.projects.push(project); state.activeProjectId = project.id; state.search = ''; state.filter = 'All';
      els.searchInput.value = ''; els.priorityFilter.value = 'All';
      showToast('Project created successfully.');
    }
    saveData(); closeModal(els.projectModal); render();
  });

  els.ticketForm.addEventListener('submit', event => {
    event.preventDefault();
    const title = els.ticketTitle.value.trim();
    const description = els.ticketDescription.value.trim();
    let valid = true;
    els.titleError.textContent = ''; els.descriptionError.textContent = ''; els.priorityError.textContent = '';
    if (!title) { els.titleError.textContent = 'Title cannot be empty.'; valid = false; }
    else if (title.length < 3 || title.length > 60) { els.titleError.textContent = 'Title must be 3–60 characters long.'; valid = false; }
    if (!description) { els.descriptionError.textContent = 'Description cannot be empty.'; valid = false; }
    else if (description.length < 5 || description.length > 300) { els.descriptionError.textContent = 'Description must be 5–300 characters long.'; valid = false; }
    if (!['High','Medium','Low'].includes(els.ticketPriority.value)) { els.priorityError.textContent = 'Choose High, Medium or Low priority.'; valid = false; }
    if (!activeProject()) { els.priorityError.textContent = 'Select a project before creating a ticket.'; valid = false; }
    if (!valid) return;
    const project = activeProject();
    if (state.editingTicketId !== null) {
      const ticket = project.tickets.find(t => t.id === state.editingTicketId);
      if (ticket) { ticket.title = title; ticket.description = description; ticket.priority = els.ticketPriority.value; }
      showToast('Ticket updated successfully.');
    } else {
      project.tickets.push({ id: state.nextTicketId++, title, description, priority: els.ticketPriority.value, status: 'Pending' });
      showToast('Ticket created successfully.');
    }
    saveData(); closeModal(els.ticketModal); render();
  });

  function toggleTicketStatus(ticketId) {
    const project = activeProject(); if (!project) return;
    const ticket = project.tickets.find(t => t.id === ticketId); if (!ticket) return;
    ticket.status = ticket.status === 'Completed' ? 'Pending' : 'Completed';
    saveData(); renderWorkspace();
  }
  function requestDeleteTicket(ticketId) {
    const project = activeProject(); if (!project) return;
    const ticket = project.tickets.find(t => t.id === ticketId); if (!ticket) return;
    askConfirmation('Delete ticket?', `Delete “${ticket.title}”? This action cannot be undone.`, 'Delete ticket', () => {
      const current = activeProject(); if (!current) return;
      current.tickets = current.tickets.filter(t => t.id !== ticketId);
      saveData(); render(); showToast('Ticket deleted.');
    });
  }
  function askConfirmation(title, message, buttonText, action) {
    els.confirmTitle.textContent = title; els.confirmMessage.textContent = message;
    els.confirmAccept.textContent = buttonText; state.confirmAction = action; openModal(els.confirmModal);
  }
  els.confirmAccept.addEventListener('click', () => {
    const action = state.confirmAction; state.confirmAction = null; closeModal(els.confirmModal);
    if (action) action();
  });
  els.confirmCancel.addEventListener('click', () => { state.confirmAction = null; closeModal(els.confirmModal); });

  els.renameProjectBtn.addEventListener('click', openRenameProject);
  els.deleteProjectBtn.addEventListener('click', () => {
    const project = activeProject(); if (!project) return;
    askConfirmation('Delete project?', `Delete “${project.name}” and all ${project.tickets.length} ticket(s) inside it? This cannot be undone.`, 'Delete project', () => {
      state.projects = state.projects.filter(p => p.id !== project.id);
      state.activeProjectId = null; state.search = ''; state.filter = 'All';
      els.searchInput.value = ''; els.priorityFilter.value = 'All';
      saveData(); render(); showToast('Project deleted.');
    });
  });

  els.addProjectBtn.addEventListener('click', openCreateProject);
  els.emptyAddProjectBtn.addEventListener('click', openCreateProject);
  els.addTicketBtn.addEventListener('click', openCreateTicket);
  els.searchInput.addEventListener('input', () => { state.search = els.searchInput.value; renderWorkspace(); });
  els.priorityFilter.addEventListener('change', () => { state.filter = els.priorityFilter.value; renderWorkspace(); });
  els.projectList.addEventListener('click', event => {
    const button = event.target.closest('[data-project-id]'); if (!button) return;
    state.activeProjectId = button.dataset.projectId; state.search = ''; state.filter = 'All';
    els.searchInput.value = ''; els.priorityFilter.value = 'All';
    saveData(); render();
  });
  document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => closeModal($(button.dataset.close))));
  [els.projectModal, els.ticketModal, els.confirmModal].forEach(modal => {
    modal.addEventListener('click', event => { if (event.target === modal) closeModal(modal); });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      [els.projectModal, els.ticketModal, els.confirmModal].forEach(modal => {
        if (!modal.classList.contains('hidden')) closeModal(modal);
      });
      state.confirmAction = null;
    }
  });

  loadData();
  render();
})();