const currentUser = requireRole(["customer"]);
const bookingList = document.getElementById("booking-list");

document.getElementById("policy-hours").textContent = CANCELLATION_HOURS;

function getOwnBooking(bookingId) {
  const booking = findById("bookings", "booking_id", bookingId);
  if (booking === null || booking.customer_id !== currentUser.user_id) {
    return null;
  }
  return booking;
}

function findReviewForBooking(bookingId) {
  const reviews = getData("reviews");
  for (let i = 0; i < reviews.length; i++) {
    if (reviews[i].booking_id === bookingId) {
      return reviews[i];
    }
  }
  return null;
}

function canChange(info) {
  return hoursUntilSlot(info.slot) >= CANCELLATION_HOURS;
}

function showPageMessage(text, type) {
  showMessage("page-message", text, type);
  window.scrollTo(0, 0);
}

function togglePanel(panelId) {
  document.getElementById(panelId).classList.toggle("hidden");
}

function getRescheduleOptions(info) {
  const slots = getData("slots");
  const options = [];
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (slot.facility_id === info.slot.facility_id &&
        slot.slot_id !== info.slot.slot_id &&
        slot.status === "available" &&
        slot.price === info.slot.price &&
        !isSlotInPast(slot)) {
      options.push(slot);
    }
  }
  options.sort(function (a, b) {
    return (a.date + a.start_time) < (b.date + b.start_time) ? -1 : 1;
  });
  return options;
}

function buildReschedulePanel(info) {
  const id = info.booking.booking_id;
  const options = getRescheduleOptions(info);
  let html = '<div id="reschedule-panel-' + id + '" class="panel hidden">';

  if (options.length === 0) {
    return html + "<p>No other open slot with the same price is available for this facility right now.</p></div>";
  }

  html += '<div id="reschedule-message-' + id + '" class="message-box"></div>' +
    '<div class="form-group">' +
      '<label for="reschedule-select-' + id + '">New slot</label>' +
      '<select id="reschedule-select-' + id + '"><option value="">Choose a new slot</option>';
  for (let i = 0; i < options.length; i++) {
    html += '<option value="' + options[i].slot_id + '">' + formatDate(options[i].date) + ", " + formatTimeRange(options[i]) + "</option>";
  }
  html += "</select>" +
      '<small class="error-text" id="reschedule-select-' + id + '-error"></small>' +
    "</div>" +
    '<button type="button" class="btn btn-primary btn-small" data-action="confirm-reschedule" data-id="' + id + '">Confirm reschedule</button>' +
    "</div>";
  return html;
}

function buildReviewPanel(info) {
  const id = info.booking.booking_id;
  return '<div id="review-panel-' + id + '" class="panel hidden">' +
    '<div id="review-message-' + id + '" class="message-box"></div>' +
    '<div class="form-group">' +
      '<label for="rating-' + id + '">Rating</label>' +
      '<select id="rating-' + id + '">' +
        '<option value="">Choose a rating</option>' +
        '<option value="5">5 - Excellent</option>' +
        '<option value="4">4 - Good</option>' +
        '<option value="3">3 - Average</option>' +
        '<option value="2">2 - Poor</option>' +
        '<option value="1">1 - Very poor</option>' +
      "</select>" +
      '<small class="error-text" id="rating-' + id + '-error"></small>' +
    "</div>" +
    '<div class="form-group">' +
      '<label for="comment-' + id + '">Comment (optional)</label>' +
      '<textarea id="comment-' + id + '" rows="3" maxlength="200"></textarea>' +
      '<small class="error-text" id="comment-' + id + '-error"></small>' +
    "</div>" +
    '<button type="button" class="btn btn-primary btn-small" data-action="save-review" data-id="' + id + '">Submit review</button>' +
    "</div>";
}

