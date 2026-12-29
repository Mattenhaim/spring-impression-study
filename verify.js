"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const model = require("./src/story.js");

const root = __dirname;
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const index = read("index.html");
const css = read("src/style.css");
const app = read("src/app.js");
const input = JSON.parse(read("input/镜头数据.json"));
const artwork = read("input/视觉设计板.svg");
const rubric = read("验收矩阵.md");

const checks = [];
function check(label, test) {
  assert.ok(test, label);
  checks.push(label);
}

function runAppInFakeDom() {
  const elements = new Map();
  const documentListeners = new Map();
  let nextTimer = 0;
  const intervals = new Map();
  const timeouts = new Map();

  class FakeElement {
    constructor(id, dataset = {}) {
      this.id = id;
      this.dataset = { ...dataset };
      this.attributes = new Map();
      this.listeners = new Map();
      this.classNames = new Set();
      this.style = {};
      this.textContent = "";
      this.value = id === "story-time" ? "0" : id === "register-range" ? "0" : "";
      this.classList = {
        add: (...names) => names.forEach((name) => this.classNames.add(name)),
        remove: (...names) => names.forEach((name) => this.classNames.delete(name)),
        contains: (name) => this.classNames.has(name),
        toggle: (name, force) => {
          const shouldAdd = force === undefined ? !this.classNames.has(name) : Boolean(force);
          if (shouldAdd) this.classNames.add(name);
          else this.classNames.delete(name);
          return shouldAdd;
        }
      };
    }
    focus() {
      assert.notEqual(this.getAttribute("aria-hidden"), "true");
      document.activeElement = this;
    }
    setAttribute(name, value) {
      if (name === "aria-hidden" && value === "true") assert.notEqual(document.activeElement, this);
      this.attributes.set(name, String(value));
    }
    getAttribute(name) { return this.attributes.has(name) ? this.attributes.get(name) : null; }
    removeAttribute(name) { this.attributes.delete(name); }
    addEventListener(name, handler) {
      const list = this.listeners.get(name) || [];
      list.push(handler);
      this.listeners.set(name, list);
    }
    dispatch(name, detail = {}) {
      const event = { ...detail, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
      for (const handler of this.listeners.get(name) || []) handler(event);
      return event;
    }
  }

  const make = (id, dataset) => {
    if (!elements.has(id)) elements.set(id, new FakeElement(id, dataset));
    return elements.get(id);
  };
  [
    "story-time", "play-toggle", "register-range", "register-value", "track-fill", "caption-copy", "caption-index", "workshop",
    "press-plate", "crank", "sheet", "roller", "right-sleeve-band", "right-forearm", "right-elbow-fold", "right-cuff", "right-cuff-echo", "right-grip", "right-hand",
    "left-sleeve-band", "left-forearm", "left-elbow-fold", "left-cuff", "left-cuff-echo", "left-grip", "type-block", "inked-print", "misregister", "ink-underprint", "kite", "kite-rest-imprint",
    "flying-kite", "kite-imprint", "kite-red-imprint", "kite-rest-red", "kite-thread"
  ].forEach((id) => make(id));
  const stopNodes = model.SCENES.map((_, stage) => make(`stop-${stage}`, { stage: String(stage) }));
  const document = {
    getElementById: (id) => index.includes(`id="${id}"`) ? make(id) : null,
    querySelector: (selector) => selector === ".caption-copy" ? make("caption-copy") : selector === ".caption-index" ? make("caption-index") : null,
    querySelectorAll: (selector) => selector === ".scene-stop" ? stopNodes : [],
    addEventListener: (name, handler) => documentListeners.set(name, handler)
  };
  const window = {
    PrintStory: model,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout: (callback) => { const id = ++nextTimer; timeouts.set(id, callback); return id; },
    clearTimeout: (id) => timeouts.delete(id),
    setInterval: (callback) => { const id = ++nextTimer; intervals.set(id, callback); return id; },
    clearInterval: (id) => intervals.delete(id)
  };
  let elapsed = 0;
  const performance = { now: () => elapsed };
  vm.runInNewContext(app, { window, document, performance }, { timeout: 1000, filename: "src/app.js" });

  const time = make("story-time");
  const scene = make("workshop");
  const flyer = make("flying-kite");
  const sheet = make("sheet");
  for (const value of [0, 1, 1.7, 2, 2.4, 2.6, 3]) {
    time.value = String(value);
    assert.doesNotThrow(() => time.dispatch("input"), `进度 ${value} 的 app.js 渲染不抛引用异常`);
    assert.ok(time.getAttribute("aria-valuetext").endsWith("进度 " + value.toFixed(2) + " / 3"));
    assert.equal(make("type-block").getAttribute("tabindex"), model.atTime(value).blockOpacity > .08 ? "0" : "-1");
    assert.equal(make("roller").getAttribute("tabindex"), model.atTime(value).shine < .92 ? "0" : "-1");
    assert.equal(scene.dataset.scene, String(Math.min(3, Math.round(value)) + 1));
    assert.equal(Number(flyer.getAttribute("opacity")), Number(model.launchAtTime(value).toFixed(3)));
    assert.equal(Number(sheet.getAttribute("opacity")), Number((1 - model.launchAtTime(value)).toFixed(3)));
    assert.equal(make("caption-index").textContent, `${model.SCENES[Math.round(value)].mark} / 四`);
    assert.equal(make("caption-copy").textContent, model.SCENES[Math.round(value)].note);
  }

  time.value = "2";
  time.dispatch("input");
  make("register-range").value = "12";
  make("register-range").dispatch("input");
  assert.match(make("misregister").getAttribute("transform"), /^translate\(12\.0 /);
  time.value = "3";
  time.dispatch("input");
  assert.equal(Number(make("kite-red-imprint").getAttribute("opacity")) > 0, true);
  make("register-range").dispatch("input");
  assert.match(make("kite-red-imprint").getAttribute("transform"), /^translate\(12\.0 /);
  time.value = "1.50";
  time.dispatch("input");
  const left = time.dispatch("keydown", { key: "ArrowLeft" });
  assert.equal(left.defaultPrevented, true);
  assert.equal(Number(time.value), 1.49);
  assert.match(time.getAttribute("aria-valuetext"), /进度 1\.49 \/ 3$/);
  time.dispatch("keydown", { key: "ArrowRight" });
  assert.equal(Number(time.value), 1.5);
  time.dispatch("keydown", { key: "Home" });
  assert.equal(Number(time.value), 0);
  time.dispatch("keydown", { key: "End" });
  assert.equal(Number(time.value), 3);

  stopNodes.forEach((stop, stage) => {
    stop.dispatch("click");
    assert.equal(Number(time.value), stage);
  });
  const block = make("type-block"), roller = make("roller"), kite = make("kite");
  const jump = (key) => documentListeners.get("keydown")({
    key, altKey: true, shiftKey: true, preventDefault() {}
  });
  // A hidden hotspot must not rewind the story.
  roller.dispatch("click");
  assert.equal(Number(time.value), 3);
  time.dispatch("keydown", { key: "Home" });
  roller.dispatch("click");
  assert.equal(Number(time.value), 1);
  block.focus();
  block.dispatch("keydown", { key: "Enter" });
  assert.equal(Number(time.value), 0);
  jump("ArrowRight");
  assert.equal(document.activeElement, block);
  jump("ArrowRight");
  assert.equal(document.activeElement, time);
  block.dispatch("keydown", { key: "Enter" });
  assert.equal(Number(time.value), 2);
  roller.focus();
  jump("ArrowRight");
  assert.equal(document.activeElement, time);
  roller.dispatch("keydown", { key: " " });
  assert.equal(Number(time.value), 3);
  jump("ArrowLeft");
  kite.focus();
  kite.dispatch("keydown", { key: " " });
  assert.equal(document.activeElement, flyer);
  assert.equal(Number(time.value), 3);
  jump("ArrowLeft");
  assert.equal(document.activeElement, kite);
  jump("ArrowRight");
  assert.equal(document.activeElement, flyer);
  flyer.dispatch("keydown", { key: " " });
  assert.equal(Number(time.value), 3);
  make("play-toggle").dispatch("click");
  assert.equal(make("play-toggle").getAttribute("aria-pressed"), "true");
  make("play-toggle").dispatch("click");
  assert.equal(make("play-toggle").getAttribute("aria-pressed"), "false");

  // Advance a deterministic clock, without waiting 6.5 s in real time.
  make("play-toggle").dispatch("click");
  block.focus();
  for (let n = 0; n < 162; n += 1) {
    elapsed += 40;
    for (const tick of intervals.values()) tick();
  }
  assert.equal(intervals.size, 1);
  assert.equal(Number(time.value), 2.99);
  assert.equal(document.activeElement, time);
  assert.match(time.getAttribute("aria-valuetext"), /进度 2\.99 \/ 3$/);
  elapsed += 40;
  for (const tick of intervals.values()) tick();
  assert.equal(Number(time.value), 3);
  assert.equal(make("play-toggle").getAttribute("aria-pressed"), "false");
  assert.equal(make("roller").getAttribute("tabindex"), "-1");
  assert.equal(make("type-block").getAttribute("tabindex"), "-1");
  assert.equal(make("flying-kite").getAttribute("tabindex"), "0");
  assert.ok(time.getAttribute("aria-valuetext").endsWith("进度 3.00 / 3"));

  return { timedPlayback: true, frames: 7, keys: 4, stops: stopNodes.length, hotTargets: 3, slider: true, tuner: true, playback: intervals.size === 0, documentKeyListener: documentListeners.has("keydown") };
}

check("四幕故事数据完整", model.SCENES.length === 4 && model.FRAMES.length === 4 && input["镜头"].length === 4);
check("时间边界钳制在 0–3", model.clampTime(-4) === 0 && model.clampTime(9) === 3 && model.clampTime("坏值") === 0);
check("四幕按钮索引可夹取", model.stageTime(0) === 0 && model.stageTime(2) === 2 && model.stageTime(8) === 3);
check("时间轴中段对运动参数做插值", model.atTime(0.5).rollerX < model.atTime(0).rollerX && model.atTime(0.5).rollerX > model.atTime(1).rollerX);
check("压板只在压印幕下行并在末幕抬起", model.atTime(2).plate > 0 && model.atTime(3).plate === 0);
check("朱砂错版逐步收拢，并在压印幕与末幕归零", model.atTime(1).offset > model.atTime(2).offset && model.atTime(2).offset === 0 && model.atTime(3).offset === 0);
check("压印时字版退开、滚筒停靠且纸面完整露出", model.atTime(1.92).blockOpacity < .1 && model.atTime(2).blockOpacity === 0 && model.atTime(2).paper === 50 && model.atTime(2).offset === 0 && model.atTime(2).rollerX > 300 && model.launchAtTime(2.4) === 0);
check("右手依次够到滚筒、压柄与放线位置", model.atTime(0).gripY === 365 && model.atTime(1).gripX === 465 && model.atTime(2).gripY === 185 && model.atTime(3).gripY === 365);
check("纸鸢由窗边升到画面上方", model.atTime(3).kiteY < model.atTime(0).kiteY - 150);
check("首帧空白，压印后才显出印文", model.atTime(0).print === 0 && model.atTime(2).print > 0 && model.atTime(3).print === 1);
check("纸页退场时风筝从窗格后接手印文", model.atTime(0).launch === 0 && model.atTime(3).launch === 1 && app.includes("sheet.setAttribute(\"opacity\"") && app.includes("flyingKite.setAttribute(\"opacity\""));
check("SVG 主画幅与输入镜头数据一致", /viewBox="0 0 1000 560"/.test(index) && input["画幅"].viewBox.join(" ") === "0 0 1000 560");
check("输入设计板是内嵌原创 SVG", /^<svg\b/.test(artwork.trim()) && artwork.includes("四格原创镜头草图") && /viewBox="0 0 1000 680"/.test(artwork));
const glyph = index.match(/<g id="spring-glyph"[\s\S]*?<\/g>/)?.[0] || "";
check("正字由横、撇捺和带钩下日构成，木活字显式镜像", (glyph.match(/<path\b/g) || []).length === 7 && index.includes("scale(-.60 .60)"));
check("主场景存在足够的手绘路径", (index.match(/<path\b/g) || []).length >= 90);
check("两袖带、裸前臂、肘褶、双腕线与掌拇指均可编辑", ["left-sleeve-band", "left-forearm", "left-cuff-echo", "left-grip", "right-sleeve-band", "right-forearm", "right-elbow-fold", "right-cuff-echo", "right-hand"].every((id) => index.includes(`id=\"${id}\"`)));
check("时间轴、独立套色滑杆、幕按钮与播放开关均连接逻辑", app.includes("addEventListener(\"input\"") && app.includes("registerInput.addEventListener") && app.includes("stop.addEventListener(\"click\"") && app.includes("playButton.addEventListener"));
check("插画热点支持鼠标、Enter 与空格", app.includes("target.addEventListener(\"click\"") && app.includes("event.key === \"Enter\"") && app.includes("event.key === \" \""));
check("窄屏取景和减少动态设置存在", /max-width:\s*700px/.test(css) && css.includes("prefers-reduced-motion: reduce") && app.includes("smallCanvas.matches ? \"xMidYMid slice\" : \"none\""));
check("验收矩阵包含三类可判定检查", rubric.includes("视觉验收") && rubric.includes("功能验收") && rubric.includes("定量验收") && rubric.includes("是 / 否"));

const localFiles = ["index.html", "src/style.css", "src/story.js", "src/app.js", "input/镜头数据.json", "input/视觉设计板.svg", "input/委托原文.md", "README.md", "验收矩阵.md", "来源与授权.md"];
const allSource = [index, css, app, read("src/story.js"), artwork].join("\n");
const runtimeProbe = runAppInFakeDom();
check("Node VM 真正运行 app.js 并覆盖 0、1、1.7、2、2.4、2.6、3", runtimeProbe.frames === 7);
check("VM 覆盖时间轴、套色滑杆与左右/Home/End 四键", runtimeProbe.slider && runtimeProbe.tuner && runtimeProbe.keys === 4);
check("VM 覆盖四个幕钮、插画热点、播放暂停与事件清理", runtimeProbe.stops === 4 && runtimeProbe.hotTargets >= 3 && runtimeProbe.playback && runtimeProbe.documentKeyListener);
check("实跑 163 次计时回调，末幕停表，进度读数同步，隐藏热点离开键盘序列", runtimeProbe.timedPlayback && runtimeProbe.playback);
check("网页源文件未调用网络资源或导入第三方包", !/(?:src|href|url)\s*=\s*[\"']https?:\/\//i.test(allSource) && !/@import\s/.test(css) && !/\bfetch\s*\(/i.test(allSource) && !/<img\b/i.test(index));
check("项目源文件总量低于 3 MB", [...localFiles, "verify.js", "QA_EDGE.md"].filter((n) => fs.existsSync(path.join(root,n))).reduce((sum, name) => sum + fs.statSync(path.join(root, name)).size, 0) < 3 * 1024 * 1024);

console.log(`通过 ${checks.length} 项静态与 Node 检查：`);
checks.forEach((label, index) => console.log(`${String(index + 1).padStart(2, "0")}  ${label}`));
