/* =====================================================
   js/common/login.js  (Owner: Member 1)
   Handles the login form. FRONT-END DEMO only.
   ===================================================== */

// If the user is already logged in, go straight to their dashboard
redirectIfLoggedIn();

const loginForm = document.getElementById("login-form");

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();               // stop the page from reloading
  clearAllErrors("login-form");
  hideMessage("form-message");

  // Step 1: validate the fields
  let isValid = true;
  if (!checkEmail("email")) {
    isValid = false;
  }
  if (!checkRequired("password", "Password")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  // Step 2: check the email and password against the saved users
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const user = loginUser(email, password);

  if (user === null) {
    showMessage("form-message", "Wrong email or password. Please try again.", "error");
    return;
  }

  // Step 3: success, open the dashboard for the user's role
  showMessage("form-message", "Login successful. Opening your dashboard...", "success");
  setTimeout(function () {
    window.location.href = getRoleHomePage(user.role);
  }, 800);
});
