// SRT Parser
function parseSRT(srtContent) {
    const subtitles = [];
    const blocks = srtContent.trim().split(/\n\s*\n/);
    
    for (const block of blocks) {
        const lines = block.trim().split('\n');
        if (lines.length < 3) continue;
        
        const index = parseInt(lines[0]);
        const timecode = lines[1];
        const text = lines.slice(2).join(' ').replace(/<[^>]*>/g, ''); // Remove HTML tags
        
        const timeMatch = timecode.match(/(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/);
        if (!timeMatch) continue;
        
        const startTime = 
            parseInt(timeMatch[1]) * 3600000 +
            parseInt(timeMatch[2]) * 60000 +
            parseInt(timeMatch[3]) * 1000 +
            parseInt(timeMatch[4]);
        
        const endTime = 
            parseInt(timeMatch[5]) * 3600000 +
            parseInt(timeMatch[6]) * 60000 +
            parseInt(timeMatch[7]) * 1000 +
            parseInt(timeMatch[8]);
        
        subtitles.push({
            index,
            startTime,
            endTime,
            text: text.trim()
        });
    }
    
    return subtitles;
}

// State management
let subtitles = [];
let currentIndex = 0;
let isPlaying = false;
let playbackSpeed = 1;
let startTime = null;
let animationFrame = null;
let totalDuration = 0;
let fontSize = 32;
let isDarkMode = true;

// DOM elements
const fileInput = document.getElementById('fileInput');
const fileSection = document.getElementById('fileSection');
const teleprompterSection = document.getElementById('teleprompterSection');
const subtitleText = document.getElementById('subtitleText');
const playPauseBtn = document.getElementById('playPauseBtn');
const playIcon = document.getElementById('playIcon');
const pauseIcon = document.getElementById('pauseIcon');
const resetBtn = document.getElementById('resetBtn');
const speedSlider = document.getElementById('speedSlider');
const speedValue = document.getElementById('speedValue');
const fontSizeSlider = document.getElementById('fontSizeSlider');
const fontSizeValue = document.getElementById('fontSizeValue');
const darkModeBtn = document.getElementById('darkModeBtn');
const darkIcon = document.getElementById('darkIcon');
const lightIcon = document.getElementById('lightIcon');
const fullscreenBtn = document.getElementById('fullscreenBtn');
const fullscreenEnterIcon = document.getElementById('fullscreenEnterIcon');
const fullscreenExitIcon = document.getElementById('fullscreenExitIcon');
const closeBtn = document.getElementById('closeBtn');
const progressFill = document.getElementById('progressFill');
const progressBar = document.querySelector('.progress-bar');
const teleprompterDisplay = document.getElementById('teleprompterDisplay');

// File input handler
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            subtitles = parseSRT(event.target.result);
            if (subtitles.length === 0) {
                alert('No valid subtitles found in the file.');
                return;
            }
            
            // Calculate total duration
            totalDuration = subtitles[subtitles.length - 1].endTime;
            
            // Display subtitles
            displaySubtitles();
            
            // Switch to teleprompter view
            fileSection.classList.add('hidden');
            teleprompterSection.classList.remove('hidden');
            
            // Reset state
            resetPlayback();
        } catch (error) {
            alert('Error parsing SRT file: ' + error.message);
        }
    };
    reader.readAsText(file);
});

// Display all subtitles
function displaySubtitles() {
    subtitleText.innerHTML = '';
    subtitles.forEach((sub, index) => {
        const line = document.createElement('div');
        line.className = 'subtitle-line';
        line.textContent = sub.text;
        line.dataset.index = index;
        line.addEventListener('click', () => seekToSubtitle(index));
        subtitleText.appendChild(line);
    });
    updateFontSize();
}

// Update active subtitle
function updateActiveSubtitle() {
    const lines = subtitleText.querySelectorAll('.subtitle-line');
    lines.forEach((line, index) => {
        line.classList.remove('active', 'passed');
        if (index < currentIndex) {
            line.classList.add('passed');
        } else if (index === currentIndex) {
            line.classList.add('active');
            // Scroll to active line
            line.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });
}

// Playback control
function playPause() {
    if (subtitles.length === 0) return;
    
    isPlaying = !isPlaying;
    
    if (isPlaying) {
        // Initialize start time if needed
        if (startTime === null) {
            const currentSubtitle = subtitles[currentIndex];
            if (currentSubtitle) {
                startTime = Date.now() - (currentSubtitle.startTime / playbackSpeed);
            } else {
                startTime = Date.now();
            }
        }
        play();
        teleprompterSection.classList.add('playing');
    } else {
        pause();
        teleprompterSection.classList.remove('playing');
    }
    
    updatePlayPauseButton();
}

function play() {
    if (!isPlaying) return;
    
    const now = Date.now();
    const elapsed = (now - startTime) * playbackSpeed;
    
    // Find current subtitle based on elapsed time
    let newIndex = currentIndex;
    for (let i = 0; i < subtitles.length; i++) {
        if (elapsed >= subtitles[i].startTime && elapsed < subtitles[i].endTime) {
            newIndex = i;
            break;
        } else if (elapsed >= subtitles[i].endTime && i < subtitles.length - 1) {
            newIndex = i + 1;
        }
    }
    
    // Ensure index is within bounds
    newIndex = Math.max(0, Math.min(newIndex, subtitles.length - 1));
    
    if (newIndex !== currentIndex) {
        currentIndex = newIndex;
        updateActiveSubtitle();
    }
    
    // Update progress based on elapsed time
    const progress = Math.min((elapsed / totalDuration) * 100, 100);
    progressFill.style.width = progress + '%';
    
    // Check if finished
    if (elapsed >= totalDuration) {
        pause();
        currentIndex = subtitles.length - 1;
        updateActiveSubtitle();
        progressFill.style.width = '100%';
        return;
    }
    
    animationFrame = requestAnimationFrame(play);
}

function pause() {
    isPlaying = false;
    if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
    }
}

