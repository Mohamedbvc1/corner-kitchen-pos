// Find the two password boxes on the register page
const passwordBox = document.getElementById("password");
const confirmBox = document.querySelector("input[name='confirmPassword']");

// Make the "Show password" tick box
const showLabel = document.createElement("label");
const showTick = document.createElement("input");
showTick.type = "checkbox";
showLabel.appendChild(showTick);
showLabel.appendChild(document.createTextNode(" Show password"));

// Put it right under the confirm box
confirmBox.insertAdjacentElement("afterend", showLabel);

// Ticked: show the letters. Not ticked: hide them again
showTick.addEventListener("change", function () {
    if (showTick.checked === true) {
        passwordBox.type = "text";
        confirmBox.type = "text";
    } else {
        passwordBox.type = "password";
        confirmBox.type = "password";
    }
});

// ---------- Show register errors on the page ----------

const registerForm = document.querySelector("form");

// A red line for error messages, placed just above the Register button
const errorLine = document.createElement("p");
errorLine.style.color = "red";
const registerButton = registerForm.querySelector("button");
registerForm.insertBefore(errorLine, registerButton);

registerForm.addEventListener("submit", async function (event) {
    // Stop the browser from leaving the page
    event.preventDefault();
    errorLine.textContent = "";

    // Send the same form values the normal way would send
    const formValues = new URLSearchParams(new FormData(registerForm));

    try {
        const response = await fetch("/register", {
            method: "POST",
            body: formValues
        });

        // Success: the server sends us to the menu
        if (response.redirected === true) {
            window.location.href = response.url;
            return;
        }

        // Problem: show the server's message in red
        const text = await response.text();
        let message = text;

        // Some replies come as JSON, like {"message": "..."}
        if (text.startsWith("{")) {
            message = JSON.parse(text).message;
        }

        errorLine.textContent = message;

    } catch (error) {
        console.log(error);
        errorLine.textContent = "Could not reach the restaurant. Please try again.";
    }
});