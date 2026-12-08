// Read the order number from the address, like status.html?order=1007
const params = new URLSearchParams(window.location.search);
const orderNumber = params.get("order");


// Words shown for each status
function getStatusWord(status) {
    if (status === "placed") {
        return "Order received";
    }
    if (status === "preparing") {
        return "We're preparing your order";
    }
    if (status === "ready") {
        return "Ready for pickup!";
    }
    if (status === "cancelled") {
        return "Order cancelled";
    }
    return status;
}


// Light up the steps up to the current status
function showSteps(status) {
    const stepPlaced = document.getElementById("stepPlaced");
    const stepPreparing = document.getElementById("stepPreparing");
    const stepReady = document.getElementById("stepReady");

    // Start with all steps off
    stepPlaced.className = "step";
    stepPreparing.className = "step";
    stepReady.className = "step";

    if (status === "placed") {
        stepPlaced.className = "step done";
    }

    if (status === "preparing") {
        stepPlaced.className = "step done";
        stepPreparing.className = "step done";
    }

    if (status === "ready") {
        stepPlaced.className = "step done";
        stepPreparing.className = "step done";
        stepReady.className = "step done";
    }
}


// Show the whole order on the page
function showOrder(order) {
    document.getElementById("orderTitle").textContent = "Order #" + order.orderNumber;
    document.getElementById("statusText").textContent = getStatusWord(order.status);
    document.getElementById("orderType").textContent = order.orderType;

    showSteps(order.status);

    // One line for each item
    const orderLines = document.getElementById("orderLines");
    orderLines.innerHTML = "";

    for (let i = 0; i < order.items.length; i++) {
        const item = order.items[i];

        const lineBox = document.createElement("div");
        lineBox.className = "cart-line";

        const name = document.createElement("div");
        name.className = "line-name";
        name.textContent = item.quantity + " × " + item.name;
        lineBox.appendChild(name);

        const lineTotal = document.createElement("div");
        lineTotal.className = "line-total";
        lineTotal.textContent = "$" + Number(item.lineTotal).toFixed(2);
        lineBox.appendChild(lineTotal);

        orderLines.appendChild(lineBox);
    }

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

    } catch (error) {
        console.log(error);
        showError("Could not reach the restaurant. Please try again.");
    }
}


// Run it when the page opens
loadOrder();

// Check again every 10 seconds, so the customer sees "Ready" by itself
setInterval(loadOrder, 10000);