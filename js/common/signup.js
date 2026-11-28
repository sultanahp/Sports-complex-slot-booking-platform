/* =====================================================
   js/common/signup.js  (Owner: Member 1)
   Handles the customer signup form. FRONT-END DEMO only.
   ===================================================== */

redirectIfLoggedIn();

const signupForm = document.getElementById("signup-form");

signupForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("signup-form");
  hideMessage("form-message");

  // Step 1: validate every field (all errors are shown together)
  let isValid = true;
  if (!checkMinLength("full-name", "Full name", 3)) {
    isValid = false;
  }
  if (!checkEmail("email")) {
    isValid = false;
  }
  if (!checkPhone("phone")) {
    isValid = false;
  }
  if (!checkPassword("password")) {
    isValid = false;
  }
  if (!checkMatch("confirm-password", "password")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  // Step 2: save the new customer
  const result = registerCustomer(
    document.getElementById("full-name").value,
    document.getElementById("email").value,
    document.getElementById("phone").value,
    document.getElementById("password").value
  );

  if (!result.success) {
    showError("email", result.message);
    showMessage("form-message", result.message, "error");
    return;
  }

  // Step 3: success, go to the login page
  showMessage("form-message", "Account created. Opening the login page...", "success");
  signupForm.reset();
  setTimeout(function () {
    window.location.href = "login.html";
  }, 1500);
});
