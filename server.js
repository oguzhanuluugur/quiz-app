const express = require("express");
require("dotenv").config();
const sqlite3 = require("sqlite3").verbose();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
// Stripe Initialization with your API key
let stripe = null;
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || null;
const STRIPE_PUBLISHABLE_KEY = process.env.STRIPE_PUBLISHABLE_KEY || null;

try {
  if (STRIPE_SECRET_KEY) {
    stripe = require("stripe")(STRIPE_SECRET_KEY);
    console.log("✅ Stripe initialized");
  } else {
    console.log("⚠️ STRIPE_SECRET_KEY not set. Running in simulation mode");
  }
} catch (error) {
  console.log("⚠️ Stripe initialization failed, using simulation mode");
}

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET =
  process.env.JWT_SECRET || "your-secret-key-change-in-production";

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

// Initialize Database
const db = new sqlite3.Database("./quiz.db");

db.serialize(() => {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    is_admin INTEGER DEFAULT 0
  )`);

  // Questions table
  db.run(`CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    question TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Scores table
  db.run(`CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    score INTEGER NOT NULL,
    total_questions INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);

  // Payments table (for future payment integration)
  db.run(`CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    payment_method TEXT,
    status TEXT DEFAULT 'pending',
    transaction_id TEXT,
    payment_gateway TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);

  // Payment plans/packages (for subscription or one-time payments)
  db.run(`CREATE TABLE IF NOT EXISTS payment_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    amount REAL NOT NULL,
    currency TEXT DEFAULT 'USD',
    duration_days INTEGER,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Create default admin user
  const hashedPassword = bcrypt.hashSync("admin123", 10);
  db.run(
    `INSERT OR IGNORE INTO users (email, password, name, is_admin) 
          VALUES (?, ?, ?, ?)`,
    ["admin@quiz.com", hashedPassword, "Admin", 1]
  );

  // Insert sample questions if none exist
  db.get("SELECT COUNT(*) as count FROM questions", (err, row) => {
    if (row.count === 0) {
      const sampleQuestions = [
        ["What is 2 + 2?", "3", "4", "5", "6", "B"],
        ["Capital of Turkey?", "Istanbul", "Ankara", "Izmir", "Antalya", "B"],
        ["Largest planet?", "Earth", "Mars", "Jupiter", "Saturn", "C"],
        [
          "Inventor of JavaScript?",
          "Bill Gates",
          "Mark Zuckerberg",
          "Brendan Eich",
          "Steve Jobs",
          "C",
        ],
      ];
      const stmt = db.prepare(`INSERT INTO questions 
        (question, option_a, option_b, option_c, option_d, correct_answer) 
        VALUES (?, ?, ?, ?, ?, ?)`);
      sampleQuestions.forEach((q) => stmt.run(q));
      stmt.finalize();
    }
  });
});

// JWT Verification Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access token required" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Invalid token" });
    req.user = user;
    next();
  });
};

// Admin Middleware
const isAdmin = (req, res, next) => {
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

// ============ AUTH ROUTES ============

// Register
app.post("/api/register", async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: "All fields required" });
  }

  const hashedPassword = bcrypt.hashSync(password, 10);

  db.run(
    "INSERT INTO users (email, password, name) VALUES (?, ?, ?)",
    [email, hashedPassword, name],
    function (err) {
      if (err) {
        if (err.message.includes("UNIQUE")) {
          return res.status(400).json({ error: "Email already exists" });
        }
        return res.status(500).json({ error: err.message });
      }

      const token = jwt.sign(
        { id: this.lastID, email, name, is_admin: 0 },
        JWT_SECRET
      );

      res.json({ token, user: { id: this.lastID, email, name, is_admin: 0 } });
    }
  );
});

// Login
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    if (!bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        is_admin: user.is_admin,
      },
      JWT_SECRET
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        is_admin: user.is_admin,
      },
    });
  });
});

// Get current user
app.get("/api/me", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

// ============ QUIZ ROUTES ============

// Get questions for quiz
app.get("/api/questions", authenticateToken, (req, res) => {
  db.all(
    "SELECT id, question, option_a, option_b, option_c, option_d FROM questions",
    (err, questions) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(questions);
    }
  );
});

// Submit quiz answers
app.post("/api/submit-quiz", authenticateToken, (req, res) => {
  const { answers } = req.body;
  const userId = req.user.id;

  if (!answers || !Array.isArray(answers)) {
    return res.status(400).json({ error: "Invalid answers format" });
  }

  let score = 0;
  const totalQuestions = answers.length;

  // Get all questions with correct answers
  db.all("SELECT id, correct_answer FROM questions", (err, questions) => {
    if (err) return res.status(500).json({ error: err.message });

    questions.forEach((q) => {
      const answer = answers.find((a) => a.questionId === q.id);
      if (answer && answer.answer === q.correct_answer) {
        score++;
      }
    });

    // Save score to database
    db.run(
      "INSERT INTO scores (user_id, score, total_questions) VALUES (?, ?, ?)",
      [userId, score, totalQuestions],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });

        res.json({ score, totalQuestions, success: true });
      }
    );
  });
});

// ============ LEADERBOARD ROUTE ============

app.get("/api/leaderboard", (req, res) => {
  const query = `
    SELECT 
      u.name,
      s.score,
      s.total_questions,
      s.created_at,
      ROUND(CAST(s.score AS FLOAT) / CAST(s.total_questions AS FLOAT) * 100, 2) as percentage
    FROM scores s
    JOIN users u ON s.user_id = u.id
    ORDER BY s.score DESC, s.created_at ASC
    LIMIT 100
  `;

  db.all(query, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// ============ ADMIN ROUTES ============

// Get all questions (admin)
app.get("/api/admin/questions", authenticateToken, isAdmin, (req, res) => {
  db.all("SELECT * FROM questions", (err, questions) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(questions);
  });
});

// Add question (admin)
app.post("/api/admin/questions", authenticateToken, isAdmin, (req, res) => {
  const { question, option_a, option_b, option_c, option_d, correct_answer } =
    req.body;

  if (
    !question ||
    !option_a ||
    !option_b ||
    !option_c ||
    !option_d ||
    !correct_answer
  ) {
    return res.status(400).json({ error: "All fields required" });
  }

  db.run(
    "INSERT INTO questions (question, option_a, option_b, option_c, option_d, correct_answer) VALUES (?, ?, ?, ?, ?, ?)",
    [question, option_a, option_b, option_c, option_d, correct_answer],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, success: true });
    }
  );
});

// Update question (admin)
app.put("/api/admin/questions/:id", authenticateToken, isAdmin, (req, res) => {
  const { question, option_a, option_b, option_c, option_d, correct_answer } =
    req.body;
  const id = req.params.id;

  db.run(
    "UPDATE questions SET question = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?, correct_answer = ? WHERE id = ?",
    [question, option_a, option_b, option_c, option_d, correct_answer, id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    }
  );
});

// Delete question (admin)
app.delete(
  "/api/admin/questions/:id",
  authenticateToken,
  isAdmin,
  (req, res) => {
    const id = req.params.id;

    db.run("DELETE FROM questions WHERE id = ?", [id], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  }
);

// Get all users (admin)
app.get("/api/admin/users", authenticateToken, isAdmin, (req, res) => {
  db.all(
    "SELECT id, email, name, created_at, is_admin FROM users",
    (err, users) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(users);
    }
  );
});

// ============ PAYMENT ROUTES ============

// Publishable key for frontend initialization
app.get("/api/config/stripe-publishable-key", (req, res) => {
  if (!STRIPE_PUBLISHABLE_KEY) {
    return res.json({ publishableKey: null });
  }
  res.json({ publishableKey: STRIPE_PUBLISHABLE_KEY });
});

// Get available payment plans
app.get("/api/payment-plans", (req, res) => {
  db.all("SELECT * FROM payment_plans WHERE is_active = 1", (err, plans) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(plans);
  });
});

// Create payment intent (works with or without Stripe)
app.post("/api/payment/create", authenticateToken, async (req, res) => {
  const { plan_id, amount, currency } = req.body;
  const userId = req.user.id;

  if (!plan_id || !amount) {
    return res.status(400).json({ error: "Plan ID and amount required" });
  }

  try {
    let clientSecret = null;

    // Generate unique transaction ID first to include in Stripe metadata
    const transactionId = `TXN-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    // Try to use Stripe if available
    if (stripe) {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amount * 100, // Stripe uses cents
        currency: currency || "usd",
        metadata: {
          user_id: userId,
          plan_id: plan_id,
          transaction_id: transactionId,
        },
        automatic_payment_methods: { enabled: true },
      });
      clientSecret = paymentIntent.client_secret;
    }

    db.run(
      "INSERT INTO payments (user_id, amount, currency, status, transaction_id, payment_gateway) VALUES (?, ?, ?, ?, ?, ?)",
      [
        userId,
        amount,
        currency || "USD",
        "pending",
        transactionId,
        stripe ? "stripe" : "simulation",
      ],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });

        res.json({
          success: true,
          payment_id: this.lastID,
          transaction_id: transactionId,
          client_secret: clientSecret,
          amount: amount,
          currency: currency || "USD",
        });
      }
    );
  } catch (error) {
    console.error("Payment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Update payment status (called by payment gateway webhook)
// Stripe Webhook to update payment status securely
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    if (!stripe) {
      return res.status(400).send("Stripe not configured");
    }

    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = stripe.webhooks.constructEvent(
        req.body,
        sig,
        process.env.STRIPE_WEBHOOK_SECRET
      );
    } catch (err) {
      return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      const txId = paymentIntent.metadata?.transaction_id;
      if (txId) {
        db.run(
          "UPDATE payments SET status = ?, payment_gateway = ? WHERE transaction_id = ?",
          ["completed", "stripe", txId]
        );
      }
    } else if (event.type === "payment_intent.payment_failed") {
      const paymentIntent = event.data.object;
      const txId = paymentIntent.metadata?.transaction_id;
      if (txId) {
        db.run(
          "UPDATE payments SET status = ?, payment_gateway = ? WHERE transaction_id = ?",
          ["failed", "stripe", txId]
        );
      }
    }

    res.json({ received: true });
  }
);

