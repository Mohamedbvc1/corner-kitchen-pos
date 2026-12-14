// Find the form on the page
const addStaffForm = document.getElementById("addStaffForm");

// Run this when Save staff is pressed
addStaffForm.addEventListener("submit", async function (event) {
    // Stop the page from reloading
    event.preventDefault();

    // The message line at the top of the page
    const message = document.getElementById("message");

    // Gather what was typed
    const newStaff = {
        name: document.getElementById("staffName").value,
        username: document.getElementById("staffUsername").value,
        email: document.getElementById("staffEmail").value,
        password: document.getElementById("staffPassword").value,
        role: document.getElementById("staffRole").value
    };

    // Send it to the server
    const response = await fetch("/api/manager/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newStaff)
    });
    const result = await response.json();

    // Show the server's answer
    message.textContent = result.message;

    if (response.ok) {
        // It worked: clear the form and reload the list
        message.className = "";
        addStaffForm.reset();
        location.reload();
    } else {
        // It failed: show the message in red
        message.className = "error";
    }
});