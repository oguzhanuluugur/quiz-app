let questions = [];
let currentQuestionIndex = 0;
let answers = [];
let timeLeft = 60;
let timerInterval = null;
let quizStarted = false;
let selectedAnswer = null;

// Initialize quiz
document.addEventListener("DOMContentLoaded", async () => {
  if (!localStorage.getItem("quizToken")) {
    window.location.href = "/";
    return;
  }

  // Check payment status first
  try {
    const status = await apiRequest("/payment/status");
    if (!status.hasAccess) {
      // No payment, redirect to payment page
      window.location.href = "/payment.html";
      return;
    }
  } catch (error) {
    console.error("Error checking payment status:", error);
    // If check fails, still allow access (graceful degradation)
  }

  // Set up sound controls
  setupSoundControls();

  // Load questions
  try {
    questions = await apiRequest("/questions");
    if (questions.length === 0) {
      showError("No questions available. Please contact an admin.");
      return;
    }
    document.getElementById("loading").style.display = "none";
    startQuiz();
  } catch (error) {
    document.getElementById("loading").style.display = "none";
    showError("Failed to load questions. Please try again.");
    console.error(error);
  }
});

function setupSoundControls() {
  // Use setTimeout to ensure DOM is ready
  setTimeout(() => {
    // Sound toggle button
    const soundToggle = document.getElementById("soundToggle");
    if (soundToggle) {
      soundToggle.addEventListener("click", () => {
        const isEnabled = soundManager.toggleMute();
        soundToggle.textContent = isEnabled ? "🔊" : "🔇";
        soundManager.playClick();
      });
    }

    // Volume slider
    const volumeSlider = document.getElementById("volumeSlider");
    if (volumeSlider) {
      // Set initial volume from storage or default
      const savedVolume = localStorage.getItem("quizVolume");
      if (savedVolume) {
        volumeSlider.value = savedVolume;
        soundManager.setVolume(savedVolume / 100);
      } else {
        soundManager.setVolume(parseInt(volumeSlider.value) / 100);
      }

      volumeSlider.addEventListener("input", (e) => {
        const volume = parseInt(e.target.value) / 100;
        soundManager.setVolume(volume);
        localStorage.setItem("quizVolume", e.target.value);
        // Play a quick sound to show volume change
        if (soundManager.isEnabled) {
          soundManager.playClick();
        }
      });
    }
  }, 100);
}

function startQuiz() {
  quizStarted = true;
  currentQuestionIndex = 0;
  answers = [];
  selectedAnswer = null;

  // Play start sound
  soundManager.playQuizStart();

  displayQuestion();
  startTimer();

  // Update button handlers
  const nextBtn = document.getElementById("nextBtn");
  if (nextBtn) {
    nextBtn.style.display = "none";
  }
}

function displayQuestion() {
  const question = questions[currentQuestionIndex];
  if (!question) {
    endQuiz();
    return;
  }

  const content = document.getElementById("quiz-content");
  content.innerHTML = `
    <div class="question">
      <div class="question-number">Question ${currentQuestionIndex + 1} of ${
    questions.length
  }</div>
      <div class="question-text">${question.question}</div>
      <div class="options">
        <div class="option" data-option="A">A. ${question.option_a}</div>
        <div class="option" data-option="B">B. ${question.option_b}</div>
        <div class="option" data-option="C">C. ${question.option_c}</div>
        <div class="option" data-option="D">D. ${question.option_d}</div>
      </div>
      <button id="submitBtn" class="btn-primary" style="margin-top: 20px;">Submit Answer</button>
    </div>
  `;

  // Attach event listeners
  document.querySelectorAll(".option").forEach((option) => {
    option.addEventListener("click", () => {
      document
        .querySelectorAll(".option")
        .forEach((o) => o.classList.remove("selected"));
      option.classList.add("selected");
      selectedAnswer = option.dataset.option;
      // Play click sound
      soundManager.playClick();
    });
  });

  // Submit button
  document.getElementById("submitBtn").addEventListener("click", () => {
    const selected = document.querySelector(".option.selected");
    if (selected) {
      const answer = selected.dataset.option;
      // Play submit sound
      soundManager.playSubmit();

      // Show feedback with sound
      checkAnswerAndProceed(question, answer);
    } else {
      alert("Please select an option");
    }
  });
}

