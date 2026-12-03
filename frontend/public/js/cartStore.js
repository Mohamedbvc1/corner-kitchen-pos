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
            cart[i].quantity = cart[i].quantity + 1;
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