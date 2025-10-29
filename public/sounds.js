// Sound System for Quiz Game
class QuizSoundManager {
  constructor() {
    this.audioContext = null;
    this.isEnabled = true;
    this.volume = 0.5; // 0 to 1
    this.backgroundMusicEnabled = true;
    this.initAudioContext();
  }

  initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext ||
        window.webkitAudioContext)();
    } catch (e) {
      console.warn("Web Audio API not supported");
      this.isEnabled = false;
    }
  }

  playTone(frequency, duration, type = "sine", volume = this.volume) {
    if (!this.isEnabled || !this.audioContext) return;

    try {
      const oscillator = this.audioContext.createOscillator();
      const gainNode = this.audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = type;

      gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.01,
        this.audioContext.currentTime + duration
      );

      oscillator.start(this.audioContext.currentTime);
      oscillator.stop(this.audioContext.currentTime + duration);
    } catch (e) {
      console.warn("Error playing sound:", e);
    }
  }

  playChord(frequencies, duration, volume = this.volume * 0.7) {
    if (!this.isEnabled || !this.audioContext) return;

    try {
      frequencies.forEach((freq, index) => {
        setTimeout(() => {
          this.playTone(freq, duration * 1.2, "sine", volume);
        }, index * 20);
      });
    } catch (e) {
      console.warn("Error playing chord:", e);
    }
  }

  // Correct Answer Sound - Happy chime
  playCorrectAnswer() {
    this.playChord([523.25, 659.25, 783.99], 0.3); // C, E, G - C major chord
  }

  // Wrong Answer Sound - Sad beep
  playWrongAnswer() {
    this.playTone(300, 0.2, "sawtooth", 0.4);
    setTimeout(() => this.playTone(250, 0.3, "sawtooth", 0.3), 100);
  }

  // Click/Select Sound
  playClick() {
    this.playTone(800, 0.1, "sine", 0.2);
  }

  // Timer Warning Sound
  playTimerWarning() {
    this.playTone(400, 0.15, "square", 0.3);
  }

  // Time's Up Sound
  playTimeUp() {
    // Descending tone
    this.playTone(523.25, 0.2, "sine", 0.5);
    setTimeout(() => this.playTone(400, 0.2, "sine", 0.5), 200);
    setTimeout(() => this.playTone(300, 0.4, "sine", 0.5), 400);
  }

  // Quiz Complete Sound - Victory fanfare
  playQuizComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66]; // C, E, G, C, D
    notes.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.15, "sine", 0.6);
      }, index * 150);
    });
  }

  // Success Sound - Quick upward chirp
  playSuccess() {
    this.playTone(400, 0.1, "sine", 0.3);
    setTimeout(() => this.playTone(600, 0.1, "sine", 0.3), 50);
    setTimeout(() => this.playTone(800, 0.2, "sine", 0.3), 100);
  }

  // Start Quiz Sound
  playQuizStart() {
    const notes = [440, 523.25, 659.25]; // A, C, E
    notes.forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.2, "sine", 0.4);
      }, index * 100);
    });
  }

  // Submit Answer Sound
  playSubmit() {
    this.playTone(600, 0.15, "square", 0.25);
  }

  // Smooth transition sound
  playTransition() {
    this.playTone(440, 0.1, "sine", 0.2);
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  setEnabled(enabled) {
    this.isEnabled = enabled;
  }

  toggleMute() {
    this.isEnabled = !this.isEnabled;
    return this.isEnabled;
  }
}

// Create global sound manager instance
const soundManager = new QuizSoundManager();



