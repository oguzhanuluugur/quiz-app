// API Base URL
const API_BASE = window.location.origin;

// Token Management
function setToken(token) {
  localStorage.setItem("quizToken", token);
}

function getToken() {
  return localStorage.getItem("quizToken");
}

function removeToken() {
  localStorage.removeItem("quizToken");
}

function setUser(user) {
  localStorage.setItem("quizUser", JSON.stringify(user));
}

function getUser() {
  const user = localStorage.getItem("quizUser");
  return user ? JSON.parse(user) : null;
}

function removeUser() {
  localStorage.removeItem("quizUser");
}

// API Request Helper
async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const config = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  };

  if (options.body && typeof options.body === "object") {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${API_BASE}/api${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Something went wrong");
    }

    return data;
  } catch (error) {
    console.error("API Error:", error);
    throw error;
  }
}

// Check if user is authenticated
async function checkAuth() {
  const token = getToken();
  if (!token) return null;

  try {
    const data = await apiRequest("/me");
    setUser(data.user);
    return data.user;
  } catch (error) {
    removeToken();
    removeUser();
    return null;
  }
}

// Auth Functions
async function login(email, password) {
  const data = await apiRequest("/login", {
    method: "POST",
    body: { email, password },
  });
  setToken(data.token);
  setUser(data.user);
  return data;
}

async function register(name, email, password) {
  const data = await apiRequest("/register", {
    method: "POST",
    body: { name, email, password },
  });
  setToken(data.token);
  setUser(data.user);
  return data;
}

function logout() {
  removeToken();
  removeUser();
  window.location.href = "/";
}

// Navigation
function navigateToQuiz() {
  window.location.href = "/quiz.html";
}

function navigateToLeaderboard() {
  window.location.href = "/leaderboard.html";
}

function navigateToAdmin() {
  window.location.href = "/admin.html";
}

// Initialize index page
if (document.getElementById("loginForm")) {
  document.addEventListener("DOMContentLoaded", async () => {
    // Check authentication
    const user = await checkAuth();
    if (user) {
      document.getElementById("auth-section").style.display = "none";
      document.getElementById("user-section").style.display = "block";
      document.getElementById("userName").textContent = user.name;
    }

    // Tab switching
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tab;

        document
          .querySelectorAll(".tab-btn")
          .forEach((b) => b.classList.remove("active"));
        document
          .querySelectorAll(".auth-form")
          .forEach((f) => f.classList.remove("active"));

        btn.classList.add("active");
        document.getElementById(`${tab}-form`).classList.add("active");

        document
          .getElementById(`${tab === "login" ? "login" : "register"}Error`)
          .classList.remove("show");
      });
    });

    // Login form
    document
      .getElementById("loginForm")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        const email = document.getElementById("loginEmail").value;
        const password = document.getElementById("loginPassword").value;

        try {
          await login(email, password);
          window.location.reload();
        } catch (error) {
          const errorEl = document.getElementById("loginError");
          errorEl.textContent = error.message;
          errorEl.classList.add("show");
        }
      });

    // Register form
    document
      .getElementById("registerForm")
      .addEventListener("submit", async (e) => {
        e.preventDefault();
        const name = document.getElementById("registerName").value;
        const email = document.getElementById("registerEmail").value;
        const password = document.getElementById("registerPassword").value;

        try {
          await register(name, email, password);
          window.location.reload();
        } catch (error) {
          const errorEl = document.getElementById("registerError");
          errorEl.textContent = error.message;
          errorEl.classList.add("show");
        }
      });

    // Button handlers
    document
      .getElementById("startQuizBtn")
      ?.addEventListener("click", async () => {
        // Check payment status first
        try {
          const status = await apiRequest("/payment/status");
          if (status.hasAccess) {
            // Has payment, go to quiz
            navigateToQuiz();
          } else {
            // No payment, go to payment page
            window.location.href = "/payment.html";
          }
        } catch (error) {
          console.error("Error checking payment:", error);
          // On error, go to payment page for safety
          window.location.href = "/payment.html";
        }
      });
    document
      .getElementById("viewLeaderboardBtn")
      ?.addEventListener("click", navigateToLeaderboard);
    document.getElementById("logoutBtn")?.addEventListener("click", () => {
      logout();
      window.location.reload();
    });
  });
}
