let questions = [];
let users = [];
let isEditing = false;

document.addEventListener("DOMContentLoaded", async () => {
  // Check if admin
  const user = await checkAuth();
  if (!user || !user.is_admin) {
    window.location.href = "/";
    return;
  }

  // Tab switching
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;

      document
        .querySelectorAll(".tab-btn")
        .forEach((b) => b.classList.remove("active"));
      document
        .querySelectorAll(".tab-content")
        .forEach((t) => t.classList.remove("active"));

      btn.classList.add("active");
      document.getElementById(`${tab}-tab`).classList.add("active");

      if (tab === "questions") {
        loadQuestions();
      } else if (tab === "users") {
        loadUsers();
      }
    });
  });

  // Load questions
  await loadQuestions();

  // Button handlers
  document.getElementById("addQuestionBtn").addEventListener("click", () => {
    openQuestionModal();
  });

  document.getElementById("refreshBtn").addEventListener("click", async () => {
    await loadQuestions();
  });

  document.getElementById("backHomeBtn").addEventListener("click", () => {
    window.location.href = "/";
  });

  // Modal handlers
  document
    .querySelector(".close")
    .addEventListener("click", closeQuestionModal);
  document
    .getElementById("cancel-btn")
    .addEventListener("click", closeQuestionModal);

  document
    .getElementById("question-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      await saveQuestion();
    });

  // Click outside modal to close
  document.getElementById("question-modal").addEventListener("click", (e) => {
    if (e.target.id === "question-modal") {
      closeQuestionModal();
    }
  });
});

async function loadQuestions() {
  try {
    questions = await apiRequest("/admin/questions");
    displayQuestions();
  } catch (error) {
    console.error("Failed to load questions:", error);
    showError("Failed to load questions");
  }
}

async function loadUsers() {
  try {
    users = await apiRequest("/admin/users");
    displayUsers();
  } catch (error) {
    console.error("Failed to load users:", error);
    showError("Failed to load users");
  }
}

function displayQuestions() {
  const container = document.getElementById("questions-list");

  if (questions.length === 0) {
    container.innerHTML =
      '<p style="text-align: center; color: #999;">No questions yet. Add your first question!</p>';
    return;
  }

  container.innerHTML = questions
    .map(
      (q) => `
    <div class="question-item">
      <div class="question-item-content">
        <div class="question-text"><strong>Q:</strong> ${escapeHtml(
          q.question
        )}</div>
        <div style="color: #999; font-size: 0.9em;">
          A: ${escapeHtml(q.option_a)} | B: ${escapeHtml(q.option_b)} | 
          C: ${escapeHtml(q.option_c)} | D: ${escapeHtml(q.option_d)}
        </div>
        <div style="color: #ffd700; margin-top: 5px;">Correct: ${
          q.correct_answer
        }</div>
      </div>
      <div class="question-actions">
        <button class="btn-primary" onclick="editQuestion(${
          q.id
        })">Edit</button>
        <button class="btn-secondary" onclick="deleteQuestion(${
          q.id
        })">Delete</button>
      </div>
    </div>
  `
    )
    .join("");
}

function displayUsers() {
  const container = document.getElementById("users-list");

  if (users.length === 0) {
    container.innerHTML =
      '<p style="text-align: center; color: #999;">No users yet.</p>';
    return;
  }

  container.innerHTML = users
    .map((u) => {
      const date = new Date(u.created_at).toLocaleDateString();
      return `
      <div class="user-item">
        <div class="user-info">
          <div class="user-name">${escapeHtml(u.name)} ${
        u.is_admin ? '<span style="color: #ffd700;">⭐</span>' : ""
      }</div>
          <div class="user-meta">${escapeHtml(u.email)} • Joined: ${date}</div>
        </div>
      </div>
    `;
    })
    .join("");
}

function openQuestionModal(question = null) {
  const modal = document.getElementById("question-modal");
  modal.style.display = "flex";

  if (question) {
    isEditing = true;
    document.getElementById("modal-title").textContent = "Edit Question";
    document.getElementById("question-id").value = question.id;
    document.getElementById("question-text").value = question.question;
    document.getElementById("option-a").value = question.option_a;
    document.getElementById("option-b").value = question.option_b;
    document.getElementById("option-c").value = question.option_c;
    document.getElementById("option-d").value = question.option_d;
    document.getElementById("correct-answer").value = question.correct_answer;
  } else {
    isEditing = false;
    document.getElementById("modal-title").textContent = "Add Question";
    document.getElementById("question-form").reset();
    document.getElementById("question-id").value = "";
  }
}

function closeQuestionModal() {
  document.getElementById("question-modal").style.display = "none";
}

async function saveQuestion() {
  const questionId = document.getElementById("question-id").value;
  const question = document.getElementById("question-text").value;
  const option_a = document.getElementById("option-a").value;
  const option_b = document.getElementById("option-b").value;
  const option_c = document.getElementById("option-c").value;
  const option_d = document.getElementById("option-d").value;
  const correct_answer = document.getElementById("correct-answer").value;

  try {
    if (isEditing) {
      await apiRequest(`/admin/questions/${questionId}`, {
        method: "PUT",
        body: {
          question,
          option_a,
          option_b,
          option_c,
          option_d,
          correct_answer,
        },
      });
    } else {
      await apiRequest("/admin/questions", {
        method: "POST",
        body: {
          question,
          option_a,
          option_b,
          option_c,
          option_d,
          correct_answer,
        },
      });
    }

    closeQuestionModal();
    await loadQuestions();
  } catch (error) {
    alert("Failed to save question: " + error.message);
  }
}

async function editQuestion(id) {
  const question = questions.find((q) => q.id === id);
  if (question) {
    openQuestionModal(question);
  }
}

async function deleteQuestion(id) {
  if (!confirm("Are you sure you want to delete this question?")) {
    return;
  }

  try {
    await apiRequest(`/admin/questions/${id}`, {
      method: "DELETE",
    });
    await loadQuestions();
  } catch (error) {
    alert("Failed to delete question: " + error.message);
  }
}

function showError(message) {
  const container = document.getElementById("questions-list");
  container.innerHTML = `<p style="text-align: center; color: #ff6b6b;">${message}</p>`;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
