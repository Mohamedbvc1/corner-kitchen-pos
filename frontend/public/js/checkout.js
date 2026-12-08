// GST in Alberta is 5%
const GST_RATE = 0.05;

// Online orders: max 20 of any one item
const MAX_PER_ITEM = 20;


// Show the order summary
function showCheckout() {
    const cart = getCart();

    // Empty cart: nothing to pay for, go back to the menu
    if (cart.length === 0) {
        window.location.href = "menu.html";
        return;
    }

    const checkoutLines = document.getElementById("checkoutLines");
    checkoutLines.innerHTML = "";

    // One line for each item (no + or - here)
    for (let i = 0; i < cart.length; i++) {
        const line = cart[i];

        const lineBox = document.createElement("div");
        lineBox.className = "cart-line";

        const name = document.createElement("div");
        name.className = "line-name";
        name.textContent = line.quantity + " × " + line.name;
        lineBox.appendChild(name);

        const lineTotal = document.createElement("div");
        lineTotal.className = "line-total";
        lineTotal.textContent = "$" + (line.price * line.quantity).toFixed(2);
        lineBox.appendChild(lineTotal);

        checkoutLines.appendChild(lineBox);
    }

    // Totals (rounded to cents)
    const subtotal = getCartTotal();
    const gst = Math.round(subtotal * GST_RATE * 100) / 100;
    const total = subtotal + gst;

    document.getElementById("subtotal").textContent = "$" + subtotal.toFixed(2);
    document.getElementById("gst").textContent = "$" + gst.toFixed(2);
    document.getElementById("total").textContent = "$" + total.toFixed(2);
}


// Check the 20 limit before paying
function checkLimit() {
    const cart = getCart();

    for (let i = 0; i < cart.length; i++) {
        if (cart[i].quantity > MAX_PER_ITEM) {
            return "Online orders are limited to " + MAX_PER_ITEM +
                " of any one item. For " + cart[i].name +
                ", please call the restaurant.";
        }
    }

    // No problem found
    return "";
}


// Pay by card button
document.getElementById("payButton").addEventListener("click", function () {
    const errorMessage = document.getElementById("errorMessage");

    const problem = checkLimit();

    if (problem !== "") {
        errorMessage.textContent = problem;
        errorMessage.style.display = "block";
        return;
    }

    errorMessage.style.display = "none";

    // Remember Eat here or Take out for the card page
    const chosen = document.querySelector("input[name='orderType']:checked");
    localStorage.setItem("orderType", chosen.value);

    // Open the separate card page
    window.location.href = "card.html";
});


// Run it when the page opens
showCheckout();