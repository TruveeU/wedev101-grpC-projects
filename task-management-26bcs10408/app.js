const STORAGE_KEY = "taskManagerAppData";
const VALID_PRIORITIES = ["High", "Medium", "Low"];

// Application state
let projects = [];
let selectedProjectId = null;
let nextProjectId = 1;
let nextTicketId = 1;
let editingTicketId = null;

// DOM elements
const projectForm = document.getElementById("project-form");
const projectNameInput = document.getElementById("project-name-input");
const projectError = document.getElementById("project-error");
const projectList = document.getElementById("project-list");

const activeProjectTitle = document.getElementById("active-project-title");
const ticketCountEl = document.getElementById("ticket-count");
const completionSummaryEl = document.getElementById("completion-summary");

const renameProjectBtn = document.getElementById("rename-project-btn");
const deleteProjectBtn = document.getElementById("delete-project-btn");
const newTicketBtn = document.getElementById("new-ticket-btn");

const searchInput = document.getElementById("search-input");
const priorityFilter = document.getElementById("priority-filter");
const ticketList = document.getElementById("ticket-list");

const ticketModal = document.getElementById("ticket-modal");
const modalHeading = document.getElementById("modal-heading");
const ticketForm = document.getElementById("ticket-form");
const ticketTitleInput = document.getElementById("ticket-title-input");
const ticketDescInput = document.getElementById("ticket-desc-input");
const ticketPriorityInput = document.getElementById("ticket-priority-input");
const ticketTitleError = document.getElementById("ticket-title-error");
const ticketDescError = document.getElementById("ticket-desc-error");
const ticketPriorityError = document.getElementById("ticket-priority-error");
const ticketProjectError = document.getElementById("ticket-project-error");
const modalSubmitBtn = document.getElementById("modal-submit-btn");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");

// ---------- Local Storage (Task 10) ----------

function saveToStorage() {
  const data = {
    projects,
    nextProjectId,
    nextTicketId,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function loadFromStorage() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.projects)) {
      // Ensure every restored ticket has a valid status (Task 7)
      projects = parsed.projects.map((project) => ({
        ...project,
        tickets: Array.isArray(project.tickets)
          ? project.tickets.map((ticket) => ({
              ...ticket,
              status: ticket.status === "Completed" ? "Completed" : "Pending",
            }))
          : [],
      }));
    }
    if (typeof parsed.nextProjectId === "number") {
      nextProjectId = parsed.nextProjectId;
    }
    if (typeof parsed.nextTicketId === "number") {
      nextTicketId = parsed.nextTicketId;
    }
  } catch (err) {
    console.error("Failed to load saved data:", err);
  }
}

// ---------- Helpers ----------

function getActiveProject() {
  return projects.find((project) => project.id === selectedProjectId) || null;
}

// Task 1 & Task 8: Project name validation
function validateProjectName(rawName, excludeProjectId = null) {
  const trimmed = rawName.trim();

  if (!trimmed) {
    return { valid: false, error: "Project name cannot be empty." };
  }
  if (trimmed.length < 3 || trimmed.length > 30) {
    return { valid: false, error: "Project name must be 3–30 characters." };
  }

  const duplicate = projects.some(
    (project) =>
      project.id !== excludeProjectId &&
      project.name.toLowerCase() === trimmed.toLowerCase()
  );

  if (duplicate) {
    return { valid: false, error: "A project with this name already exists." };
  }

  return { valid: true, value: trimmed };
}

// Task 2 & Task 3: Ticket form validation
function validateTicketForm(rawTitle, rawDesc, priority) {
  const title = rawTitle.trim();
  const description = rawDesc.trim();
  let isValid = true;

  clearTicketErrors();

  if (!getActiveProject()) {
    ticketProjectError.textContent = "Please select a project first.";
    isValid = false;
  }

  if (!title) {
    ticketTitleError.textContent = "Title cannot be empty.";
    isValid = false;
  } else if (title.length < 3 || title.length > 60) {
    ticketTitleError.textContent = "Title must be 3–60 characters.";
    isValid = false;
  }

  if (!description) {
    ticketDescError.textContent = "Description cannot be empty.";
    isValid = false;
  } else if (description.length < 5 || description.length > 300) {
    ticketDescError.textContent = "Description must be 5–300 characters.";
    isValid = false;
  }

  if (!VALID_PRIORITIES.includes(priority)) {
    ticketPriorityError.textContent = "Priority must be High, Medium, or Low.";
    isValid = false;
  }

  return { valid: isValid, title, description, priority };
}

function clearTicketErrors() {
  ticketTitleError.textContent = "";
  ticketDescError.textContent = "";
  ticketPriorityError.textContent = "";
  ticketProjectError.textContent = "";
}

// ---------- Rendering ----------

function renderProjects() {
  projectList.innerHTML = "";

  projects.forEach((project) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "project-item";
    if (project.id === selectedProjectId) {
      button.classList.add("active");
    }

    const nameSpan = document.createElement("span");
    nameSpan.textContent = project.name;

    const countBadge = document.createElement("span");
    countBadge.className = "project-badge";
    countBadge.textContent = project.tickets.length;

    button.append(nameSpan, countBadge);
    button.addEventListener("click", () => selectProject(project.id));

    li.appendChild(button);
    projectList.appendChild(li);
  });
}

