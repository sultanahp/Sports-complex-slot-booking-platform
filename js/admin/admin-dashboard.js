/* =====================================================
   js/admin/admin-dashboard.js  (Owner: Member 3)
   Admin dashboard: platform statistics and system settings.
   Settings are saved with saveSetting() from storage.js:
   cancellationHours and currency (customers' pages read them).
   ===================================================== */

const currentUser = requireRole(["admin"]);
const settingsForm = document.getElementById("settings-form");

function showOverview() {
  const users = getData("users");
  let customers = 0;
  let managers = 0;
  let admins = 0;
  for (let i = 0; i < users.length; i++) {
    if (users[i].role === "customer") {
      customers++;
    } else if (users[i].role === "manager") {
      managers++;
    } else {
      admins++;
    }
  }

  // Revenue = paid payments only (refunded ones are not counted)
  const payments = getData("payments");
  let revenue = 0;
  for (let i = 0; i < payments.length; i++) {
    if (payments[i].status === "paid") {
      revenue += payments[i].amount;
    }
  }

  document.getElementById("stat-users").textContent = users.length;
  document.getElementById("stat-facilities").textContent = getData("facilities").length;
  document.getElementById("stat-bookings").textContent = getData("bookings").length;
  document.getElementById("stat-revenue").textContent = getSetting("currency", "BDT") + " " + revenue;
  document.getElementById("role-counts").textContent =
    "Customers: " + customers + "   |   Managers: " + managers + "   |   Admins: " + admins;
}

function loadSettings() {
  document.getElementById("setting-hours").value = getSetting("cancellationHours", 2);
  document.getElementById("setting-currency").value = getSetting("currency", "BDT");
}

/* Whole number from 0 to 72 */
function checkHours(fieldId) {
  const value = document.getElementById(fieldId).value.trim();
  if (value === "") {
    showError(fieldId, "Cancellation limit is required.");
    return false;
  }
  if (!/^[0-9]+$/.test(value) || Number(value) > 72) {
    showError(fieldId, "Enter a whole number from 0 to 72.");
    return false;
  }
  clearError(fieldId);
  return true;
}

/* 2 to 5 letters */
function checkCurrency(fieldId) {
  const value = document.getElementById(fieldId).value.trim();
  if (value === "") {
    showError(fieldId, "Currency label is required.");
    return false;
  }
  if (!/^[A-Za-z]{2,5}$/.test(value)) {
    showError(fieldId, "Use 2 to 5 letters, for example BDT.");
    return false;
  }
  clearError(fieldId);
  return true;
}

settingsForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("settings-form");
  hideMessage("page-message");

  let isValid = true;
  if (!checkHours("setting-hours")) {
    isValid = false;
  }
  if (!checkCurrency("setting-currency")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  saveSetting("cancellationHours", Number(document.getElementById("setting-hours").value));
  saveSetting("currency", document.getElementById("setting-currency").value.trim().toUpperCase());
  loadSettings();
  showOverview();
  showPageMessage("Settings saved.", "success");
});

if (currentUser !== null) {
  showOverview();
  loadSettings();
}
