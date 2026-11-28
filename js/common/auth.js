/* =====================================================
   js/common/auth.js  (Owner: Member 1)
   Demo login, logout, registration, password reset and
   role-based page protection.

   IMPORTANT: this is a FRONT-END DEMONSTRATION only.
   Users and passwords are kept in the browser's localStorage
   as plain text. A real system must check passwords on a
   server and store them as hashes. This is NOT secure.

   The logged-in user is remembered with one localStorage key:
   "loggedInUserId".
   ===================================================== */

/* ---------- Paths ----------
   Every page has  <body data-root="../../">  (or "" for index.html)
   so that links work from any folder. */

function getRoot() {
  return document.body.getAttribute("data-root") || "";
}

/* The home (dashboard) page for each role */
function getRoleHomePage(role) {
  const root = getRoot();
  if (role === "admin") {
    return root + "pages/admin/admin-dashboard.html";
  }
  if (role === "manager") {
    return root + "pages/manager/manager-dashboard.html";
  }
  return root + "pages/customer/customer-dashboard.html";
}

/* ---------- Finding users ---------- */

function findUserByEmail(email) {
  const users = getData("users");
  const searchEmail = email.trim().toLowerCase();
  for (let i = 0; i < users.length; i++) {
    if (users[i].email.toLowerCase() === searchEmail) {
      return users[i];
    }
  }
  return null;
}

function getLoggedInUser() {
  const savedId = localStorage.getItem("loggedInUserId");
  if (savedId === null) {
    return null;
  }
  const users = getData("users");
  for (let i = 0; i < users.length; i++) {
    if (String(users[i].user_id) === savedId) {
      return users[i];
    }
  }
  return null;
}

/* ---------- Login and logout ---------- */

/* Returns the user if email and password match, otherwise null. */
function loginUser(email, password) {
  const user = findUserByEmail(email);
  if (user !== null && user.password === password) {
    localStorage.setItem("loggedInUserId", String(user.user_id));
    return user;
  }
  return null;
}

function logoutUser() {
  localStorage.removeItem("loggedInUserId");
  window.location.href = getRoot() + "pages/common/login.html";
}

/* ---------- Registration, password reset, profile ---------- */

/* Signup always creates a CUSTOMER. Managers are created by the admin. */
function registerCustomer(name, email, phone, password) {
  if (findUserByEmail(email) !== null) {
    return { success: false, message: "This email is already registered." };
  }
  const users = getData("users");
  users.push({
    user_id: getNextId(users, "user_id"),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    password: password,
    role: "customer"
  });
  saveData("users", users);
  return { success: true, message: "Account created successfully." };
}

/* Change some fields of one user. Example: updateUser(3, { phone: "0170..." }) */
function updateUser(userId, changes) {
  const users = getData("users");
  for (let i = 0; i < users.length; i++) {
    if (users[i].user_id === userId) {
      for (const field in changes) {
        users[i][field] = changes[field];
      }
      saveData("users", users);
      return true;
    }
  }
  return false;
}

/* SIMULATED reset: no email is sent. It only checks that the email exists. */
function resetPassword(email, newPassword) {
  const user = findUserByEmail(email);
  if (user === null) {
    return { success: false, message: "No account was found with this email." };
  }
  updateUser(user.user_id, { password: newPassword });
  return { success: true, message: "Password changed. You can now log in." };
}

function changePassword(userId, oldPassword, newPassword) {
  const user = getLoggedInUser();
  if (user === null || user.user_id !== userId) {
    return { success: false, message: "Please log in again." };
  }
  if (user.password !== oldPassword) {
    return { success: false, message: "Current password is not correct." };
  }
  if (oldPassword === newPassword) {
    return { success: false, message: "The new password must be different from the current one." };
  }
  updateUser(userId, { password: newPassword });
  return { success: true, message: "Password changed successfully." };
}

function deleteAccount(userId) {
  const user = getLoggedInUser();
  if (user === null || user.user_id !== userId) {
    return { success: false, message: "Please log in again." };
  }
  if (user.role === "admin") {
    return { success: false, message: "The admin account cannot be deleted. The system needs at least one admin." };
  }
  // A customer must cancel active bookings first, so that no slot stays reserved for a deleted account
  if (user.role === "customer") {
    const bookings = getData("bookings");
    for (let i = 0; i < bookings.length; i++) {
      if (bookings[i].customer_id === userId && (bookings[i].status === "pending" || bookings[i].status === "confirmed")) {
        return { success: false, message: "You still have active bookings. Please cancel them on the My bookings page first." };
      }
    }
  }

  // A manager's sports complexes become unassigned, so the admin can give them to another manager
  if (user.role === "manager") {
    const complexes = getData("sports_complexes");
    for (let i = 0; i < complexes.length; i++) {
      if (complexes[i].manager_id === userId) {
        complexes[i].manager_id = null;
      }
    }
    saveData("sports_complexes", complexes);
  }

  const users = getData("users");
  const remaining = [];
  for (let i = 0; i < users.length; i++) {
    if (users[i].user_id !== userId) {
      remaining.push(users[i]);
    }
  }
  saveData("users", remaining);
  localStorage.removeItem("loggedInUserId");
  return { success: true, message: "Account deleted." };
}

/* ---------- Page protection (role-based access) ---------- */

/* Use on pages that need any logged-in user. Returns the user, or null. */
function requireLogin() {
  const user = getLoggedInUser();
  if (user === null) {
    window.location.href = getRoot() + "pages/common/login.html";
    return null;
  }
  return user;
}

/* Use on role pages. Example: requireRole(["admin"]) */
function requireRole(allowedRoles) {
  const user = requireLogin();
  if (user === null) {
    return null;
  }
  if (allowedRoles.indexOf(user.role) === -1) {
    alert("Access denied: this page is not available for your role.");
    window.location.href = getRoleHomePage(user.role);
    return null;
  }
  return user;
}

/* Use on login/signup pages: logged-in users go to their dashboard. */
function redirectIfLoggedIn() {
  const user = getLoggedInUser();
  if (user !== null) {
    window.location.href = getRoleHomePage(user.role);
  }
}
