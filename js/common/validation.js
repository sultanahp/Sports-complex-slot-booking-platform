/* =====================================================
   js/common/validation.js  (Owner: Member 1)
   Reusable client-side validation helpers for ALL forms.

   How a form field is set up in HTML:
     <input id="email">
     <small class="error-text" id="email-error"></small>
   The error element id is always:  fieldId + "-error"
   ===================================================== */

/* ---------- Simple yes/no checks ---------- */

function isEmpty(value) {
  return value.trim() === "";
}

function isValidEmail(email) {
  const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return pattern.test(email.trim());
}

function isValidPhone(phone) {
  const pattern = /^[0-9]{10,15}$/;          // digits only, 10 to 15 long
  return pattern.test(phone.trim());
}

function isValidPassword(password) {
  // at least 6 characters, with at least one letter and one number
  return password.length >= 6 && /[A-Za-z]/.test(password) && /[0-9]/.test(password);
}

/* Stops text typed by a user from being read as HTML. */
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ---------- Showing and clearing errors ---------- */

function showError(fieldId, message) {
  document.getElementById(fieldId).classList.add("input-error");
  const errorElement = document.getElementById(fieldId + "-error");
  if (errorElement !== null) {
    errorElement.textContent = message;
  }
}

function clearError(fieldId) {
  document.getElementById(fieldId).classList.remove("input-error");
  const errorElement = document.getElementById(fieldId + "-error");
  if (errorElement !== null) {
    errorElement.textContent = "";
  }
}

function clearAllErrors(formId) {
  const form = document.getElementById(formId);
  const errorTexts = form.querySelectorAll(".error-text");
  for (let i = 0; i < errorTexts.length; i++) {
    errorTexts[i].textContent = "";
  }
  const badInputs = form.querySelectorAll(".input-error");
  for (let i = 0; i < badInputs.length; i++) {
    badInputs[i].classList.remove("input-error");
  }
}

/* ---------- Message box above a form ----------
   type is "success" or "error". The box in HTML looks like:
   <div id="form-message" class="message-box"></div>        */

function showMessage(boxId, text, type) {
  const box = document.getElementById(boxId);
  box.textContent = text;
  box.className = "message-box message-" + type;
}

function hideMessage(boxId) {
  const box = document.getElementById(boxId);
  box.textContent = "";
  box.className = "message-box";
}

/* ---------- Field checks: each one returns true (ok) or false ---------- */

function checkRequired(fieldId, label) {
  const value = document.getElementById(fieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, label + " is required.");
    return false;
  }
  clearError(fieldId);
  return true;
}

function checkMinLength(fieldId, label, minLength) {
  const value = document.getElementById(fieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, label + " is required.");
    return false;
  }
  if (value.trim().length < minLength) {
    showError(fieldId, label + " must be at least " + minLength + " characters.");
    return false;
  }
  clearError(fieldId);
  return true;
}

function checkEmail(fieldId) {
  const value = document.getElementById(fieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, "Email is required.");
    return false;
  }
  if (!isValidEmail(value)) {
    showError(fieldId, "Enter a valid email, for example name@example.com.");
    return false;
  }
  clearError(fieldId);
  return true;
}

function checkPhone(fieldId) {
  const value = document.getElementById(fieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, "Phone number is required.");
    return false;
  }
  if (!isValidPhone(value)) {
    showError(fieldId, "Phone number must have 10 to 15 digits (numbers only).");
    return false;
  }
  clearError(fieldId);
  return true;
}

function checkPassword(fieldId) {
  const value = document.getElementById(fieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, "Password is required.");
    return false;
  }
  if (!isValidPassword(value)) {
    showError(fieldId, "Password needs at least 6 characters, with a letter and a number.");
    return false;
  }
  clearError(fieldId);
  return true;
}

/* Checks that a "confirm password" field matches the password field. */
function checkMatch(fieldId, otherFieldId) {
  const value = document.getElementById(fieldId).value;
  const otherValue = document.getElementById(otherFieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, "Please re-enter the password.");
    return false;
  }
  if (value !== otherValue) {
    showError(fieldId, "The two passwords do not match.");
    return false;
  }
  clearError(fieldId);
  return true;
}

/* Checks for a number greater than 0 (useful for prices in Part 3). */
function checkPositiveNumber(fieldId, label) {
  const value = document.getElementById(fieldId).value;
  if (isEmpty(value)) {
    showError(fieldId, label + " is required.");
    return false;
  }
  if (isNaN(value) || Number(value) <= 0) {
    showError(fieldId, label + " must be a number greater than 0.");
    return false;
  }
  clearError(fieldId);
  return true;
}