function checkAnswerAndProceed(question, answer) {
  // Temporarily disable the button
  const submitBtn = document.getElementById("submitBtn");
  submitBtn.disabled = true;

  // Check if answer is correct (we'll need to get the correct answer from somewhere)
  // For now, we'll just assume it's being checked server-side
  // Show visual feedback
  const selectedOption = document.querySelector(".option.selected");
  const options = document.querySelectorAll(".option");

  options.forEach((opt) => {
    if (opt.classList.contains("selected")) {
      // Visual feedback - will be updated when we get the correct answer
      opt.style.backgroundColor = "#4CAF50";
      opt.style.color = "white";
    }
  });

  // Small delay for visual feedback, then proceed
  setTimeout(() => {
    submitAnswer(question.id, answer);
    submitBtn.disabled = false;
  }, 500);
}

function submitAnswer(questionId, answer) {
  // Check if already answered
  const existingIndex = answers.findIndex((a) => a.questionId === questionId);
  if (existingIndex >= 0) {
    answers[existingIndex].answer = answer;
  } else {
    answers.push({ questionId, answer });
  }

  selectedAnswer = null;

  // Move to next question
  currentQuestionIndex++;

  if (currentQuestionIndex >= questions.length) {
    endQuiz();
  } else {
    // Play transition sound
    soundManager.playTransition();
    displayQuestion();
    document.getElementById("currentScore").textContent = answers.length;
  }
}

async function endQuiz() {
  clearInterval(timerInterval);

  // Play time's up sound
  soundManager.playTimeUp();

  // Show loading
  document.getElementById("quiz-content").style.display = "none";
  document.getElementById("loading").style.display = "block";

  // Submit answers to server
  try {
    const result = await apiRequest("/submit-quiz", {
      method: "POST",
      body: { answers },
    });

    // Play quiz complete sound
    soundManager.playQuizComplete();

    // Display results
    document.getElementById("loading").style.display = "none";
    document.getElementById("quiz-complete").style.display = "block";
    document.getElementById("finalScore").textContent = result.score;
    document.getElementById("totalQuestions").textContent =
      result.totalQuestions;

    const percentage = ((result.score / result.totalQuestions) * 100).toFixed(
      1
    );
    document.getElementById("percentage").textContent = `(${percentage}%)`;

    // Update button handlers
    document.getElementById("playAgainBtn").addEventListener("click", () => {
      soundManager.playClick();
      window.location.reload();
    });

    document
      .getElementById("viewLeaderboardBtn")
      .addEventListener("click", () => {
        soundManager.playClick();
        navigateToLeaderboard();
      });

    document.getElementById("backHomeBtn").addEventListener("click", () => {
      soundManager.playClick();
      window.location.href = "/";
    });
  } catch (error) {
    console.error("Failed to submit quiz:", error);
    showError("Failed to submit quiz. Please try again.");
  }
}

function startTimer() {
  updateTimerDisplay();

  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      endQuiz();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const timerEl = document.getElementById("timer");
  timerEl.textContent = timeLeft;

  if (timeLeft <= 10) {
    timerEl.classList.add("warning");
    // Play warning sound every second when time is running low
    if (timeLeft > 0) {
      soundManager.playTimerWarning();
    }
  } else if (timeLeft === 0) {
    // Play time's up sound
    soundManager.playTimeUp();
  }
}

function showError(message) {
  const content = document.getElementById("quiz-content");
  content.innerHTML = `<div style="text-align: center; color: #ff6b6b; padding: 40px;">
    <h2>⚠️ Error</h2>
    <p>${message}</p>
    <button onclick="window.location.href='/'" class="btn-primary" style="margin-top: 20px;">Go Home</button>
  </div>`;
}
