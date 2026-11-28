/* =====================================================
   js/admin/admin-categories.js  (Owner: Member 3)
   Manage the sports categories: add, rename and delete.
   A category that is used by a facility cannot be deleted.
   ===================================================== */

const currentUser = requireRole(["admin"]);
const categoryForm = document.getElementById("category-form");
const categoryTable = document.getElementById("category-table");

let editingCategoryId = null;      // null = adding a new category

function countFacilities(categoryId) {
  const facilities = getData("facilities");
  let count = 0;
  for (let i = 0; i < facilities.length; i++) {
    if (facilities[i].category_id === categoryId) {
      count++;
    }
  }
  return count;
}

function showCategoryTable() {
  const categories = getData("sport_categories");
  if (categories.length === 0) {
    categoryTable.innerHTML = '<p class="empty-message">There are no categories yet.</p>';
    return;
  }
  let rows = "";
  for (let i = 0; i < categories.length; i++) {
    const id = categories[i].category_id;
    rows += "<tr>" +
      "<td>" + id + "</td>" +
      "<td>" + escapeHtml(categories[i].name) + "</td>" +
      "<td>" + countFacilities(id) + "</td>" +
      "<td>" +
        '<button type="button" class="btn btn-small" data-action="edit" data-id="' + id + '">Edit</button>' +
        '<button type="button" class="btn btn-small" data-action="delete" data-id="' + id + '">Delete</button>' +
      "</td>" +
      "</tr>";
  }
  categoryTable.innerHTML =
    "<table><thead><tr><th>ID</th><th>Category</th><th>Facilities</th><th>Actions</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>";
}

function startEdit(categoryId) {
  const category = findById("sport_categories", "category_id", categoryId);
  if (category === null) {
    return;
  }
  editingCategoryId = categoryId;
  clearAllErrors("category-form");
  document.getElementById("category-name").value = category.name;
  document.getElementById("form-title").textContent = "Rename category";
  document.getElementById("save-btn").textContent = "Save changes";
  document.getElementById("cancel-edit-btn").classList.remove("hidden");
  window.scrollTo(0, 0);
}

function stopEdit() {
  editingCategoryId = null;
  categoryForm.reset();
  clearAllErrors("category-form");
  document.getElementById("form-title").textContent = "Add a category";
  document.getElementById("save-btn").textContent = "Add category";
  document.getElementById("cancel-edit-btn").classList.add("hidden");
}

categoryForm.addEventListener("submit", function (event) {
  event.preventDefault();
  clearAllErrors("category-form");
  hideMessage("page-message");

  // Step 1: validate
  if (!checkMinLength("category-name", "Category name", 3)) {
    return;
  }
  const name = document.getElementById("category-name").value.trim();

  // Step 2: the name must be new (upper and lower case letters are treated the same)
  const categories = getData("sport_categories");
  for (let i = 0; i < categories.length; i++) {
    if (categories[i].name.toLowerCase() === name.toLowerCase() && categories[i].category_id !== editingCategoryId) {
      showError("category-name", "This category already exists.");
      return;
    }
  }

  // Step 3: add or rename
  if (editingCategoryId === null) {
    categories.push({ category_id: getNextId(categories, "category_id"), name: name });
    saveData("sport_categories", categories);
    showPageMessage("Category added.", "success");
  } else {
    updateById("sport_categories", "category_id", editingCategoryId, { name: name });
    showPageMessage("Category renamed.", "success");
  }
  stopEdit();
  showCategoryTable();
});

categoryTable.addEventListener("click", function (event) {
  const action = event.target.getAttribute("data-action");
  if (action === null) {
    return;
  }
  const categoryId = Number(event.target.getAttribute("data-id"));

  if (action === "edit") {
    startEdit(categoryId);
  } else if (action === "delete") {
    const used = countFacilities(categoryId);
    if (used > 0) {
      showPageMessage("This category cannot be deleted: " + used + " facility(ies) use it.", "error");
      return;
    }
    if (!confirm("Delete this category?")) {
      return;
    }
    const categories = getData("sport_categories");
    const remaining = [];
    for (let i = 0; i < categories.length; i++) {
      if (categories[i].category_id !== categoryId) {
        remaining.push(categories[i]);
      }
    }
    saveData("sport_categories", remaining);
    if (editingCategoryId === categoryId) {
      stopEdit();
    }
    showCategoryTable();
    showPageMessage("Category deleted.", "success");
  }
});

document.getElementById("cancel-edit-btn").addEventListener("click", stopEdit);

if (currentUser !== null) {
  showCategoryTable();
}
