// Make the Reset orders button
const resetButton = document.createElement("button");
resetButton.textContent = "Reset orders";
resetButton.style.marginTop = "1rem";

// Put it at the bottom of the page
const pageArea = document.querySelector("main") || document.body;
pageArea.appendChild(resetButton);

// What happens when it is clicked
resetButton.addEventListener("click", async function () {
  // Ask first, so it is never clicked by mistake
  const sure = confirm("Back up and clear ALL orders?");
  if (!sure) {
    return;
  }

  // The server only accepts JSON here
  const response = await fetch("/api/manager/orders/reset", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  });

  const data = await response.json();
  alert(data.message);

  // Reload so the report shows the empty list
  location.reload();
});