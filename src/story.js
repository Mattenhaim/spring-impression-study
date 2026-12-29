(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PrintStory = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";

  const SCENES = Object.freeze([
    Object.freeze({ name: "反字入版", short: "镜像排字", note: "字在版上反着，印到纸上才会正。", mark: "一" }),
    Object.freeze({ name: "滚墨", short: "刮墨过版", note: "滚筒往复，墨色只留在凸起的字面。", mark: "二" }),
    Object.freeze({ name: "合纸压印", short: "校准套色", note: "朱砂重影收拢，纸纤维接住松烟墨。", mark: "三" }),
    Object.freeze({ name: "放风筝", short: "春信出窗", note: "印好的春字折成风筝，沿线越过窗沿。", mark: "四" })
  ]);

  const FRAMES = Object.freeze([
    Object.freeze({ rollerX: 170, rollerY: 0, rollerAngle: -18, plate: 0, paper: 18, print: 0, offset: 11, kiteX: -70, kiteY: 100, kiteAngle: -17, gripX: 635, gripY: 365, launch: 0, shine: 0, blockX: 476, blockOpacity: 1 }),
    Object.freeze({ rollerX: 0, rollerY: -5, rollerAngle: 18, plate: 0, paper: 18, print: 0.02, offset: 10, kiteX: -70, kiteY: 100, kiteAngle: -14, gripX: 465, gripY: 365, launch: 0, shine: 0.12, blockX: 476, blockOpacity: 1 }),
    Object.freeze({ rollerX: 336, rollerY: 92, rollerAngle: 18, plate: 25, paper: 50, print: 0.58, offset: 0, kiteX: -120, kiteY: 120, kiteAngle: -8, gripX: 631, gripY: 185, launch: 0, shine: 0.05, blockX: 300, blockOpacity: 0 }),
    Object.freeze({ rollerX: 336, rollerY: 92, rollerAngle: 18, plate: 0, paper: 50, print: 1, offset: 0, kiteX: -633.5, kiteY: -127, kiteAngle: 0, gripX: 675, gripY: 365, launch: 1, shine: 1, blockX: 300, blockOpacity: 0 })
  ]);

  const clampTime = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(0, Math.min(3, number)) : 0;
  };

  const ease = (n) => n * n * (3 - 2 * n);

  function atTime(value) {
    const t = clampTime(value);
    const index = Math.min(2, Math.floor(t));
    const blend = ease(t - index);
    const a = FRAMES[index];
    const b = FRAMES[index + 1];
    const frame = {};
    for (const key of Object.keys(a)) frame[key] = a[key] + (b[key] - a[key]) * blend;
    frame.time = t;
    frame.scene = Math.min(3, Math.floor(t + 0.000001));
    return frame;
  }

  function stageTime(index) {
    const n = Number(index);
    return Number.isFinite(n) ? Math.max(0, Math.min(3, Math.round(n))) : 0;
  }

  function launchAtTime(value) {
    const t = clampTime(value);
    return t <= 2.4 ? 0 : ease(Math.max(0, Math.min(1, (t - 2.4) / 0.6)));
  }

  return Object.freeze({ SCENES, FRAMES, clampTime, atTime, stageTime, launchAtTime });
});
