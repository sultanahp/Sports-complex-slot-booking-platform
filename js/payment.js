const currentUser = requireRole(["customer"]);
const paymentForm = document.getElementById("payment-form");

let currentInfo = null;

function showProblem(text, linkHref, linkText) {
  document.getElementById("payment-content").innerHTML =
    '<div class="card"><p>' + text + "</p>" +
    '<a class="btn btn-primary" href="' + linkHref + '">' + linkText + "</a></div>";
}

function checkDigits(fieldId, label, minLength, maxLength) {
  const value = document.getElementById(fieldId).value.trim();
  if (value === "") {
    showError(fieldId, label + " is required.");
    return false;
  }
  const pattern = new RegExp("^[0-9]{" + minLength + "," + maxLength + "}$");
  if (!pattern.test(value)) {
    showError(fieldId, label + " must be " + minLength + " to " + maxLength + " digits (numbers only).");
    return false;
  }
  clearError(fieldId);
  return true;
}

function showSummary(info) {
  const complexText = info.complex !== null ? info.complex.name + ", " + info.complex.location : "";
  document.getElementById("booking-summary").innerHTML =
    "<p><strong>Facility:</strong> " + escapeHtml(info.facility.name) + "</p>" +
    "<p><strong>Place:</strong> " + escapeHtml(complexText) + "</p>" +
    "<p><strong>Date:</strong> " + formatDate(info.slot.date) + "</p>" +
    "<p><strong>Time:</strong> " + formatTimeRange(info.slot) + "</p>" +
    "<p><strong>Amount to pay:</strong> " + formatPrice(info.slot.price) + "</p>";
}

function startPage() {
  const bookingId = Number(getQueryParam("booking"));
  const booking = findById("bookings", "booking_id", bookingId);

  if (booking === null || booking.customer_id !== currentUser.user_id) {
    showProblem("We could not find this booking.", "my-bookings.html", "Go to my bookings");
    return;
  }
  if (booking.status === "confirmed" || booking.status === "completed") {
    showProblem("This booking is already paid.", "receipt.html?booking=" + bookingId, "View receipt");
    return;
  }
  if (booking.status === "cancelled") {
    showProblem("This booking was cancelled, so it cannot be paid.", "facilities.html", "Find another slot");
    return;
  }

  const info = getBookingInfo(booking);
  if (info.slot === null || info.facility === null) {
    showProblem("The slot of this booking is missing.", "my-bookings.html", "Go to my bookings");
    return;
  }
  if (isSlotInPast(info.slot)) {
    showProblem("This slot has already started. Please cancel the booking and choose another slot.", "my-bookings.html", "Go to my bookings");
    return;
  }

  currentInfo = info;
  showSummary(info);
  document.getElementById("pay-btn").textContent = "Pay " + formatPrice(info.slot.price);
}

paymentForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (currentInfo === null) {
    return;
  }
  clearAllErrors("payment-form");
  hideMessage("form-message");

  let isValid = true;
  if (!checkRequired("method", "Payment method")) {
    isValid = false;
  }
  if (!checkMinLength("account-name", "Name", 3)) {
    isValid = false;
  }
  if (!checkDigits("account-number", "Card or mobile number", 11, 16)) {
    isValid = false;
  }
  if (!checkDigits("security-code", "Security code", 3, 4)) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const payments = getData("payments");
  payments.push({
    payment_id: getNextId(payments, "payment_id"),
    booking_id: currentInfo.booking.booking_id,
    amount: currentInfo.slot.price,
    method: document.getElementById("method").value,
    status: "paid",
    paid_at: new Date().toISOString()
  });
  saveData("payments", payments);

  updateById("bookings", "booking_id", currentInfo.booking.booking_id, { status: "confirmed" });

  showMessage("form-message", "Payment successful. Opening your receipt...", "success");
  const bookingId = currentInfo.booking.booking_id;
  currentInfo = null;
  setTimeout(function () {
    window.location.href = "receipt.html?booking=" + bookingId;
  }, 900);
});

if (currentUser !== null) {
  startPage();
}
