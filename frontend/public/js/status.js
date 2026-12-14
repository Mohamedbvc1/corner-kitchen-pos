// Read the order number from the address, like status.html?order=1008
const params = new URLSearchParams(window.location.search);
const orderNumber = params.get("order");

// The four steps, in order (the staff screen will use these same words)
const STEPS = ["placed", "preparing", "ready", "pickedup"];


// Pill text and colour for each status
function showPill(status) {
    const pill = document.getElementById("statusPill");

    if (status === "placed") {
        pill.textContent = "Order received";
        pill.className = "status-pill orange";
    }
    if (status === "preparing") {
        pill.textContent = "Preparing";
        pill.className = "status-pill orange";
    }
    if (status === "ready") {
        pill.textContent = "Ready for pickup";
        pill.className = "status-pill green";
    }
    if (status === "pickedup") {
        pill.textContent = "Picked up";
        pill.className = "status-pill green";
    }
    if (status === "cancelled") {
        pill.textContent = "Cancelled";
        pill.className = "status-pill grey";
    }
}


// Steps before the current one get a tick,
// the current one gets an orange ring, the rest stay grey
function showSteps(status) {
    const stepsBox = document.getElementById("steps");

    // A cancelled order has no steps
    if (status === "cancelled") {
        stepsBox.style.display = "none";
        return;
    }

    stepsBox.style.display = "flex";

    const current = STEPS.indexOf(status);

    for (let i = 0; i < STEPS.length; i++) {
        const step = document.getElementById("step" + i);
        const dot = step.querySelector(".dot");

        // Placed (step 0) is always done once the order exists
        if (i < current || i === 0 || status === "pickedup") {
            step.className = "step done";
            dot.textContent = "✓";
        } else if (i === current) {
            step.className = "step current";
            dot.textContent = "";
        } else {
            step.className = "step";
            dot.textContent = "";
        }
    }
}


// The small line under the pill
function showInfoLine(order) {
    const infoLine = document.getElementById("infoLine");

    if (order.status === "ready") {
        infoLine.textContent = "Come to the counter and give your order number.";
        return;
    }

    if (order.status === "pickedup") {
        infoLine.textContent = "Enjoy your meal!";
        return;
    }

    if (order.status === "cancelled") {
        infoLine.textContent = "This order was refunded to your card.";
        return;
    }

    // Placed or preparing: show the time and amount paid
    const placedTime = new Date(order.createdAt).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit"
    });

    infoLine.textContent = "Placed at " + placedTime +
        " · paid $" + Number(order.total).toFixed(2);
}


// Show the whole order on the page
function showOrder(order) {
    document.getElementById("orderTitle").textContent = "#" + order.orderNumber;
    document.getElementById("orderType").textContent = order.orderType;

    showPill(order.status);
    showSteps(order.status);
    showInfoLine(order);

    // The email note only makes sense before the order is ready
    const emailNote = document.getElementById("emailNote");

    if (order.status === "placed" || order.status === "preparing") {
        emailNote.style.display = "block";
    } else {
        emailNote.style.display = "none";
    }

    
    // The cancel line only makes sense before the kitchen starts
    const cancelNote = document.getElementById("cancelNote");

    if (order.status === "placed") {
        cancelNote.style.display = "block";
    } else {
        cancelNote.style.display = "none";
    }


    // One line for each item
    const orderLines = document.getElementById("orderLines");
    orderLines.innerHTML = "";

    for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];

        const row = document.createElement("div");
        row.className = "item-row";

        const name = document.createElement("span");
        name.textContent = item.quantity + " × " + item.name;
        row.appendChild(name);

        const price = document.createElement("span");
        price.textContent = "$" + Number(item.lineTotal).toFixed(2);
        row.appendChild(price);

        orderLines.appendChild(row);
    }

    // Subtotal, GST and total
    document.getElementById("subtotal").textContent = "$" + Number(order.subtotal).toFixed(2);
    document.getElementById("gst").textContent = "$" + Number(order.gst).toFixed(2);
    document.getElementById("total").textContent = "$" + Number(order.total).toFixed(2);
}


// Show an error and hide the order box
function showError(text) {
    const errorMessage = document.getElementById("errorMessage");
    errorMessage.textContent = text;
    errorMessage.style.display = "block";

    document.getElementById("orderBox").style.display = "none";
}


// Get the order from the server
async function loadOrder() {
    if (!orderNumber) {
        showError("No order number was given.");
        return;
    }

    try {
        const response = await fetch("/api/orders/" + orderNumber);
        const result = await response.json();

        if (response.ok === false) {
            showError(result.message);
            return;
        }

        showOrder(result);

                showOrder(result);

        // Once the order is picked up or cancelled,
        // forget it so My order stops opening it
        if (result.status === "pickedup" || result.status === "cancelled") {
            const savedNumber = localStorage.getItem("lastOrderNumber");

            // Only forget it if it's the same order this page is showing
            if (savedNumber === orderNumber) {
                localStorage.removeItem("lastOrderNumber");
            }
        }

    } catch (error) {
        console.log(error);
        showError("Could not reach the restaurant. Please try again.");
    }
}


// Run it when the page opens
loadOrder();

// Check again every 5 seconds
setInterval(loadOrder, 5000);

// Find the Refresh button on the page
const refreshBtn = document.getElementById("refreshBtn");

// When it is clicked, reload the page
refreshBtn.addEventListener("click", function () {
    location.reload();
});