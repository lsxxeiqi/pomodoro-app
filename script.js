let workTime = parseInt(localStorage.getItem('pomodoro_workTime')) || 45 * 60;
let pauseTime = parseInt(localStorage.getItem('pomodoro_pauseTime')) || 10 * 60;
let isWork = localStorage.getItem('pomodoro_isWork') === 'false' ? false : true;
let timeLeft = localStorage.getItem('pomodoro_timeLeft') !== null ? parseInt(localStorage.getItem('pomodoro_timeLeft')) : workTime;
let soundEnabled = localStorage.getItem('pomodoro_soundEnabled') === 'false' ? false : true;
let showSeconds = localStorage.getItem('pomodoro_showSeconds') === 'true';
let currentTheme = localStorage.getItem('pomodoro_theme') || 'light-theme';

if (currentTheme === 'dark-theme') {
    document.body.classList.remove('light-theme');
} else {
    document.body.classList.add('light-theme');
}

let timerInterval = null;
let audioCtx = null;
let expectedEndTime = null;
let wakeLock = null;

function saveState() {
    localStorage.setItem('pomodoro_workTime', workTime);
    localStorage.setItem('pomodoro_pauseTime', pauseTime);
    localStorage.setItem('pomodoro_isWork', isWork);
    localStorage.setItem('pomodoro_timeLeft', timeLeft);
    localStorage.setItem('pomodoro_soundEnabled', soundEnabled);
    localStorage.setItem('pomodoro_showSeconds', showSeconds);
    localStorage.setItem('pomodoro_theme', document.body.classList.contains('light-theme') ? 'light-theme' : 'dark-theme');
}

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

async function requestWakeLock() {
    try {
        if ('wakeLock' in navigator) {
            wakeLock = await navigator.wakeLock.request('screen');
        }
    } catch (err) {
        console.log('Wake Lock request failed:', err);
    }
}

function releaseWakeLock() {
    if (wakeLock) {
        wakeLock.release().then(() => { wakeLock = null; });
    }
}

const timerDisplay = document.getElementById('timer');
const statusDisplay = document.getElementById('status');
const startPauseBtn = document.getElementById('start-pause');
const resetBtn = document.getElementById('reset');
const indicator = document.getElementById('indicator');
const skipBtn = document.getElementById('skip');
const toggleSecondsBtn = document.getElementById('toggle-seconds');
const toggleThemeBtn = document.getElementById('toggle-theme');
const progressCursor = document.getElementById('progress-cursor');

const toggleSettingsBtn = document.getElementById('toggle-settings');
const settingsPanel = document.getElementById('settings-panel');
const workDurationInput = document.getElementById('work-duration');
const breakDurationInput = document.getElementById('break-duration');
const soundToggleInput = document.getElementById('sound-toggle');
const applySettingsBtn = document.getElementById('apply-settings');

// Initialize settings inputs
workDurationInput.value = workTime / 60;
breakDurationInput.value = pauseTime / 60;
soundToggleInput.checked = soundEnabled;

function updateDisplay() {
    if (showSeconds) {
        let m = Math.floor(timeLeft / 60);
        let s = timeLeft % 60;
        timerDisplay.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    } else {
        let minutes = Math.ceil(timeLeft / 60);
        timerDisplay.textContent = minutes.toString().padStart(2, '0');
    }
    statusDisplay.textContent = isWork ? 'Work' : 'Break';
    
    let totalTime = isWork ? workTime : pauseTime;
    let progressPercent = ((totalTime - timeLeft) / totalTime) * 100;
    progressCursor.style.left = `${progressPercent}%`;
    progressCursor.style.width = ''; // clear width if it was set
    
    const progressContainer = document.getElementById('progress-container');
    if (progressContainer) {
        progressContainer.setAttribute('aria-valuenow', Math.round(progressPercent));
    }
}

function skipSession() {
    isWork = !isWork;
    timeLeft = isWork ? workTime : pauseTime;
    if (timerInterval) {
        expectedEndTime = Date.now() + (timeLeft * 1000);
    }
    updateDisplay();
    saveState();
}