function buildActions(info) {
  const booking = info.booking;
  const id = booking.booking_id;
  let html = "";

  if (booking.status === "pending") {
    html += '<a class="btn btn-primary btn-small" href="payment.html?booking=' + id + '">Pay now</a>';
    html += '<button type="button" class="btn btn-small" data-action="cancel" data-id="' + id + '">Cancel booking</button>';
  }

  if (booking.status === "confirmed") {
    html += '<a class="btn btn-small" href="receipt.html?booking=' + id + '">View receipt</a>';
    if (canChange(info)) {
      html += '<button type="button" class="btn btn-small" data-action="toggle-reschedule" data-id="' + id + '">Reschedule</button>';
      html += '<button type="button" class="btn btn-small" data-action="cancel" data-id="' + id + '">Cancel booking</button>';
    } else {
      html += '<span class="muted">Too late to cancel or reschedule (less than ' + CANCELLATION_HOURS + " hours before the start).</span> ";
    }

    html += '<button type="button" class="btn btn-small" data-action="mark-completed" data-id="' + id + '">Mark as completed</button>';
  }

  if (booking.status === "completed") {
    html += '<a class="btn btn-small" href="receipt.html?booking=' + id + '">View receipt</a>';
    if (findReviewForBooking(id) === null) {
      html += '<button type="button" class="btn btn-small" data-action="toggle-review" data-id="' + id + '">Rate and review</button>';
    }
  }

  if (booking.status === "cancelled" && info.payment !== null) {
    html += '<a class="btn btn-small" href="receipt.html?booking=' + id + '">View receipt</a>';
  }
  return html;
}

function buildBookingCard(info) {
  const booking = info.booking;
  const sportName = info.category !== null ? info.category.name : "";
  const complexText = info.complex !== null ? info.complex.name + ", " + info.complex.location : "";

  let paymentLine = "Payment: not paid yet";
  if (info.payment !== null) {
    paymentLine = "Payment: " + (info.payment.status === "refunded" ? "refunded" : "paid with " + escapeHtml(info.payment.method));
  } else if (booking.status === "cancelled") {
    paymentLine = "Payment: none taken";
  }

  let html =
    '<div class="card booking-card">' +
      '<div class="booking-header">' +
        "<h3>" + escapeHtml(info.facility.name) + "</h3>" +
        getStatusBadge(booking.status) +
      "</div>" +
      '<p class="muted">Booking #' + booking.booking_id + ", " + escapeHtml(sportName) + " at " + escapeHtml(complexText) + "</p>" +
      "<p><strong>Date:</strong> " + formatDate(info.slot.date) + "<br>" +
        "<strong>Time:</strong> " + formatTimeRange(info.slot) + "<br>" +
        "<strong>Price:</strong> " + formatPrice(info.slot.price) + "<br>" +
        paymentLine + "</p>";

  const review = findReviewForBooking(booking.booking_id);
  if (review !== null) {
    html += '<p><strong>Your review:</strong> <span class="stars">' + stars(review.rating) + "</span><br>" + escapeHtml(review.comment) + "</p>";
  }

  html += '<div class="booking-actions">' + buildActions(info) + "</div>";

  if (booking.status === "confirmed" && canChange(info)) {
    html += buildReschedulePanel(info);
  }
  if (booking.status === "completed" && review === null) {
    html += buildReviewPanel(info);
  }
  return html + "</div>";
}

function showBookings() {
  const bookings = getData("bookings");
  const mine = [];
  for (let i = 0; i < bookings.length; i++) {
    if (bookings[i].customer_id === currentUser.user_id) {
      mine.push(bookings[i]);
    }
  }
  mine.sort(function (a, b) {
    return b.booking_id - a.booking_id;
  });

  let html = "";
  for (let i = 0; i < mine.length; i++) {
    const info = getBookingInfo(mine[i]);
    if (info.slot === null || info.facility === null) {
      continue;
    }
    html += buildBookingCard(info);
  }

  if (html === "") {
    html = '<div class="card"><p>You have no bookings yet.</p>' +
      '<a class="btn btn-primary" href="facilities.html">Find a facility</a></div>';
  }
  bookingList.innerHTML = html;
}

