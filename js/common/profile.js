/* =====================================================
   js/common/profile.js  (Owner: Member 1)
   View, edit and delete the profile; change the password.
   Works for all three roles. FRONT-END DEMO only.
   ===================================================== */

const profileForm = document.getElementById("profile-form");
const passwordForm = document.getElementById("password-form");
const deleteButton = document.getElementById("delete-btn");

/* Fill the form with the logged-in user's details */
function loadProfile() {
  const user = getLoggedInUser();
  document.getElementById("role").value = user.role.charAt(0).toUpperCase() + user.role.slice(1);
  document.getElementById("email").value = user.email;
  document.getElementById("full-name").value = user.name;
  document.getElementById("phone").value = user.phone;
}

// requireLogin() sends visitors to the login page and returns null for them
if (requireLogin() !== null) {
  loadProfile();
}

/* ---------- Edit profile ---------- */
profileForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("profile-form");
  hideMessage("profile-message");

  let isValid = true;
  if (!checkMinLength("full-name", "Full name", 3)) {
    isValid = false;
  }
  if (!checkPhone("phone")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const user = getLoggedInUser();
  updateUser(user.user_id, {
    name: document.getElementById("full-name").value.trim(),
    phone: document.getElementById("phone").value.trim()
  });

  buildNavbar();   // show the new name in the navbar
  showMessage("profile-message", "Profile updated.", "success");
});

/* ---------- Change password ---------- */
passwordForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("password-form");
  hideMessage("password-message");

  let isValid = true;
  if (!checkRequired("current-password", "Current password")) {
    isValid = false;
  }
  if (!checkPassword("new-password")) {
    isValid = false;
  }
  if (!checkMatch("confirm-password", "new-password")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const user = getLoggedInUser();
  const result = changePassword(
    user.user_id,
    document.getElementById("current-password").value,
    document.getElementById("new-password").value
  );

  if (result.success) {
    passwordForm.reset();
    showMessage("password-message", result.message, "success");
  } else {
    showMessage("password-message", result.message, "error");
  }
});

/* ---------- Delete account ---------- */
deleteButton.addEventListener("click", function () {
  hideMessage("delete-message");

  const sure = confirm("Are you sure you want to delete your account? This cannot be undone.");
  if (!sure) {
    return;
  }

  const user = getLoggedInUser();
  const result = deleteAccount(user.user_id);

  if (!result.success) {
    showMessage("delete-message", result.message, "error");
    return;
  }

  alert("Your account has been deleted.");
  window.location.href = getRoot() + "index.html";
});
