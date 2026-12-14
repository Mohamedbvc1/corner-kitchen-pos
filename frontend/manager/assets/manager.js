// Shared code for all manager pages.
const page = document.body.dataset.page;
const byId = (id) => document.getElementById(id);
const money = (n) => "$" + Number(n || 0).toFixed(2);
let editingItem = null;
let restockingItem = null;
function message(text, error = false) {
  byId("message").textContent = text;
  byId("message").className = error ? "error" : "";
}
async function api(url, method = "GET", data) {
  const options = { method };
  if (data !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401 && page !== "login")
      location.href = "/manager/sign-in";
    throw new Error(result.message || "Something went wrong.");
  }
  return result;
}
function run(action) {
  return Promise.resolve()
    .then(action)
    .catch((error) => message(error.message, true));
}
function cell(row, value) {
  const td = document.createElement("td");
  td.textContent = value;
  row.append(td);
  return td;
}
function button(label, action) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "outline compact";
  b.textContent = label;
  b.addEventListener("click", () => run(action));
  return b;
}
function itemCell(row, item) {
  const td = cell(row, "");
  const icon = document.createElement("span");
  icon.className = "item-icon";
  icon.setAttribute("aria-hidden", "true");
  const category = item.category.toLowerCase();
  icon.textContent = category.includes("drink")
    ? "🥤"
    : category.includes("coffee")
      ? "☕"
      : category.includes("pizza")
        ? "🍕"
        : "🍽️";
  td.append(icon, document.createTextNode(item.name));
}
function emptyRow(tbody, count, text) {
  const row = document.createElement("tr");
  cell(row, text).colSpan = count;
  tbody.append(row);
}
async function loadMenu() {
  const items = await api("/api/manager/menu/all");
  const tbody = byId("menuRows");
  tbody.replaceChildren();
  if (!items.length) emptyRow(tbody, 5, "No menu items yet.");
  for (const item of items) {
    const row = document.createElement("tr");
    if (!item.onMenu) row.className = "is-hidden";
    itemCell(row, item);
    cell(row, item.category);
    cell(row, money(item.price));
    const label = document.createElement("label");
    label.className = "inline-switch";
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.checked = item.onMenu;
    toggle.setAttribute("aria-label", "Show " + item.name + " on menu");
    toggle.addEventListener("change", () =>
      run(async () => {
        toggle.disabled = true;
        try {
          await api("/api/manager/menu/" + item._id, "PUT", {
            onMenu: toggle.checked,
          });
          await loadMenu();
        } catch (error) {
          toggle.checked = item.onMenu;
          throw error;
        } finally {
          toggle.disabled = false;
        }
      }),
    );
    label.append(
      toggle,
      document.createTextNode(item.onMenu ? "Shown" : "Hidden"),
    );
    cell(row, "").append(label);
    cell(row, "").append(button("Edit", () => editItem(item)));
    tbody.append(row);
  }
}
function editItem(item) {
  editingItem = item._id;
  byId("formTitle").textContent = "Edit item";
  byId("itemName").value = item.name;
  byId("category").value = item.category;
  byId("price").value = item.price;
  byId("trackStock").checked = item.countStock;
  byId("onMenu").checked = item.onMenu;
  byId("cancelEdit").hidden = false;
  byId("itemName").focus();
}
function resetForm() {
  editingItem = null;
  byId("itemForm").reset();
  byId("formTitle").textContent = "Add item";
  byId("cancelEdit").hidden = true;
}
async function loadInventory() {
  const items = await api("/api/inventory");
  const tbody = byId("inventoryRows");
  tbody.replaceChildren();
  if (!items.length) emptyRow(tbody, 4, "No stock-counted items yet.");
  for (const item of items) {
    const row = document.createElement("tr");
    itemCell(row, item);
    cell(row, item.stock);
    const badge = document.createElement("span");
    badge.className =
      "status " + (item.stock === 0 ? "out" : item.stock < 12 ? "low" : "ok");
    badge.textContent =
      item.stock === 0 ? "Sold out" : item.stock < 12 ? "Low" : "OK";
    cell(row, "").append(badge);
    cell(row, "").append(
      button("Restock", () => {
        restockingItem = item;
        byId("restockTitle").textContent = "Restock " + item.name;
        byId("currentStock").textContent = "In stock now: " + item.stock;
        byId("restockForm").hidden = false;
        byId("quantity").value = "";
        byId("quantity").focus();
      }),
    );
    tbody.append(row);
  }
}
async function loadStaff() {
  const staff = await api("/api/manager/staff");
  const tbody = byId("staffRows");
  tbody.replaceChildren();
  if (!staff.length) emptyRow(tbody, 4, "No staff accounts found.");
  for (const person of staff) {
    const row = document.createElement("tr");
    cell(row, person.name);
    cell(row, person.email || "—");
    cell(row, person.role);

    // New: a cell with an On/Off button
    const statusCell = document.createElement("td");
    const button = document.createElement("button");
    if (person.active) {
      button.textContent = "On";
    } else {
      button.textContent = "Off";
      button.className = "off";
    }

    // When pressed, flip the account on or off
    button.addEventListener("click", async function () {
      const response = await fetch(
        "/api/manager/staff/" + person.id + "/active",
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ active: !person.active }),
        },
      );
      const result = await response.json();
      const message = byId("message");
      message.textContent = result.message;
      if (response.ok) {
        message.className = "";
        loadStaff();
      } else {
        message.className = "error";
      }
    });

    statusCell.append(button);
    row.append(statusCell);
    tbody.append(row);
  }
}

