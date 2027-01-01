function get(id) {
    return document.getElementById(id);
}

let data = JSON.parse(localStorage.getItem("taskNest"));

if (data === null) {
    data = {
        projects: [],
        selected: -1,
        nextId: 1
    };
}

let editIndex = -1;

function saveData() {
    localStorage.setItem("taskNest", JSON.stringify(data));
    displayProjects();
    displayTickets();
}

function currentProject() {
    return data.projects[data.selected];
}

function checkName(name, skipIndex) {

    if (name === "") {
        return "Enter a project name.";
    }

    if (name.length < 3 || name.length > 30) {
        return "Project name must contain 3 to 30 characters.";
    }

    for (let i = 0; i < data.projects.length; i++) {

        if (i !== skipIndex) {

            if (data.projects[i].name.toLowerCase() === name.toLowerCase()) {
                return "Project already exists.";
            }
        }
    }

    return "";
}

get("projectForm").onsubmit = function (event) {

    event.preventDefault();

    let name = get("nameInput").value.trim();

    let error = checkName(name, -1);

    get("projectError").textContent = error;

    if (error !== "") {
        return;
    }

    let project = {
        name: name,
        tickets: []
    };

    data.projects.push(project);

    get("nameInput").value = "";

    selectProject(data.projects.length - 1);
};

function selectProject(index) {

    data.selected = index;

    get("search").value = "";
    get("filter").value = "All";
    get("projectError").textContent = "";

    saveData();
}

function displayProjects() {

    get("projects").innerHTML = "";

    for (let i = 0; i < data.projects.length; i++) {

        let button = document.createElement("button");

        button.textContent = data.projects[i].name;

        if (i === data.selected) {
            button.className = "active";
        }

        button.onclick = function () {
            if (i !== data.selected) {
                selectProject(i);
            }
        };

        get("projects").appendChild(button);
    }
}

get("rename").onclick = function () {

    let project = currentProject();

    let name = prompt("Enter new project name", project.name);

    while (name !== null) {

        name = name.trim();

        let error = checkName(name, data.selected);

        if (error === "") {

            project.name = name;

            get("projectError").textContent = "";

            saveData();

            return;
        }

        name = prompt(error, name);
    }
};

get("remove").onclick = function () {

    let answer = confirm("Delete this project and all its tickets?");

    if (answer === true) {

        data.projects.splice(data.selected, 1);

        selectProject(-1);
    }
};

function resetForm() {

    editIndex = -1;

    get("ticketForm").reset();

    get("ticketError").textContent = "";

    get("modalTitle").textContent = "Create ticket";

    get("save").textContent = "Create ticket";
}

get("add").onclick = function () {

    if (data.selected === -1) {
        return;
    }

    resetForm();

    get("modal").showModal();
};

get("cancel").onclick = function () {

    get("modal").close();
};

get("modal").onclose = resetForm;

get("ticketForm").onsubmit = function (event) {

    event.preventDefault();

    let title = get("titleInput").value.trim();

    let description = get("description").value.trim();

    let priority = get("priority").value;

    let error = get("ticketError");

    if (data.selected === -1) {

        error.textContent = "Select a project first.";

        return;
    }

    if (title.length < 3 || title.length > 60) {

        error.textContent = "Title must contain 3 to 60 characters.";

        return;
    }

    if (description.length < 5 || description.length > 300) {

        error.textContent = "Description must contain 5 to 300 characters.";

        return;
    }

    if (priority !== "High" && priority !== "Medium" && priority !== "Low") {

        error.textContent = "Select a valid priority.";

        return;
    }

    let project = currentProject();

    if (editIndex === -1) {

        let ticket = {
            id: data.nextId,
            title: title,
            description: description,
            priority: priority,
            completed: false
        };

        project.tickets.push(ticket);

        data.nextId++;

    } else {

        let ticket = project.tickets[editIndex];

        ticket.title = title;

        ticket.description = description;

        ticket.priority = priority;
    }

    saveData();

    get("modal").close();
};