// Get user's payment history
app.get("/api/payments", authenticateToken, (req, res) => {
  const userId = req.user.id;

  db.all(
    "SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
    (err, payments) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(payments);
    }
  );
});

// Check if user has active payment
app.get("/api/payment/status", authenticateToken, (req, res) => {
  const userId = req.user.id;

  db.get(
    "SELECT * FROM payments WHERE user_id = ? AND status = 'completed' ORDER BY created_at DESC LIMIT 1",
    [userId],
    (err, payment) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ hasAccess: !!payment, payment });
    }
  );
});

// Simulate payment (for testing - works without Stripe)
app.post("/api/payment/simulate", authenticateToken, (req, res) => {
  const userId = req.user.id;
  const { plan_id, amount, currency } = req.body;

  if (!plan_id || !amount) {
    return res.status(400).json({ error: "Plan ID and amount required" });
  }

  // Generate unique transaction ID
  const transactionId = `TXN-${Date.now()}-${Math.random()
    .toString(36)
    .substr(2, 9)}`;

  // Insert payment as completed (simulation)
  db.run(
    "INSERT INTO payments (user_id, amount, currency, status, transaction_id, payment_gateway) VALUES (?, ?, ?, ?, ?, ?)",
    [
      userId,
      amount,
      currency || "USD",
      "completed",
      transactionId,
      "simulation",
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        success: true,
        payment_id: this.lastID,
        transaction_id: transactionId,
        message: "Payment simulation completed successfully",
      });
    }
  );
});

// Admin: Get all payments
app.get("/api/admin/payments", authenticateToken, isAdmin, (req, res) => {
  db.all(
    `SELECT p.*, u.name as user_name, u.email 
     FROM payments p 
     JOIN users u ON p.user_id = u.id 
     ORDER BY p.created_at DESC`,
    (err, payments) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(payments);
    }
  );
});

// Admin: Create payment plan
app.post("/api/admin/payment-plans", authenticateToken, isAdmin, (req, res) => {
  const { name, description, amount, currency, duration_days } = req.body;

  if (!name || !amount) {
    return res.status(400).json({ error: "Name and amount required" });
  }

  db.run(
    "INSERT INTO payment_plans (name, description, amount, currency, duration_days) VALUES (?, ?, ?, ?, ?)",
    [name, description, amount, currency || "USD", duration_days],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, success: true });
    }
  );
});

// Start server
app.listen(PORT, () => {
  console.log(`Quiz app running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on("SIGINT", () => {
  db.close();
  process.exit(0);
});
