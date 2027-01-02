const STORAGE_KEY = "taskManagerAppData_v1";

// Application state
let projects = [];
let activeProjectId = null;
let nextProjectId = 1;
let nextTicketId = 1;
let editingTicketId = null;

// DOM elements
const projectForm = document.getElementById("project-form");
const projectNameInput = document.getElementById("project-name-input");
const projectError = document.getElementById("project-error");
const projectListEl = document.getElementById("project-list");
const noProjectsMsg = document.getElementById("no-projects-msg");

const activeProjectTitle = document.getElementById("active-project-title");
const completionSummary = document.getElementById("completion-summary");
const renameProjectBtn = document.getElementById("rename-project-btn");
const deleteProjectBtn = document.getElementById("delete-project-btn");
const openTicketModalBtn = document.getElementById("open-ticket-modal-btn");

const renameProjectForm = document.getElementById("rename-project-form");
const renameProjectInput = document.getElementById("rename-project-input");
const cancelRenameBtn = document.getElementById("cancel-rename-btn");
const renameError = document.getElementById("rename-error");

const searchInput = document.getElementById("search-input");
const priorityFilter = document.getElementById("priority-filter");
const ticketCountEl = document.getElementById("ticket-count");
const ticketListEl = document.getElementById("ticket-list");

const ticketModal = document.getElementById("ticket-modal");
const modalTitle = document.getElementById("modal-title");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const ticketForm = document.getElementById("ticket-form");
const ticketTitleInput = document.getElementById("ticket-title-input");
const ticketDescInput = document.getElementById("ticket-desc-input");
const ticketPriorityInput = document.getElementById("ticket-priority-input");
const saveTicketBtn = document.getElementById("save-ticket-btn");

const titleError = document.getElementById("title-error");
const descError = document.getElementById("desc-error");
const priorityError = document.getElementById("priority-error");
const ticketGeneralError = document.getElementById("ticket-general-error");

// Local Storage helpers
function saveToLocalStorage() {
  const payload = {
    projects,
    activeProjectId,
    nextProjectId,
    nextTicketId
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function loadFromLocalStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.projects)) {
      projects = parsed.projects.map((proj) => ({
        ...proj,
        tickets: Array.isArray(proj.tickets)
          ? proj.tickets.map((t) => ({
              ...t,
              status: t.status === "Completed" ? "Completed" : "Pending"
            }))
          : []
      }));
    }
    nextProjectId = Number(parsed.nextProjectId) || 1;
    nextTicketId = Number(parsed.nextTicketId) || 1;

    const stillExists = projects.some((p) => p.id === parsed.activeProjectId);
    activeProjectId = stillExists ? parsed.activeProjectId : null;
  } catch (err) {
    projects = [];
    activeProjectId = null;
  }
}

function getActiveProject() {
  return projects.find((p) => p.id === activeProjectId) || null;
}

// Task 1 & 8: Shared project name validation
function validateProjectName(rawName, excludeProjectId = null) {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return { valid: false, message: "Project name cannot be empty." };
  }
  if (trimmed.length < 3 || trimmed.length > 30) {
    return { valid: false, message: "Project name must be between 3 and 30 characters." };
  }

  const duplicate = projects.some(
    (p) => p.id !== excludeProjectId && p.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    return { valid: false, message: "A project with this name already exists." };
  }

  return { valid: true, name: trimmed };
}

// Render sidebar projects
function renderProjects() {
  projectListEl.innerHTML = "";
  noProjectsMsg.style.display = projects.length === 0 ? "block" : "none";

  projects.forEach((project) => {
    const li = document.createElement("li");
    li.className = "project-item";
    if (project.id === activeProjectId) {
      li.classList.add("active");
    }

    const nameSpan = document.createElement("span");
    nameSpan.textContent = project.name;

    const countBadge = document.createElement("span");
    countBadge.className = "project-badge";
    countBadge.textContent = String(project.tickets.length);

    li.appendChild(nameSpan);
    li.appendChild(countBadge);

    li.addEventListener("click", () => {
      if (activeProjectId !== project.id) {
        activeProjectId = project.id;
        searchInput.value = "";
        priorityFilter.value = "All";
        hideRenameForm();
        saveToLocalStorage();
        renderProjects();
        renderWorkspace();
      }
    });

    projectListEl.appendChild(li);
  });
}

