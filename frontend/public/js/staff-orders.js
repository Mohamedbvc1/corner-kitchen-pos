// ---------- Clock in the top bar ----------

function showClock() {
    const now = new Date();
    const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    document.getElementById("clock").textContent = time;
}


// ---------- Small helpers ----------

// "7:42 PM · 5 min ago"
function getTimeText(createdAt) {
    const placed = new Date(createdAt);

    const time = placed.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

    const minutesAgo = Math.floor((Date.now() - placed.getTime()) / 60000);

    if (minutesAgo < 1) {
        return time + " · just now";
    }

    return time + " · " + minutesAgo + " min ago";
}

// Make a button with a text and a colour class
function makeButton(text, className) {
    const button = document.createElement("button");
    button.textContent = text;
    button.className = className;
    return button;
}


// ---------- One order card ----------

function makeOrderCard(order) {
    const card = document.createElement("div");
    card.className = "order-card";

    // Top line: number and time
    const top = document.createElement("div");
    top.className = "card-top";

    const number = document.createElement("span");
    number.className = "card-number";
    number.textContent = "#" + order.orderNumber;
    top.appendChild(number);

    const time = document.createElement("span");
    time.className = "card-time";
    time.textContent = getTimeText(order.createdAt);
    top.appendChild(time);

    card.appendChild(top);

    // Eat here or Take out
    const type = document.createElement("div");
    type.className = "card-type";
    type.textContent = order.orderType;
    card.appendChild(type);

    // Items
    const list = document.createElement("ul");
    list.className = "card-items";

    for (let i = 0; i < order.items.length; i++) {
        const li = document.createElement("li");
        li.textContent = order.items[i].quantity + " × " + order.items[i].name;
        list.appendChild(li);
    }

    card.appendChild(list);

    // Buttons (depend on the status)
    const buttons = document.createElement("div");
    buttons.className = "card-buttons";

    if (order.status === "placed") {
        const startButton = makeButton("Start preparing", "main-button");
        startButton.addEventListener("click", function () {
            changeStatus(order.orderNumber, "preparing");
        });
        buttons.appendChild(startButton);

        const cancelButton = makeButton("Cancel", "cancel-button");
        cancelButton.addEventListener("click", function () {
            const sure = confirm("Cancel order #" + order.orderNumber + "? The card will be refunded.");
            if (sure) {
                changeStatus(order.orderNumber, "cancelled");
            }
        });
        buttons.appendChild(cancelButton);
    }

    if (order.status === "preparing") {
        const readyButton = makeButton("Mark ready", "main-button");
        readyButton.addEventListener("click", function () {
            changeStatus(order.orderNumber, "ready");
        });
        buttons.appendChild(readyButton);
    }

    if (order.status === "ready") {
        const pickedButton = makeButton("Picked up", "green-button");
        pickedButton.addEventListener("click", function () {
            changeStatus(order.orderNumber, "pickedup");
        });
        buttons.appendChild(pickedButton);
    }

    card.appendChild(buttons);

    return card;
}


// ---------- Show all orders in their columns ----------

function showBoard(orders) {
    const columnPlaced = document.getElementById("columnPlaced");
    const columnPreparing = document.getElementById("columnPreparing");
    const columnReady = document.getElementById("columnReady");

    // Empty the columns first
    columnPlaced.innerHTML = "";
    columnPreparing.innerHTML = "";
    columnReady.innerHTML = "";

    let countPlaced = 0;
    let countPreparing = 0;
    let countReady = 0;

    for (let i = 0; i < orders.length; i++) {
        const order = orders[i];
        const card = makeOrderCard(order);

        if (order.status === "placed") {
            columnPlaced.appendChild(card);
            countPlaced = countPlaced + 1;
        }
        if (order.status === "preparing") {
            columnPreparing.appendChild(card);
            countPreparing = countPreparing + 1;
        }
        if (order.status === "ready") {
            columnReady.appendChild(card);
            countReady = countReady + 1;
        }
    }

    document.getElementById("countPlaced").textContent = countPlaced;
    document.getElementById("countPreparing").textContent = countPreparing;
    document.getElementById("countReady").textContent = countReady;
}


// ---------- Talk to the server ----------

function showError(text) {
    const errorMessage = document.getElementById("errorMessage");
    errorMessage.textContent = text;
    errorMessage.style.display = "block";
}

function hideError() {
    document.getElementById("errorMessage").style.display = "none";
}

// Get the open orders
async function loadOrders() {
    try {
        const response = await fetch("/api/staff/orders");
        const result = await response.json();

        if (response.ok === false) {
            showError(result.message);
            return;
        }

        hideError();
        showBoard(result);

    } catch (error) {
        console.log(error);
        showError("Could not reach the server. Trying again...");
    }
}

// Move an order to a new status, then reload the board
async function changeStatus(orderNumber, newStatus) {
    try {
        const response = await fetch("/api/orders/" + orderNumber + "/status", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus })
        });

        const result = await response.json();

        if (response.ok === false) {
            showError(result.message);
            return;
        }

        loadOrders();

    } catch (error) {
        console.log(error);
        showError("Could not reach the server. Please try again.");
    }
}


// ---------- Start ----------

showClock();
loadOrders();

// Refresh every 5 seconds
setInterval(showClock, 5000);
setInterval(loadOrders, 5000);