const currentUser = requireRole(["customer"]);

function fillFilterLists() {
  const sportSelect = document.getElementById("sport");
  const categories = getData("sport_categories");
  for (let i = 0; i < categories.length; i++) {
    const option = document.createElement("option");
    option.value = categories[i].category_id;
    option.textContent = categories[i].name;
    sportSelect.appendChild(option);
  }

  const locationSelect = document.getElementById("location");
  const complexes = getData("sports_complexes");
  const seen = [];
  for (let i = 0; i < complexes.length; i++) {
    const place = complexes[i].location;
    if (seen.indexOf(place) === -1) {
      seen.push(place);
      const option = document.createElement("option");
      option.value = place;
      option.textContent = place;
      locationSelect.appendChild(option);
    }
  }
}

function showFacilities() {
  const searchText = document.getElementById("search-text").value.trim().toLowerCase();
  const sportId = document.getElementById("sport").value;
  const location = document.getElementById("location").value;
  const maxPriceText = document.getElementById("max-price").value.trim();

  const facilities = getData("facilities");
  let html = "";
  let count = 0;

  for (let i = 0; i < facilities.length; i++) {
    const facility = facilities[i];
    const complex = findById("sports_complexes", "complex_id", facility.complex_id);
    const category = findById("sport_categories", "category_id", facility.category_id);
    const openInfo = getOpenSlotInfo(facility.facility_id);

    const complexName = complex !== null ? complex.name : "";
    const complexLocation = complex !== null ? complex.location : "";
    const sportName = category !== null ? category.name : "";

    if (searchText !== "" && (facility.name + " " + complexName).toLowerCase().indexOf(searchText) === -1) {
      continue;
    }
    if (sportId !== "" && String(facility.category_id) !== sportId) {
      continue;
    }
    if (location !== "" && complexLocation !== location) {
      continue;
    }
    if (maxPriceText !== "" && (openInfo.minPrice === null || openInfo.minPrice > Number(maxPriceText))) {
      continue;
    }

    let priceLine = "No open slots right now";
    if (openInfo.minPrice !== null) {
      priceLine = "From " + formatPrice(openInfo.minPrice) + " per slot, " + openInfo.count + " open slot(s)";
    }
    let button = '<a class="btn btn-primary" href="facility-details.html?id=' + facility.facility_id + '">View details and book</a>';
    if (facility.status !== "active") {
      priceLine = "Not open for booking right now";
      button = '<span class="badge badge-red">Under maintenance</span>';
    }

    html +=
      '<div class="card facility-card">' +
        getFacilityPhotoHtml(facility, category, "") +
        "<h3>" + escapeHtml(facility.name) + "</h3>" +
        '<p class="muted">' + escapeHtml(sportName) + " at " + escapeHtml(complexName) + ", " + escapeHtml(complexLocation) + "</p>" +
        "<p>" + escapeHtml(facility.description) + "</p>" +
        "<p><strong>" + priceLine + "</strong></p>" +
        button +
      "</div>";
    count++;
  }

  if (count === 0) {
    html = '<p class="empty-message">No facilities match your search. Try clearing the filters.</p>';
  }
  document.getElementById("facility-list").innerHTML = html;
  document.getElementById("result-count").textContent = count + " facility(ies) found";
}

document.getElementById("filter-form").addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("filter-form");

  if (document.getElementById("max-price").value.trim() !== "") {
    if (!checkPositiveNumber("max-price", "Maximum price")) {
      return;
    }
  }
  showFacilities();
});

document.getElementById("clear-btn").addEventListener("click", function () {
  document.getElementById("filter-form").reset();
  clearAllErrors("filter-form");
  showFacilities();
});

if (currentUser !== null) {
  fillFilterLists();
  showFacilities();
}
