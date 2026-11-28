/* =====================================================
   js/common/layout.js  (Owner: Member 1)
   Builds the navbar, sidebar and footer on every page.

   A page only needs these empty placeholders:
     <header id="site-header"></header>
     <aside id="sidebar" class="sidebar"></aside>   (dashboard pages only)
     <footer id="site-footer"></footer>
   ===================================================== */

/* Sidebar menu for each role. path = folder/file inside "pages/" */
const MENUS = {
  customer: [
    { label: "Dashboard",       path: "customer/customer-dashboard.html" },
    { label: "Find facilities", path: "customer/facilities.html" },
    { label: "My bookings",     path: "customer/my-bookings.html" },
    { label: "My profile",      path: "common/profile.html" }
  ],
  manager: [
    { label: "Dashboard",         path: "manager/manager-dashboard.html" },
    { label: "Manage facilities", path: "manager/manage-facilities.html" },
    { label: "Manage slots",      path: "manager/manage-slots.html" },
    { label: "Front desk",        path: "manager/front-desk.html" },
    { label: "Maintenance",       path: "manager/maintenance.html" },
    { label: "My profile",        path: "common/profile.html" }
  ],
  admin: [
    { label: "Dashboard",  path: "admin/admin-dashboard.html" },
    { label: "Users",      path: "admin/admin-users.html" },
    { label: "Categories", path: "admin/admin-categories.html" },
    { label: "Reports",    path: "admin/admin-reports.html" },
    { label: "My profile", path: "common/profile.html" }
  ]
};

/* File name of the page that is open now, e.g. "login.html" */
function getCurrentPageName() {
  const name = window.location.pathname.split("/").pop();
  if (name === "") {
    return "index.html";
  }
  return name;
}

/* Adds class "active" to the link that points to the open page */
function markActiveLinks(containerSelector) {
  const links = document.querySelectorAll(containerSelector + " a");
  const currentPage = getCurrentPageName();
  for (let i = 0; i < links.length; i++) {
    const linkFile = links[i].getAttribute("href").split("/").pop();
    if (linkFile === currentPage) {
      links[i].classList.add("active");
    }
  }
}

function buildNavbar() {
  const header = document.getElementById("site-header");
  if (header === null) {
    return;
  }
  const root = getRoot();
  const user = getLoggedInUser();

  let links = '<a href="' + root + 'index.html">Home</a>';
  if (user === null) {
    // Visitor menu
    links += '<a href="' + root + 'pages/common/login.html">Login</a>';
    links += '<a href="' + root + 'pages/common/signup.html">Sign up</a>';
  } else {
    // Logged-in menu
    links += '<a href="' + getRoleHomePage(user.role) + '">Dashboard</a>';
    links += '<a href="' + root + 'pages/common/profile.html">Profile</a>';
    links += '<span class="nav-user">' + escapeHtml(user.name) + " (" + user.role + ")</span>";
    links += '<button id="logout-btn" type="button" class="btn btn-small btn-white">Logout</button>';
  }

  header.innerHTML =
    '<nav class="navbar">' +
      '<a class="brand" href="' + root + 'index.html">Sports Complex Booking</a>' +
      '<div class="nav-links">' + links + "</div>" +
    "</nav>";

  markActiveLinks(".nav-links");

  const logoutButton = document.getElementById("logout-btn");
  if (logoutButton !== null) {
    logoutButton.addEventListener("click", logoutUser);
  }
}

function buildSidebar() {
  const sidebar = document.getElementById("sidebar");
  const user = getLoggedInUser();
  if (sidebar === null || user === null) {
    return;
  }
  const menu = MENUS[user.role];
  let html = '<h3 class="sidebar-title">' + user.role + " menu</h3>";
  for (let i = 0; i < menu.length; i++) {
    html += '<a href="' + getRoot() + "pages/" + menu[i].path + '">' + menu[i].label + "</a>";
  }
  sidebar.innerHTML = html;
  markActiveLinks("#sidebar");
}

function buildFooter() {
  const footer = document.getElementById("site-footer");
  if (footer === null) {
    return;
  }
  footer.innerHTML = "<p>&nbsp;</p>";   // footer text removed, colour bar stays
}

// Build the layout when the page loads this file
buildNavbar();
buildSidebar();
buildFooter();