function renderWorkspaceControls() {
  const activeProject = getActiveProject();
  const hasProject = activeProject !== null;

  renameProjectBtn.disabled = !hasProject;
  deleteProjectBtn.disabled = !hasProject;
  newTicketBtn.disabled = !hasProject;
  searchInput.disabled = !hasProject;
  priorityFilter.disabled = !hasProject;

  if (!hasProject) {
    activeProjectTitle.textContent = "Select a project";
    ticketCountEl.textContent = "";
    completionSummaryEl.textContent = "";
  } else {
    activeProjectTitle.textContent = activeProject.name;
  }
}

function renderTickets() {
  const activeProject = getActiveProject();
  ticketList.innerHTML = "";

  if (!activeProject) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "empty-state";
    emptyMsg.textContent = "Select or create a project to get started.";
    ticketList.appendChild(emptyMsg);
    return;
  }

  const allTickets = activeProject.tickets;
  const query = searchInput.value.trim().toLowerCase();
  const selectedPriority = priorityFilter.value;

  // Task 5 & Task 6: Filter by search query and priority together
  const visibleTickets = allTickets.filter((ticket) => {
    const matchesPriority =
      selectedPriority === "All" || ticket.priority === selectedPriority;
    const matchesSearch =
      !query ||
      ticket.title.toLowerCase().includes(query) ||
      ticket.description.toLowerCase().includes(query);

    return matchesPriority && matchesSearch;
  });

  // Task 6 & Task 7: Update counts (completion uses all tickets in the project)
  const completedCount = allTickets.filter(
    (ticket) => ticket.status === "Completed"
  ).length;

  ticketCountEl.textContent = `Showing ${visibleTickets.length} of ${allTickets.length} tickets`;
  completionSummaryEl.textContent = `${completedCount} of ${allTickets.length} tickets completed`;

  // Empty states
  if (allTickets.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "empty-state";
    emptyMsg.textContent = 'No tickets in this project yet. Click "+ New Ticket" to add one.';
    ticketList.appendChild(emptyMsg);
    return;
  }

  if (visibleTickets.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "empty-state";
    emptyMsg.textContent = query
      ? "No matching tickets found"
      : "No tickets match the selected priority filter.";
    ticketList.appendChild(emptyMsg);
    return;
  }

  visibleTickets.forEach((ticket) => {
    const card = createTicketCard(ticket);
    ticketList.appendChild(card);
  });
}

function createTicketCard(ticket) {
  const isCompleted = ticket.status === "Completed";
  const priorityClass = ticket.priority.toLowerCase();

  const card = document.createElement("article");
  card.className = `ticket-card priority-${priorityClass}`;
  if (isCompleted) {
    card.classList.add("completed");
  }

  // Top row: ID + Priority & Status badges
  const topRow = document.createElement("div");
  topRow.className = "ticket-card-top";

  const idSpan = document.createElement("span");
  idSpan.className = "ticket-id";
  idSpan.textContent = `#${ticket.id}`;

  const badges = document.createElement("div");
  badges.className = "ticket-badges";

  const priorityBadge = document.createElement("span");
  priorityBadge.className = `priority-badge ${priorityClass}`;
  priorityBadge.textContent = ticket.priority;

  const statusBadge = document.createElement("span");
  statusBadge.className = `status-badge ${isCompleted ? "completed" : "pending"}`;
  statusBadge.textContent = ticket.status;

  badges.append(priorityBadge, statusBadge);
  topRow.append(idSpan, badges);

  // Title & Description
  const titleEl = document.createElement("h3");
  titleEl.className = "ticket-title";
  titleEl.textContent = ticket.title;

  const descEl = document.createElement("p");
  descEl.className = "ticket-desc";
  descEl.textContent = ticket.description;

  // Actions row: Completion checkbox + Edit & Delete buttons
  const actionsRow = document.createElement("div");
  actionsRow.className = "ticket-actions";

  const toggleLabel = document.createElement("label");
  toggleLabel.className = "status-toggle";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = isCompleted;
  checkbox.addEventListener("change", () => toggleTicketStatus(ticket.id));

  const toggleText = document.createElement("span");
  toggleText.textContent = isCompleted ? "Completed" : "Mark completed";

  toggleLabel.append(checkbox, toggleText);

  const btnGroup = document.createElement("div");
  btnGroup.className = "ticket-card-buttons";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-secondary btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => openEditModal(ticket));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger btn-sm";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => deleteTicket(ticket.id));

  btnGroup.append(editBtn, deleteBtn);
  actionsRow.append(toggleLabel, btnGroup);

  card.append(topRow, titleEl, descEl, actionsRow);
  return card;
}

function renderAll() {
  renderProjects();
  renderWorkspaceControls();
  renderTickets();
}

// ---------- Project Actions ----------

projectForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = validateProjectName(projectNameInput.value);

  if (!result.valid) {
    projectError.textContent = result.error;
    return;
  }

  const newProject = {
    id: nextProjectId++,
    name: result.value,
    tickets: [],
  };

  projects.push(newProject);
  projectNameInput.value = "";
  projectError.textContent = "";

  selectProject(newProject.id);
  saveToStorage();
});

function selectProject(projectId) {
  selectedProjectId = projectId;
  // Task 5 & Task 6: Reset search and filter when switching projects
  searchInput.value = "";
  priorityFilter.value = "All";
  renderAll();
}

// Task 8: Rename Project
renameProjectBtn.addEventListener("click", () => {
  const activeProject = getActiveProject();
  if (!activeProject) return;

  const newNameInput = prompt("Enter a new project name:", activeProject.name);
  if (newNameInput === null) return; // User cancelled

  const result = validateProjectName(newNameInput, activeProject.id);
  if (!result.valid) {
    alert(result.error);
    return;
  }

  activeProject.name = result.value;
  saveToStorage();
  renderAll();
});

// Task 9: Delete Project
deleteProjectBtn.addEventListener("click", () => {
  const activeProject = getActiveProject();
  if (!activeProject) return;

  const confirmed = confirm(
    `Are you sure you want to delete "${activeProject.name}"? All tickets inside this project will also be deleted.`
  );
  if (!confirmed) return;

  projects = projects.filter((project) => project.id !== activeProject.id);
  selectedProjectId = null;
  searchInput.value = "";
  priorityFilter.value = "All";

  saveToStorage();
  renderAll();
});

// ---------- Modal & Ticket Actions ----------

function openCreateModal() {
  if (!getActiveProject()) return;
  editingTicketId = null;
  modalHeading.textContent = "Create ticket";
  modalSubmitBtn.textContent = "Create ticket";
  ticketForm.reset();
  ticketPriorityInput.value = "Medium";
  clearTicketErrors();
  ticketModal.classList.remove("hidden");
  ticketTitleInput.focus();
}

// Task 3: Open modal in edit mode
function openEditModal(ticket) {
  editingTicketId = ticket.id;
  modalHeading.textContent = "Edit ticket";
  modalSubmitBtn.textContent = "Save changes";
  ticketTitleInput.value = ticket.title;
  ticketDescInput.value = ticket.description;
  ticketPriorityInput.value = ticket.priority;
  clearTicketErrors();
  ticketModal.classList.remove("hidden");
  ticketTitleInput.focus();
}

function closeAndResetModal() {
  ticketModal.classList.add("hidden");
  editingTicketId = null;
  modalHeading.textContent = "Create ticket";
  modalSubmitBtn.textContent = "Create ticket";
  ticketForm.reset();
  clearTicketErrors();
}

newTicketBtn.addEventListener("click", openCreateModal);
closeModalBtn.addEventListener("click", closeAndResetModal);
cancelModalBtn.addEventListener("click", closeAndResetModal);

ticketModal.addEventListener("click", (event) => {
  if (event.target === ticketModal) {
    closeAndResetModal();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !ticketModal.classList.contains("hidden")) {
    closeAndResetModal();
  }
});

// Handle Create & Edit Submit
ticketForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const validation = validateTicketForm(
    ticketTitleInput.value,
    ticketDescInput.value,
    ticketPriorityInput.value
  );

  if (!validation.valid) return;

  const activeProject = getActiveProject();

  if (editingTicketId === null) {
    // Task 2 & Task 7: Create new ticket (Pending by default)
    const newTicket = {
      id: nextTicketId++,
      title: validation.title,
      description: validation.description,
      priority: validation.priority,
      status: "Pending",
    };
    activeProject.tickets.push(newTicket);
  } else {
    // Task 3: Update existing ticket without changing its ID or status
    const ticket = activeProject.tickets.find((t) => t.id === editingTicketId);
    if (ticket) {
      ticket.title = validation.title;
      ticket.description = validation.description;
      ticket.priority = validation.priority;
    }
  }

  saveToStorage();
  closeAndResetModal();
  renderAll();
});

// Task 4: Delete Ticket
function deleteTicket(ticketId) {
  const activeProject = getActiveProject();
  if (!activeProject) return;

  const ticket = activeProject.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  const confirmed = confirm(`Delete ticket "${ticket.title}"?`);
  if (!confirmed) return;

  activeProject.tickets = activeProject.tickets.filter((t) => t.id !== ticketId);
  saveToStorage();
  renderAll();
}

// Task 7: Toggle Completed / Pending
function toggleTicketStatus(ticketId) {
  const activeProject = getActiveProject();
  if (!activeProject) return;

  const ticket = activeProject.tickets.find((t) => t.id === ticketId);
  if (!ticket) return;

  ticket.status = ticket.status === "Completed" ? "Pending" : "Completed";
  saveToStorage();
  renderTickets();
}

// ---------- Search & Filter Events ----------

searchInput.addEventListener("input", renderTickets);
priorityFilter.addEventListener("change", renderTickets);

// ---------- App Initialization ----------

loadFromStorage();
renderAll();