// Render main workspace (header, filters, tickets)
function renderWorkspace() {
  const project = getActiveProject();

  if (!project) {
    activeProjectTitle.textContent = "Select a Project";
    completionSummary.textContent = "";
    ticketCountEl.textContent = "";
    renameProjectBtn.disabled = true;
    deleteProjectBtn.disabled = true;
    openTicketModalBtn.disabled = true;
    searchInput.disabled = true;
    priorityFilter.disabled = true;
    searchInput.value = "";
    priorityFilter.value = "All";
    hideRenameForm();

    ticketListEl.innerHTML = `
      <div class="empty-state">
        Create or select a project from the sidebar to view and manage tickets.
      </div>
    `;
    return;
  }

  activeProjectTitle.textContent = project.name;
  renameProjectBtn.disabled = false;
  deleteProjectBtn.disabled = false;
  openTicketModalBtn.disabled = false;
  searchInput.disabled = false;
  priorityFilter.disabled = false;

  const totalTickets = project.tickets.length;
  const completedTickets = project.tickets.filter((t) => t.status === "Completed").length;
  completionSummary.textContent = `${completedTickets} of ${totalTickets} tickets completed`;

  const query = searchInput.value.trim().toLowerCase();
  const selectedPriority = priorityFilter.value;

  const filteredTickets = project.tickets.filter((ticket) => {
    const matchesSearch =
      query === "" ||
      ticket.title.toLowerCase().includes(query) ||
      ticket.description.toLowerCase().includes(query);

    const matchesPriority =
      selectedPriority === "All" || ticket.priority === selectedPriority;

    return matchesSearch && matchesPriority;
  });

  ticketCountEl.textContent = `Showing ${filteredTickets.length} of ${totalTickets} tickets`;
  renderTickets(filteredTickets, totalTickets, query, selectedPriority);
}

function renderTickets(filteredTickets, totalTickets, query, selectedPriority) {
  ticketListEl.innerHTML = "";

  if (totalTickets === 0) {
    ticketListEl.innerHTML = `
      <div class="empty-state">
        No tickets in this project yet. Click "+ New Ticket" to add one.
      </div>
    `;
    return;
  }

  if (filteredTickets.length === 0) {
    const message =
      query !== ""
        ? "No matching tickets found."
        : `No tickets match the "${selectedPriority}" priority filter.`;
    ticketListEl.innerHTML = `<div class="empty-state">${message}</div>`;
    return;
  }

  filteredTickets.forEach((ticket) => {
    const status = ticket.status === "Completed" ? "Completed" : "Pending";
    const card = document.createElement("article");
    card.className = `ticket-card priority-${ticket.priority}`;
    if (status === "Completed") {
      card.classList.add("completed");
    }

    const top = document.createElement("div");
    top.className = "ticket-top";

    const titleEl = document.createElement("h3");
    titleEl.className = "ticket-title";
    titleEl.textContent = ticket.title;

    const badges = document.createElement("div");
    badges.className = "ticket-badges";

    const priorityBadge = document.createElement("span");
    priorityBadge.className = `badge badge-${ticket.priority}`;
    priorityBadge.textContent = ticket.priority;

    const statusBadge = document.createElement("span");
    statusBadge.className = `badge badge-status-${status}`;
    statusBadge.textContent = status;

    badges.appendChild(priorityBadge);
    badges.appendChild(statusBadge);
    top.appendChild(titleEl);
    top.appendChild(badges);

    const descEl = document.createElement("p");
    descEl.className = "ticket-desc";
    descEl.textContent = ticket.description;

    const footer = document.createElement("div");
    footer.className = "ticket-footer";

    const completeLabel = document.createElement("label");
    completeLabel.className = "complete-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = status === "Completed";
    checkbox.addEventListener("change", () => {
      toggleTicketStatus(ticket.id);
    });

    const labelText = document.createElement("span");
    labelText.textContent = status === "Completed" ? "Completed" : "Mark completed";
    completeLabel.appendChild(checkbox);
    completeLabel.appendChild(labelText);

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn btn-secondary btn-small";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      openEditTicketModal(ticket.id);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-danger btn-small";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
      deleteTicket(ticket.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    footer.appendChild(completeLabel);
    footer.appendChild(actions);

    card.appendChild(top);
    card.appendChild(descEl);
    card.appendChild(footer);

    ticketListEl.appendChild(card);
  });
}

// Ticket actions
function toggleTicketStatus(ticketId) {
  const project = getActiveProject();
  if (!project) return;

  const ticket = project.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  ticket.status = ticket.status === "Completed" ? "Pending" : "Completed";
  saveToLocalStorage();
  renderWorkspace();
}

function deleteTicket(ticketId) {
  const project = getActiveProject();
  if (!project) return;

  const ticket = project.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  const confirmed = window.confirm(`Delete ticket "${ticket.title}"?`);
  if (!confirmed) return;

  project.tickets = project.tickets.filter((t) => t.id !== ticketId);
  saveToLocalStorage();
  renderProjects();
  renderWorkspace();
}

// Modal helpers
function clearTicketErrors() {
  titleError.textContent = "";
  descError.textContent = "";
  priorityError.textContent = "";
  ticketGeneralError.textContent = "";
}

function resetTicketModalToCreateMode() {
  editingTicketId = null;
  modalTitle.textContent = "Create Ticket";
  saveTicketBtn.textContent = "Create Ticket";
  ticketForm.reset();
  ticketPriorityInput.value = "Medium";
  clearTicketErrors();
}

function openCreateTicketModal() {
  if (!getActiveProject()) return;
  resetTicketModalToCreateMode();
  ticketModal.classList.remove("hidden");
  ticketTitleInput.focus();
}

function openEditTicketModal(ticketId) {
  const project = getActiveProject();
  if (!project) return;

  const ticket = project.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  editingTicketId = ticket.id;
  modalTitle.textContent = "Edit ticket";
  saveTicketBtn.textContent = "Save changes";
  ticketTitleInput.value = ticket.title;
  ticketDescInput.value = ticket.description;
  ticketPriorityInput.value = ticket.priority;
  clearTicketErrors();

  ticketModal.classList.remove("hidden");
  ticketTitleInput.focus();
}

function closeTicketModal() {
  ticketModal.classList.add("hidden");
  resetTicketModalToCreateMode();
}

// Rename project helpers
function showRenameForm() {
  const project = getActiveProject();
  if (!project) return;

  renameProjectInput.value = project.name;
  renameError.textContent = "";
  renameProjectForm.classList.remove("hidden");
  renameProjectInput.focus();
}

function hideRenameForm() {
  renameProjectForm.classList.add("hidden");
  renameError.textContent = "";
}

// Event Listeners
projectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = validateProjectName(projectNameInput.value);

  if (!result.valid) {
    projectError.textContent = result.message;
    return;
  }

  const newProject = {
    id: nextProjectId++,
    name: result.name,
    tickets: []
  };

  projects.push(newProject);
  activeProjectId = newProject.id;
  projectNameInput.value = "";
  projectError.textContent = "";
  searchInput.value = "";
  priorityFilter.value = "All";

  saveToLocalStorage();
  renderProjects();
  renderWorkspace();
});

