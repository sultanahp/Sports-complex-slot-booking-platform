/* =====================================================
   js/admin/admin-reports.js  (Owner: Member 3)
   Revenue report (daily, monthly or yearly) and the list of all bookings.
   ===================================================== */

const currentUser = requireRole(["admin"]);
const filterForm = document.getElementById("booking-filter-form");

/* ---------- Revenue report ---------- */

/* Turns a payment time into a group name: "2026-11-05", "2026-11" or "2026" */
function getPeriodKey(isoText, period) {
  const date = new Date(isoText);
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  if (period === "yearly") {
    return year;
  }
  if (period === "monthly") {
    return year + "-" + month;
  }
  return year + "-" + month + "-" + day;
}

function showRevenue() {
  const period = document.getElementById("report-period").value;
  const payments = getData("payments");
  const totals = {};          // revenue for each period
  const counts = {};          // number of payments for each period
  let grandTotal = 0;
  let paymentCount = 0;

  for (let i = 0; i < payments.length; i++) {
    if (payments[i].status !== "paid") {
      continue;               // refunded payments are not revenue
    }
    const key = getPeriodKey(payments[i].paid_at, period);
    totals[key] = (totals[key] || 0) + payments[i].amount;
    counts[key] = (counts[key] || 0) + 1;
    grandTotal += payments[i].amount;
    paymentCount++;
  }

  document.getElementById("revenue-total").innerHTML =
    "<strong>Total revenue: " + formatPrice(grandTotal) + "</strong> from " + paymentCount + " payment(s)";

  const keys = Object.keys(totals).sort().reverse();       // newest period first
  if (keys.length === 0) {
    document.getElementById("revenue-table").innerHTML = '<p class="empty-message">No paid bookings yet.</p>';
    return;
  }

  let highest = 0;
  for (let i = 0; i < keys.length; i++) {
    if (totals[keys[i]] > highest) {
      highest = totals[keys[i]];
    }
  }

  let rows = "";
  for (let i = 0; i < keys.length; i++) {
    const width = Math.round(totals[keys[i]] / highest * 100);
    rows += "<tr>" +
      "<td>" + keys[i] + "</td>" +
      "<td>" + counts[keys[i]] + "</td>" +
      "<td>" + formatPrice(totals[keys[i]]) + "</td>" +
      '<td><div class="bar"><span style="width: ' + width + '%"></span></div></td>' +
      "</tr>";
  }
  document.getElementById("revenue-table").innerHTML =
    "<table><thead><tr><th>Period</th><th>Payments</th><th>Revenue</th><th></th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

/* ---------- All bookings ---------- */

function getPaymentText(payment) {
  if (payment === null) {
    return "Not paid";
  }
  return payment.status === "refunded" ? "Refunded" : "Paid (" + payment.method + ")";
}

function showBookings() {
  const searchText = document.getElementById("booking-search").value.trim().toLowerCase();
  const status = document.getElementById("booking-status").value;

  const bookings = getData("bookings");
  const infos = [];
  for (let i = 0; i < bookings.length; i++) {
    const info = getBookingInfo(bookings[i]);
    if (info.slot !== null && info.facility !== null) {
      infos.push(info);
    }
  }
  infos.sort(function (a, b) {
    return b.booking.booking_id - a.booking.booking_id;      // newest first
  });

  let rows = "";
  let count = 0;
  for (let i = 0; i < infos.length; i++) {
    const info = infos[i];
    const name = getBookingCustomerName(info.booking);
    const complexName = info.complex !== null ? info.complex.name : "-";

    const text = ("#" + info.booking.booking_id + " " + name + " " + info.facility.name + " " + complexName).toLowerCase();
    if (searchText !== "" && text.indexOf(searchText) === -1) {
      continue;
    }
    if (status !== "" && info.booking.status !== status) {
      continue;
    }
    rows += "<tr>" +
      "<td>#" + info.booking.booking_id + "</td>" +
      "<td>" + escapeHtml(name) + "</td>" +
      "<td>" + escapeHtml(info.facility.name) + "<small>" + escapeHtml(complexName) + "</small></td>" +
      "<td>" + formatDate(info.slot.date) + "<small>" + formatTimeRange(info.slot) + "</small></td>" +
      "<td>" + formatPrice(info.slot.price) + "</td>" +
      "<td>" + getStatusBadge(info.booking.status) + "</td>" +
      "<td>" + getPaymentText(info.payment) + "</td>" +
      "</tr>";
    count++;
  }

  document.getElementById("result-count").textContent = count + " booking(s) found";
  if (count === 0) {
    document.getElementById("booking-table").innerHTML = '<p class="empty-message">No bookings match your search.</p>';
    return;
  }
  document.getElementById("booking-table").innerHTML =
    "<table><thead><tr><th>Booking</th><th>Customer</th><th>Facility</th><th>Date and time</th><th>Price</th><th>Status</th><th>Payment</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

filterForm.addEventListener("submit", function (event) {
  event.preventDefault();
  showBookings();
});

document.getElementById("clear-btn").addEventListener("click", function () {
  filterForm.reset();
  showBookings();
});

document.getElementById("report-period").addEventListener("change", showRevenue);

if (currentUser !== null) {
  showRevenue();
  showBookings();
}
