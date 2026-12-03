// All the menu items from the server (we keep them here)
let allItems = [];

// The category the customer picked (starts with All)
let selectedCategory = "All";


// Ask the server for the menu items
async function loadMenu() {

    // Call our route
    const response = await fetch("/api/menu");

    // Turn the reply into a list and keep it
    allItems = await response.json();

    // Make the category buttons
    showCategoryButtons();

    // Show the items
    showItems();
}


// Make one button for each category
function showCategoryButtons() {

    // The list always starts with All
    const categories = ["All"];

       // The most buttons we show: two rows of four
    const MAX_BUTTONS = 8;

    // Look at each item and take its category once
    for (let i = 0; i < allItems.length; i++) {
        const category = allItems[i].category;

        // Stop when the two rows are full
        if (categories.length >= MAX_BUTTONS) {
            break;
        }

        // Skip items with no category, and categories we already have
        if (category && !categories.includes(category)) {
            categories.push(category);
        }
    }

    // Find the bar on the page and empty it
    const categoryBar = document.getElementById("categoryBar");
    categoryBar.innerHTML = "";

    // Make the buttons, one by one
    for (let i = 0; i < categories.length; i++) {
        const name = categories[i];

        const button = document.createElement("button");
        button.textContent = name;
        button.className = "category-button";

        // Make the picked one black
        if (name === selectedCategory) {
            button.classList.add("selected");
        }

        // When tapped: remember it, then redraw buttons and items
        button.addEventListener("click", function () {
            selectedCategory = name;
            showCategoryButtons();
            showItems();
        });

        categoryBar.appendChild(button);
    }
}


// Show the items of the picked category
function showItems() {

    // Find the box on the page and empty it
    const menuList = document.getElementById("menuList");
    menuList.innerHTML = "";

    // Add a card for each matching item, one by one
    for (let i = 0; i < allItems.length; i++) {
        const item = allItems[i];

        if (selectedCategory === "All" || item.category === selectedCategory) {
            const card = makeItemCard(item);
            menuList.appendChild(card);
        }
    }
}


// Build one card for one item
function makeItemCard(item) {

    // The card box
    const card = document.createElement("div");
    card.className = "item-card";

    // Grey it out if sold out
    if (item.soldOut === true) {
        card.classList.add("sold-out");
    }

    // The picture tile
    const picture = document.createElement("div");
    picture.className = "item-picture";

    if (item.image) {
        // A real photo
        const img = document.createElement("img");
        img.src = item.image;
        img.alt = item.name;
        picture.appendChild(img);
    } else {
        // An icon from the category
        picture.textContent = iconForCategory(item.category);
    }

    card.appendChild(picture);

    // The Sold out tag
    if (item.soldOut === true) {
        const tag = document.createElement("span");
        tag.className = "sold-out-tag";
        tag.textContent = "Sold out";
        card.appendChild(tag);
    }

    // The name
    const name = document.createElement("div");
    name.className = "item-name";
    name.textContent = item.name;
    card.appendChild(name);

    // The bottom row: price and Add
    const bottom = document.createElement("div");
    bottom.className = "item-bottom";

    const price = document.createElement("span");
    price.className = "item-price";
    price.textContent = "$" + Number(item.price).toFixed(2);   // always 2 decimals
    bottom.appendChild(price);

    const addButton = document.createElement("button");
    addButton.className = "add-button";
    addButton.textContent = "Add";

    if (item.soldOut === true) {
        // Sold out: the button does nothing
        addButton.disabled = true;
    } else {
        addButton.addEventListener("click", function () {
            addToCart(item);
        });
    }

    bottom.appendChild(addButton);
    card.appendChild(bottom);

    return card;
}


// Pick an icon for a category (used when there is no photo)
function iconForCategory(category) {

    if (category === "Burgers") {
        return "🍔";
    }
    if (category === "Sides") {
        return "🍟";
    }
    if (category === "Drinks") {
        return "🥤";
    }
    if (category === "Pizza") {
        return "🍕";
    }
    if (category === "Coffee") {
        return "☕";
    }

    // Any other category
    return "🍽️";
}


// Add an item to the cart
// (For now it only shows a message; part 4 builds the real cart)
function addToCart(item) {
    console.log("Added: " + item.name);
}


// Run it when the page opens
loadMenu();