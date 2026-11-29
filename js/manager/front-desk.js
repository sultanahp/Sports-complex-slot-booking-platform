const currentUser = requireRole(["manager"]);
const walkinForm = document.getElementById("walkin-form");
const searchForm = document.getElementById("search-form");
const bookingTable = document.getElementById("booking-table");

function fillWalkinFacilities() {
  const select = document.getElementById("walkin-facility");
  select.innerHTML = '<option value="">Choose a facility</option>';
  const facilities = getMyFacilities(currentUser);
  for (let i = 0; i < facilities.length; i++) {
    if (facilities[i].status !== "active") {
      continue;
    }
    const option = document.createElement("option");
    option.value = facilities[i].facility_id;
    option.textContent = facilities[i].name;
    select.appendChild(option);
  }
}

function fillWalkinSlots() {
  const select = document.getElementById("walkin-slot");
  const facilityId = Number(document.getElementById("walkin-facility").value);
  select.innerHTML = '<option value="">Choose a slot</option>';
  if (facilityId === 0) {
    return;
  }
  const slots = getData("slots");
  const open = [];
  for (let i = 0; i < slots.length; i++) {
    if (slots[i].facility_id === facilityId && slots[i].status === "available" && !isSlotInPast(slots[i])) {
      open.push(slots[i]);
    }
  }
  open.sort(function (a, b) {
    return (a.date + a.start_time) < (b.date + b.start_time) ? -1 : 1;
  });
  for (let i = 0; i < open.length; i++) {
    const option = document.createElement("option");
    option.value = open[i].slot_id;
    option.textContent = formatDate(open[i].date) + ", " + formatTimeRange(open[i]) + " (" + formatPrice(open[i].price) + ")";
    select.appendChild(option);
  }
  if (open.length === 0) {
    select.innerHTML = '<option value="">No open slots for this facility</option>';
  }
}

walkinForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("walkin-form");
  hideMessage("walkin-message");

  let isValid = true;
  if (!checkMinLength("walkin-name", "Customer name", 3)) {
    isValid = false;
  }
  if (!checkPhone("walkin-phone")) {
    isValid = false;
  }
  if (!checkRequired("walkin-facility", "Facility")) {
    isValid = false;
  }
  if (!checkRequired("walkin-slot", "Slot")) {
    isValid = false;
  }
  if (!checkRequired("walkin-method", "Payment method")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const slotId = Number(document.getElementById("walkin-slot").value);
  const slot = findById("slots", "slot_id", slotId);
  const facility = slot !== null ? findById("facilities", "facility_id", slot.facility_id) : null;
  if (slot === null || facility === null || !isMyComplex(currentUser, facility.complex_id) ||
      facility.status !== "active" || slot.status !== "available" || isSlotInPast(slot)) {
    showMessage("walkin-message", "This slot is no longer available. Please choose another one.", "error");
    fillWalkinSlots();
    return;
  }

  updateById("slots", "slot_id", slotId, { status: "booked" });

  const bookings = getData("bookings");
  const bookingId = getNextId(bookings, "booking_id");
  bookings.push({
    booking_id: bookingId,
    customer_id: null,
    walk_in_name: document.getElementById("walkin-name").value.trim(),
    walk_in_phone: document.getElementById("walkin-phone").value.trim(),
    slot_id: slotId,
    status: "confirmed",
    created_at: new Date().toISOString()
  });
  saveData("bookings", bookings);

  const payments = getData("payments");
  payments.push({
    payment_id: getNextId(payments, "payment_id"),
    booking_id: bookingId,
    amount: slot.price,
    method: document.getElementById("walkin-method").value,
    status: "paid",
    paid_at: new Date().toISOString()
  });
  saveData("payments", payments);

  walkinForm.reset();
  fillWalkinSlots();
  showBookingTable();
  showPageMessage("Walk-in booking #" + bookingId + " saved. Use Check in when the customer arrives.", "success");
});

function showBookingTable() {
  const searchText = document.getElementById("search-text").value.trim().toLowerCase();
  const status = document.getElementById("search-status").value;
  const date = document.getElementById("search-date").value;

  const infos = getMyBookingInfos(currentUser);
  let rows = "";
  let count = 0;

  for (let i = 0; i < infos.length; i++) {
    const info = infos[i];
    const booking = info.booking;
    const name = getBookingCustomerName(booking);
    const phone = getBookingCustomerPhone(booking);

    const text = ("#" + booking.booking_id + " " + name + " " + phone + " " + info.facility.name).toLowerCase();
    if (searchText !== "" && text.indexOf(searchText) === -1) {
      continue;
    }
    if (status !== "" && booking.status !== status) {
      continue;
    }
    if (date !== "" && info.slot.date !== date) {
      continue;
    }

    let actions = "";
    const id = booking.booking_id;
    if (booking.status === "pending") {
      actions += '<button type="button" class="btn btn-primary btn-small" data-action="approve" data-id="' + id + '">Approve</button>';
    }
    if (booking.status === "confirmed") {
      actions += '<button type="button" class="btn btn-primary btn-small" data-action="checkin" data-id="' + id + '">Check in</button>';
    }
    if (booking.status === "pending" || booking.status === "confirmed") {
      actions += '<button type="button" class="btn btn-small" data-action="cancel" data-id="' + id + '">Cancel</button>';
    }
    if (info.payment !== null) {
      actions += '<a class="btn btn-small" target="_blank" href="../customer/receipt.html?booking=' + id + '">Receipt</a>';
    }

    rows += "<tr>" +
      "<td>#" + id + "</td>" +
      "<td>" + escapeHtml(name) + "<small>" + escapeHtml(phone) + "</small></td>" +
      "<td>" + escapeHtml(info.facility.name) + "</td>" +
      "<td>" + formatDate(info.slot.date) + "<small>" + formatTimeRange(info.slot) + "</small></td>" +
      "<td>" + formatPrice(info.slot.price) + "</td>" +
      "<td>" + getStatusBadge(booking.status) + "</td>" +
      "<td>" + actions + "</td>" +
      "</tr>";
    count++;
  }

  document.getElementById("result-count").textContent = count + " booking(s) found";
  if (count === 0) {
    bookingTable.innerHTML = '<p class="empty-message">No bookings match your search.</p>';
    return;
  }
  bookingTable.innerHTML =
    "<table><thead><tr><th>Booking</th><th>Customer</th><th>Facility</th><th>Date and time</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  showBookingTable();
});

document.getElementById("clear-btn").addEventListener("click", function () {
  searchForm.reset();
  showBookingTable();
});

bookingTable.addEventListener("click", function (event) {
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
  } else if (action === "checkin") {
    const info = getManagedBooking(currentUser, bookingId);
    if (info !== null && info.slot.date > getDateString(0) && !confirm("This booking is for a later date. Check in anyway?")) {
      return;
    }
    result = checkInBooking(currentUser, bookingId);
  } else if (action === "cancel") {
    if (!confirm("Cancel booking #" + bookingId + "?")) {
      return;
    }
    result = cancelBookingByStaff(currentUser, bookingId);
  }

  if (result !== null) {
    fillWalkinSlots();
    showBookingTable();
    showPageMessage(result.message, result.success ? "success" : "error");
  }
});

document.getElementById("walkin-facility").addEventListener("change", fillWalkinSlots);

if (currentUser !== null && checkHasComplex(currentUser)) {
  fillWalkinFacilities();
  fillWalkinSlots();
  showBookingTable();
}
