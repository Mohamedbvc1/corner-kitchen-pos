// The only file that talks to the payment company.
// Today it is a fake (test) payment.
// Later, replace this function with a real one (for example Stripe).

async function payWithCard(card, amount) {

    // Pretend we wait for the bank (1 second)
    await new Promise(function (resolve) {
        setTimeout(resolve, 1000);
    });

    // Test rule: this card number is always declined
    if (card.number === "4000000000000002") {
        return {
            approved: false,
            message: "Card declined. Please try another card."
        };
    }

    // Everything else is approved
    return {
        approved: true,
        paymentId: "TEST-" + Date.now(),
        last4: card.number.slice(-4)
    };
}