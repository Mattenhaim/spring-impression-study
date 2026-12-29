(function () {
  "use strict";

  const model = window.PrintStory;
  const timeInput = document.getElementById("story-time");
  const stops = Array.from(document.querySelectorAll(".scene-stop"));
  const playButton = document.getElementById("play-toggle");
  const registerInput = document.getElementById("register-range");
  const registerValue = document.getElementById("register-value");
  const trackFill = document.getElementById("track-fill");
  const caption = document.querySelector(".caption-copy");
  const captionIndex = document.querySelector(".caption-index");
  const svg = document.getElementById("workshop");
  let timer = 0;
  let playing = false;
  let transitionTimer = 0;

  if (!model || !timeInput) return;

  const smallCanvas = window.matchMedia("(max-width: 700px)");
  function fitScene() {
    svg.setAttribute("preserveAspectRatio", smallCanvas.matches ? "xMidYMid slice" : "none");
  }
  fitScene();
  smallCanvas.addEventListener("change", fitScene);

  const element = (id) => document.getElementById(id);
  const setTranslate = (id, x, y, angle) => {
    const node = element(id);
    if (!node) return;
    node.setAttribute("transform", angle === undefined
      ? `translate(${x.toFixed(1)} ${y.toFixed(1)})`
      : `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
  };

  function closedBand(startX, startY, endX, endY, startRadius, endRadius) {
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.max(1, Math.hypot(dx, dy));
    const tx = dx / length;
    const ty = dy / length;
    const nx = -ty;
    const ny = tx;
    const a = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const startTop = a(startX + nx * startRadius, startY + ny * startRadius);
    const endTop = a(endX + nx * endRadius, endY + ny * endRadius);
    const endCap = a(endX + tx * endRadius, endY + ty * endRadius);
    const endBottom = a(endX - nx * endRadius, endY - ny * endRadius);
    const startBottom = a(startX - nx * startRadius, startY - ny * startRadius);
    const startCap = a(startX - tx * startRadius, startY - ty * startRadius);
    return `M${startTop}L${endTop}Q${endCap} ${endBottom}L${startBottom}Q${startCap} ${startTop}Z`;
  }

  function crossSection(start, end, progress, halfWidth) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / length;
    const ny = dx / length;
    const x = start.x + dx * progress;
    const y = start.y + dy * progress;
    return `M${(x + nx * halfWidth).toFixed(1)} ${(y + ny * halfWidth).toFixed(1)}L${(x - nx * halfWidth).toFixed(1)} ${(y - ny * halfWidth).toFixed(1)}`;
  }

  function render(value) {
    const frame = model.atTime(value);
    const sceneIndex = Math.min(3, Math.round(frame.time));
    const scene = model.SCENES[sceneIndex];
    const easedPrint = frame.print;

    setTranslate("press-plate", 0, frame.plate);
    element("crank").setAttribute("transform", `rotate(${(frame.plate * 1.45).toFixed(1)} 548 177)`);
    setTranslate("sheet", 0, frame.paper);
    const rollerX = 426 + frame.rollerX;
    setTranslate("roller", rollerX, 318 + frame.rollerY, frame.rollerAngle);
    element("roller").setAttribute("opacity", (1 - frame.shine).toFixed(3));
    const leftShoulder = { x: -30, y: 500 };
    const leftElbow = { x: 260, y: 430 };
    const leftWrist = { x: 414, y: 378 };
    element("left-sleeve-band").setAttribute("d", closedBand(leftShoulder.x, leftShoulder.y, leftElbow.x, leftElbow.y, 32, 28));
    element("left-forearm").setAttribute("d", closedBand(leftElbow.x, leftElbow.y, leftWrist.x, leftWrist.y, 22, 17));
    element("left-cuff").setAttribute("d", crossSection(leftShoulder, leftElbow, 1, 26));
    element("left-cuff-echo").setAttribute("d", crossSection(leftShoulder, leftElbow, .965, 26));
    element("left-elbow-fold").setAttribute("d", `${crossSection(leftElbow, leftWrist, .16, 13)}${crossSection(leftElbow, leftWrist, .23, 11)}`);

    const shoulder = { x: 1010, y: 450 };
    const elbow = { x: frame.gripX + 160, y: frame.gripY + 60 };
    const wrist = { x: frame.gripX + 5, y: frame.gripY + 1 };
    element("right-sleeve-band").setAttribute("d", closedBand(shoulder.x, shoulder.y, elbow.x, elbow.y, 31, 27));
    element("right-forearm").setAttribute("d", closedBand(elbow.x, elbow.y, wrist.x, wrist.y, 22, 17));
    element("right-cuff").setAttribute("d", crossSection(shoulder, elbow, 1, 25));
    element("right-cuff-echo").setAttribute("d", crossSection(elbow, wrist, .035, 22));
    element("right-elbow-fold").setAttribute("d", `${crossSection(elbow, wrist, .16, 12)}${crossSection(elbow, wrist, .24, 10)}`);
    element("left-sleeve-band").setAttribute("opacity", frame.blockOpacity.toFixed(3));
    element("left-forearm").setAttribute("opacity", frame.blockOpacity.toFixed(3));
    element("left-elbow-fold").setAttribute("opacity", frame.blockOpacity.toFixed(3));
    element("left-cuff").setAttribute("opacity", frame.blockOpacity.toFixed(3));
    element("left-cuff-echo").setAttribute("opacity", frame.blockOpacity.toFixed(3));
    element("left-grip").setAttribute("opacity", frame.blockOpacity.toFixed(3));
    setTranslate("right-grip", frame.gripX - 635, frame.gripY - 365);
    const launchProgress = model.launchAtTime(frame.time);
    const restingKite = frame.time < 2;
    const kiteX = restingKite ? 858 + frame.kiteX : 738 - 513.5 * launchProgress;
    const kiteY = restingKite ? 240 + frame.kiteY : 360 - 247 * launchProgress;
    const kiteAngle = restingKite ? frame.kiteAngle : -8 + 8 * launchProgress;
    const kiteScale = .94 + launchProgress * .04;
    element("kite").setAttribute("transform", `translate(${kiteX.toFixed(1)} ${kiteY.toFixed(1)}) rotate(${kiteAngle.toFixed(1)}) scale(${kiteScale.toFixed(3)})`);
    element("kite").setAttribute("opacity", (1 - launchProgress).toFixed(3));
    element("kite-rest-imprint").setAttribute("opacity", (frame.print * (1 - launchProgress)).toFixed(3));
    const adjustment = Number(registerInput.value) || 0;
    const yOffset = -3 * frame.offset / 11;
    element("kite-rest-red").setAttribute("transform", `translate(${(frame.offset + adjustment).toFixed(1)} ${yOffset.toFixed(1)}) scale(.43)`);
    element("kite-rest-red").setAttribute("opacity", (frame.print * (1 - launchProgress) * .72).toFixed(3));
    const flyingKite = element("flying-kite");
    flyingKite.setAttribute("transform", `translate(${kiteX.toFixed(1)} ${kiteY.toFixed(1)}) rotate(${kiteAngle.toFixed(1)}) scale(${kiteScale.toFixed(3)})`);
    flyingKite.setAttribute("opacity", launchProgress.toFixed(3));
    element("kite-imprint").setAttribute("opacity", (frame.print * launchProgress).toFixed(3));
    element("kite-red-imprint").setAttribute("transform", `translate(${(frame.offset + adjustment).toFixed(1)} ${yOffset.toFixed(1)}) scale(.43)`);
    element("kite-red-imprint").setAttribute("opacity", (frame.print * launchProgress * .72).toFixed(3));
    setHotspotVisibility("type-block", frame.blockOpacity > .08);
    setHotspotVisibility("roller", (1 - frame.shine) > .08);
    // Expose the other copy before transferring focus across the window bars.
    const outside = launchProgress >= .5;
    const nextKite = outside ? "flying-kite" : "kite";
    setHotspotVisibility(nextKite, true);
    setHotspotVisibility(outside ? "kite" : "flying-kite", false, element(nextKite));
    setTranslate("type-block", frame.blockX, 360, -2 - frame.shine * 1.6);
    element("type-block").setAttribute("opacity", frame.blockOpacity.toFixed(3));

    const print = element("inked-print");
    print.setAttribute("opacity", (easedPrint * .98).toFixed(3));
    const misregister = element("misregister");
    misregister.setAttribute("transform", `translate(${(frame.offset + adjustment).toFixed(1)} ${yOffset.toFixed(1)})`);
    misregister.setAttribute("opacity", (frame.print * .72).toFixed(3));
    element("ink-underprint").setAttribute("opacity", (frame.print * .18).toFixed(3));
    registerValue.textContent = adjustment > 0 ? `+${adjustment}` : String(adjustment);
    const sheet = element("sheet");
    sheet.setAttribute("opacity", (1 - launchProgress).toFixed(3));
    sheet.setAttribute("data-pressed", frame.plate > 3 ? "true" : "false");
    const thread = element("kite-thread");
    const angleRadians = kiteAngle * Math.PI / 180;
    const stringEndX = kiteX - 42 * kiteScale * Math.sin(angleRadians);
    const stringEndY = kiteY + 42 * kiteScale * Math.cos(angleRadians);
    const stringStartX = frame.gripX + 18;
    const stringStartY = frame.gripY + 7;
    thread.setAttribute("d", `M${stringStartX.toFixed(1)} ${stringStartY.toFixed(1)}C${(stringStartX - 95).toFixed(1)} ${(stringStartY - 48 - frame.shine * 38).toFixed(1)} ${(stringEndX + 110).toFixed(1)} ${(stringEndY + 45).toFixed(1)} ${stringEndX.toFixed(1)} ${stringEndY.toFixed(1)}`);
    thread.setAttribute("opacity", launchProgress.toFixed(3));

    const rounded = Math.round(frame.time);
    timeInput.setAttribute("aria-valuetext", `第${scene.mark}幕，${scene.name}，进度 ${frame.time.toFixed(2)} / 3`);
    caption.textContent = scene.note;
    captionIndex.textContent = `${scene.mark} / 四`;
    trackFill.style.width = `${(frame.time / 3) * 100}%`;
    stops.forEach((stop, index) => {
      const current = index === rounded;
      stop.classList.toggle("is-current", current);
      if (current) stop.setAttribute("aria-current", "step");
      else stop.removeAttribute("aria-current");
    });
    svg.dataset.scene = String(sceneIndex + 1);
  }

  function setTime(value) {
    const next = model.clampTime(value);
    timeInput.value = next.toFixed(2);
    render(Number(timeInput.value));
  }

  function transitionTo(value) {
    if (transitionTimer) window.clearTimeout(transitionTimer);
    svg.classList.add("is-transitioning");
    setTime(value);
    transitionTimer = window.setTimeout(() => {
      svg.classList.remove("is-transitioning");
      transitionTimer = 0;
    }, 780);
  }

  function setHotspotVisibility(id, visible, fallback = timeInput) {
    const target = element(id);
    // Transfer focus before hiding a hotspot, including during timed playback.
    if (!visible && document.activeElement === target) {
      fallback.focus({ preventScroll: true });
    }
    target.setAttribute("aria-hidden", visible ? "false" : "true");
    target.setAttribute("tabindex", visible ? "0" : "-1");
    target.style.pointerEvents = visible ? "auto" : "none";
  }

  function stopPlaying() {
    if (timer) window.clearInterval(timer);
    timer = 0;
    playing = false;
    playButton.setAttribute("aria-pressed", "false");
    playButton.setAttribute("aria-label", "播放故事");
  }

  function startPlaying() {
    if (playing) return;
    if (Number(timeInput.value) >= 3) setTime(0);
    playing = true;
    playButton.setAttribute("aria-pressed", "true");
    playButton.setAttribute("aria-label", "暂停故事");
    let position = Number(timeInput.value);
    let previous = performance.now();
    const duration = 6500;
    timer = window.setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(80, now - previous);
      previous = now;
      position += (elapsed / duration) * 3;
      const next = position;
      if (next >= 3) {
        setTime(3);
        stopPlaying();
      } else {
        setTime(next);
      }
    }, 40);
  }

  timeInput.addEventListener("input", () => {
    stopPlaying();
    if (transitionTimer) window.clearTimeout(transitionTimer);
    transitionTimer = 0;
    svg.classList.remove("is-transitioning");
    render(timeInput.value);
  });
  timeInput.addEventListener("change", () => render(timeInput.value));
  timeInput.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = Number(timeInput.value);
    let next;
    if (event.key === "ArrowLeft") next = current - 0.01;
    else if (event.key === "ArrowRight") next = current + 0.01;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = 3;
    else return;
    event.preventDefault();
    stopPlaying();
    if (transitionTimer) window.clearTimeout(transitionTimer);
    transitionTimer = 0;
    svg.classList.remove("is-transitioning");
    setTime(next);
  });
  registerInput.addEventListener("input", () => render(timeInput.value));
  stops.forEach((stop) => stop.addEventListener("click", () => {
    stopPlaying();
    transitionTo(model.stageTime(stop.dataset.stage));
  }));
  playButton.addEventListener("click", () => playing ? stopPlaying() : startPlaying());

  const hotTargets = [
    ["type-block", 0, "回到装字这一幕"],
    ["roller", 1, "查看滚墨这一幕"],
    ["kite", 3, "查看放风筝这一幕"],
    ["flying-kite", 3, "查看窗外的春字纸鸢"]
  ];
  hotTargets.forEach(([id, stage, label]) => {
    const target = element(id);
    target.setAttribute("tabindex", "0");
    target.setAttribute("role", "button");
    target.setAttribute("aria-label", label);
    target.setAttribute("aria-describedby", "hotspot-help");
    target.addEventListener("click", () => {
      if (target.getAttribute("aria-hidden") === "true") return;
      stopPlaying();
      transitionTo(stage);
    });
    target.addEventListener("keydown", (event) => {
      if (target.getAttribute("aria-hidden") === "true") return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        stopPlaying();
        transitionTo(stage);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (!event.altKey || !event.shiftKey) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); stopPlaying(); transitionTo(Math.max(0, Math.ceil(Number(timeInput.value)) - 1)); }
    if (event.key === "ArrowRight") { event.preventDefault(); stopPlaying(); transitionTo(Math.min(3, Math.floor(Number(timeInput.value)) + 1)); }
  });

  render(0);
})();
