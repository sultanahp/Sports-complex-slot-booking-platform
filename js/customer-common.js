const CANCELLATION_HOURS = Number(getSetting("cancellationHours", 2));

function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function formatPrice(amount) {
  return "BDT " + amount;
}

function formatDate(dateText) {
  return new Date(dateText + "T00:00:00").toDateString();
}

function formatTimeRange(slot) {
  return slot.start_time + " - " + slot.end_time;
}

function formatDateTime(isoText) {
  return new Date(isoText).toLocaleString();
}

function stars(rating) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

const STATUS_LABELS = {
  pending: "Pending payment",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled"
};

function getStatusBadge(status) {
  let cssClass = "badge-gray";
  if (status === "confirmed" || status === "completed") {
    cssClass = "badge-green";
  }
  if (status === "cancelled") {
    cssClass = "badge-red";
  }
  const label = STATUS_LABELS[status] || status;
  return '<span class="badge ' + cssClass + '">' + label + "</span>";
}

function getSlotStart(slot) {
  return new Date(slot.date + "T" + slot.start_time + ":00");
}

function isSlotInPast(slot) {
  return getSlotStart(slot) <= new Date();
}

function hoursUntilSlot(slot) {
  return (getSlotStart(slot) - new Date()) / (1000 * 60 * 60);
}

function findPaymentByBooking(bookingId) {
  const payments = getData("payments");
  for (let i = 0; i < payments.length; i++) {
    if (payments[i].booking_id === bookingId) {
      return payments[i];
    }
  }
  return null;
}

function getBookingInfo(booking) {
  const slot = findById("slots", "slot_id", booking.slot_id);
  let facility = null;
  let complex = null;
  let category = null;
  if (slot !== null) {
    facility = findById("facilities", "facility_id", slot.facility_id);
  }
  if (facility !== null) {
    complex = findById("sports_complexes", "complex_id", facility.complex_id);
    category = findById("sport_categories", "category_id", facility.category_id);
  }
  return {
    booking: booking,
    slot: slot,
    facility: facility,
    complex: complex,
    category: category,
    payment: findPaymentByBooking(booking.booking_id)
  };
}

function getOpenSlotInfo(facilityId) {
  const slots = getData("slots");
  let count = 0;
  let minPrice = null;
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.facility_id === facilityId && slot.status === "available" && !isSlotInPast(slot)) {
      count++;
      if (minPrice === null || slot.price < minPrice) {
        minPrice = slot.price;
      }
    }
  }
  return { count: count, minPrice: minPrice };
}

function getFacilityReviews(facilityId) {
  const reviews = getData("reviews");
  const result = [];
  for (let i = 0; i < reviews.length; i++) {
    const booking = findById("bookings", "booking_id", reviews[i].booking_id);
    if (booking === null) {
      continue;
    }
    const slot = findById("slots", "slot_id", booking.slot_id);
    if (slot === null || slot.facility_id !== facilityId) {
      continue;
    }
    const customer = findById("users", "user_id", reviews[i].customer_id);
    result.push({
      review: reviews[i],
      customerName: customer !== null ? customer.name : "Customer"
    });
  }
  return result;
}

function getFacilityPhotoHtml(facility, category, sizeClass) {
  if (facility.image) {
    return '<img class="facility-photo ' + sizeClass + '" src="' + getRoot() + "images/" +
      escapeHtml(facility.image) + '" alt="' + escapeHtml(facility.name) + '">';
  }
  const sportName = category !== null ? category.name : "Sports facility";
  return '<div class="photo-placeholder ' + sizeClass + '">' + escapeHtml(sportName) + "</div>";
}