function editTicket(index) {

    let project = currentProject();

    let ticket = project.tickets[index];

    editIndex = index;

    get("titleInput").value = ticket.title;

    get("description").value = ticket.description;

    get("priority").value = ticket.priority;

    get("ticketError").textContent = "";

    get("modalTitle").textContent = "Edit ticket";

    get("save").textContent = "Save changes";

    get("modal").showModal();
}

function deleteTicket(index) {

    let answer = confirm("Are you sure you want to delete this ticket?");

    if (answer === true) {

        let project = currentProject();

        project.tickets.splice(index, 1);

        saveData();
    }
}

function createCard(ticket, index) {

    let card = document.createElement("article");

    card.innerHTML = `
        <span></span>
        <h3></h3>
        <p></p>

        <footer>
            <label>
                <input type="checkbox">
                <b></b>
            </label>

            <button class="edit">Edit</button>
            <button class="danger">Delete</button>
        </footer>
    `;

    let badge = card.querySelector("span");

    badge.textContent = ticket.priority + " · #" + ticket.id;

    badge.className = ticket.priority;

    card.querySelector("h3").textContent = ticket.title;

    card.querySelector("p").textContent = ticket.description;

    let checkbox = card.querySelector("input");

    checkbox.checked = ticket.completed;

    if (ticket.completed === true) {

        card.querySelector("b").textContent = "Completed";

        card.className = "done";

    } else {

        card.querySelector("b").textContent = "Pending";
    }

    checkbox.onchange = function () {

        ticket.completed = checkbox.checked;

        saveData();
    };

    card.querySelector(".edit").onclick = function () {

        editTicket(index);
    };

    card.querySelector(".danger").onclick = function () {

        deleteTicket(index);
    };

    get("cards").appendChild(card);
}

function displayTickets() {

    get("cards").innerHTML = "";

    get("empty").textContent = "";

    get("count").textContent = "";

    get("summary").textContent = "";

    let project = currentProject();

    if (!project) {

        get("heading").textContent = "My Workspace";

        get("empty").textContent = "Create or select a project to get started.";

        get("rename").disabled = true;

        get("remove").disabled = true;

        get("add").disabled = true;

        get("search").disabled = true;

        get("filter").disabled = true;

        get("bar").parentElement.hidden = true;

        return;
    }

    get("heading").textContent = project.name;

    get("rename").disabled = false;

    get("remove").disabled = false;

    get("add").disabled = false;

    get("search").disabled = false;

    get("filter").disabled = false;

    get("bar").parentElement.hidden = false;

    let tickets = project.tickets;

    let total = tickets.length;

    let completed = 0;

    let visible = 0;

    let searchText = get("search").value.trim().toLowerCase();

    let priority = get("filter").value;

    for (let i = 0; i < tickets.length; i++) {

        let ticket = tickets[i];

        if (ticket.completed === true) {
            completed++;
        }

        let title = ticket.title.toLowerCase();

        let description = ticket.description.toLowerCase();

        let matchesSearch = title.includes(searchText) ||
                            description.includes(searchText);

        let matchesPriority = priority === "All" ||
                              ticket.priority === priority;

        if (matchesSearch && matchesPriority) {

            createCard(ticket, i);

            visible++;
        }
    }

    get("summary").textContent =
        completed + " of " + total + " tickets completed";

    get("count").textContent =
        "Showing " + visible + " of " + total + " tickets";

    if (total === 0) {

        get("bar").max = 1;

        get("empty").textContent = "No tickets yet. Add your first ticket.";

    } else {

        get("bar").max = total;
    }

    get("bar").value = completed;

    if (total > 0 && visible === 0) {

        get("empty").textContent = "No matching tickets found.";
    }
}

get("search").oninput = displayTickets;

get("filter").onchange = displayTickets;

displayProjects();

displayTickets();