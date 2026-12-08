// GST in Alberta is 5%
const GST_RATE = 0.05;

// Empty the cart: press "minus" on every item until it's gone
function clearCart() {
    const cart = getCart();

    for (let i = 0; i < cart.length; i++) {
        const line = cart[i];

        for (let q = 0; q < line.quantity; q++) {
            changeQuantity(line.itemId, -1);
        }
    }
}


// ---------- Show the amount ----------

function getTotal() {
    const subtotal = getCartTotal();
    const gst = Math.round(subtotal * GST_RATE * 100) / 100;
    const total = subtotal + gst;
    return total;
}

function showAmount() {
    const cart = getCart();

    // Empty cart: go back to the menu
    if (cart.length === 0) {
        window.location.href = "menu.html";
        return;
    }

    document.getElementById("amount").textContent = "$" + getTotal().toFixed(2);
}


// ---------- Help while typing ----------

// Keep only the digits from a text
function onlyDigits(text) {
    return text.replace(/[^0-9]/g, "");
}

// Card number: digits only, space after every 4, max 16 digits
document.getElementById("cardNumber").addEventListener("input", function () {
    const box = document.getElementById("cardNumber");

    let digits = onlyDigits(box.value);
    digits = digits.slice(0, 16);

    let withSpaces = "";

    for (let i = 0; i < digits.length; i++) {
        // Add a space before digit 5, 9 and 13
        if (i > 0 && i % 4 === 0) {
            withSpaces = withSpaces + " ";
        }
        withSpaces = withSpaces + digits[i];
    }

    box.value = withSpaces;
});

// Expiry: digits only, slash added after the month (MM/YY)
document.getElementById("cardExpiry").addEventListener("input", function () {
    const box = document.getElementById("cardExpiry");

    let digits = onlyDigits(box.value);
    digits = digits.slice(0, 4);

    if (digits.length > 2) {
        box.value = digits.slice(0, 2) + "/" + digits.slice(2);
    } else {
        box.value = digits;
    }
});

// Security code: digits only, max 3
document.getElementById("cardCvv").addEventListener("input", function () {
    const box = document.getElementById("cardCvv");

    let digits = onlyDigits(box.value);
    digits = digits.slice(0, 3);

    box.value = digits;
});


// ---------- Checks when Pay now is pressed ----------

// Luhn check: the math test real card numbers pass
function isRealCardNumber(number) {
    let sum = 0;
    let doubleIt = false;

    // Go from the last digit to the first
    for (let i = number.length - 1; i >= 0; i--) {
        let digit = Number(number[i]);

        // Every second digit is doubled
        if (doubleIt) {
            digit = digit * 2;
            if (digit > 9) {
                digit = digit - 9;
            }
        }

        sum = sum + digit;
        doubleIt = !doubleIt;
    }

    // Real card numbers add up to a multiple of 10
    return sum % 10 === 0;
}

// Check the expiry is a real month and not in the past
function isGoodExpiry(expiry) {
    if (expiry.length !== 5) {
        return false;
    }

    const month = Number(expiry.slice(0, 2));
    const year = 2000 + Number(expiry.slice(3, 5));

    if (month < 1 || month > 12) {
        return false;
    }

    const today = new Date();
    const thisYear = today.getFullYear();
    const thisMonth = today.getMonth() + 1;

    if (year < thisYear) {
        return false;
    }

    if (year === thisYear && month < thisMonth) {
        return false;
    }

    return true;
}

// Returns an error message, or "" if all good
function checkCardForm(card) {
    if (card.name === "") {
        return "Please enter the name on the card.";
    }

    if (card.number.length !== 16) {
        return "Card number must be 16 digits.";
    }

    if (isRealCardNumber(card.number) === false) {
        return "This card number is not valid. Please check it.";
    }

    if (isGoodExpiry(card.expiry) === false) {
        return "Please enter a valid expiry date (MM/YY).";
    }

    if (card.cvv.length !== 3) {
        return "Security code must be 3 digits.";
    }

    return "";
}


// ---------- Messages ----------

function showError(text) {
    const errorMessage = document.getElementById("errorMessage");
    errorMessage.textContent = text;
    errorMessage.style.display = "block";
}

function hideError() {
    document.getElementById("errorMessage").style.display = "none";
}

function resetPayButton() {
    const payNowButton = document.getElementById("payNowButton");
    payNowButton.disabled = false;
    payNowButton.textContent = "Pay now";
}


// ---------- Pay now button ----------

document.getElementById("payNowButton").addEventListener("click", async function () {
    const payNowButton = document.getElementById("payNowButton");

    // Read the form (card number without spaces)
    const card = {
        name: document.getElementById("cardName").value.trim(),
        number: onlyDigits(document.getElementById("cardNumber").value),
        expiry: document.getElementById("cardExpiry").value.trim(),
        cvv: document.getElementById("cardCvv").value.trim()
    };

    const problem = checkCardForm(card);

    if (problem !== "") {
        showError(problem);
        return;
    }

    hideError();

    // Stop double clicks while paying
    payNowButton.disabled = true;
    payNowButton.textContent = "Paying...";

    // Step 1: pay (fake bank for now)
    const payment = await payWithCard(card, getTotal());

    if (payment.approved === false) {
        showError(payment.message);
        resetPayButton();
        return;
    }

    // Step 2: send the order to the server.
    // Only item IDs and quantities: the server takes prices from the database.
    const cart = getCart();
    const items = [];

    for (let i = 0; i < cart.length; i++) {
        items.push({
            menuItemId: cart[i].itemId,
            quantity: cart[i].quantity
        });
    }

    const order = {
        orderType: localStorage.getItem("orderType"),
        items: items,
        paymentId: payment.paymentId,
        cardLast4: payment.last4
    };

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(order)
        });

        const result = await response.json();

        if (response.ok === false) {
            showError(result.message);
            resetPayButton();
            return;
        }


        // Remember this order, so the My order button can open it
        localStorage.setItem("lastOrderNumber", result.orderNumber);

        // Step 3: order saved. Empty the cart and show the order status.
        
        clearCart();
        localStorage.removeItem("orderType");
        window.location.href = "status.html?order=" + result.orderNumber;

   } catch (error) {
        console.log(error);
        showError("Could not reach the restaurant. Please try again.");
        resetPayButton();
    }
}
);


// Run it when the page opens
showAmount();