async function loadReport() {
  const report = await api("/api/reports/sales");
  byId("subtitle").textContent = report.dateLabel + " · paid orders only";
  byId("orderCount").textContent = report.orders.length;
  byId("salesSubtotal").textContent = byId("footSubtotal").textContent = money(
    report.subtotal,
  );
  byId("salesGst").textContent = byId("footGst").textContent = money(
    report.gst,
  );
  byId("salesTotal").textContent = byId("footTotal").textContent = money(
    report.total,
  );
  const tbody = byId("reportRows");
  tbody.replaceChildren();
  if (!report.orders.length) emptyRow(tbody, 7, "No paid orders today.");
  for (const order of report.orders) {
    const row = document.createElement("tr");
    cell(row, "#" + order.orderNumber);
    cell(
      row,
      new Date(order.paidAt).toLocaleTimeString("en-CA", {
        timeZone: "America/Edmonton",
        hour: "numeric",
        minute: "2-digit",
      }),
    );
    cell(row, order.customer);
    cell(row, order.itemCount);
    cell(row, money(order.subtotal));
    cell(row, money(order.gst));
    cell(row, money(order.total));
    tbody.append(row);
  }
}
function bindSubmit(form, action) {
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    run(async () => {
      try {
        await action();
      } finally {
        submit.disabled = false;
      }
    });
  });
}
if (page === "login") {
  bindSubmit(byId("managerLogin"), async () => {
    await api("/api/manager/login", "POST", {
      username: byId("username").value,
      password: byId("password").value,
    });
    location.href = "/manager";
  });
} else {
  run(async () => {
    const account = await api("/api/manager/me");
    byId("accountName").textContent = account.name + " · " + account.role;
    if (page === "menu") await loadMenu();
    if (page === "inventory") await loadInventory();
    if (page === "staff") await loadStaff();
    if (page === "report") await loadReport();
  });
  byId("signOut").addEventListener("click", () =>
    run(async () => {
      await api("/api/manager/logout", "POST", {});
      location.href = "/manager/sign-in";
    }),
  );
  if (page === "menu") {
    byId("cancelEdit").addEventListener("click", resetForm);
    bindSubmit(byId("itemForm"), async () => {
      const data = {
        name: byId("itemName").value,
        category: byId("category").value,
        price: Number(byId("price").value),
        countStock: byId("trackStock").checked,
        onMenu: byId("onMenu").checked,
      };
      await api(
        editingItem ? "/api/manager/menu/" + editingItem : "/api/manager/menu",
        editingItem ? "PUT" : "POST",
        data,
      );
      resetForm();
      await loadMenu();
      message("Item saved.");
    });
  }
  if (page === "inventory") {
    byId("cancelRestock").addEventListener("click", () => {
      restockingItem = null;
      byId("restockForm").hidden = true;
    });
    bindSubmit(byId("restockForm"), async () => {
      const quantity = Number(byId("quantity").value);
      if (!Number.isInteger(quantity) || quantity < 1 || !restockingItem)
        throw new Error("Enter a whole number above 0.");
      await api("/api/inventory/" + restockingItem._id + "/restock", "PUT", {
        quantity,
      });
      restockingItem = null;
      byId("restockForm").hidden = true;
      await loadInventory();
      message("Stock updated.");
    });
  }
  if (page === "report")
    byId("printReport").addEventListener("click", () => window.print());
}
