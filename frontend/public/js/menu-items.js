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
      "<td>$" + item.price.toFixed(2) + "</td>" +
      "<td>" + (item.showOnMenu ? "Yes" : "No") + "</td>";

    body.appendChild(row);
  }
}