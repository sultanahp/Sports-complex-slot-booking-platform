/* =====================================================
   js/admin/admin-users.js  (Owner: Member 3)
   Create sports complex managers (and assign them to a complex),
   view / search / filter all users, and remove user accounts.
   FRONT-END DEMO: passwords are saved as plain text in localStorage.
   ===================================================== */

const currentUser = requireRole(["admin"]);
const managerForm = document.getElementById("manager-form");
const filterForm = document.getElementById("user-filter-form");
const userTable = document.getElementById("user-table");

/* ---------- Create a manager ---------- */

/* Choices: a new complex, or a complex that has no manager now */
function fillComplexChoice() {
  const select = document.getElementById("complex-choice");
  select.innerHTML = '<option value="new">Create a new sports complex</option>';
  const complexes = getData("sports_complexes");
  for (let i = 0; i < complexes.length; i++) {
    if (complexes[i].manager_id === null) {
      const option = document.createElement("option");
      option.value = complexes[i].complex_id;
      option.textContent = "Assign existing: " + complexes[i].name + ", " + complexes[i].location;
      select.appendChild(option);
    }
  }
  showNewComplexFields();
}

/* The name and location boxes are only needed for a new complex */
function showNewComplexFields() {
  const isNew = document.getElementById("complex-choice").value === "new";
  const box = document.getElementById("new-complex-fields");
  if (isNew) {
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
}

managerForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("manager-form");
  hideMessage("page-message");

  const choice = document.getElementById("complex-choice").value;

  // Step 1: validate
  let isValid = true;
  if (!checkMinLength("manager-name", "Full name", 3)) {
    isValid = false;
  }
  if (!checkEmail("manager-email")) {
    isValid = false;
  } else if (findUserByEmail(document.getElementById("manager-email").value) !== null) {
    showError("manager-email", "This email is already registered.");
    isValid = false;
  }
  if (!checkPhone("manager-phone")) {
    isValid = false;
  }
  if (!checkPassword("manager-password")) {
    isValid = false;
  }
  if (choice === "new") {
    if (!checkMinLength("new-complex-name", "Complex name", 3)) {
      isValid = false;
    }
    if (!checkMinLength("new-complex-location", "Location", 2)) {
      isValid = false;
    }
  } else {
    // An existing complex must still have no manager
    const complex = findById("sports_complexes", "complex_id", Number(choice));
    if (complex === null || complex.manager_id !== null) {
      showError("complex-choice", "That complex already has a manager. Choose another one.");
      isValid = false;
    }
  }
  if (!isValid) {
    return;
  }

  // Step 2: save the manager
  const users = getData("users");
  const newUser = {
    user_id: getNextId(users, "user_id"),
    name: document.getElementById("manager-name").value.trim(),
    email: document.getElementById("manager-email").value.trim().toLowerCase(),
    phone: document.getElementById("manager-phone").value.trim(),
    password: document.getElementById("manager-password").value,
    role: "manager"
  };
  users.push(newUser);
  saveData("users", users);

  // Step 3: assign the complex
  if (choice === "new") {
    const complexes = getData("sports_complexes");
    complexes.push({
      complex_id: getNextId(complexes, "complex_id"),
      name: document.getElementById("new-complex-name").value.trim(),
      location: document.getElementById("new-complex-location").value.trim(),
      manager_id: newUser.user_id
    });
    saveData("sports_complexes", complexes);
  } else {
    updateById("sports_complexes", "complex_id", Number(choice), { manager_id: newUser.user_id });
  }

  managerForm.reset();
  fillComplexChoice();
  showUserTable();
  showPageMessage("Manager " + newUser.name + " created and assigned to a sports complex.", "success");
});

document.getElementById("complex-choice").addEventListener("change", showNewComplexFields);

/* ---------- User list ---------- */

function getManagedComplexNames(user) {
  if (user.role !== "manager") {
    return "-";
  }
  const complexes = getMyComplexes(user);
  if (complexes.length === 0) {
    return "None";
  }
  const names = [];
  for (let i = 0; i < complexes.length; i++) {
    names.push(complexes[i].name);
  }
  return names.join(", ");
}

function showUserTable() {
  const searchText = document.getElementById("user-search").value.trim().toLowerCase();
  const role = document.getElementById("user-role").value;
  const users = getData("users");
  let rows = "";
  let count = 0;

  for (let i = 0; i < users.length; i++) {
    const user = users[i];
    const text = (user.name + " " + user.email + " " + user.phone).toLowerCase();
    if (searchText !== "" && text.indexOf(searchText) === -1) {
      continue;
    }
    if (role !== "" && user.role !== role) {
      continue;
    }
    const action = user.role === "admin"
      ? '<span class="muted">Cannot be removed</span>'
      : '<button type="button" class="btn btn-small" data-action="remove" data-id="' + user.user_id + '">Remove</button>';
    rows += "<tr>" +
      "<td>" + user.user_id + "</td>" +
      "<td>" + escapeHtml(user.name) + "</td>" +
      "<td>" + escapeHtml(user.email) + "</td>" +
      "<td>" + escapeHtml(user.phone) + "</td>" +
      "<td>" + user.role + "</td>" +
      "<td>" + escapeHtml(getManagedComplexNames(user)) + "</td>" +
      "<td>" + action + "</td>" +
      "</tr>";
    count++;
  }

  document.getElementById("result-count").textContent = count + " user(s) found";
  if (count === 0) {
    userTable.innerHTML = '<p class="empty-message">No users match your search.</p>';
    return;
  }
  userTable.innerHTML =
    "<table><thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Complex</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

/* ---------- Remove a user ---------- */

function removeUser(userId) {
  const user = findById("users", "user_id", userId);
  if (user === null || user.role === "admin") {
    showPageMessage("This account cannot be removed.", "error");
    return;
  }

  // A customer's active bookings are cancelled so that their slots become free again
  const bookings = getData("bookings");
  const activeIds = [];
  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].customer_id === userId && (bookings[i].status === "pending" || bookings[i].status === "confirmed")) {
      activeIds.push(bookings[i].booking_id);
    }
  }
  let question = "Remove " + user.name + "?";
  if (activeIds.length > 0) {
    question += " Their " + activeIds.length + " active booking(s) will be cancelled and refunded.";
  }
  if (user.role === "manager") {
    question += " Their sports complex will have no manager until you assign a new one.";
  }
  if (!confirm(question)) {
    return;
  }

  for (let i = 0; i < activeIds.length; i++) {
    cancelBookingRecords(activeIds[i]);
  }
  if (user.role === "manager") {
    const complexes = getMyComplexes(user);
    for (let i = 0; i < complexes.length; i++) {
      updateById("sports_complexes", "complex_id", complexes[i].complex_id, { manager_id: null });
    }
  }

  const users = getData("users");
  const remaining = [];
  for (let i = 0; i < users.length; i++) {
    if (users[i].user_id !== userId) {
      remaining.push(users[i]);
    }
  }
  saveData("users", remaining);

  fillComplexChoice();
  showUserTable();
  showPageMessage(user.name + " was removed.", "success");
}

userTable.addEventListener("click", function (event) {
  if (event.target.getAttribute("data-action") === "remove") {
    removeUser(Number(event.target.getAttribute("data-id")));
  }
});

filterForm.addEventListener("submit", function (event) {
  event.preventDefault();
  showUserTable();
});

document.getElementById("clear-btn").addEventListener("click", function () {
  filterForm.reset();
  showUserTable();
});

if (currentUser !== null) {
  fillComplexChoice();
  showUserTable();
}
