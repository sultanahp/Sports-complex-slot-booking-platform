const currentUser = requireRole(["manager"]);
const requestList = document.getElementById("request-list");

function showDashboard() {
  if (!checkHasComplex(currentUser)) {
    return;
  }
  const facilities = getMyFacilities(currentUser);
  const infos = getMyBookingInfos(currentUser);
  const today = getDateString(0);

  let upcoming = 0;
  let todayCount = 0;
  let revenue = 0;
  const requests = [];

  for (let i = 0; i < infos.length; i++) {
    const info = infos[i];
    const status = info.booking.status;
    if (status === "pending") {
      requests.push(info);
    }
    if (status === "confirmed" && !isSlotInPast(info.slot)) {
      upcoming++;
    }
    if (status !== "cancelled" && info.slot.date === today) {
      todayCount++;
    }
    if (info.payment !== null && info.payment.status === "paid") {
      revenue += info.payment.amount;
    }
  }

  document.getElementById("stat-pending").textContent = requests.length;
  document.getElementById("stat-upcoming").textContent = upcoming;
  document.getElementById("stat-today").textContent = todayCount;
  document.getElementById("stat-revenue").textContent = formatPrice(revenue);

  showRequests(requests);
  showUsage(facilities, infos);
}

function showRequests(requests) {
  if (requests.length === 0) {
    requestList.innerHTML = '<p class="empty-message">There are no pending booking requests.</p>';
    return;
  }
  let rows = "";
  for (let i = 0; i < requests.length; i++) {
    const info = requests[i];
    const id = info.booking.booking_id;
    rows += "<tr>" +
      "<td>#" + id + "</td>" +
      "<td>" + escapeHtml(getBookingCustomerName(info.booking)) + "</td>" +
      "<td>" + escapeHtml(info.facility.name) + "</td>" +
      "<td>" + formatDate(info.slot.date) + "<small>" + formatTimeRange(info.slot) + "</small></td>" +
      "<td>" + formatPrice(info.slot.price) + "</td>" +
      "<td>" +
        '<button type="button" class="btn btn-primary btn-small" data-action="approve" data-id="' + id + '">Approve</button>' +
        '<button type="button" class="btn btn-small" data-action="cancel" data-id="' + id + '">Cancel</button>' +
      "</td>" +
      "</tr>";
  }
  requestList.innerHTML =
    "<table><thead><tr><th>Booking</th><th>Customer</th><th>Facility</th><th>Date and time</th><th>Price</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

function showUsage(facilities, infos) {
  if (facilities.length === 0) {
    document.getElementById("usage-list").innerHTML = '<p class="empty-message">You have no facilities yet. Add one on the Manage facilities page.</p>';
    return;
  }
  let rows = "";
  for (let i = 0; i < facilities.length; i++) {
    let bookingCount = 0;
    let completedCount = 0;
    let revenue = 0;
    for (let j = 0; j < infos.length; j++) {
      if (infos[j].facility.facility_id !== facilities[i].facility_id) {
        continue;
      }
      if (infos[j].booking.status !== "cancelled") {
        bookingCount++;
      }
      if (infos[j].booking.status === "completed") {
        completedCount++;
      }
      if (infos[j].payment !== null && infos[j].payment.status === "paid") {
        revenue += infos[j].payment.amount;
      }
    }
    rows += "<tr><td>" + escapeHtml(facilities[i].name) + "</td><td>" + bookingCount + "</td><td>" + completedCount + "</td><td>" + formatPrice(revenue) + "</td></tr>";
  }
  document.getElementById("usage-list").innerHTML =
    "<table><thead><tr><th>Facility</th><th>Bookings (not cancelled)</th><th>Completed visits</th><th>Revenue</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

requestList.addEventListener("click", function (event) {
  const action = event.target.getAttribute("data-action");
  if (action === null) {
    return;
  }
  const bookingId = Number(event.target.getAttribute("data-id"));
  let result = null;

  if (action === "approve") {
    if (!confirm("Approve booking #" + bookingId + "? This records a cash payment for the slot price.")) {
      return;
    }
    result = approveBooking(currentUser, bookingId);
  } else if (action === "cancel") {
    if (!confirm("Cancel booking #" + bookingId + "?")) {
      return;
    }
    result = cancelBookingByStaff(currentUser, bookingId);
  }

  if (result !== null) {
    showDashboard();
    showPageMessage(result.message, result.success ? "success" : "error");
  }
});

if (currentUser !== null) {
  showDashboard();
}
