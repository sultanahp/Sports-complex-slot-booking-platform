const currentUser = requireLogin();

function showProblem(text, linkHref, linkText) {
  document.getElementById("receipt-content").innerHTML =
    '<div class="card"><p>' + text + "</p>" +
    '<a class="btn btn-primary" href="' + linkHref + '">' + linkText + "</a></div>";
}

function startPage() {
  const bookingId = Number(getQueryParam("booking"));
  const booking = findById("bookings", "booking_id", bookingId);

  if (currentUser.role !== "customer") {
    const backLink = document.getElementById("back-link");
    backLink.href = getRoleHomePage(currentUser.role);
    backLink.textContent = "Back to dashboard";
  }

  const ownsBooking = booking !== null && booking.customer_id === currentUser.user_id;
  if (booking === null || (currentUser.role === "customer" && !ownsBooking)) {
    showProblem("We could not find this receipt.", "my-bookings.html", "Go to my bookings");
    return;
  }

  const info = getBookingInfo(booking);
  if (info.slot === null || info.facility === null) {
    showProblem("The details of this booking are missing.", "my-bookings.html", "Go to my bookings");
    return;
  }
  if (info.payment === null) {
    showProblem("No payment has been made for this booking yet.", "payment.html?booking=" + bookingId, "Pay now");
    return;
  }

  const customer = findById("users", "user_id", booking.customer_id);
  let customerName = "Removed user";
  if (customer !== null) {
    customerName = customer.name;
  } else if (booking.customer_id === null) {
    customerName = booking.walk_in_name || "Walk-in customer";
  }
  const customerEmail = customer !== null ? customer.email : "-";

  const complexText = info.complex !== null ? info.complex.name + ", " + info.complex.location : "-";
  const sportText = info.category !== null ? info.category.name : "-";
  const paymentStatus = info.payment.status === "refunded" ? "Refunded" : "Paid";
  const receiptNumber = "RC-" + String(info.payment.payment_id).padStart(4, "0");

  document.getElementById("receipt-content").innerHTML =
    '<section class="card receipt-card">' +
      "<h1>Payment receipt</h1>" +
      '<p class="muted">Sports Complex Slot Booking Platform</p>' +
      '<div class="table-wrap"><table class="receipt-table">' +
        "<tr><th>Receipt number</th><td>" + receiptNumber + "</td></tr>" +
        "<tr><th>Booking number</th><td>#" + booking.booking_id + "</td></tr>" +
        "<tr><th>Customer</th><td>" + escapeHtml(customerName) + "</td></tr>" +
        "<tr><th>Email</th><td>" + escapeHtml(customerEmail) + "</td></tr>" +
        "<tr><th>Facility</th><td>" + escapeHtml(info.facility.name) + "</td></tr>" +
        "<tr><th>Sport</th><td>" + escapeHtml(sportText) + "</td></tr>" +
        "<tr><th>Place</th><td>" + escapeHtml(complexText) + "</td></tr>" +
        "<tr><th>Date</th><td>" + formatDate(info.slot.date) + "</td></tr>" +
        "<tr><th>Time</th><td>" + formatTimeRange(info.slot) + "</td></tr>" +
        "<tr><th>Amount</th><td>" + formatPrice(info.payment.amount) + "</td></tr>" +
        "<tr><th>Payment method</th><td>" + escapeHtml(info.payment.method) + "</td></tr>" +
        "<tr><th>Payment status</th><td>" + paymentStatus + "</td></tr>" +
        "<tr><th>Paid on</th><td>" + formatDateTime(info.payment.paid_at) + "</td></tr>" +
        "<tr><th>Booking status</th><td>" + getStatusBadge(booking.status) + "</td></tr>" +
      "</table></div>" +
    "</section>";

  document.getElementById("receipt-actions").classList.remove("hidden");
}

document.getElementById("print-btn").addEventListener("click", function () {
  window.print();
});

if (currentUser !== null) {
  startPage();
}
