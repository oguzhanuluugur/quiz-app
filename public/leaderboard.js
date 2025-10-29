document.addEventListener("DOMContentLoaded", async () => {
  // Load leaderboard
  try {
    const leaderboard = await apiRequest("/leaderboard");
    displayLeaderboard(leaderboard);
    document.getElementById("loading").style.display = "none";
  } catch (error) {
    console.error("Failed to load leaderboard:", error);
    document.getElementById("loading").style.display = "none";
    document.getElementById("leaderboard").innerHTML =
      '<p style="text-align: center; color: #ff6b6b;">Failed to load leaderboard</p>';
  }

  // Back button
  document.getElementById("backBtn").addEventListener("click", () => {
    window.location.href = "/";
  });
});

function displayLeaderboard(leaderboard) {
  const container = document.getElementById("leaderboard");

  if (leaderboard.length === 0) {
    container.innerHTML =
      '<p style="text-align: center; color: #999;">No scores yet. Be the first!</p>';
    return;
  }

  container.innerHTML = leaderboard
    .map((entry, index) => {
      const rank = index + 1;
      let rankClass = "";

      if (rank === 1) rankClass = "gold";
      else if (rank === 2) rankClass = "silver";
      else if (rank === 3) rankClass = "bronze";

      const date = new Date(entry.created_at).toLocaleDateString();

      return `
      <div class="leaderboard-item">
        <div class="rank ${rankClass}">${rank}</div>
        <div class="user-info">
          <div class="user-name">${escapeHtml(entry.name)}</div>
          <div class="user-meta">${date}</div>
        </div>
        <div class="score-info">
          <div class="score-value">${entry.score} / ${
        entry.total_questions
      }</div>
          <div class="score-percentage">${entry.percentage}%</div>
        </div>
      </div>
    `;
    })
    .join("");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
