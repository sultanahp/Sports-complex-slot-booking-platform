/* =====================================================
   js/common/storage.js  (Owner: Member 1)
   Reads and writes localStorage and loads demo data.

   IMPORTANT: localStorage is NOT a real database.
   It is small storage inside the browser, used here only
   for demonstration. Data stays in this browser only.

   Each "table" of the proposal is saved as an array under
   its own key. Field names (shared by all 3 members):

   users                 : user_id, name, email, phone, password, role
                           (role = "admin" | "manager" | "customer")
   sport_categories      : category_id, name
   sports_complexes      : complex_id, name, location, manager_id
   facilities            : facility_id, complex_id, category_id, name,
                           description, image, status ("active" | "maintenance")
   slots                 : slot_id, facility_id, date, start_time, end_time,
                           price, status ("available" | "blocked" | "booked")
   bookings              : booking_id, customer_id, slot_id, status, created_at
                           (status = "pending" | "confirmed" | "completed" | "cancelled")
                           pending = reserved, waiting for payment; confirmed = paid;
                           completed = customer has played (front desk check-in)
                           Walk-in bookings (made at the front desk) have customer_id = null
                           and also walk_in_name and walk_in_phone.
   payments              : payment_id, booking_id, amount, method, status, paid_at
                           (status = "paid" | "refunded")
   reviews               : review_id, booking_id, customer_id, rating, comment
   maintenance_requests  : request_id, facility_id, reported_by, description, status
                           (status = "open" | "resolved")

   Settings (not a table): saved with saveSetting(name, value) as "setting_<name>":
   cancellationHours (default 2) and currency (default "BDT").
   ===================================================== */

const TABLE_NAMES = [
  "users", "sport_categories", "sports_complexes", "facilities", "slots",
  "bookings", "payments", "reviews", "maintenance_requests"
];

/* Get a table (array) from localStorage. Returns [] if nothing is saved. */
function getData(key) {
  const text = localStorage.getItem(key);
  if (text === null) {
    return [];
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    return [];
  }
}

/* Save a table (array) into localStorage. */
function saveData(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

/* Next free id for a table. Example: getNextId(users, "user_id") */
function getNextId(list, idField) {
  let highest = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i][idField] > highest) {
      highest = list[i][idField];
    }
  }
  return highest + 1;
}

/* Find one record in a table by its id. Returns null if it is not found.
   The id must be a number.  Example: findById("facilities", "facility_id", 2) */
function findById(tableKey, idField, id) {
  const list = getData(tableKey);
  for (let i = 0; i < list.length; i++) {
    if (list[i][idField] === id) {
      return list[i];
    }
  }
  return null;
}

/* Change some fields of one record. Returns true if the record was found.
   Example: updateById("slots", "slot_id", 5, { status: "booked" }) */
function updateById(tableKey, idField, id, changes) {
  const list = getData(tableKey);
  for (let i = 0; i < list.length; i++) {
    if (list[i][idField] === id) {
      for (const field in changes) {
        list[i][field] = changes[field];
      }
      saveData(tableKey, list);
      return true;
    }
  }
  return false;
}

/* Simple system settings (not one of the 9 tables).
   Example: getSetting("cancellationHours", 2)  gives the saved value, or 2 if none is saved. */
function getSetting(name, defaultValue) {
  const saved = localStorage.getItem("setting_" + name);
  if (saved === null) {
    return defaultValue;
  }
  return saved;
}

function saveSetting(name, value) {
  localStorage.setItem("setting_" + name, String(value));
}

/* Date text like "2026-11-05", counted from today (used for demo slots). */
function getDateString(daysFromToday) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

/* Put sample data into localStorage (runs only once). */
function loadDemoData() {
  if (localStorage.getItem("demoDataLoaded") === "yes") {
    return;
  }

  // Demo accounts (passwords are plain text because this is only a demo)
  saveData("users", [
    { user_id: 1, name: "Demo Admin",    email: "admin@demo.com",    phone: "01700000001", password: "admin123",    role: "admin" },
    { user_id: 2, name: "Demo Manager",  email: "manager@demo.com",  phone: "01700000002", password: "manager123",  role: "manager" },
    { user_id: 3, name: "Demo Customer", email: "customer@demo.com", phone: "01700000003", password: "customer123", role: "customer" }
  ]);

  saveData("sport_categories", [
    { category_id: 1, name: "Futsal" },
    { category_id: 2, name: "Badminton" },
    { category_id: 3, name: "Turf Football" }
  ]);

  saveData("sports_complexes", [
    { complex_id: 1, name: "City Sports Complex", location: "Dhaka", manager_id: 2 }
  ]);

  saveData("facilities", [
    { facility_id: 1, complex_id: 1, category_id: 1, name: "Futsal Court A",    description: "Indoor futsal court with artificial grass.", image: "", status: "active" },
    { facility_id: 2, complex_id: 1, category_id: 2, name: "Badminton Court 1", description: "Wooden-floor indoor badminton court.",       image: "", status: "active" },
    { facility_id: 3, complex_id: 1, category_id: 3, name: "Turf Ground",       description: "Outdoor turf ground with floodlights.",      image: "", status: "active" }
  ]);

  // Demo slots: 3 time slots per facility for the next 3 days
  const times = [["08:00", "09:00"], ["09:00", "10:00"], ["18:00", "19:00"]];
  const prices = { 1: 1500, 2: 400, 3: 2500 };   // price for each facility_id
  const slots = [];
  for (let facilityId = 1; facilityId <= 3; facilityId++) {
    for (let day = 1; day <= 3; day++) {
      for (let t = 0; t < times.length; t++) {
        slots.push({
          slot_id: slots.length + 1,
          facility_id: facilityId,
          date: getDateString(day),
          start_time: times[t][0],
          end_time: times[t][1],
          price: prices[facilityId],
          status: "available"
        });
      }
    }
  }
  saveData("slots", slots);

  // These tables start empty
  saveData("bookings", []);
  saveData("payments", []);
  saveData("reviews", []);
  saveData("maintenance_requests", []);

  localStorage.setItem("demoDataLoaded", "yes");
}

/* For testing only: delete everything and load the demo data again.
   Run it from the browser console:  resetDemoData()  */
function resetDemoData() {
  for (let i = 0; i < TABLE_NAMES.length; i++) {
    localStorage.removeItem(TABLE_NAMES[i]);
  }
  localStorage.removeItem("loggedInUserId");
  localStorage.removeItem("demoDataLoaded");
  loadDemoData();
}

// Runs every time a page loads this file
loadDemoData();
