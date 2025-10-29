let selectedPlan = null;

document.addEventListener("DOMContentLoaded", async () => {
  if (!localStorage.getItem("quizToken")) {
    window.location.href = "/";
    return;
  }

  // Check if user already has access
  try {
    const status = await apiRequest("/payment/status");
    if (status.hasAccess) {
      // Already paid, redirect to quiz
      console.log("User has access, redirecting to quiz");
      window.location.href = "/quiz.html";
      return;
    }
    console.log("User does not have access yet, showing payment page");
  } catch (error) {
    console.error("Error checking payment status:", error);
  }

  // Load payment plans
  loadPaymentPlans();

  // Check if returning from successful payment
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("success") === "true") {
    document.getElementById("payment-plans").style.display = "none";
    document.getElementById("payment-form").style.display = "none";
    document.getElementById("payment-success").style.display = "block";
  }

  // Setup button handlers
  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      logout();
    });
  }
});

async function loadPaymentPlans() {
  try {
    console.log("Loading payment plans...");
    const plans = await apiRequest("/payment-plans");
    console.log("Received plans:", plans);

    if (plans.length === 0) {
      // No plans available, create a default one
      console.log("No plans found, creating default plan");
      const loadingEl = document.getElementById("loading");
      if (loadingEl) {
        loadingEl.style.display = "none";
      }

      const plansEl = document.getElementById("payment-plans");
      if (plansEl) {
        plansEl.style.display = "block";
        plansEl.innerHTML = `
          <h2>Choose Your Plan</h2>
          <div class="plans-grid">
            <div class="payment-box">
              <h3>Premium Access</h3>
              <p>Get access to all quizzes</p>
              <div class="price">$9.99</div>
              <button class="btn-primary" onclick="selectPlan({id: 1, name: 'Premium', amount: 9.99, currency: 'USD'})">Select</button>
            </div>
          </div>
        `;
      }
    } else {
      // Display available plans
      console.log("Displaying plans");
      displayPlans(plans);

      const loadingEl = document.getElementById("loading");
      if (loadingEl) {
        loadingEl.style.display = "none";
      }

      const plansEl = document.getElementById("payment-plans");
      if (plansEl) {
        plansEl.style.display = "block";
      }
    }
  } catch (error) {
    console.error("Error loading payment plans:", error);
    const loadingEl = document.getElementById("loading");
    if (loadingEl) {
      loadingEl.innerHTML = `
        <p style="color: #ff6b6b;">Error loading payment plans. Please try again.</p>
      `;
    }
  }
}

function displayPlans(plans) {
  const plansGrid = document.getElementById("plansGrid");

  plansGrid.innerHTML = plans
    .map(
      (plan) => `
    <div class="payment-box">
      <h3>${plan.name}</h3>
      <p>${plan.description || "Premium access to quizzes"}</p>
      <div class="price">
        <span class="currency">${plan.currency || "USD"}</span>
        <span class="amount">${plan.amount}</span>
      </div>
      ${
        plan.duration_days
          ? `<p class="duration">Valid for ${plan.duration_days} days</p>`
          : ""
      }
      <button class="btn-primary" onclick="selectPlan(${JSON.stringify(
        plan
      ).replace(/"/g, "&quot;")})">
        Select Plan
      </button>
    </div>
  `
    )
    .join("");
}

function selectPlan(plan) {
  selectedPlan = plan;

  // Update display
  document.getElementById("payment-plans").style.display = "none";
  document.getElementById("payment-form").style.display = "block";

  document.getElementById("planSummary").innerHTML = `
    <div class="summary-item">
      <span>Plan:</span>
      <strong>${plan.name}</strong>
    </div>
    <div class="summary-item">
      <span>Amount:</span>
      <strong>${plan.currency || "USD"} ${plan.amount}</strong>
    </div>
  `;

  // Play selection sound
  if (typeof soundManager !== "undefined" && soundManager.isEnabled) {
    soundManager.playClick();
  }

  // Setup payment button
  const payBtn = document.getElementById("simulatePaymentBtn");
  payBtn.onclick = () => processPayment(plan);
}

async function processPayment(plan) {
  try {
    // Disable button during payment
    const payBtn = document.getElementById("simulatePaymentBtn");
    const realPayBtn = document.getElementById("submitPaymentBtn");

    if (payBtn) payBtn.disabled = true;
    if (realPayBtn) realPayBtn.disabled = true;

    // Create Stripe Payment Intent
    console.log("Creating Stripe payment intent...");
    const result = await apiRequest("/payment/create", {
      method: "POST",
      body: {
        plan_id: plan.id,
        amount: plan.amount,
        currency: plan.currency || "USD",
      },
    });

    console.log("Payment intent created:", result);

    if (result.client_secret) {
      // Redirect to Stripe Checkout
      const redirectUrl = `/payment-checkout.html?client_secret=${result.client_secret}&plan_id=${plan.id}`;
      window.location.href = redirectUrl;
    } else {
      // Fallback to simulation if no Stripe key
      const simulateResult = await apiRequest("/payment/simulate", {
        method: "POST",
        body: {
          plan_id: plan.id,
          amount: plan.amount,
          currency: plan.currency || "USD",
        },
      });

      if (simulateResult.success) {
        document.getElementById("payment-form").style.display = "none";
        document.getElementById("payment-success").style.display = "block";

        if (typeof soundManager !== "undefined" && soundManager.isEnabled) {
          soundManager.playSuccess();
        }
      }
    }
  } catch (error) {
    console.error("Payment error details:", error);
    alert("Payment failed: " + (error.message || "Please try again."));

    // Re-enable button
    const payBtn = document.getElementById("simulatePaymentBtn");
    if (payBtn) {
      payBtn.disabled = false;
    }
  }
}

// Expose to window for inline onclick
window.selectPlan = selectPlan;

// Quiz button handler
document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    const quizBtn = document.getElementById("goToQuizBtn");
    if (quizBtn) {
      quizBtn.addEventListener("click", () => {
        if (typeof soundManager !== "undefined" && soundManager.isEnabled) {
          soundManager.playClick();
        }
        window.location.href = "/quiz.html";
      });
    }
  }, 100);
});
