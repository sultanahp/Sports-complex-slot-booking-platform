const currentUser = requireRole(["customer"]);

function showDashboard() {
  document.getElementById("welcome-text").textContent = "Welcome, " + currentUser.name;

  const bookings = getData("bookings");
  const upcoming = [];
  let pendingCount = 0;
  let completedCount = 0;

  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].customer_id !== currentUser.user_id) {
      continue;
    }
    const info = getBookingInfo(bookings[i]);
    if (info.slot === null || info.facility === null) {
      continue;
    }
    if (bookings[i].status === "pending") {
      pendingCount++;
    }
    if (bookings[i].status === "completed") {
      completedCount++;
    }
    if (bookings[i].status === "confirmed" && !isSlotInPast(info.slot)) {
      upcoming.push(info);
    }
  }

  upcoming.sort(function (a, b) {
    return getSlotStart(a.slot) - getSlotStart(b.slot);
  });

  document.getElementById("stat-upcoming").textContent = upcoming.length;
  document.getElementById("stat-pending").textContent = pendingCount;
  document.getElementById("stat-completed").textContent = completedCount;

  if (pendingCount > 0) {
    showMessage("page-message", "You have " + pendingCount + " booking(s) waiting for payment. Open My bookings to pay or cancel.", "warning");
  }

  showNextBooking(upcoming);
}

function showNextBooking(upcoming) {
  const box = document.getElementById("next-booking");

  if (upcoming.length === 0) {
    box.innerHTML = '<p class="empty-message">You have no upcoming bookings.</p>' +
      '<a class="btn btn-primary" href="facilities.html">Find a facility</a>';
    return;
  }

  const next = upcoming[0];
  box.innerHTML =
    "<h3>" + escapeHtml(next.facility.name) + "</h3>" +
    "<p><strong>Date:</strong> " + formatDate(next.slot.date) + "</p>" +
    "<p><strong>Time:</strong> " + formatTimeRange(next.slot) + "</p>" +
    "<p><strong>Price:</strong> " + formatPrice(next.slot.price) + "</p>" +
    '<a class="btn" href="receipt.html?booking=' + next.booking.booking_id + '">View receipt</a> ' +
    '<a class="btn" href="my-bookings.html">All my bookings</a>';
}

if (currentUser !== null) {
  showDashboard();
}
