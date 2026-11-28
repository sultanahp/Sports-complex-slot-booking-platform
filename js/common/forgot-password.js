/* =====================================================
   js/common/forgot-password.js  (Owner: Member 1)
   SIMULATED password reset. No email is sent.
   ===================================================== */

const resetForm = document.getElementById("reset-form");

resetForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("reset-form");
  hideMessage("form-message");

  // Step 1: validate
  let isValid = true;
  if (!checkEmail("email")) {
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

  // Step 2: change the password if the email exists
  const result = resetPassword(
    document.getElementById("email").value,
    document.getElementById("new-password").value
  );

  if (!result.success) {
    showError("email", result.message);
    showMessage("form-message", result.message, "error");
    return;
  }

  // Step 3: success, go to the login page
  showMessage("form-message", result.message + " Opening the login page...", "success");
  resetForm.reset();
  setTimeout(function () {
    window.location.href = "login.html";
  }, 1500);
});
