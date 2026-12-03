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

    // Add each matching item, one by one
    for (let i = 0; i < allItems.length; i++) {
        const item = allItems[i];

        if (selectedCategory === "All" || item.category === selectedCategory) {
            menuList.innerHTML += "<p>" + item.name + " - $" + item.price + "</p>";
        }
    }
}


// Run it when the page opens
loadMenu();