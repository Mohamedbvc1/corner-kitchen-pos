// "My order" button: open the customer's last order
const myOrderButton = document.getElementById("myOrderButton");

myOrderButton.addEventListener("click", function () {
    const lastOrderNumber = localStorage.getItem("lastOrderNumber");

    // No order yet on this computer
    if (lastOrderNumber === null) {
        alert("You don't have an order yet.");
        return;
    }

    window.location.href = "status.html?order=" + lastOrderNumber;
});