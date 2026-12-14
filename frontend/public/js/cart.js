// GST in Alberta is 5%
const GST_RATE = 0.05;


// Show the whole cart page
function showCart() {
    const cart = getCart();

    const cartLines = document.getElementById("cartLines");
    const emptyMessage = document.getElementById("emptyMessage");
    const cartSummary = document.getElementById("cartSummary");

    // Empty the lines first
    cartLines.innerHTML = "";

    // Empty cart: show the message, hide the totals
    if (cart.length === 0) {
        emptyMessage.style.display = "block";
        cartSummary.style.display = "none";
        return;
    }

    emptyMessage.style.display = "none";
    cartSummary.style.display = "block";

    // One line for each item
    for (let i = 0; i < cart.length; i++) {
        const lineBox = makeCartLine(cart[i]);
        cartLines.appendChild(lineBox);
    }

    // Totals (rounded to cents)
    const subtotal = getCartTotal();
    const gst = Math.round(subtotal * GST_RATE * 100) / 100;
    const total = subtotal + gst;

    document.getElementById("subtotal").textContent = "$" + subtotal.toFixed(2);
    document.getElementById("gst").textContent = "$" + gst.toFixed(2);
    document.getElementById("total").textContent = "$" + total.toFixed(2);
}


// Build one line: name, - qty +, line total
function makeCartLine(line) {
    const lineBox = document.createElement("div");
    lineBox.className = "cart-line";

    // Left: name and price each
    const left = document.createElement("div");

    const name = document.createElement("div");
    name.className = "line-name";
    name.textContent = line.name;
    left.appendChild(name);

    const each = document.createElement("div");
    each.className = "line-each";
    each.textContent = "$" + Number(line.price).toFixed(2) + " each";
    left.appendChild(each);

    lineBox.appendChild(left);

    // Middle: - qty +
    const qtyBox = document.createElement("div");
    qtyBox.className = "qty-box";

    const minusButton = document.createElement("button");
    minusButton.className = "qty-button";
    minusButton.textContent = "−";
    minusButton.addEventListener("click", function () {
        changeQuantity(line.itemId, -1);
        showCart();
    });
    qtyBox.appendChild(minusButton);

    const qty = document.createElement("span");
    qty.textContent = line.quantity;
    qtyBox.appendChild(qty);

    const plusButton = document.createElement("button");
    plusButton.className = "qty-button";
    plusButton.textContent = "+";
    plusButton.addEventListener("click", function () {
        changeQuantity(line.itemId, 1);
        showCart();
    });
    qtyBox.appendChild(plusButton);

    lineBox.appendChild(qtyBox);

    // Right: line total
    const lineTotal = document.createElement("div");
    lineTotal.className = "line-total";
    lineTotal.textContent = "$" + (line.price * line.quantity).toFixed(2);
    lineBox.appendChild(lineTotal);

    return lineBox;
}


// Checkout button opens the checkout page
document.getElementById("checkoutButton").addEventListener("click", function () {
    window.location.href = "checkout.html";
});


// Clear cart button empties the whole cart
document.getElementById("clearCartButton").addEventListener("click", function () {
  // Ask first, so one wrong click doesn't lose the order
  const sure = confirm("Remove everything from your cart?");
  if (sure === true) {
    clearCart();
    //showCart();
    window.location.href = "menu.html";
  }
});

// Run it when the page opens
showCart();
