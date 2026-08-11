// Configuration constants
const TOTAL_FRAMES = 300;
const FRAME_PREFIX = 'ezgif-frame-';
const FRAME_EXTENSION = '.jpg';

// Pad frame numbers to 3 digits (e.g. 1 -> 001)
function getFramePath(index) {
  const paddedIndex = String(index).padStart(3, '0');
  return `./${FRAME_PREFIX}${paddedIndex}${FRAME_EXTENSION}`;
}

// Global Application State
const state = {
  images: [],
  imagesLoaded: 0,
  currentFrame: 1,
  targetFrame: 1,
  isPlaying: false,
  autoPlayInterval: null,
};

// DOM Elements
const canvas = document.getElementById('hero-canvas');
const ctx = canvas.getContext('2d');
const preloader = document.getElementById('preloader');
const progressBar = document.getElementById('progress-bar');
const percentText = document.getElementById('percent-text');
const frameSlider = document.getElementById('frame-slider');
const frameBadge = document.getElementById('frame-badge');
const playBtn = document.getElementById('play-btn');
const scrollHint = document.getElementById('scroll-hint');

// Preload Frames
function preloadFrames() {
  return new Promise((resolve) => {
    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      const img = new Image();
      img.src = getFramePath(i);
      
      const onImageLoad = () => {
        state.imagesLoaded++;
        const percent = Math.floor((state.imagesLoaded / TOTAL_FRAMES) * 100);
        if (progressBar) progressBar.style.width = `${percent}%`;
        if (percentText) percentText.textContent = `${percent}%`;

        if (state.imagesLoaded === TOTAL_FRAMES) {
          resolve();
        }
      };

      img.onload = onImageLoad;
      img.onerror = () => {
        onImageLoad();
      };
      
      state.images[i] = img;
    }
  });
}

// High-DPI High Quality Canvas Resizer
function resizeCanvas() {
  // Use high DPI scale factor (min 2x) for ultra-sharp crisp rendering
  const dpr = Math.max(window.devicePixelRatio || 1, 2);
  const width = window.innerWidth;
  const height = window.innerHeight;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  renderFrame();
}

// Draw Image to Canvas with Crisp Hi-Res Cover Math
function drawCoverImage(img) {
  if (!img || !img.complete) return;

  const canvasWidth = canvas.width;
  const canvasHeight = canvas.height;
  const imgWidth = img.naturalWidth || img.width;
  const imgHeight = img.naturalHeight || img.height;

  if (!imgWidth || !imgHeight) return;

  const imgRatio = imgWidth / imgHeight;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawWidth, drawHeight, xOffset, yOffset;

  if (canvasRatio > imgRatio) {
    drawWidth = canvasWidth;
    drawHeight = canvasWidth / imgRatio;
    xOffset = 0;
    yOffset = (canvasHeight - drawHeight) / 2;
  } else {
    drawWidth = canvasHeight * imgRatio;
    drawHeight = canvasHeight;
    xOffset = (canvasWidth - drawWidth) / 2;
    yOffset = 0;
  }

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, xOffset, yOffset, drawWidth, drawHeight);
}

// Render Engine Frame
function renderFrame() {
  const frameIndex = Math.min(TOTAL_FRAMES, Math.max(1, Math.round(state.currentFrame)));
  const img = state.images[frameIndex];
  if (img) {
    drawCoverImage(img);
  }
  
  // Update Slider & Badge UI
  if (frameSlider) frameSlider.value = frameIndex;
  if (frameBadge) {
    frameBadge.innerHTML = `FRAME <span>${String(frameIndex).padStart(3, '0')}</span> / ${TOTAL_FRAMES}`;
  }

  // Scroll Hint visibility
  if (scrollHint) {
    if (frameIndex > 15) {
      scrollHint.classList.add('hidden');
    } else {
      scrollHint.classList.remove('hidden');
    }
  }
}

// Smooth Lerp Physics Loop
function animationLoop() {
  const diff = state.targetFrame - state.currentFrame;
  if (Math.abs(diff) > 0.01) {
    state.currentFrame += diff * 0.16;
    renderFrame();
  }
  requestAnimationFrame(animationLoop);
}

// Scroll Event Handler - Maps window.scrollY cleanly to frames 1..300
function handleScroll() {
  if (state.isPlaying) return;

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  if (maxScroll <= 0) return;

  const scrollFraction = Math.min(1, Math.max(0, window.scrollY / maxScroll));
  state.targetFrame = 1 + scrollFraction * (TOTAL_FRAMES - 1);
}

// Auto-Play Toggle
function togglePlay() {
  state.isPlaying = !state.isPlaying;
  
  if (state.isPlaying) {
    playBtn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <rect x="6" y="4" width="4" height="16" rx="1"/>
        <rect x="14" y="4" width="4" height="16" rx="1"/>
      </svg>
    `;
    
    state.autoPlayInterval = setInterval(() => {
      if (state.targetFrame >= TOTAL_FRAMES) {
        state.targetFrame = 1;
      } else {
        state.targetFrame += 1;
      }
    }, 33);
  } else {
    playBtn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M8 5v14l11-7z"/>
      </svg>
    `;
    clearInterval(state.autoPlayInterval);
  }
}

// Init Application
async function init() {
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('scroll', handleScroll, { passive: true });

  if (frameSlider) {
    frameSlider.addEventListener('input', (e) => {
      if (state.isPlaying) togglePlay();
      state.targetFrame = parseFloat(e.target.value);
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', togglePlay);
  }

  await preloadFrames();

  setTimeout(() => {
    if (preloader) preloader.classList.add('hidden');
    resizeCanvas();
    handleScroll();
    requestAnimationFrame(animationLoop);
  }, 250);
}

document.addEventListener('DOMContentLoaded', init);