function resetPlayback() {
    pause();
    currentIndex = 0;
    startTime = null;
    progressFill.style.width = '0%';
    updateActiveSubtitle();
    teleprompterDisplay.scrollTop = 0;
    updatePlayPauseButton();
}

function seekToSubtitle(index) {
    if (index < 0 || index >= subtitles.length) return;
    
    const wasPlaying = isPlaying;
    pause();
    currentIndex = index;
    const subtitle = subtitles[index];
    
    // Reset start time to the beginning of this subtitle
    startTime = Date.now() - (subtitle.startTime / playbackSpeed);
    
    // Update progress
    const progress = (subtitle.startTime / totalDuration) * 100;
    progressFill.style.width = Math.min(progress, 100) + '%';
    
    updateActiveSubtitle();
    
    // Resume playback if it was playing
    if (wasPlaying) {
        isPlaying = true;
        play();
        teleprompterSection.classList.add('playing');
        updatePlayPauseButton();
    } else {
        updatePlayPauseButton();
    }
}

function updateFontSize() {
    subtitleText.style.fontSize = fontSize + 'px';
    fontSizeValue.textContent = fontSize + 'px';
    fontSizeSlider.value = fontSize;
}

function updatePlayPauseButton() {
    if (isPlaying) {
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';
    } else {
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
    }
}

// Event listeners
playPauseBtn.addEventListener('click', playPause);
resetBtn.addEventListener('click', resetPlayback);

speedSlider.addEventListener('input', (e) => {
    playbackSpeed = parseFloat(e.target.value);
    speedValue.textContent = playbackSpeed.toFixed(2) + 'x';
    
    // Adjust start time to maintain position when speed changes
    if (isPlaying && startTime !== null && currentIndex > 0) {
        const currentSubtitle = subtitles[currentIndex];
        if (currentSubtitle) {
            const oldSpeed = playbackSpeed / (parseFloat(e.target.value) / playbackSpeed);
            startTime = Date.now() - (currentSubtitle.startTime / playbackSpeed);
        }
    }
});

fontSizeSlider.addEventListener('input', (e) => {
    fontSize = parseInt(e.target.value);
    updateFontSize();
});

// Dark mode toggle
function toggleDarkMode() {
    isDarkMode = !isDarkMode;
    if (isDarkMode) {
        teleprompterSection.classList.remove('light-mode');
        darkIcon.style.display = 'block';
        lightIcon.style.display = 'none';
    } else {
        teleprompterSection.classList.add('light-mode');
        darkIcon.style.display = 'none';
        lightIcon.style.display = 'block';
    }
    // Save preference
    localStorage.setItem('darkMode', isDarkMode);
}

darkModeBtn.addEventListener('click', toggleDarkMode);

// Fullscreen functionality
function toggleFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement && 
        !document.mozFullScreenElement && !document.msFullscreenElement) {
        // Enter fullscreen
        const element = teleprompterSection;
        if (element.requestFullscreen) {
            element.requestFullscreen();
        } else if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
        } else if (element.mozRequestFullScreen) {
            element.mozRequestFullScreen();
        } else if (element.msRequestFullscreen) {
            element.msRequestFullscreen();
        }
        teleprompterSection.classList.add('fullscreen');
        fullscreenEnterIcon.style.display = 'none';
        fullscreenExitIcon.style.display = 'block';
    } else {
        // Exit fullscreen
        if (document.exitFullscreen) {
            document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
        } else if (document.mozCancelFullScreen) {
            document.mozCancelFullScreen();
        } else if (document.msExitFullscreen) {
            document.msExitFullscreen();
        }
        teleprompterSection.classList.remove('fullscreen');
        fullscreenEnterIcon.style.display = 'block';
        fullscreenExitIcon.style.display = 'none';
    }
}

fullscreenBtn.addEventListener('click', toggleFullscreen);

// Listen for fullscreen changes
document.addEventListener('fullscreenchange', updateFullscreenButton);
document.addEventListener('webkitfullscreenchange', updateFullscreenButton);
document.addEventListener('mozfullscreenchange', updateFullscreenButton);
document.addEventListener('MSFullscreenChange', updateFullscreenButton);