function playNotificationSound() {
    if (!soundEnabled || !audioCtx) return;
    try {
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
        
        // fade out the sound, starting at full volume
        gainNode.gain.setValueAtTime(1.0, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.0);
        
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 1.0);
    } catch (e) {
        console.error("Audio playback failed", e);
    }
}

function startTimer() {
    if (soundEnabled) {
        initAudio();
    }
    if (timerInterval) return;
    
    indicator.textContent = '▶ In progress';
    startPauseBtn.textContent = '⏸';
    startPauseBtn.setAttribute('aria-label', 'Pause');
    
    requestWakeLock();
    expectedEndTime = Date.now() + (timeLeft * 1000);
    
    timerInterval = setInterval(() => {
        timeLeft = Math.round((expectedEndTime - Date.now()) / 1000);
        
        if (timeLeft <= 0) {
            playNotificationSound();
            const finishedSession = isWork ? 'Work' : 'Break';
            
            isWork = !isWork;
            timeLeft = isWork ? workTime : pauseTime;
            expectedEndTime = Date.now() + (timeLeft * 1000);
            
            const alertMsg = document.getElementById('alert-message');
            if (alertMsg) {
                alertMsg.textContent = `${finishedSession} session complete!`;
                alertMsg.classList.remove('show');
                void alertMsg.offsetWidth; // trigger reflow to restart animation
                alertMsg.classList.add('show');
            }
        }
        updateDisplay();
        saveState();
    }, 1000);
}

function pauseTimer() {
    if (!timerInterval) return;
    clearInterval(timerInterval);
    timerInterval = null;
    expectedEndTime = null;
    indicator.textContent = '|| Paused';
    startPauseBtn.textContent = '▶';
    startPauseBtn.setAttribute('aria-label', 'Start');
    releaseWakeLock();
    saveState();
}

function togglePlayPause() {
    if (timerInterval) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function resetTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    expectedEndTime = null;
    isWork = true;
    timeLeft = workTime;
    indicator.textContent = '■ Stopped';
    startPauseBtn.textContent = '▶';
    startPauseBtn.setAttribute('aria-label', 'Start');
    releaseWakeLock();
    updateDisplay();
    saveState();
}

startPauseBtn.addEventListener('click', togglePlayPause);
resetBtn.addEventListener('click', resetTimer);
skipBtn.addEventListener('click', skipSession);

toggleSecondsBtn.addEventListener('click', () => {
    showSeconds = !showSeconds;
    updateDisplay();
    saveState();
});

toggleThemeBtn.addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
    saveState();
});

function checkSettingsChanges() {
    const newWork = parseInt(workDurationInput.value) * 60;
    const newBreak = parseInt(breakDurationInput.value) * 60;
    
    if (newWork !== workTime || newBreak !== pauseTime) {
        applySettingsBtn.disabled = false;
    } else {
        applySettingsBtn.disabled = true;
    }
}

workDurationInput.addEventListener('input', checkSettingsChanges);
breakDurationInput.addEventListener('input', checkSettingsChanges);

soundToggleInput.addEventListener('change', (e) => {
    soundEnabled = e.target.checked;
    if (soundEnabled) {
        initAudio();
    }
    saveState();
});

toggleSettingsBtn.addEventListener('click', () => {
    const isHidden = settingsPanel.classList.toggle('hidden');
    toggleSettingsBtn.setAttribute('aria-expanded', !isHidden);
    
    if (!isHidden) {
        workDurationInput.value = workTime / 60;
        breakDurationInput.value = pauseTime / 60;
        applySettingsBtn.disabled = true;
    }
});

applySettingsBtn.addEventListener('click', () => {
    const newWork = parseInt(workDurationInput.value);
    const newBreak = parseInt(breakDurationInput.value);
    
    if (newWork > 0 && newBreak > 0) {
        workTime = newWork * 60;
        pauseTime = newBreak * 60;
        
        settingsPanel.classList.add('hidden');
        toggleSettingsBtn.setAttribute('aria-expanded', 'false');
        applySettingsBtn.disabled = true;
        
        resetTimer();
    }
});

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && timerInterval && expectedEndTime) {
        timeLeft = Math.round((expectedEndTime - Date.now()) / 1000);
        updateDisplay();
    }
});

// Initialize display
indicator.textContent = '■ Stopped';
updateDisplay();
