const HIDE_DELAY = 2200;
const DEFAULT_VOLUME = 0.5;

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = String(total % 60).padStart(2, "0");
  return `${minutes}:${rest}`;
}

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

function requestStageFullscreen(stage) {
  if (stage.requestFullscreen) return stage.requestFullscreen();
  if (stage.webkitRequestFullscreen) return stage.webkitRequestFullscreen();
  return Promise.resolve();
}

function exitStageFullscreen() {
  if (document.exitFullscreen) return document.exitFullscreen();
  if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
  return Promise.resolve();
}

function bindPlayer(frame) {
  const stage = frame.querySelector(".video-stage");
  const video = frame.querySelector("video");
  const playBtn = frame.querySelector(".video-play");
  const muteBtn = frame.querySelector(".video-mute");
  const volumeSlider = frame.querySelector(".video-volume");
  const volumeTrack = frame.querySelector(".video-volume-track");
  const volumeFill = frame.querySelector(".video-volume-fill");
  const fullscreenBtn = frame.querySelector(".video-fullscreen");
  const timeEl = frame.querySelector(".video-time");
  const scrubber = frame.querySelector(".video-scrubber");
  const track = frame.querySelector(".video-scrubber-track");
  const fill = frame.querySelector(".video-scrubber-fill");
  const durationEl = frame.querySelector(".video-meta-duration");
  if (!stage || !video || !playBtn || !muteBtn || !volumeSlider || !volumeTrack || !volumeFill || !fullscreenBtn || !timeEl || !scrubber || !track || !fill) return;

  let hideTimer = 0;
  let scrubbing = false;
  let adjustingVolume = false;
  let lastVolume = DEFAULT_VOLUME;

  video.volume = DEFAULT_VOLUME;
  video.muted = false;

  function duration() {
    return Number.isFinite(video.duration) ? video.duration : 0;
  }

  function applyAspect() {
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      video.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
      if (video.poster) video.removeAttribute("poster");
      if (video.paused && video.currentTime === 0 && video.readyState >= 1) {
        try { video.currentTime = 0.001; } catch (_) {}
      }
    }
  }

  function setPausedState() {
    const paused = video.paused || video.ended;
    frame.classList.toggle("is-paused", paused);
    playBtn.classList.toggle("is-playing", !paused);
    playBtn.setAttribute("aria-label", paused ? "Prehrať" : "Pozastaviť");
  }

  function currentVolume() {
    return video.muted ? 0 : video.volume;
  }

  function setMuteState() {
    const muted = video.muted || video.volume === 0;
    const shown = currentVolume();
    const percent = Math.round(shown * 100);
    muteBtn.classList.toggle("is-muted", muted);
    muteBtn.setAttribute("aria-pressed", muted ? "true" : "false");
    muteBtn.setAttribute("aria-label", muted ? "Zapnúť zvuk" : "Stlmiť zvuk");
    volumeFill.style.width = `${(shown * 100).toFixed(3)}%`;
    volumeSlider.style.setProperty("--volume", `${(shown * 100).toFixed(3)}%`);
    volumeSlider.setAttribute("aria-valuenow", String(percent));
    volumeSlider.setAttribute("aria-valuetext", `${percent}%`);
  }

  function setVolume(next) {
    const volume = Math.min(1, Math.max(0, next));
    video.volume = volume;
    video.muted = volume === 0;
    if (volume > 0) lastVolume = volume;
    setMuteState();
  }

  function volumeFromClientX(clientX) {
    const rect = volumeTrack.getBoundingClientRect();
    const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    setVolume(ratio);
  }

  function setFullscreenState() {
    const active = fullscreenElement() === stage;
    fullscreenBtn.classList.toggle("is-active", active);
    fullscreenBtn.setAttribute("aria-label", active ? "Ukončiť celú obrazovku" : "Celá obrazovka");
  }

  function updateProgress() {
    const total = duration();
    const current = Number.isFinite(video.currentTime) ? video.currentTime : 0;
    const ratio = total > 0 ? Math.min(1, current / total) : 0;
    const progress = `${(ratio * 100).toFixed(3)}%`;
    fill.style.width = progress;
    scrubber.style.setProperty("--progress", progress);
    frame.style.setProperty("--progress", progress);
    timeEl.textContent = `${formatTime(current)} / ${formatTime(total)}`;
    scrubber.setAttribute("aria-valuemax", String(Math.floor(total)));
    scrubber.setAttribute("aria-valuenow", String(Math.floor(current)));
    scrubber.setAttribute("aria-valuetext", `${formatTime(current)} / ${formatTime(total)}`);
    if (durationEl && total > 0) durationEl.textContent = ` · ${formatTime(total)}`;
  }

  function showControls() {
    frame.classList.add("is-controls-visible");
    window.clearTimeout(hideTimer);
  }

  function keyboardFocusInside() {
    const active = document.activeElement;
    return !!(active && frame.contains(active) && active.matches(":focus-visible"));
  }

  function scheduleHide() {
    window.clearTimeout(hideTimer);
    if (video.paused || video.ended || scrubbing || adjustingVolume || frame.matches(":hover") || keyboardFocusInside()) {
      showControls();
      return;
    }
    hideTimer = window.setTimeout(() => {
      if (!video.paused && !scrubbing && !adjustingVolume && !frame.matches(":hover") && !keyboardFocusInside()) {
        frame.classList.remove("is-controls-visible");
      }
    }, HIDE_DELAY);
  }

  function releasePointerFocus(event) {
    if (event.detail > 0 && event.currentTarget instanceof HTMLElement) {
      event.currentTarget.blur();
    }
  }

  function togglePlay() {
    if (video.paused || video.ended) {
      const playAttempt = video.play();
      if (playAttempt && typeof playAttempt.catch === "function") playAttempt.catch(() => {});
    } else {
      video.pause();
    }
  }

  function seekFromClientX(clientX) {
    const total = duration();
    if (total <= 0) return;
    const rect = track.getBoundingClientRect();
    const ratio = rect.width > 0 ? (clientX - rect.left) / rect.width : 0;
    video.currentTime = Math.min(total, Math.max(0, ratio * total));
    updateProgress();
  }

  playBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    togglePlay();
    releasePointerFocus(event);
  });

  video.addEventListener("click", () => {
    togglePlay();
  });

  video.addEventListener("keydown", (event) => {
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      togglePlay();
    }
  });

  muteBtn.addEventListener("click", (event) => {
    if (video.muted || video.volume === 0) {
      video.muted = false;
      video.volume = lastVolume > 0 ? lastVolume : DEFAULT_VOLUME;
    } else {
      lastVolume = video.volume;
      video.muted = true;
    }
    setMuteState();
    releasePointerFocus(event);
  });

  function beginVolume(clientX, pointerId) {
    adjustingVolume = true;
    frame.classList.add("is-adjusting-volume");
    if (pointerId != null) {
      try { volumeSlider.setPointerCapture(pointerId); } catch (_) {}
    }
    volumeFromClientX(clientX);
    showControls();
  }

  function endVolume(event) {
    if (!adjustingVolume) return;
    adjustingVolume = false;
    frame.classList.remove("is-adjusting-volume");
    if (event && event.pointerId != null && volumeSlider.hasPointerCapture?.(event.pointerId)) {
      try { volumeSlider.releasePointerCapture(event.pointerId); } catch (_) {}
    }
    scheduleHide();
  }

  volumeSlider.addEventListener("pointerdown", (event) => {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    beginVolume(event.clientX, event.pointerId);
  });

  volumeSlider.addEventListener("pointermove", (event) => {
    if (!adjustingVolume) return;
    volumeFromClientX(event.clientX);
  });

  volumeSlider.addEventListener("pointerup", endVolume);
  volumeSlider.addEventListener("pointercancel", endVolume);
  window.addEventListener("mouseup", endVolume);
  window.addEventListener("mousemove", (event) => {
    if (!adjustingVolume) return;
    volumeFromClientX(event.clientX);
  });

  volumeSlider.addEventListener("keydown", (event) => {
    const step = event.shiftKey ? 0.1 : 0.05;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      setVolume((video.muted ? 0 : video.volume) + step);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      setVolume((video.muted ? 0 : video.volume) - step);
    } else if (event.key === "Home") {
      event.preventDefault();
      setVolume(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setVolume(1);
    }
  });

  fullscreenBtn.addEventListener("click", (event) => {
    const action = fullscreenElement() === stage ? exitStageFullscreen() : requestStageFullscreen(stage);
    if (action && typeof action.catch === "function") action.catch(() => {});
    releasePointerFocus(event);
  });

  function beginScrub(clientX, pointerId) {
    scrubbing = true;
    frame.classList.add("is-scrubbing");
    if (pointerId != null) {
      try { scrubber.setPointerCapture(pointerId); } catch (_) {}
    }
    seekFromClientX(clientX);
    showControls();
  }

  scrubber.addEventListener("pointerdown", (event) => {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    beginScrub(event.clientX, event.pointerId);
  });

  scrubber.addEventListener("mousedown", (event) => {
    if (event.button !== 0 || scrubbing) return;
    beginScrub(event.clientX);
  });

  scrubber.addEventListener("click", (event) => {
    seekFromClientX(event.clientX);
    showControls();
  });

  scrubber.addEventListener("pointermove", (event) => {
    if (!scrubbing) return;
    seekFromClientX(event.clientX);
  });

  window.addEventListener("mousemove", (event) => {
    if (!scrubbing) return;
    seekFromClientX(event.clientX);
  });

  function endScrub(event) {
    if (!scrubbing) return;
    scrubbing = false;
    frame.classList.remove("is-scrubbing");
    if (event && event.pointerId != null && scrubber.hasPointerCapture?.(event.pointerId)) {
      try { scrubber.releasePointerCapture(event.pointerId); } catch (_) {}
    }
    scheduleHide();
  }

  scrubber.addEventListener("pointerup", endScrub);
  scrubber.addEventListener("pointercancel", endScrub);
  window.addEventListener("mouseup", endScrub);

  scrubber.addEventListener("keydown", (event) => {
    const total = duration();
    if (total <= 0) return;
    const step = event.shiftKey ? 10 : 5;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      video.currentTime = Math.min(total, video.currentTime + step);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      video.currentTime = Math.max(0, video.currentTime - step);
    } else if (event.key === "Home") {
      event.preventDefault();
      video.currentTime = 0;
    } else if (event.key === "End") {
      event.preventDefault();
      video.currentTime = total;
    } else {
      return;
    }
    updateProgress();
  });

  ["play", "pause", "ended"].forEach((name) => {
    video.addEventListener(name, () => {
      setPausedState();
      if (video.paused || video.ended) {
        showControls();
        return;
      }
      frame.classList.remove("is-controls-visible");
      window.setTimeout(() => {
        if (!video.paused && (frame.matches(":hover") || keyboardFocusInside() || scrubbing || adjustingVolume)) {
          showControls();
        }
      }, 480);
    });
  });

  video.addEventListener("timeupdate", updateProgress);
  video.addEventListener("loadedmetadata", () => {
    applyAspect();
    updateProgress();
  });
  video.addEventListener("durationchange", updateProgress);
  video.addEventListener("volumechange", setMuteState);

  frame.addEventListener("pointerenter", showControls);
  frame.addEventListener("pointerleave", scheduleHide);
  window.addEventListener("scroll", () => {
    if (!frame.matches(":hover")) scheduleHide();
  }, { passive: true });
  frame.addEventListener("focusin", (event) => {
    if (event.target instanceof HTMLElement && event.target.matches(":focus-visible")) showControls();
  });
  frame.addEventListener("focusout", () => {
    window.setTimeout(scheduleHide, 0);
  });
  stage.addEventListener("pointerdown", () => {
    showControls();
    scheduleHide();
  });

  document.addEventListener("fullscreenchange", setFullscreenState);
  document.addEventListener("webkitfullscreenchange", setFullscreenState);

  setPausedState();
  setMuteState();
  setFullscreenState();
  applyAspect();
  updateProgress();
  showControls();
}

function initPlayers(root = document) {
  root.querySelectorAll("[data-video-player]").forEach((frame) => {
    if (frame.dataset.videoReady === "true") return;
    frame.dataset.videoReady = "true";
    bindPlayer(frame);
  });
}

initPlayers();
