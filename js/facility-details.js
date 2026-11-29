const currentUser = requireRole(["customer"]);

let facility = null;
let selectedSlotId = null;

function showFacilityInfo() {
  const category = findById("sport_categories", "category_id", facility.category_id);
  const complex = findById("sports_complexes", "complex_id", facility.complex_id);
  const sportName = category !== null ? category.name : "Sports facility";
  const placeText = complex !== null ? complex.name + ", " + complex.location : "";

  let statusBadge = '<span class="badge badge-green">Open for booking</span>';
  if (facility.status !== "active") {
    statusBadge = '<span class="badge badge-red">Under maintenance</span>';
  }

  document.getElementById("facility-info").innerHTML =
    getFacilityPhotoHtml(facility, category, "photo-large") +
    "<h1>" + escapeHtml(facility.name) + "</h1>" +
    '<p class="muted">' + escapeHtml(sportName) + " at " + escapeHtml(placeText) + "</p>" +
    "<p>" + escapeHtml(facility.description) + "</p>" +
    "<p>" + statusBadge + "</p>";
}

function setupDatePicker() {
  const dateInput = document.getElementById("slot-date");
  dateInput.min = getDateString(0);

  const slots = getData("slots");
  let firstDate = "";
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.facility_id === facility.facility_id && slot.status === "available" && !isSlotInPast(slot)) {
      if (firstDate === "" || slot.date < firstDate) {
        firstDate = slot.date;
      }
    }
  }
  dateInput.value = firstDate !== "" ? firstDate : getDateString(0);
}

function showSlots() {

  facility = findById("facilities", "facility_id", facility.facility_id);

  const slotList = document.getElementById("slot-list");
  const dateText = document.getElementById("slot-date").value;
  clearError("slot-date");

  if (facility.status !== "active") {
    selectedSlotId = null;
    slotList.innerHTML = '<p class="empty-message">This facility is under maintenance, so it cannot be booked right now.</p>';
    showSelectedSummary();
    return;
  }
  if (dateText === "") {
    selectedSlotId = null;
    showError("slot-date", "Please choose a date.");
    slotList.innerHTML = "";
    showSelectedSummary();
    return;
  }

  const allSlots = getData("slots");
  const daySlots = [];
  for (let i = 0; i < allSlots.length; i++) {
    if (allSlots[i].facility_id === facility.facility_id && allSlots[i].date === dateText) {
      daySlots.push(allSlots[i]);
    }
  }
  daySlots.sort(function (a, b) {
    return a.start_time < b.start_time ? -1 : 1;
  });

  if (daySlots.length === 0) {
    selectedSlotId = null;
    slotList.innerHTML = '<p class="empty-message">There are no slots on this date. Try another date.</p>';
    showSelectedSummary();
    return;
  }

  let buttons = "";
  let selectedStillOpen = false;
  for (let i = 0; i < daySlots.length; i++) {
    const slot = daySlots[i];
    let label = "Available";
    let disabled = "";
    if (isSlotInPast(slot)) {
      label = "Past";
      disabled = " disabled";
    } else if (slot.status === "booked") {
      label = "Booked";
      disabled = " disabled";
    } else if (slot.status === "blocked") {
      label = "Not available";
      disabled = " disabled";
    }

    let selectedClass = "";
    if (disabled === "" && slot.slot_id === selectedSlotId) {
      selectedClass = " slot-selected";
      selectedStillOpen = true;
    }

    buttons += '<button type="button" class="slot-btn' + selectedClass + '" data-slot-id="' + slot.slot_id + '"' + disabled + ">" +
      formatTimeRange(slot) + "<br>" + formatPrice(slot.price) + "<br>" + label + "</button>";
  }

  if (!selectedStillOpen) {
    selectedSlotId = null;
  }
  slotList.innerHTML = '<div class="slot-grid">' + buttons + "</div>";
  showSelectedSummary();
}

function showSelectedSummary() {
  const summary = document.getElementById("selected-summary");
  if (selectedSlotId === null) {
    summary.textContent = "No slot selected yet.";
    return;
  }
  const slot = findById("slots", "slot_id", selectedSlotId);
  summary.textContent = "Selected: " + formatDate(slot.date) + ", " + formatTimeRange(slot) + ", " + formatPrice(slot.price);
}

function showReviews() {
  const reviews = getFacilityReviews(facility.facility_id);
  const box = document.getElementById("review-list");

  if (reviews.length === 0) {
    box.innerHTML = '<p class="empty-message">No reviews yet.</p>';
    return;
  }

  let total = 0;
  let html = "";
  for (let i = 0; i < reviews.length; i++) {
    total += reviews[i].review.rating;
    html += '<div class="review-item">' +
      '<p><span class="stars">' + stars(reviews[i].review.rating) + "</span> <strong>" + escapeHtml(reviews[i].customerName) + "</strong></p>";
    if (reviews[i].review.comment !== "") {
      html += "<p>" + escapeHtml(reviews[i].review.comment) + "</p>";
    }
    html += "</div>";
  }
  const average = (total / reviews.length).toFixed(1);
  box.innerHTML = "<p><strong>" + average + " out of 5</strong> from " + reviews.length + " review(s)</p>" + html;
}

function createBooking(customerId, slotId) {
  const slot = findById("slots", "slot_id", slotId);
  if (slot === null || slot.status !== "available" || isSlotInPast(slot)) {
    return null;
  }
  const slotFacility = findById("facilities", "facility_id", slot.facility_id);
  if (slotFacility === null || slotFacility.status !== "active") {
    return null;
  }

  updateById("slots", "slot_id", slotId, { status: "booked" });

  const bookings = getData("bookings");
  const newBooking = {
    booking_id: getNextId(bookings, "booking_id"),
    customer_id: customerId,
    slot_id: slotId,
    status: "pending",
    created_at: new Date().toISOString()
  };
  bookings.push(newBooking);
  saveData("bookings", bookings);
  return newBooking;
}

function bookSelectedSlot() {
  hideMessage("form-message");

  if (selectedSlotId === null) {
    showMessage("form-message", "Please choose an available slot first.", "error");
    return;
  }

  const booking = createBooking(currentUser.user_id, selectedSlotId);
  if (booking === null) {
    selectedSlotId = null;
    showSlots();
    showMessage("form-message", "Sorry, this slot is no longer available. Please choose another one.", "error");
    return;
  }

  showMessage("form-message", "Slot reserved. Opening the payment page...", "success");
  setTimeout(function () {
    window.location.href = "payment.html?booking=" + booking.booking_id;
  }, 800);
}

function startPage() {
  const facilityId = Number(getQueryParam("id"));
  facility = findById("facilities", "facility_id", facilityId);

  if (facility === null) {
    document.getElementById("details-content").innerHTML =
      '<div class="card"><p>We could not find this facility.</p>' +
      '<a class="btn btn-primary" href="facilities.html">Back to facilities</a></div>';
    return;
  }

  showFacilityInfo();
  setupDatePicker();
  showSlots();
  showReviews();

  document.getElementById("slot-date").addEventListener("change", function () {
    selectedSlotId = null;
    showSlots();
  });

  document.getElementById("slot-list").addEventListener("click", function (event) {
    const slotId = event.target.getAttribute("data-slot-id");
    if (slotId === null) {
      return;
    }
    selectedSlotId = Number(slotId);
    hideMessage("form-message");
    showSlots();
  });

  document.getElementById("book-btn").addEventListener("click", bookSelectedSlot);

  window.addEventListener("storage", function () {
    showSlots();
    showReviews();
  });
}

if (currentUser !== null) {
  startPage();
}
