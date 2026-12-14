// When the page opens, load the items
loadItems();

// Get all menu items from the server and show them
async function loadItems() {
  const response = await fetch("/api/menu/all");
  const items = await response.json();

  const body = document.getElementById("itemsBody");
  body.innerHTML = "";

  for (const item of items) {
    const row = document.createElement("tr");

    row.innerHTML =
      "<td>" +
      getIcon(item.category) +
      " " +
      item.name +
      "</td>" +
      "</td>" +
      "<td>" +
      item.category +
      "</td>" +
      "<td>$" +
      Number(item.price).toFixed(2) +
      "</td>";

    // Show on menu button
    const cell = document.createElement("td");
    const button = document.createElement("button");

    const label = document.createElement("span");
    label.className = "switch-label";

    if (item.onMenu) {
      button.className = "switch on";
      label.textContent = "Shown";
    } else {
      button.className = "switch";
      label.textContent = "Hidden";
    }

    button.addEventListener("click", function () {
      toggleItem(item);
    });

    cell.appendChild(button);
    cell.appendChild(label);
    row.appendChild(cell);

    // Edit button
    const editCell = document.createElement("td");
    const editButton = document.createElement("button");
    editButton.textContent = "Edit";

    editButton.addEventListener("click", function () {
      editItem(item);
    });

    editCell.appendChild(editButton);
    row.appendChild(editCell);

    body.appendChild(row);
  }
}

// Switch an item on or off the menu
async function toggleItem(item) {
  const newValue = !item.onMenu;

  await fetch("/api/menu/" + item._id, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      onMenu: newValue,
    }),
  });

  // Reload the table so it shows the change
  loadItems();
}

// Add button: send the new item to the server
document.getElementById("addButton").addEventListener("click", addItem);

async function addItem() {
  const name = document.getElementById("newName").value;
  const category = document.getElementById("newCategory").value;
  const price = document.getElementById("newPrice").value;

  const countStock = document.getElementById("newCountStock").checked;
  const response = await fetch("/api/menu", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: name,
      category: category,
      price: price,
      countStock: countStock,
    }),
  });

  const data = await response.json();

  // Show the server's message
  document.getElementById("addMessage").textContent = data.message;

  // If it worked, clear the boxes and reload the table
  if (response.ok) {
    document.getElementById("newName").value = "";
    document.getElementById("newCategory").value = "";
    document.getElementById("newPrice").value = "";
    loadItems();
  }
}

// Edit an item: ask for new values, then save
async function editItem(item) {
  const name = prompt("Name:", item.name);
  if (name === null) {
    return;
  }

  const category = prompt("Category:", item.category);
  if (category === null) {
    return;
  }

  const price = prompt("Price:", item.price);
  if (price === null) {
    return;
  }

  await fetch("/api/menu/" + item._id, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: name,
      category: category,
      price: price,
    }),
  });

  loadItems();
}

// Pick a small picture for each category
function getIcon(category) {
  if (category === "Burgers") {
    return "🍔";
  }
  if (category === "Sides") {
    return "🍟";
  }
  if (category === "Drinks") {
    return "🥤";
  }
  if (category === "Specials") {
    return "⭐";
  }
  return "🍽️";
}