renameProjectBtn.addEventListener("click", showRenameForm);
cancelRenameBtn.addEventListener("click", hideRenameForm);

renameProjectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const project = getActiveProject();
  if (!project) return;

  const result = validateProjectName(renameProjectInput.value, project.id);
  if (!result.valid) {
    renameError.textContent = result.message;
    return;
  }

  project.name = result.name;
  hideRenameForm();
  saveToLocalStorage();
  renderProjects();
  renderWorkspace();
});

deleteProjectBtn.addEventListener("click", () => {
  const project = getActiveProject();
  if (!project) return;

  const confirmed = window.confirm(
    `Delete project "${project.name}"? All tickets inside this project will also be deleted.`
  );
  if (!confirmed) return;

  projects = projects.filter((p) => p.id !== project.id);
  activeProjectId = null;

  saveToLocalStorage();
  renderProjects();
  renderWorkspace();
});

openTicketModalBtn.addEventListener("click", openCreateTicketModal);
closeModalBtn.addEventListener("click", closeTicketModal);
cancelModalBtn.addEventListener("click", closeTicketModal);

ticketModal.addEventListener("click", (event) => {
  if (event.target === ticketModal) {
    closeTicketModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !ticketModal.classList.contains("hidden")) {
    closeTicketModal();
  }
});

ticketForm.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTicketErrors();

  const project = getActiveProject();
  if (!project) {
    ticketGeneralError.textContent = "Please select a project first.";
    return;
  }

  const title = ticketTitleInput.value.trim();
  const description = ticketDescInput.value.trim();
  const priority = ticketPriorityInput.value;
  let isValid = true;

  if (!title) {
    titleError.textContent = "Title cannot be empty.";
    isValid = false;
  } else if (title.length < 3 || title.length > 60) {
    titleError.textContent = "Title must be between 3 and 60 characters.";
    isValid = false;
  }

  if (!description) {
    descError.textContent = "Description cannot be empty.";
    isValid = false;
  } else if (description.length < 5 || description.length > 300) {
    descError.textContent = "Description must be between 5 and 300 characters.";
    isValid = false;
  }

  if (!["High", "Medium", "Low"].includes(priority)) {
    priorityError.textContent = "Priority must be High, Medium, or Low.";
    isValid = false;
  }

  if (!isValid) return;

  if (editingTicketId !== null) {
    const ticket = project.tickets.find((t) => t.id === editingTicketId);
    if (ticket) {
      ticket.title = title;
      ticket.description = description;
      ticket.priority = priority;
    }
  } else {
    project.tickets.push({
      id: nextTicketId++,
      title,
      description,
      priority,
      status: "Pending"
    });
  }

  saveToLocalStorage();
  closeTicketModal();
  renderProjects();
  renderWorkspace();
});

searchInput.addEventListener("input", renderWorkspace);
priorityFilter.addEventListener("change", renderWorkspace);

document.addEventListener("DOMContentLoaded", () => {
  loadFromLocalStorage();
  renderProjects();
  renderWorkspace();
});
