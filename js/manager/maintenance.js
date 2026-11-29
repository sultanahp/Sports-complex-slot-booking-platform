const currentUser = requireRole(["manager"]);
const maintenanceForm = document.getElementById("maintenance-form");
const requestTable = document.getElementById("request-table");

function fillFacilityList() {
  const select = document.getElementById("maint-facility");
  const facilities = getMyFacilities(currentUser);
  for (let i = 0; i < facilities.length; i++) {
    const option = document.createElement("option");
    option.value = facilities[i].facility_id;
    option.textContent = facilities[i].name;
    select.appendChild(option);
  }
}

function showRequestTable() {
  const facilities = getMyFacilities(currentUser);
  const facilityIds = [];
  for (let i = 0; i < facilities.length; i++) {
    facilityIds.push(facilities[i].facility_id);
  }

  const allRequests = getData("maintenance_requests");
  const requests = [];
  for (let i = 0; i < allRequests.length; i++) {
    if (facilityIds.indexOf(allRequests[i].facility_id) !== -1) {
      requests.push(allRequests[i]);
    }
  }
  requests.sort(function (a, b) {
    return b.request_id - a.request_id;
  });

  if (requests.length === 0) {
    requestTable.innerHTML = '<p class="empty-message">No maintenance requests yet.</p>';
    return;
  }

  let rows = "";
  for (let i = 0; i < requests.length; i++) {
    const request = requests[i];
    const facility = findById("facilities", "facility_id", request.facility_id);
    const reporter = findById("users", "user_id", request.reported_by);
    const isOpen = request.status === "open";
    const badge = isOpen
      ? '<span class="badge badge-red">Open</span>'
      : '<span class="badge badge-green">Resolved</span>';
    const action = isOpen
      ? '<button type="button" class="btn btn-primary btn-small" data-action="resolve" data-id="' + request.request_id + '">Mark repaired and reopen</button>'
      : "";
    rows += "<tr>" +
      "<td>#" + request.request_id + "</td>" +
      "<td>" + escapeHtml(facility !== null ? facility.name : "-") + "</td>" +
      "<td>" + escapeHtml(request.description) + "</td>" +
      "<td>" + escapeHtml(reporter !== null ? reporter.name : "-") + "</td>" +
      "<td>" + badge + "</td>" +
      "<td>" + action + "</td>" +
      "</tr>";
  }
  requestTable.innerHTML =
    "<table><thead><tr><th>Request</th><th>Facility</th><th>Problem</th><th>Reported by</th><th>Status</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

maintenanceForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("maintenance-form");
  hideMessage("page-message");

  let isValid = true;
  if (!checkRequired("maint-facility", "Facility")) {
    isValid = false;
  }
  if (!checkMinLength("maint-description", "Problem description", 5)) {
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const facilityId = Number(document.getElementById("maint-facility").value);
  const facility = findById("facilities", "facility_id", facilityId);
  if (facility === null || !isMyComplex(currentUser, facility.complex_id)) {
    showError("maint-facility", "Please choose one of your own facilities.");
    return;
  }

  const requests = getData("maintenance_requests");
  requests.push({
    request_id: getNextId(requests, "request_id"),
    facility_id: facilityId,
    reported_by: currentUser.user_id,
    description: document.getElementById("maint-description").value.trim(),
    status: "open"
  });
  saveData("maintenance_requests", requests);

  updateById("facilities", "facility_id", facilityId, { status: "maintenance" });

  maintenanceForm.reset();
  showRequestTable();
  showPageMessage(facility.name + " is now closed for booking until the repair is marked as done.", "success");
});

requestTable.addEventListener("click", function (event) {
  if (event.target.getAttribute("data-action") !== "resolve") {
    return;
  }
  const requestId = Number(event.target.getAttribute("data-id"));
  const request = findById("maintenance_requests", "request_id", requestId);
  if (request === null || request.status !== "open") {
    return;
  }
  const facility = findById("facilities", "facility_id", request.facility_id);
  if (facility === null || !isMyComplex(currentUser, facility.complex_id)) {
    return;
  }

  updateById("maintenance_requests", "request_id", requestId, { status: "resolved" });

  const requests = getData("maintenance_requests");
  let otherOpen = false;
  for (let i = 0; i < requests.length; i++) {
    if (requests[i].facility_id === facility.facility_id && requests[i].status === "open") {
      otherOpen = true;
    }
  }

  let text = "Request closed. " + facility.name + " stays closed because another request is still open.";
  if (!otherOpen) {
    updateById("facilities", "facility_id", facility.facility_id, { status: "active" });
    text = "Repair done. " + facility.name + " is open for booking again.";
  }
  showRequestTable();
  showPageMessage(text, "success");
});

if (currentUser !== null && checkHasComplex(currentUser)) {
  fillFacilityList();
  showRequestTable();
}
