// ---------- Show password tick box on the Login page ----------

// Find the password box
const passwordBox = document.getElementById("password");

// Make a label with a tick box inside it
const showLabel = document.createElement("label");
const showTick = document.createElement("input");
showTick.type = "checkbox";

// The page makes every box full width, so keep the tick box small
showTick.style.width = "auto";

showLabel.appendChild(showTick);
showLabel.appendChild(document.createTextNode(" Show password"));

// A little gap above it, and normal (not bold) text
showLabel.style.marginTop = "0.5rem";
showLabel.style.fontWeight = "normal";

// Put the tick box right under the password box
passwordBox.insertAdjacentElement("afterend", showLabel);

// When the tick box changes, show or hide the password
showTick.addEventListener("change", function () {
    if (showTick.checked === true) {
        passwordBox.type = "text";
    } else {
        passwordBox.type = "password";
    }
});

// ---------- Show login errors on the page ----------

// Find the login form
const loginForm = document.querySelector("form");

// Make a red line for the error, just above the Log In button
const errorLine = document.createElement("p");
errorLine.style.color = "red";
errorLine.style.marginBottom = "0.5rem";
loginForm.insertBefore(errorLine, loginForm.querySelector("button"));

// When the form is sent, send it ourselves so we stay on the page
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Clear any old error
    errorLine.textContent = "";

    // Take what was typed in the form
    const formValues = new URLSearchParams(new FormData(loginForm));

    try {
        const response = await fetch("/login", {
            method: "POST",
            body: formValues
        });

        // The server sent us to another page: the login worked
        if (response.redirected === true) {
            window.location.href = response.url;
            return;
        }

        // The login worked but the server didn't say where to go
        if (response.ok === true) {
            window.location.href = "/menu.html";
            return;
        }

        // Something went wrong: show the server's message in red
        const text = await response.text();
        let message = text;

        if (text.startsWith("{")) {
            message = JSON.parse(text).message;
        }

        errorLine.textContent = message;
    } catch (error) {
        console.log(error);
        errorLine.textContent = "Could not reach the restaurant. Please try again.";
    }
});