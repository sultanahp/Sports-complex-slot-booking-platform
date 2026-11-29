const currentUser = requireRole(["manager"]);
const slotForm = document.getElementById("slot-form");
const slotTable = document.getElementById("slot-table");

let editingSlotId = null;

function getSelectedFacilityId() {
  return Number(document.getElementById("slot-facility").value);
}

function fillFacilityList() {
  const select = document.getElementById("slot-facility");
  const facilities = getMyFacilities(currentUser);
  if (facilities.length === 0) {
    select.innerHTML = '<option value="">No facilities yet</option>';
    return;
  }
  for (let i = 0; i < facilities.length; i++) {
    const option = document.createElement("option");
    option.value = facilities[i].facility_id;
    option.textContent = facilities[i].name;
    select.appendChild(option);
  }
}

function getSlotStatusBadge(status) {
  if (status === "available") {
    return '<span class="badge badge-green">Available</span>';
  }
  if (status === "blocked") {
    return '<span class="badge badge-red">Blocked</span>';
  }
  return '<span class="badge badge-gray">Booked</span>';
}

function showSlotTable() {
  const facilityId = getSelectedFacilityId();
  if (facilityId === 0) {
    slotTable.innerHTML = '<p class="empty-message">Add a facility first (Manage facilities page).</p>';
    return;
  }

  const filterDate = document.getElementById("filter-date").value;
  const today = getDateString(0);
  const allSlots = getData("slots");
  const slots = [];
  for (let i = 0; i < allSlots.length; i++) {
    const slot = allSlots[i];
    if (slot.facility_id !== facilityId) {
      continue;
    }
    if (filterDate !== "" ? slot.date === filterDate : slot.date >= today) {
      slots.push(slot);
    }
  }
  slots.sort(function (a, b) {
    return (a.date + a.start_time) < (b.date + b.start_time) ? -1 : 1;
  });

  if (slots.length === 0) {
    slotTable.innerHTML = '<p class="empty-message">No slots to show. Add one with the form above.</p>';
    return;
  }

  let rows = "";
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    let actions = "";
    if (slot.status !== "booked") {
      actions += '<button type="button" class="btn btn-small" data-action="edit" data-id="' + slot.slot_id + '">Edit</button>';
      actions += slot.status === "available"
        ? '<button type="button" class="btn btn-small" data-action="block" data-id="' + slot.slot_id + '">Block</button>'
        : '<button type="button" class="btn btn-small" data-action="unblock" data-id="' + slot.slot_id + '">Unblock</button>';
    }
    rows += "<tr>" +
      "<td>" + formatDate(slot.date) + "</td>" +
      "<td>" + formatTimeRange(slot) + "</td>" +
      "<td>" + formatPrice(slot.price) + "</td>" +
      "<td>" + getSlotStatusBadge(slot.status) + "</td>" +
      "<td>" + actions + "</td>" +
      "</tr>";
  }
  slotTable.innerHTML =
    "<table><thead><tr><th>Date</th><th>Time</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

function startEdit(slotId) {
  const slot = findById("slots", "slot_id", slotId);
  if (slot === null || slot.status === "booked") {
    return;
  }
  editingSlotId = slotId;
  clearAllErrors("slot-form");
  hideMessage("form-message");
  document.getElementById("slot-date").value = slot.date;
  document.getElementById("slot-start").value = slot.start_time;
  document.getElementById("slot-end").value = slot.end_time;
  document.getElementById("slot-price").value = slot.price;
  document.getElementById("form-title").textContent = "Edit slot";
  document.getElementById("save-btn").textContent = "Save changes";
  document.getElementById("cancel-edit-btn").classList.remove("hidden");
}

function stopEdit() {
  editingSlotId = null;
  slotForm.reset();
  clearAllErrors("slot-form");
  document.getElementById("form-title").textContent = "Add a slot";
  document.getElementById("save-btn").textContent = "Add slot";
  document.getElementById("cancel-edit-btn").classList.add("hidden");
}

slotForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("slot-form");
  hideMessage("form-message");

  const facilityId = getSelectedFacilityId();
  if (facilityId === 0) {
    showMessage("form-message", "Please choose a facility first.", "error");
    return;
  }

  let isValid = true;
  if (!checkRequired("slot-date", "Date")) {
    isValid = false;
  }
  if (!checkRequired("slot-start", "Start time")) {
    isValid = false;
  }
  if (!checkRequired("slot-end", "End time")) {
    isValid = false;
  }
  if (!checkPositiveNumber("slot-price", "Price")) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const date = document.getElementById("slot-date").value;
  const start = document.getElementById("slot-start").value;
  const end = document.getElementById("slot-end").value;

  if (date < getDateString(0)) {
    showError("slot-date", "The date cannot be in the past.");
    isValid = false;
  }
  if (end <= start) {
    showError("slot-end", "End time must be after the start time.");
    isValid = false;
  }
  if (isValid && getSlotStart({ date: date, start_time: start }) <= new Date()) {
    showError("slot-start", "This start time has already passed.");
    isValid = false;
  }

  const allSlots = getData("slots");
  if (isValid) {
    for (let i = 0; i < allSlots.length; i++) {
      const other = allSlots[i];
      if (other.facility_id === facilityId && other.date === date && other.slot_id !== editingSlotId &&
          start < other.end_time && end > other.start_time) {
        showError("slot-start", "This time overlaps with the slot " + formatTimeRange(other) + ".");
        isValid = false;
        break;
      }
    }
  }
  if (!isValid) {
    return;
  }

  const price = Number(document.getElementById("slot-price").value);
  if (editingSlotId === null) {
    allSlots.push({
      slot_id: getNextId(allSlots, "slot_id"),
      facility_id: facilityId,
      date: date,
      start_time: start,
      end_time: end,
      price: price,
      status: "available"
    });
    saveData("slots", allSlots);
    showPageMessage("Slot added.", "success");
  } else {
    const slot = findById("slots", "slot_id", editingSlotId);
    if (slot === null || slot.status === "booked") {
      showMessage("form-message", "This slot has been booked and can no longer be changed.", "error");
      return;
    }
    updateById("slots", "slot_id", editingSlotId, { date: date, start_time: start, end_time: end, price: price });
    showPageMessage("Slot updated.", "success");
  }
  stopEdit();
  showSlotTable();
});

slotTable.addEventListener("click", function (event) {
  const action = event.target.getAttribute("data-action");
  if (action === null) {
    return;
  }
  const slotId = Number(event.target.getAttribute("data-id"));
  const slot = findById("slots", "slot_id", slotId);
  if (slot === null) {
    return;
  }

  if (action === "edit") {
    startEdit(slotId);
  } else if (action === "block" && slot.status === "available") {
    updateById("slots", "slot_id", slotId, { status: "blocked" });
    showSlotTable();
    showPageMessage("Slot blocked. Customers cannot book it.", "success");
  } else if (action === "unblock" && slot.status === "blocked") {
    updateById("slots", "slot_id", slotId, { status: "available" });
    showSlotTable();
    showPageMessage("Slot is available again.", "success");
  }
});

document.getElementById("cancel-edit-btn").addEventListener("click", stopEdit);
document.getElementById("slot-facility").addEventListener("change", function () {
  stopEdit();
  showSlotTable();
});
document.getElementById("filter-date").addEventListener("change", showSlotTable);

if (currentUser !== null && checkHasComplex(currentUser)) {
  document.getElementById("slot-date").min = getDateString(0);
  fillFacilityList();
  showSlotTable();
}
