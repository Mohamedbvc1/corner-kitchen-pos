MAX_PER_ITEM = 20;

// The cart is kept in the browser's storage,
// so the cart and checkout pages can read it too.

// Get the cart (an empty list if nothing is saved yet)
function getCart() {
    const saved = localStorage.getItem("cart");

    if (saved === null) {
        return [];
    }

    return JSON.parse(saved);
}


// Save the cart
function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
}


// Add one of an item to the cart
function addItemToCart(item) {
    const cart = getCart();

    // Is this item already in the cart?
    let found = false;

    for (let i = 0; i < cart.length; i++) {
        if (cart[i].itemId === item._id) {
            // Yes: add one more

            if (cart[i].quantity >= MAX_PER_ITEM) {
                alert("For more than 20 of one item, please call the restaurant.");
            } else {
                cart[i].quantity = cart[i].quantity + 1;
            }
            found = true;
        }
    }

    // No: add a new line
    if (found === false) {
        const line = {
            itemId: item._id,
            name: item.name,
            price: item.price,
            quantity: 1
        };
        cart.push(line);
    }

    saveCart(cart);
}


// How many items in the cart (all quantities added up)
function getCartCount() {
    const cart = getCart();
    let count = 0;

    for (let i = 0; i < cart.length; i++) {
        count = count + cart[i].quantity;
    }

    return count;
}


// The cart total in dollars
function getCartTotal() {
    const cart = getCart();
    let total = 0;

    for (let i = 0; i < cart.length; i++) {
        total = total + cart[i].price * cart[i].quantity;
    }

    return total;
}


// Change an item's quantity by +1 or -1
// (if it reaches 0, the item is removed)
function changeQuantity(itemId, change) {
    const cart = getCart();
    const newCart = [];

    for (let i = 0; i < cart.length; i++) {
        const line = cart[i];

        if (line.itemId === itemId) {
            line.quantity = line.quantity + change;

            // Not more than 20
            if (line.quantity > MAX_PER_ITEM) {
                line.quantity = MAX_PER_ITEM;
                alert("For more than 20 of one item, please call the restaurant.");
            }
        }

        // Keep only lines that still have something
        if (line.quantity > 0) {
            newCart.push(line);
        }
    }

    saveCart(newCart);
}
// Empty the whole cart
function clearCart() {
  localStorage.removeItem("cart");
}