// When the page opens, load the stock list
loadInventory();


// Get the counted items from the server and show them
async function loadInventory() {
  const response = await fetch("/api/inventory");
  const items = await response.json();

  const body = document.getElementById("inventoryBody");
  body.innerHTML = "";

  for (const item of items) {
    const row = document.createElement("tr");

    // Work out the status word and colour for this item
    const statusText = getStatusText(item.stock);
    const statusClass = getStatusClass(item.stock);

    row.innerHTML =
      "<td>" + item.name + "</td>" +
      "<td>" + item.stock + "</td>" +
      "<td><span class='status " + statusClass + "'>" + statusText + "</span></td>";


    // Restock button
    const cell = document.createElement("td");
    const button = document.createElement("button");
    button.textContent = "Restock";

    button.addEventListener("click", function () {
      restockItem(item);
    });

    cell.appendChild(button);
    row.appendChild(cell);

    body.appendChild(row);
  }
}

// Remembers which item the window is open for
let currentItem = null;

// Opens the restock window for one item
function restockItem(item) {
  currentItem = item;

  const title = document.getElementById("restockTitle");
  title.textContent = "Restock " + item.name;

  const nowText = document.getElementById("restockNow");
  nowText.textContent = "In stock now: " + item.stock;

  const amountBox = document.getElementById("restockAmount");
  amountBox.value = "";

  const restockWindow = document.getElementById("restockWindow");
  restockWindow.classList.remove("hidden");
}

// Cancel button: hide the window
const cancelButton = document.getElementById("cancelRestock");
cancelButton.addEventListener("click", function () {
  const restockWindow = document.getElementById("restockWindow");
  restockWindow.classList.add("hidden");
  currentItem = null;
});

// Add button: send the new cans to the server
const addButton = document.getElementById("addRestock");
addButton.addEventListener("click", async function () {
  const amountBox = document.getElementById("restockAmount");
  const amount = Number(amountBox.value);

  // Only whole numbers above zero
  if (!Number.isInteger(amount) || amount <= 0) {
    alert("Enter a whole number above 0.");
    return;
  }

  const response = await fetch("/api/inventory/" + currentItem._id, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amount })
  });

  const data = await response.json();
  const message = document.getElementById("restockMessage");
  message.textContent = data.message;

  // Close the window and show the new stock
  const restockWindow = document.getElementById("restockWindow");
  restockWindow.classList.add("hidden");
  currentItem = null;
  loadInventory();
});

// Pick the status word for a stock number
// Pick the status word for a stock number
function getStatusText(stock) {
  if (stock === 0) {
    return "Sold out";
  }
  if (stock < 12) {
    return "Low";
  }
  return "OK";
}

// Pick the CSS class (colour) for a stock number
function getStatusClass(stock) {
  if (stock === 0) {
    return "status-out";
  }
  if (stock < 12) {
    return "status-low";
  }
  return "status-ok";
}