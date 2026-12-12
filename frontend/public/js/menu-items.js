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
      "<td>" + item.name + "</td>" +
      "<td>" + item.category + "</td>" +
      "<td>$" + Number(item.price).toFixed(2) + "</td>";

    // Show on menu button
    const cell = document.createElement("td");
    const button = document.createElement("button");

    if (item.onMenu) {
      button.textContent = "Yes";
    } else {
      button.textContent = "No";
    }

    button.addEventListener("click", function () {
      toggleItem(item);
    });

    cell.appendChild(button);
    row.appendChild(cell);


    body.appendChild(row);
  }
}

// Switch an item on or off the menu
async function toggleItem(item) {
  const newValue = !item.onMenu;

  await fetch("/api/menu/" + item._id, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      onMenu: newValue
    })
  });

  // Reload the table so it shows the change
  loadItems();
}