function cancelBooking(bookingId) {
  const booking = getOwnBooking(bookingId);
  if (booking === null || (booking.status !== "pending" && booking.status !== "confirmed")) {
    return;
  }
  const info = getBookingInfo(booking);

  if (booking.status === "confirmed" && !canChange(info)) {
    showPageMessage("Too late to cancel: the slot starts in less than " + CANCELLATION_HOURS + " hours.", "error");
    return;
  }
  if (!confirm("Do you really want to cancel this booking?")) {
    return;
  }

  updateById("bookings", "booking_id", bookingId, { status: "cancelled" });
  if (info.slot.status === "booked") {
    updateById("slots", "slot_id", info.slot.slot_id, { status: "available" });
  }
  let text = "Booking cancelled.";
  if (info.payment !== null) {
    updateById("payments", "payment_id", info.payment.payment_id, { status: "refunded" });
    text = "Booking cancelled. The payment is refunded.";
  }
  showBookings();
  showPageMessage(text, "success");
}

function rescheduleBooking(bookingId) {
  const messageId = "reschedule-message-" + bookingId;
  const selectId = "reschedule-select-" + bookingId;
  hideMessage(messageId);
  clearError(selectId);

  if (!checkRequired(selectId, "New slot")) {
    return;
  }

  const booking = getOwnBooking(bookingId);
  if (booking === null || booking.status !== "confirmed") {
    return;
  }
  const info = getBookingInfo(booking);
  if (!canChange(info)) {
    showMessage(messageId, "Too late to reschedule: the slot starts in less than " + CANCELLATION_HOURS + " hours.", "error");
    return;
  }

  const newSlotId = Number(document.getElementById(selectId).value);
  const newSlot = findById("slots", "slot_id", newSlotId);
  if (newSlot === null || newSlot.status !== "available" || newSlot.facility_id !== info.slot.facility_id ||
      newSlot.price !== info.slot.price || isSlotInPast(newSlot)) {
    showMessage(messageId, "That slot is no longer available. Please choose another one.", "error");
    return;
  }

  updateById("slots", "slot_id", info.slot.slot_id, { status: "available" });
  updateById("slots", "slot_id", newSlotId, { status: "booked" });
  updateById("bookings", "booking_id", bookingId, { slot_id: newSlotId });

  showBookings();
  showPageMessage("Booking rescheduled to " + formatDate(newSlot.date) + ", " + formatTimeRange(newSlot) + ".", "success");
}

function markCompleted(bookingId) {
  const booking = getOwnBooking(bookingId);
  if (booking === null || booking.status !== "confirmed") {
    return;
  }
  updateById("bookings", "booking_id", bookingId, { status: "completed" });
  showBookings();
  showPageMessage("Booking marked as completed. You can now rate and review it.", "success");
}

function saveReview(bookingId) {
  const ratingId = "rating-" + bookingId;
  const commentId = "comment-" + bookingId;
  const messageId = "review-message-" + bookingId;
  hideMessage(messageId);
  clearError(ratingId);
  clearError(commentId);

  let isValid = true;
  if (!checkRequired(ratingId, "Rating")) {
    isValid = false;
  }
  const comment = document.getElementById(commentId).value.trim();
  if (comment.length > 200) {
    showError(commentId, "Comment must be 200 characters or less.");
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const booking = getOwnBooking(bookingId);
  if (booking === null || booking.status !== "completed" || findReviewForBooking(bookingId) !== null) {
    showMessage(messageId, "This booking cannot be reviewed.", "error");
    return;
  }

  const reviews = getData("reviews");
  reviews.push({
    review_id: getNextId(reviews, "review_id"),
    booking_id: bookingId,
    customer_id: currentUser.user_id,
    rating: Number(document.getElementById(ratingId).value),
    comment: comment
  });
  saveData("reviews", reviews);

  showBookings();
  showPageMessage("Thank you! Your review was saved.", "success");
}

bookingList.addEventListener("click", function (event) {
  const action = event.target.getAttribute("data-action");
  if (action === null) {
    return;
  }
  const bookingId = Number(event.target.getAttribute("data-id"));

  if (action === "cancel") {
    cancelBooking(bookingId);
  } else if (action === "toggle-reschedule") {
    togglePanel("reschedule-panel-" + bookingId);
  } else if (action === "confirm-reschedule") {
    rescheduleBooking(bookingId);
  } else if (action === "mark-completed") {
    markCompleted(bookingId);
  } else if (action === "toggle-review") {
    togglePanel("review-panel-" + bookingId);
  } else if (action === "save-review") {
    saveReview(bookingId);
  }
});

if (currentUser !== null) {
  showBookings();
}