function updateFullscreenButton() {
    const isFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement || 
                           document.mozFullScreenElement || document.msFullscreenElement);
    if (isFullscreen) {
        teleprompterSection.classList.add('fullscreen');
        fullscreenEnterIcon.style.display = 'none';
        fullscreenExitIcon.style.display = 'block';
    } else {
        teleprompterSection.classList.remove('fullscreen');
        fullscreenEnterIcon.style.display = 'block';
        fullscreenExitIcon.style.display = 'none';
    }
}

// Show controls on touch in fullscreen
let controlsTimeout;
teleprompterSection.addEventListener('touchstart', () => {
    if (teleprompterSection.classList.contains('fullscreen')) {
        const controlsBar = document.querySelector('.controls-bar');
        controlsBar.classList.add('show-controls');
        clearTimeout(controlsTimeout);
        controlsTimeout = setTimeout(() => {
            controlsBar.classList.remove('show-controls');
        }, 3000);
    }
});

// Initialize dark mode from system preference or saved preference
function initDarkMode() {
    const savedMode = localStorage.getItem('darkMode');
    if (savedMode !== null) {
        isDarkMode = savedMode === 'true';
    } else {
        // Check system preference
        isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    
    if (!isDarkMode) {
        teleprompterSection.classList.add('light-mode');
        darkIcon.style.display = 'none';
        lightIcon.style.display = 'block';
    }
}

// Progress bar seek
progressBar.addEventListener('click', (e) => {
    if (totalDuration === 0) return;
    
    const rect = progressBar.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    const seekTime = totalDuration * percentage;
    
    // Find subtitle at this time
    let targetIndex = 0;
    for (let i = 0; i < subtitles.length; i++) {
        if (seekTime >= subtitles[i].startTime && seekTime < subtitles[i].endTime) {
            targetIndex = i;
            break;
        } else if (seekTime >= subtitles[i].endTime) {
            targetIndex = i + 1;
        }
    }
    
    seekToSubtitle(Math.min(targetIndex, subtitles.length - 1));
});

closeBtn.addEventListener('click', () => {
    resetPlayback();
    fileSection.classList.remove('hidden');
    teleprompterSection.classList.add('hidden');
    fileInput.value = '';
    subtitles = [];
});

// Touch gestures for mobile - swipe to seek
let touchStartY = 0;
let touchStartX = 0;
let touchStartTime = 0;
let touchStartIndex = 0;
let isSeeking = false;

teleprompterDisplay.addEventListener('touchstart', (e) => {
    touchStartY = e.touches[0].clientY;
    touchStartX = e.touches[0].clientX;
    touchStartTime = Date.now();
    touchStartIndex = currentIndex;
    isSeeking = false;
});

teleprompterDisplay.addEventListener('touchmove', (e) => {
    if (e.touches.length === 0) return;
    
    const touchY = e.touches[0].clientY;
    const touchX = e.touches[0].clientX;
    const deltaY = touchStartY - touchY;
    const deltaX = touchStartX - touchX;
    
    // Vertical swipe for seeking
    if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 30) {
        isSeeking = true;
        pause();
        
        // Calculate target index based on swipe distance
        const swipeDistance = deltaY;
        const indexChange = Math.floor(Math.abs(swipeDistance) / 50); // 50px per subtitle
        let targetIndex = touchStartIndex;
        
        if (deltaY > 0) {
            // Swipe up - go forward
            targetIndex = Math.min(touchStartIndex + indexChange, subtitles.length - 1);
        } else {
            // Swipe down - go backward
            targetIndex = Math.max(touchStartIndex - indexChange, 0);
        }
        
        if (targetIndex !== currentIndex) {
            seekToSubtitle(targetIndex);
        }
        
        e.preventDefault();
    } else if (isPlaying) {
        e.preventDefault();
    }
}, { passive: false });

teleprompterDisplay.addEventListener('touchend', (e) => {
    if (!isSeeking) {
        const touchEndY = e.changedTouches[0].clientY;
        const touchEndTime = Date.now();
        const deltaY = touchStartY - touchEndY;
        const deltaTime = touchEndTime - touchStartTime;
        
        // Quick swipe up/down to change subtitle (if not playing)
        if (!isPlaying && Math.abs(deltaY) > 50 && deltaTime < 300) {
            if (deltaY > 0 && currentIndex < subtitles.length - 1) {
                seekToSubtitle(currentIndex + 1);
            } else if (deltaY < 0 && currentIndex > 0) {
                seekToSubtitle(currentIndex - 1);
            }
        }
    }
    isSeeking = false;
});

// Initialize
updatePlayPauseButton();
speedValue.textContent = playbackSpeed.toFixed(2) + 'x';
initDarkMode();
updateFontSize();

// Load saved font size
const savedFontSize = localStorage.getItem('fontSize');
if (savedFontSize) {
    fontSize = parseInt(savedFontSize);
    updateFontSize();
}

// Save font size when changed
fontSizeSlider.addEventListener('change', () => {
    localStorage.setItem('fontSize', fontSize);
});
