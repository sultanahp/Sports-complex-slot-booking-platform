const currentUser = requireRole(["manager"]);
const facilityForm = document.getElementById("facility-form");

let editingFacilityId = null;

function fillFormLists() {
  const sportSelect = document.getElementById("facility-sport");
  const categories = getData("sport_categories");
  for (let i = 0; i < categories.length; i++) {
    const option = document.createElement("option");
    option.value = categories[i].category_id;
    option.textContent = categories[i].name;
    sportSelect.appendChild(option);
  }

  const complexSelect = document.getElementById("facility-complex");
  const complexes = getMyComplexes(currentUser);
  for (let i = 0; i < complexes.length; i++) {
    const option = document.createElement("option");
    option.value = complexes[i].complex_id;
    option.textContent = complexes[i].name + ", " + complexes[i].location;
    complexSelect.appendChild(option);
  }
  if (complexes.length === 1) {
    complexSelect.value = complexes[0].complex_id;
  }
}

function showFacilityTable() {
  const facilities = getMyFacilities(currentUser);
  const box = document.getElementById("facility-table");

  if (facilities.length === 0) {
    box.innerHTML = '<p class="empty-message">You have no facilities yet. Use the form above to add one.</p>';
    return;
  }
  let rows = "";
  for (let i = 0; i < facilities.length; i++) {
    const facility = facilities[i];
    const category = findById("sport_categories", "category_id", facility.category_id);
    const complex = findById("sports_complexes", "complex_id", facility.complex_id);
    const statusBadge = facility.status === "active"
      ? '<span class="badge badge-green">Open for booking</span>'
      : '<span class="badge badge-red">Under maintenance</span>';
    rows += "<tr>" +
      "<td>" + escapeHtml(facility.name) + "<small>" + escapeHtml(facility.description) + "</small></td>" +
      "<td>" + escapeHtml(category !== null ? category.name : "-") + "</td>" +
      "<td>" + escapeHtml(complex !== null ? complex.name : "-") + "</td>" +
      "<td>" + statusBadge + "</td>" +
      '<td><button type="button" class="btn btn-small" data-action="edit" data-id="' + facility.facility_id + '">Edit</button></td>' +
      "</tr>";
  }
  box.innerHTML =
    "<table><thead><tr><th>Facility</th><th>Sport</th><th>Complex</th><th>Status</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

function startEdit(facilityId) {
  const facility = findById("facilities", "facility_id", facilityId);
  if (facility === null || !isMyComplex(currentUser, facility.complex_id)) {
    return;
  }
  editingFacilityId = facilityId;
  clearAllErrors("facility-form");
  document.getElementById("facility-name").value = facility.name;
  document.getElementById("facility-sport").value = facility.category_id;
  document.getElementById("facility-complex").value = facility.complex_id;
  document.getElementById("facility-description").value = facility.description;
  document.getElementById("facility-image").value = facility.image || "";
  document.getElementById("form-title").textContent = "Edit facility";
  document.getElementById("save-btn").textContent = "Save changes";
  document.getElementById("cancel-edit-btn").classList.remove("hidden");
  window.scrollTo(0, 0);
}

function stopEdit() {
  editingFacilityId = null;
  facilityForm.reset();
  clearAllErrors("facility-form");
  document.getElementById("form-title").textContent = "Add a new facility";
  document.getElementById("save-btn").textContent = "Add facility";
  document.getElementById("cancel-edit-btn").classList.add("hidden");
  const complexes = getMyComplexes(currentUser);
  if (complexes.length === 1) {
    document.getElementById("facility-complex").value = complexes[0].complex_id;
  }
}

facilityForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("facility-form");
  hideMessage("page-message");

  let isValid = true;
  if (!checkMinLength("facility-name", "Facility name", 3)) {
    isValid = false;
  }
  if (!checkRequired("facility-sport", "Sport")) {
    isValid = false;
  }
  if (!checkRequired("facility-complex", "Sports complex")) {
    isValid = false;
  }
  if (!checkMinLength("facility-description", "Description", 10)) {
    isValid = false;
  }
  const image = document.getElementById("facility-image").value.trim();
  if (image !== "" && !/\.(jpg|jpeg|png|gif|webp|svg)$/i.test(image)) {
    showError("facility-image", "Use a picture file name ending in .jpg, .jpeg, .png, .gif, .webp or .svg.");
    isValid = false;
  }
  if (!isValid) {
    return;
  }

  const complexId = Number(document.getElementById("facility-complex").value);
  if (!isMyComplex(currentUser, complexId)) {
    showError("facility-complex", "Please choose one of your own sports complexes.");
    return;
  }

  const details = {
    complex_id: complexId,
    category_id: Number(document.getElementById("facility-sport").value),
    name: document.getElementById("facility-name").value.trim(),
    description: document.getElementById("facility-description").value.trim(),
    image: image
  };

  if (editingFacilityId === null) {
    const facilities = getData("facilities");
    details.facility_id = getNextId(facilities, "facility_id");
    details.status = "active";
    facilities.push(details);
    saveData("facilities", facilities);
    showPageMessage("Facility added. Now add its slots on the Manage slots page.", "success");
  } else {
    updateById("facilities", "facility_id", editingFacilityId, details);
    showPageMessage("Facility updated.", "success");
  }
  stopEdit();
  showFacilityTable();
});

document.getElementById("cancel-edit-btn").addEventListener("click", stopEdit);

document.getElementById("facility-table").addEventListener("click", function (event) {
  if (event.target.getAttribute("data-action") === "edit") {
    startEdit(Number(event.target.getAttribute("data-id")));
  }
});

if (currentUser !== null && checkHasComplex(currentUser)) {
  fillFormLists();
  showFacilityTable();
}
