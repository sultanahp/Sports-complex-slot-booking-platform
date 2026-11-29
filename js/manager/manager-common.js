function showPageMessage(text, type) {
  showMessage("page-message", text, type);
  window.scrollTo(0, 0);
}

function getMyComplexes(user) {
  const complexes = getData("sports_complexes");
  const mine = [];
  for (let i = 0; i < complexes.length; i++) {
    if (complexes[i].manager_id === user.user_id) {
      mine.push(complexes[i]);
    }
  }
  return mine;
}

function isMyComplex(user, complexId) {
  const mine = getMyComplexes(user);
  for (let i = 0; i < mine.length; i++) {
    if (mine[i].complex_id === complexId) {
      return true;
    }
  }
  return false;
}

function getMyFacilities(user) {
  const complexIds = [];
  const myComplexes = getMyComplexes(user);
  for (let i = 0; i < myComplexes.length; i++) {
    complexIds.push(myComplexes[i].complex_id);
  }
  const facilities = getData("facilities");
  const mine = [];
  for (let i = 0; i < facilities.length; i++) {
    if (complexIds.indexOf(facilities[i].complex_id) !== -1) {
      mine.push(facilities[i]);
    }
  }
  return mine;
}

function checkHasComplex(user) {
  if (getMyComplexes(user).length > 0) {
    return true;
  }
  document.getElementById("page-content").innerHTML =
    '<div class="card"><p>No sports complex is assigned to your account yet.</p>' +
    "<p>Please ask the admin to assign one (Admin, Users page).</p></div>";
  return false;
}

function getMyBookingInfos(user) {
  const facilityIds = [];
  const facilities = getMyFacilities(user);
  for (let i = 0; i < facilities.length; i++) {
    facilityIds.push(facilities[i].facility_id);
  }
  const bookings = getData("bookings");
  const result = [];
  for (let i = 0; i < bookings.length; i++) {
    const info = getBookingInfo(bookings[i]);
    if (info.slot === null || info.facility === null) {
      continue;
    }
    if (facilityIds.indexOf(info.facility.facility_id) !== -1) {
      result.push(info);
    }
  }
  result.sort(function (a, b) {
    return b.booking.booking_id - a.booking.booking_id;
  });
  return result;
}

function getManagedBooking(user, bookingId) {
  const booking = findById("bookings", "booking_id", bookingId);
  if (booking === null) {
    return null;
  }
  const info = getBookingInfo(booking);
  if (info.slot === null || info.facility === null || !isMyComplex(user, info.facility.complex_id)) {
    return null;
  }
  return info;
}

function getBookingCustomerName(booking) {
  const customer = findById("users", "user_id", booking.customer_id);
  if (customer !== null) {
    return customer.name;
  }
  if (booking.customer_id === null || booking.customer_id === undefined) {
    return booking.walk_in_name || "Walk-in customer";
  }
  return "Removed user";
}

function getBookingCustomerPhone(booking) {
  const customer = findById("users", "user_id", booking.customer_id);
  if (customer !== null) {
    return customer.phone;
  }
  return booking.walk_in_phone || "-";
}

function cancelBookingRecords(bookingId) {
  const booking = findById("bookings", "booking_id", bookingId);
  if (booking === null || (booking.status !== "pending" && booking.status !== "confirmed")) {
    return false;
  }
  updateById("bookings", "booking_id", bookingId, { status: "cancelled" });

  const slot = findById("slots", "slot_id", booking.slot_id);
  if (slot !== null && slot.status === "booked") {
    updateById("slots", "slot_id", slot.slot_id, { status: "available" });
  }
  const payment = findPaymentByBooking(bookingId);
  if (payment !== null && payment.status === "paid") {
    updateById("payments", "payment_id", payment.payment_id, { status: "refunded" });
  }
  return true;
}

function cancelBookingByStaff(user, bookingId) {
  const info = getManagedBooking(user, bookingId);
  if (info === null) {
    return { success: false, message: "Booking not found." };
  }
  if (info.booking.status !== "pending" && info.booking.status !== "confirmed") {
    return { success: false, message: "Only pending or confirmed bookings can be cancelled." };
  }
  cancelBookingRecords(bookingId);
  if (info.payment !== null) {
    return { success: true, message: "Booking #" + bookingId + " cancelled. The payment is refunded." };
  }
  return { success: true, message: "Booking #" + bookingId + " cancelled." };
}

function approveBooking(user, bookingId) {
  const info = getManagedBooking(user, bookingId);
  if (info === null) {
    return { success: false, message: "Booking not found." };
  }
  if (info.booking.status !== "pending") {
    return { success: false, message: "Only pending bookings can be approved." };
  }
  if (isSlotInPast(info.slot)) {
    return { success: false, message: "This slot has already started. Cancel the booking instead." };
  }
  const payments = getData("payments");
  payments.push({
    payment_id: getNextId(payments, "payment_id"),
    booking_id: bookingId,
    amount: info.slot.price,
    method: "Cash",
    status: "paid",
    paid_at: new Date().toISOString()
  });
  saveData("payments", payments);
  updateById("bookings", "booking_id", bookingId, { status: "confirmed" });
  return { success: true, message: "Booking #" + bookingId + " approved. Cash payment of " + formatPrice(info.slot.price) + " recorded." };
}

function checkInBooking(user, bookingId) {
  const info = getManagedBooking(user, bookingId);
  if (info === null) {
    return { success: false, message: "Booking not found." };
  }
  if (info.booking.status !== "confirmed") {
    return { success: false, message: "Only confirmed (paid) bookings can be checked in." };
  }
  updateById("bookings", "booking_id", bookingId, { status: "completed" });
  return { success: true, message: "Booking #" + bookingId + " checked in." };
}
