/**
 * 大明纪年 · 一帝一气象双画布粒子引擎 & 四态明史转场 & 3D 视差系统（赵政 负责维护）
 * ============================================================
 * 技术架构与性能优化设计（纯原生 Canvas 2D，零第三方重库）：
 *   1. EMPEROR_FX_PROFILES：16 位皇帝独立气象预设（色温、物理运动模型、粒子形态、光束倾角、雾速与暗角）
 *   2. 7 组离屏预渲染精灵贴图（makeRadialSprite / makeFoilSprite）：启动时一次绘制缓存，渲染循环零渐变开销，稳跑 60fps+
 *   3. 双画布严格分层：
 *        - #gold-fx-canvas（z-index: 3）：常态氛围粒子，结合 softBoxFactor 主动避让左侧文字阅读区与帝王面部核心
 *        - #gold-fx-transition（z-index: 42）：切章/切视图时置顶播放 4 种明史意象转场，常态全透明清屏
 *   4. 四态防重复转场（scroll-sweep / ink-bloom / candle-wipe / ember-collapse）：支持快速连点无缝打断，绝不叠加鬼影
 *   5. 轻量 3D 空间视差阻尼（updateStageParallax）：单 rAF 循环内以 0.075 lerp 更新 --par-x / --par-y，零抖动
 * ============================================================
 */

(function () {
  const MAX_PARTICLES = 460;

  // ==================== 一、十六帝一帝一气象预设表 ====================
  const EMPEROR_FX_PROFILES = {
    hongwu: {
      motif: '熔金升腾',
      motion: 'risingEmbers',
      sprites: ['amberEmber', 'amberEmber', 'goldFoil'],
      count: 255,
      speed: 0.96,
      preferTransition: 'scroll-sweep',
      cssVars: {
        '--stage-tint': 'rgba(218, 128, 34, 0.13)',
        '--halo-tint': 'rgba(244, 166, 48, 0.32)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-5deg',
        '--beam-opacity': '0.86',
        '--halo-opacity': '0.94',
        '--fog-speed': '26s',
        '--vignette-alpha': '0.76',
      },
    },
    jianwen: {
      motif: '冷灰残烬',
      motion: 'driftingAsh',
      sprites: ['coldFrost', 'coldFrost', 'ashPaper'],
      count: 250,
      speed: 0.92,
      preferTransition: 'ember-collapse',
      cssVars: {
        '--stage-tint': 'rgba(104, 126, 138, 0.15)',
        '--halo-tint': 'rgba(162, 174, 176, 0.16)',
        '--edge-crimson': 'rgba(110, 34, 24, 0.14)',
        '--beam-angle': '7deg',
        '--beam-opacity': '0.42',
        '--halo-opacity': '0.56',
        '--fog-speed': '38s',
        '--vignette-alpha': '0.86',
      },
    },
    yongle: {
      motif: '大风金砂',
      motion: 'galeSand',
      sprites: ['amberEmber', 'goldFoil', 'jadeDust'],
      count: 320,
      speed: 1.35,
      preferTransition: 'candle-wipe',
      cssVars: {
        '--stage-tint': 'rgba(228, 176, 72, 0.12)',
        '--halo-tint': 'rgba(250, 210, 114, 0.30)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-12deg',
        '--beam-opacity': '0.94',
        '--halo-opacity': '0.95',
        '--fog-speed': '16s',
        '--vignette-alpha': '0.68',
      },
    },
    hongxi: {
      motif: '暖玉微尘',
      motion: 'gentleJade',
      sprites: ['jadeDust'],
      count: 180,
      speed: 0.62,
      preferTransition: 'candle-wipe',
      cssVars: {
        '--stage-tint': 'rgba(218, 198, 148, 0.09)',
        '--halo-tint': 'rgba(240, 222, 172, 0.20)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-2deg',
        '--beam-opacity': '0.60',
        '--halo-opacity': '0.82',
        '--fog-speed': '44s',
        '--vignette-alpha': '0.74',
      },
    },
    xuande: {
      motif: '炉烟金粉',
      motion: 'incenseSpiral',
      sprites: ['jadeDust', 'amberEmber'],
      count: 270,
      speed: 0.85,
      preferTransition: 'candle-wipe',
      cssVars: {
        '--stage-tint': 'rgba(214, 168, 84, 0.11)',
        '--halo-tint': 'rgba(242, 198, 110, 0.24)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-6deg',
        '--beam-opacity': '0.74',
        '--halo-opacity': '0.88',
        '--fog-speed': '34s',
        '--vignette-alpha': '0.73',
      },
    },
    zhengtong: {
      motif: '朔风霜尘',
      motion: 'northFrost',
      sprites: ['coldFrost', 'coldFrost', 'amberEmber'],
      count: 280,
      speed: 1.32,
      preferTransition: 'ember-collapse',
      cssVars: {
        '--stage-tint': 'rgba(138, 152, 166, 0.13)',
        '--halo-tint': 'rgba(206, 190, 146, 0.18)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '11deg',
        '--beam-opacity': '0.54',
        '--halo-opacity': '0.72',
        '--fog-speed': '14s',
        '--vignette-alpha': '0.84',
      },
    },
    jingtai: {
      motif: '朔风危城',
      motion: 'northFrost',
      sprites: ['coldFrost', 'snowCinder'],
      count: 255,
      speed: 1.24,
      preferTransition: 'ember-collapse',
      cssVars: {
        '--stage-tint': 'rgba(116, 138, 156, 0.14)',
        '--halo-tint': 'rgba(184, 186, 168, 0.16)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '9deg',
        '--beam-opacity': '0.48',
        '--halo-opacity': '0.66',
        '--fog-speed': '16s',
        '--vignette-alpha': '0.85',
      },
    },
    chenghua: {
      motif: '釉光星尘',
      motion: 'glazeSparkle',
      sprites: ['jadeDust', 'jadeDust', 'coldFrost'],
      count: 260,
      speed: 0.78,
      preferTransition: 'candle-wipe',
      cssVars: {
        '--stage-tint': 'rgba(216, 194, 156, 0.10)',
        '--halo-tint': 'rgba(248, 232, 192, 0.24)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-3deg',
        '--beam-opacity': '0.68',
        '--halo-opacity': '0.84',
        '--fog-speed': '36s',
        '--vignette-alpha': '0.75',
      },
    },
    hongzhi: {
      motif: '清平玉露',
      motion: 'gentleJade',
      sprites: ['jadeDust'],
      count: 195,
      speed: 0.65,
      preferTransition: 'candle-wipe',
      cssVars: {
        '--stage-tint': 'rgba(226, 206, 152, 0.10)',
        '--halo-tint': 'rgba(246, 226, 174, 0.22)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-4deg',
        '--beam-opacity': '0.70',
        '--halo-opacity': '0.86',
        '--fog-speed': '42s',
        '--vignette-alpha': '0.72',
      },
    },
    zhengde: {
      motif: '游萤金点',
      motion: 'fireflyArcs',
      sprites: ['amberEmber', 'jadeDust'],
      count: 230,
      speed: 1.15,
      preferTransition: 'scroll-sweep',
      cssVars: {
        '--stage-tint': 'rgba(228, 176, 68, 0.11)',
        '--halo-tint': 'rgba(248, 202, 102, 0.26)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-9deg',
        '--beam-opacity': '0.76',
        '--halo-opacity': '0.86',
        '--fog-speed': '20s',
        '--vignette-alpha': '0.74',
      },
    },
    jiajing: {
      motif: '玄烟丹星',
      motion: 'elixirVortex',
      sprites: ['amethystSmoke', 'amethystSmoke', 'amberEmber'],
      count: 275,
      speed: 0.82,
      preferTransition: 'ink-bloom',
      cssVars: {
        '--stage-tint': 'rgba(116, 70, 138, 0.18)',
        '--halo-tint': 'rgba(156, 98, 174, 0.28)',
        '--edge-crimson': 'rgba(72, 34, 92, 0.16)',
        '--beam-angle': '4deg',
        '--beam-opacity': '0.50',
        '--halo-opacity': '0.78',
        '--fog-speed': '32s',
        '--vignette-alpha': '0.86',
      },
    },
    longqing: {
      motif: '海风金波',
      motion: 'seaWave',
      sprites: ['jadeDust', 'amberEmber'],
      count: 255,
      speed: 0.96,
      preferTransition: 'candle-wipe',
      cssVars: {
        '--stage-tint': 'rgba(196, 176, 126, 0.11)',
        '--halo-tint': 'rgba(238, 210, 144, 0.24)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-8deg',
        '--beam-opacity': '0.74',
        '--halo-opacity': '0.86',
        '--fog-speed': '24s',
        '--vignette-alpha': '0.73',
      },
    },
    wanli: {
      motif: '沉金厚箔',
      motion: 'heavyFoil',
      sprites: ['goldFoil', 'goldFoil', 'amberEmber'],
      count: 265,
      speed: 0.66,
      preferTransition: 'ink-bloom',
      cssVars: {
        '--stage-tint': 'rgba(198, 146, 48, 0.14)',
        '--halo-tint': 'rgba(236, 180, 70, 0.28)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '-1deg',
        '--beam-opacity': '0.60',
        '--halo-opacity': '0.86',
        '--fog-speed': '46s',
        '--vignette-alpha': '0.82',
      },
    },
    taichang: {
      motif: '微星瞬明',
      motion: 'fleetingSparks',
      sprites: ['jadeDust', 'amberEmber'],
      count: 105,
      speed: 0.72,
      preferTransition: 'ink-bloom',
      cssVars: {
        '--stage-tint': 'rgba(164, 142, 108, 0.06)',
        '--halo-tint': 'rgba(208, 180, 124, 0.12)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '2deg',
        '--beam-opacity': '0.32',
        '--halo-opacity': '0.52',
        '--fog-speed': '48s',
        '--vignette-alpha': '0.89',
      },
    },
    tianqi: {
      motif: '冷风碎尘',
      motion: 'coldShear',
      sprites: ['coldFrost', 'ashPaper'],
      count: 265,
      speed: 1.38,
      preferTransition: 'ember-collapse',
      cssVars: {
        '--stage-tint': 'rgba(104, 130, 152, 0.15)',
        '--halo-tint': 'rgba(168, 190, 206, 0.18)',
        '--edge-crimson': 'rgba(0, 0, 0, 0)',
        '--beam-angle': '14deg',
        '--beam-opacity': '0.46',
        '--halo-opacity': '0.64',
        '--fog-speed': '13s',
        '--vignette-alpha': '0.86',
      },
    },
    chongzhen: {
      motif: '凛雪残金',
      motion: 'bleakBlizzard',
      sprites: ['snowCinder', 'snowCinder', 'coldFrost', 'amberEmber'],
      count: 345,
      speed: 1.48,
      preferTransition: 'ember-collapse',
      cssVars: {
        '--stage-tint': 'rgba(128, 118, 116, 0.12)',
        '--halo-tint': 'rgba(176, 74, 52, 0.24)',
        '--edge-crimson': 'rgba(154, 34, 24, 0.42)',
        '--beam-angle': '16deg',
        '--beam-opacity': '0.36',
        '--halo-opacity': '0.62',
        '--fog-speed': '11s',
        '--vignette-alpha': '0.92',
      },
    },
  };

  // ==================== 二、离屏预渲染精灵贴图库（零每帧渐变开销） ====================
  function makeRadialSprite(stops, size) {
    const s = size || 64;
    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    const h = s / 2;
    const g = ctx.createRadialGradient(h, h, 0, h, h, h);
    for (const [offset, color] of stops) g.addColorStop(offset, color);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    return c;
  }

  function makeFoilSprite(coreColor, edgeColor, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    // 柔边外光 + 细长金属薄片主体
    const glow = ctx.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    glow.addColorStop(0, coreColor);
    glow.addColorStop(0.5, edgeColor);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(-w * 0.34, 0);
    ctx.lineTo(0, -h * 0.28);
    ctx.lineTo(w * 0.34, 0);
    ctx.lineTo(0, h * 0.28);
    ctx.closePath();
    ctx.fillStyle = coreColor;
    ctx.fill();
    ctx.restore();
    return c;
  }

  function buildSpriteLibrary() {
    return {
      // 1. 炽暖熔金火星（洪武、永乐、正德、嘉靖丹星）
      amberEmber: makeRadialSprite([
        [0.0, 'rgba(255, 250, 224, 1.0)'],
        [0.22, 'rgba(255, 206, 112, 0.92)'],
        [0.52, 'rgba(218, 126, 36, 0.42)'],
        [1.0, 'rgba(130, 56, 12, 0.0)'],
      ]),
      // 2. 温润暖玉微尘（洪熙、宣德、成化、弘治、隆庆）
      jadeDust: makeRadialSprite([
        [0.0, 'rgba(255, 252, 240, 1.0)'],
        [0.24, 'rgba(244, 226, 182, 0.86)'],
        [0.54, 'rgba(196, 168, 108, 0.32)'],
        [1.0, 'rgba(120, 96, 52, 0.0)'],
      ]),
      // 3. 冷金霜尘（建文、正统、景泰、天启、崇祯）
      coldFrost: makeRadialSprite([
        [0.0, 'rgba(246, 245, 238, 0.96)'],
        [0.25, 'rgba(202, 206, 198, 0.78)'],
        [0.56, 'rgba(128, 138, 146, 0.28)'],
        [1.0, 'rgba(72, 82, 92, 0.0)'],
      ]),
      // 4. 玄烟暗紫微雾（嘉靖丹炉玄烟，克制不花哨）
      amethystSmoke: makeRadialSprite([
        [0.0, 'rgba(232, 206, 178, 0.82)'],
        [0.28, 'rgba(162, 114, 178, 0.52)'],
        [0.62, 'rgba(84, 52, 104, 0.22)'],
        [1.0, 'rgba(32, 18, 44, 0.0)'],
      ], 80),
      // 5. 厚重金属片箔（万历沉金、永乐金砂、洪武火星片）
      goldFoil: makeFoilSprite('rgba(255, 242, 196, 0.95)', 'rgba(214, 160, 62, 0.44)', 64, 32),
      // 6. 残纸冷灰细片（建文残纸灰烬、天启碎尘）
      ashPaper: makeFoilSprite('rgba(226, 224, 214, 0.85)', 'rgba(136, 144, 148, 0.32)', 58, 28),
      // 7. 凛冽风雪微粒（崇祯煤山风雪）
      snowCinder: makeRadialSprite([
        [0.0, 'rgba(255, 255, 255, 0.98)'],
        [0.28, 'rgba(224, 226, 230, 0.72)'],
        [0.6, 'rgba(154, 152, 156, 0.22)'],
        [1.0, 'rgba(90, 88, 92, 0.0)'],
      ], 48),
    };
  }

  // ==================== 三、采样「大明」序章笔画边缘点 ====================
  async function sampleMingEdgePoints() {
    try {
      const res = await fetch('./assets/ink-glyphs.svg');
      if (!res.ok) return null;
      const text = await res.text();
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      const sym = doc.getElementById('ming');
      if (!sym) return null;

      const w = 260;
      const h = 130;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 2000 1000">${sym.innerHTML}</svg>`;
      const blobUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
      try {
        const img = new Image();
        img.src = blobUrl;
        await img.decode();
        const off = document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d', { willReadFrequently: true });
        octx.drawImage(img, 0, 0);
        const data = octx.getImageData(0, 0, w, h).data;
        const edges = [];
        const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 120;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            if (solid(x, y) && (!solid(x - 1, y) || !solid(x + 1, y) || !solid(x, y - 1) || !solid(x, y + 1))) {
              edges.push([x / w, y / h]);
            }
          }
        }
        if (edges.length > 20) {
          for (let k = edges.length - 1; k > 0; k--) {
            const j = Math.floor(Math.random() * (k + 1));
            const tmp = edges[k];
            edges[k] = edges[j];
            edges[j] = tmp;
          }
          return edges;
        }
        return null;
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    } catch {
      return null;
    }
  }

  // ==================== 四、全局状态 ====================
  const state = {
    canvas: null,       // 底层常态氛围粒子画布（位于文字与按钮下方）
    ctx: null,
    trCanvas: null,     // 顶层四态转场专用画布（位于所有舞台内容最顶层）
    trCtx: null,
    sprites: null,
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: 1,
    mode: 'opening',
    emperorKey: 'hongwu',
    enabled: true,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    edgePoints: null,
    mingRect: null,
    copyRect: null,     // 左侧帝王文字区避让范围（确保阅读极度通透）
    faceRect: null,     // 右侧帝王面部核心避让范围（避免金箔/余烬压脸）
    introStart: performance.now(),
    pointerX: 0.5,
    pointerY: 0.5,
    pointerActive: false,
    // 多层 3D 视差景深平滑阻尼状态（--par-x / --par-y 范围 [-1, 1]）
    parTargetX: 0,
    parTargetY: 0,
    parX: 0,
    parY: 0,
    parLastWrittenX: 99,
    parLastWrittenY: 99,
    stageEl: null,
    particles: [],
    rafId: 0,
    lastTransitionType: '',
    // 四态转场统一状态机（严格单实例，支持快速连点无缝打断）
    transition: {
      active: false,
      type: 'scroll-sweep', // 'scroll-sweep' | 'ink-bloom' | 'candle-wipe' | 'ember-collapse'
      direction: 1,
      startTime: 0,
      duration: 760,
      swapped: false,
      onMidpoint: null,
    },
  };

  function createParticles() {
    const list = [];
    for (let i = 0; i < MAX_PARTICLES; i++) {
      list.push({
        seedA: Math.random(),
        seedB: Math.random(),
        seedC: Math.random(),
        near: Math.random(),
        edgeIdx: i,
        lane: i % 5,
        angle: Math.random() * Math.PI * 2,
        phase: Math.random() * Math.PI * 2,
      });
    }
    state.particles = list;
  }

  function measureNormalizedRect(selector) {
    const el = document.querySelector(selector);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    if (r.width < 20 || r.height < 20) return null;
    return {
      x: r.left / Math.max(state.width, 1),
      y: r.top / Math.max(state.height, 1),
      w: r.width / Math.max(state.width, 1),
      h: r.height / Math.max(state.height, 1),
    };
  }

  function updateStageSafeZones() {
    state.mingRect = measureNormalizedRect('.opening-glyph-box');
    state.copyRect = measureNormalizedRect('.stage-copy');
    const pBox = measureNormalizedRect('.stage-portrait-box');
    if (pBox) {
      // 人物面部及冠冕核心椭球区（偏上居中）
      state.faceRect = {
        x: pBox.x + pBox.w * 0.24,
        y: pBox.y + pBox.h * 0.05,
        w: pBox.w * 0.52,
        h: pBox.h * 0.40,
      };
    } else {
      state.faceRect = null;
    }
  }

  // 软盒遮罩（返回 0..1，区域内平滑衰减粒子亮度，保证文字与人物面部通透干净）
  function softBoxFactor(px, py, rect, margin) {
    if (!rect) return 0;
    const dx = px < rect.x ? rect.x - px : px > rect.x + rect.w ? px - (rect.x + rect.w) : 0;
    const dy = py < rect.y ? rect.y - py : py > rect.y + rect.h ? py - (rect.y + rect.h) : 0;
    const dist = Math.hypot(dx, dy);
    if (dist >= margin) return 0;
    const t = 1 - dist / Math.max(margin, 0.001);
    return t * t * (3 - 2 * t);
  }

  function resize() {
    if (!state.canvas) return;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const pw = Math.round(state.width * state.dpr);
    const ph = Math.round(state.height * state.dpr);
    state.canvas.width = pw;
    state.canvas.height = ph;
    state.ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    if (state.trCanvas && state.trCtx) {
      state.trCanvas.width = pw;
      state.trCanvas.height = ph;
      state.trCtx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    }
    updateStageSafeZones();
  }

  // ==================== 五、四种明史转场背景幕渲染 ====================
  function drawTransitionVeil(ctx, w, h, tr, p) {
    const peak = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);

    if (tr.type === 'scroll-sweep') {
      // 转场 1：卷轴金墨扫屏（区分左/右方向）
      const inP = Math.min(1, p / 0.44);
      const outP = Math.max(0, (p - 0.50) / 0.50);
      const easeIn = 1 - Math.pow(1 - inP, 3);
      const easeOut = outP * outP * (3 - 2 * outP);
      const xStart = tr.direction >= 0 ? (-0.18 + easeOut * 1.38) * w : (1.18 - easeIn * 1.38) * w;
      const xEnd = tr.direction >= 0 ? (-0.12 + easeIn * 1.32) * w : (1.12 - easeOut * 1.32) * w;
      const lo = Math.max(0, Math.min(xStart, xEnd));
      const hi = Math.min(w, Math.max(xStart, xEnd));
      if (hi <= lo) return;

      const grad = ctx.createLinearGradient(lo, 0, hi, 0);
      grad.addColorStop(0.0, 'rgba(18, 12, 5, 0)');
      grad.addColorStop(0.16, 'rgba(104, 74, 24, 0.88)');
      grad.addColorStop(0.5, 'rgba(176, 130, 48, 0.94)');
      grad.addColorStop(0.84, 'rgba(238, 198, 110, 0.88)');
      grad.addColorStop(1.0, 'rgba(255, 242, 196, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = grad;
      ctx.fillRect(lo, 0, hi - lo, h);
      ctx.restore();
      return;
    }

    if (tr.type === 'ink-bloom') {
      // 转场 2：水墨晕染 · 聚散凝形（中心墨金柔和晕开）
      const maxR = Math.hypot(w, h) * 0.65;
      const r = maxR * (0.18 + 0.88 * Math.pow(peak, 0.7));
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, r * 0.08, w * 0.5, h * 0.5, r);
      grad.addColorStop(0.0, `rgba(18, 14, 8, ${0.92 * peak})`);
      grad.addColorStop(0.52, `rgba(68, 48, 18, ${0.86 * peak})`);
      grad.addColorStop(0.78, `rgba(196, 148, 58, ${0.54 * peak})`);
      grad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      return;
    }

    if (tr.type === 'candle-wipe') {
      // 转场 3：烛风拂幕 · 斜角光影拭过（-22° 斜向光幕）
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.translate(w * 0.5, h * 0.5);
      ctx.rotate(tr.direction >= 0 ? -0.38 : 0.38);
      const span = Math.hypot(w, h) * 1.25;
      const bandW = span * 0.62;
      const travel = -span * 0.72 + p * span * 1.44;
      const x0 = tr.direction >= 0 ? travel - bandW * 0.5 : -travel - bandW * 0.5;
      const grad = ctx.createLinearGradient(x0, 0, x0 + bandW, 0);
      grad.addColorStop(0.0, 'rgba(14, 10, 5, 0)');
      grad.addColorStop(0.22, `rgba(38, 28, 12, ${0.88 * Math.min(1, peak * 1.25)})`);
      grad.addColorStop(0.52, `rgba(194, 152, 72, ${0.86 * Math.min(1, peak * 1.2)})`);
      grad.addColorStop(0.78, `rgba(250, 224, 154, ${0.72 * peak})`);
      grad.addColorStop(1.0, 'rgba(255, 245, 210, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x0, -span * 0.6, bandW, span * 1.2);
      ctx.restore();
      return;
    }

    if (tr.type === 'ember-collapse') {
      // 转场 4：星火坍缩 · 裂隙闪切（暗角急收 + 中点克制金红微闪）
      const collapse = p < 0.46 ? p / 0.46 : Math.max(0, 1 - (p - 0.46) / 0.54);
      const flash = Math.exp(-Math.pow((p - 0.46) / 0.12, 2));
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      // 暗角收束
      const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * (0.28 - 0.16 * collapse), w * 0.5, h * 0.5, Math.hypot(w, h) * 0.55);
      vig.addColorStop(0.0, `rgba(12, 8, 6, ${0.58 * collapse})`);
      vig.addColorStop(0.65, `rgba(24, 12, 10, ${0.88 * collapse})`);
      vig.addColorStop(1.0, `rgba(8, 4, 4, ${0.96 * collapse})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      // 中点裂隙瞬闪（克制香槟金带微暗红边，绝不过曝发白）
      if (flash > 0.02) {
        const core = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.46);
        core.addColorStop(0.0, `rgba(252, 224, 152, ${0.72 * flash})`);
        core.addColorStop(0.45, `rgba(188, 114, 48, ${0.42 * flash})`);
        core.addColorStop(0.8, `rgba(116, 36, 26, ${0.24 * flash})`);
        core.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }

  // ==================== 六、单帝王专属物理轨迹计算 ====================
  function computeEmperorParticle(profile, pt, i, t, w, h) {
    const spd = profile.speed || 1.0;
    let px = pt.seedA;
    let py = pt.seedB;
    let size = 4 + pt.near * 6.5;
    let alpha = 0.22 + pt.near * 0.42;
    let rotation = 0;
    let aspectX = 1;
    let trailDx = 0;
    let trailDy = 0;

    switch (profile.motion) {
      case 'risingEmbers': {
        // 洪武：炽暖熔金余烬自下而上升腾 + 克制火星微闪
        const rise = (pt.seedB - t * (0.040 + pt.near * 0.044) * spd + 100) % 1;
        const sway = Math.sin(t * 1.6 + pt.seedA * 18 + rise * 7) * (0.018 + pt.near * 0.016);
        px = (pt.seedA + sway + 1) % 1;
        py = 0.04 + rise * 0.94;
        const sparkFlash = Math.pow(0.5 + 0.5 * Math.sin(t * 5.8 + pt.phase * 5), 6);
        const edgeFade = Math.sin(rise * Math.PI);
        alpha = (0.20 + pt.near * 0.36 + sparkFlash * 0.24) * edgeFade;
        size = (3.3 + pt.near * 5.4) * (1 + sparkFlash * 0.34);
        rotation = -0.35 + sway * 10;
        break;
      }

      case 'driftingAsh': {
        // 建文：青灰冷金与残纸微烬斜向飘散（左高右低缓缓斜落）
        const drift = (pt.seedB + t * (0.022 + pt.near * 0.024) * spd) % 1;
        px = (pt.seedA + drift * 0.24 + Math.sin(t * 0.9 + pt.phase) * 0.022) % 1;
        py = drift;
        const flutter = 0.55 + 0.45 * Math.sin(t * 2.4 + pt.phase * 3);
        alpha = (0.18 + pt.near * 0.34) * Math.sin(py * Math.PI) * flutter;
        size = 3.5 + pt.near * 7.2;
        rotation = t * (0.4 + pt.near * 0.6) + pt.phase;
        break;
      }

      case 'galeSand': {
        // 永乐：苍茫大风卷金砂自左向右疾驰奔涌
        const stream = (pt.seedA + t * (0.12 + pt.near * 0.14) * spd) % 1;
        const wave = Math.sin(stream * 8.5 + pt.lane * 1.4 - t * 2.2) * (0.032 + pt.near * 0.02);
        px = stream;
        py = (pt.seedB + wave + 1) % 1;
        alpha = (0.22 + pt.near * 0.48) * Math.sin(stream * Math.PI);
        size = 3.4 + pt.near * 6.4;
        aspectX = 1.65;
        rotation = Math.cos(stream * 8.5 + pt.lane * 1.4 - t * 2.2) * 0.18;
        trailDx = -0.018 * (0.6 + pt.near);
        trailDy = 0.002;
        break;
      }

      case 'gentleJade': {
        // 洪熙 / 弘治：温润柔和暖玉微尘缓慢沉浮
        px = (pt.seedA + Math.sin(t * 0.32 + pt.phase) * 0.028 + 1) % 1;
        py = (pt.seedB + Math.cos(t * 0.26 + pt.seedA * 14) * 0.032 + 1) % 1;
        const breath = 0.62 + 0.38 * Math.sin(t * 1.15 + pt.phase * 2);
        alpha = (0.18 + pt.near * 0.30) * breath;
        size = 4.2 + pt.near * 6.2;
        break;
      }

      case 'incenseSpiral': {
        // 宣德：细密金粉呈双螺旋袅袅上升（呼应宣德炉烟）
        const rise = (pt.seedB - t * (0.030 + pt.near * 0.022) * spd + 100) % 1;
        const strand = i % 2 === 0 ? 0.68 : 0.26;
        const helix = (1 - rise) * 9.5 + pt.phase;
        const radius = (0.045 + (1 - rise) * 0.12) * (0.6 + pt.seedA * 0.65);
        px = strand + Math.cos(helix) * radius + Math.sin(t * 0.5 + pt.seedC * 6) * 0.015;
        py = 0.06 + rise * 0.88;
        alpha = (0.22 + pt.near * 0.40) * Math.sin(rise * Math.PI);
        size = 3.2 + pt.near * 5.2;
        break;
      }

      case 'northFrost': {
        // 正统 / 景泰 / 天顺：朔风斜吹的冷金霜尘（右上向左下急吹）
        const run = (pt.seedA - t * (0.11 + pt.near * 0.12) * spd + 100) % 1;
        const drop = (pt.seedB + t * (0.055 + pt.near * 0.065) * spd) % 1;
        px = run;
        py = drop;
        const gust = 0.65 + 0.35 * Math.sin(t * 3.8 + pt.lane * 2.1);
        alpha = (0.20 + pt.near * 0.42) * gust * Math.sin(drop * Math.PI);
        size = 3.2 + pt.near * 5.6;
        aspectX = 1.45;
        rotation = -0.46;
        trailDx = 0.012 * (0.5 + pt.near);
        trailDy = -0.006 * (0.5 + pt.near);
        break;
      }

      case 'glazeSparkle': {
        // 成化：釉光般细腻高频微闪星尘
        px = (pt.seedA + Math.sin(t * 0.4 + pt.phase) * 0.014 + 1) % 1;
        py = (pt.seedB - t * 0.009 * (0.5 + pt.near) + 100) % 1;
        const twinkle = Math.pow(0.5 + 0.5 * Math.sin(t * (3.2 + pt.near * 4.5) + pt.phase * 6), 3);
        alpha = 0.12 + twinkle * (0.45 + pt.near * 0.42);
        size = (2.8 + pt.near * 4.6) * (0.75 + twinkle * 0.55);
        break;
      }

      case 'fireflyArcs': {
        // 正德：轻快游走、带细微弧线拖尾的流萤金点
        const omega = (0.55 + pt.near * 0.65) * spd;
        const a1 = pt.phase + t * omega;
        const a2 = pt.seedC * 6.28 + t * omega * 0.63;
        const cx = 0.1 + pt.seedA * 0.8;
        const cy = 0.12 + pt.seedB * 0.76;
        const rx = 0.05 + pt.near * 0.085;
        const ry = 0.04 + pt.seedC * 0.075;
        px = cx + Math.cos(a1) * rx;
        py = cy + Math.sin(a2) * ry;
        const vx = -Math.sin(a1) * rx * omega;
        const vy = Math.cos(a2) * ry * omega * 0.63;
        trailDx = -vx * 0.16;
        trailDy = -vy * 0.16;
        const pulse = 0.55 + 0.45 * Math.sin(t * 3.4 + pt.phase * 4);
        alpha = (0.28 + pt.near * 0.52) * pulse;
        size = 3.4 + pt.near * 5.6;
        break;
      }

      case 'elixirVortex': {
        // 嘉靖：暗紫青烟感与丹炉金星缓升盘旋
        const cx = w > 820 ? 0.66 : 0.5;
        const cy = w > 820 ? 0.52 : 0.4;
        const rise = (pt.seedB - t * (0.022 + pt.near * 0.018) * spd + 100) % 1;
        const theta = pt.angle + t * (0.24 + pt.near * 0.16) + (1 - rise) * 3.2;
        const rad = 0.08 + pt.seedA * 0.28 + Math.sin(rise * Math.PI) * 0.06;
        px = cx + Math.cos(theta) * rad * (w > 820 ? 0.88 : 1.15);
        py = 0.06 + rise * 0.88 + Math.sin(theta) * 0.04;
        const isSmoke = i % 3 !== 2;
        alpha = (isSmoke ? 0.16 + pt.near * 0.22 : 0.34 + pt.near * 0.48) * Math.sin(rise * Math.PI);
        size = isSmoke ? 12 + pt.near * 18 : 3.4 + pt.near * 5.2;
        break;
      }

      case 'seaWave': {
        // 隆庆：横向柔波起伏的流金微粒（海风波纹）
        const flow = (pt.seedA + t * (0.045 + pt.near * 0.042) * spd) % 1;
        const band = 0.18 + (pt.lane / 4.5) * 0.66 + (pt.seedC - 0.5) * 0.1;
        const wave = Math.sin(flow * 10.5 - t * 1.8 + pt.lane * 1.1) * 0.055;
        px = flow;
        py = band + wave;
        const crest = 0.58 + 0.42 * Math.cos(flow * 10.5 - t * 1.8 + pt.lane * 1.1);
        alpha = (0.20 + pt.near * 0.40) * crest * Math.sin(flow * Math.PI);
        size = 3.6 + pt.near * 6.0;
        break;
      }

      case 'heavyFoil': {
        // 万历：繁密厚重的片状金箔缓缓沉降（尺寸与高光亮度较初版克制 18%，耐看且不压画面）
        const sink = (pt.seedB + t * (0.015 + pt.near * 0.017) * spd) % 1;
        const sway = Math.sin(t * 0.85 + pt.phase + sink * 5) * 0.024;
        px = (pt.seedA + sway + 1) % 1;
        py = sink;
        const flip = Math.abs(Math.cos(t * (1.2 + pt.seedC * 1.3) + pt.phase));
        alpha = (0.19 + pt.near * 0.36) * (0.45 + 0.55 * flip) * Math.sin(sink * Math.PI);
        size = 4.4 + pt.near * 6.8;
        rotation = Math.sin(t * 0.9 + pt.phase) * 0.75 + pt.seedC * 3.14;
        aspectX = 0.45 + flip * 0.92;
        break;
      }

      case 'fleetingSparks': {
        // 泰昌：稀疏微弱的星火短暂亮起后迅速暗淡
        px = (pt.seedA + Math.sin(t * 0.25 + pt.phase) * 0.015 + 1) % 1;
        py = (pt.seedB - t * 0.012 * (0.5 + pt.near) + 100) % 1;
        const cycle = (t * (0.36 + pt.seedC * 0.28) + pt.seedB * 3) % 1;
        const flare = cycle < 0.16 ? cycle / 0.16 : Math.pow(Math.max(0, 1 - (cycle - 0.16) / 0.45), 2.4);
        alpha = flare * (0.48 + pt.near * 0.44);
        size = (3.2 + pt.near * 5.2) * (0.65 + flare * 0.65);
        break;
      }

      case 'coldShear': {
        // 天启：冷调细碎尘埃随锐利斜风疾掠
        const xMove = (pt.seedA - t * (0.14 + pt.near * 0.13) * spd + 100) % 1;
        const yMove = (pt.seedB + t * (0.048 + pt.near * 0.05) * spd) % 1;
        px = xMove;
        py = yMove;
        alpha = (0.18 + pt.near * 0.36) * Math.sin(yMove * Math.PI);
        size = 2.8 + pt.near * 5.0;
        aspectX = 1.6;
        rotation = -0.34;
        trailDx = 0.014 * (0.5 + pt.near);
        trailDy = -0.005 * (0.5 + pt.near);
        break;
      }

      case 'bleakBlizzard': {
        // 崇祯：凛冽风雪感白灰微粒混杂残金向下骤落
        const plunge = (pt.seedB + t * (0.095 + pt.near * 0.125) * spd) % 1;
        const wind = (pt.seedA - t * (0.068 + pt.near * 0.078) * spd + Math.sin(t * 2.4 + pt.phase) * 0.015 + 100) % 1;
        px = wind;
        py = plunge;
        const isRemnantGold = i % 4 === 3;
        alpha = (isRemnantGold ? 0.26 + pt.near * 0.42 : 0.24 + pt.near * 0.50) * Math.sin(plunge * Math.PI);
        size = isRemnantGold ? 3.5 + pt.near * 5.8 : 3.0 + pt.near * 6.4;
        aspectX = 1.35;
        rotation = -0.82;
        trailDx = 0.011 * (0.5 + pt.near);
        trailDy = -0.015 * (0.5 + pt.near);
        break;
      }

      default:
        break;
    }

    return { px, py, size, alpha, rotation, aspectX, trailDx, trailDy };
  }

  // ==================== 七、主动画帧循环（底层氛围 Canvas 与顶层转场 Canvas 严格分离） ====================
  function drawParticleSprite(ctx, sprite, spriteKey, sx, sy, size, alpha, rotation, aspectX, trailDx, trailDy, w, h) {
    if (sx < -28 || sx > w + 28 || sy < -28 || sy > h + 28 || alpha <= 0.01) return;
    if ((trailDx !== 0 || trailDy !== 0) && alpha > 0.12) {
      ctx.globalAlpha = Math.min(0.42, alpha * 0.45);
      ctx.strokeStyle =
        spriteKey === 'snowCinder' || spriteKey === 'coldFrost'
          ? 'rgba(220, 224, 230, 0.7)'
          : 'rgba(246, 214, 136, 0.85)';
      ctx.lineWidth = Math.max(0.8, size * 0.18);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + trailDx * w, sy + trailDy * h);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.min(1, alpha);
    if (rotation !== 0 || aspectX !== 1) {
      ctx.save();
      ctx.translate(sx, sy);
      if (rotation !== 0) ctx.rotate(rotation);
      const rw = size * aspectX;
      const rh = size;
      ctx.drawImage(sprite, -rw, -rh, rw * 2, rh * 2);
      ctx.restore();
    } else {
      ctx.drawImage(sprite, sx - size, sy - size, size * 2, size * 2);
    }
  }

  function updateStageParallax() {
    if (state.reducedMotion || state.mode !== 'stage') return;
    if (!state.stageEl || !state.stageEl.isConnected) {
      state.stageEl = document.querySelector('.stage-view');
      state.parLastWrittenX = 99;
      state.parLastWrittenY = 99;
    }
    if (!state.stageEl) return;

    const tx = state.pointerActive ? state.parTargetX : 0;
    const ty = state.pointerActive ? state.parTargetY : 0;
    state.parX += (tx - state.parX) * 0.075;
    state.parY += (ty - state.parY) * 0.075;
    if (Math.abs(state.parX) < 0.0005 && tx === 0) state.parX = 0;
    if (Math.abs(state.parY) < 0.0005 && ty === 0) state.parY = 0;

    if (
      Math.abs(state.parX - state.parLastWrittenX) > 0.0004 ||
      Math.abs(state.parY - state.parLastWrittenY) > 0.0004
    ) {
      state.stageEl.style.setProperty('--par-x', state.parX.toFixed(4));
      state.stageEl.style.setProperty('--par-y', state.parY.toFixed(4));
      state.parLastWrittenX = state.parX;
      state.parLastWrittenY = state.parY;
    }
  }

  function render(now) {
    state.rafId = requestAnimationFrame(render);
    // 即使粒子光效关闭，也保持极轻量的 2 浮点数 3D 视差阻尼平滑回位
    updateStageParallax();
    if (!state.ctx || !state.enabled) return;

    const ambCtx = state.ctx;
    const trCtx = state.trCtx || state.ctx;
    const w = state.width;
    const h = state.height;
    const t = now * 0.001;

    ambCtx.clearRect(0, 0, w, h);
    if (state.trCtx) trCtx.clearRect(0, 0, w, h);

    // 1. 顶层转场画布（z-index: 42）：仅在切章/切视图期间绘制幕布与转场粒子，完全置顶
    const tr = state.transition;
    let trP = -1;
    if (tr.active) {
      trP = (now - tr.startTime) / tr.duration;
      if (trP >= 0.45 && !tr.swapped) {
        tr.swapped = true;
        if (typeof tr.onMidpoint === 'function') tr.onMidpoint();
      }
      if (trP >= 1) {
        tr.active = false;
        tr.onMidpoint = null;
        if (state.trCanvas) state.trCanvas.classList.remove('is-active');
        if (!state.trCtx && state.canvas) state.canvas.classList.remove('is-sweeping');
      } else {
        drawTransitionVeil(trCtx, w, h, tr, trP);
        trCtx.save();
        trCtx.globalCompositeOperation = 'lighter';
        const peak = Math.sin(trP * Math.PI);
        for (let i = 0; i < MAX_PARTICLES; i++) {
          const pt = state.particles[i];
          let px = pt.seedA;
          let py = pt.seedB;
          let size = 4 + pt.near * 6.5;
          let alpha = 0.25 + pt.near * 0.35;
          let rotation = 0;
          let aspectX = 1;
          let spriteKey = 'amberEmber';

          if (tr.type === 'scroll-sweep') {
            const headX = tr.direction >= 0 ? -0.15 + trP * 1.48 : 1.15 - trP * 1.48;
            px = headX - tr.direction * pt.seedA * 0.52;
            py = (pt.lane + 0.5) / 5 + Math.sin(px * 7.2 + pt.lane * 1.6 - t * 3) * 0.065 + (pt.seedB - 0.5) * 0.14;
            alpha = peak * (0.36 + pt.near * 0.58);
            size = 4.5 + pt.near * 9;
            spriteKey = i % 3 === 0 ? 'goldFoil' : 'amberEmber';
            rotation = tr.direction >= 0 ? 0.08 : -0.08;
          } else if (tr.type === 'ink-bloom') {
            const theta = pt.seedA * Math.PI * 2;
            if (i < 240) {
              const organic = Math.sin(theta * 3 + 0.8) * 0.042 + Math.cos(theta * 5 - 1.2) * 0.024;
              const r = (0.07 + Math.pow(trP, 0.72) * 0.42 + organic) + (pt.seedB - 0.5) * 0.05;
              const inGap =
                Math.abs(((theta - 0.62 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > 2.86 ||
                Math.abs(((theta - 2.95 + Math.PI * 3) % (Math.PI * 2)) - Math.PI) > 2.92;
              px = 0.5 + Math.cos(theta) * r * (h / Math.max(w, 1)) * 1.06;
              py = 0.5 + Math.sin(theta) * r;
              alpha = inGap ? 0.04 : peak * (0.45 + pt.near * 0.52);
              size = 4.5 + pt.near * 9.5;
              spriteKey = i % 4 === 0 ? 'jadeDust' : 'amberEmber';
            } else {
              const scatter = trP < 0.46 ? trP / 0.46 : 1 - (trP - 0.46) / 0.54;
              const rad = 0.12 + scatter * 0.58 * (0.5 + pt.seedB);
              px = 0.5 + Math.cos(theta + t * 0.6) * rad;
              py = 0.5 + Math.sin(theta + t * 0.6) * rad;
              alpha = peak * (0.28 + pt.near * 0.42);
              size = 3.5 + pt.near * 6.5;
              spriteKey = 'jadeDust';
            }
          } else if (tr.type === 'candle-wipe') {
            const prog = tr.direction >= 0 ? -0.25 + trP * 1.65 : 1.25 - trP * 1.65;
            const spread = (pt.seedB - 0.5) * 1.25;
            const dx = prog - tr.direction * pt.seedA * 0.42;
            px = dx + spread * 0.36;
            py = 0.5 + spread - (dx - 0.5) * 0.38;
            alpha = peak * (0.34 + pt.near * 0.56);
            size = 4 + pt.near * 8.5;
            aspectX = 1.65;
            rotation = tr.direction >= 0 ? -0.38 : 0.38;
            spriteKey = i % 2 === 0 ? 'jadeDust' : 'amberEmber';
          } else {
            const theta = pt.seedA * Math.PI * 2;
            if (trP < 0.46) {
              const c = trP / 0.46;
              const ease = c * c;
              const rad = (0.65 * (0.45 + pt.seedB * 0.85)) * (1 - ease * 0.86);
              px = 0.5 + Math.cos(theta + c * 1.1) * rad;
              py = 0.5 + Math.sin(theta + c * 1.1) * rad;
              alpha = (0.28 + c * 0.65) * (0.5 + pt.near * 0.5);
              size = 3.8 + pt.near * 7.5;
              spriteKey = i % 3 === 0 ? 'coldFrost' : 'amberEmber';
            } else {
              const b = (trP - 0.46) / 0.54;
              const ease = 1 - Math.pow(1 - b, 3);
              const rad = 0.05 + ease * (0.72 + pt.seedB * 0.45);
              px = 0.5 + Math.cos(theta) * rad;
              py = 0.5 + Math.sin(theta) * rad;
              alpha = (1 - b) * (0.42 + pt.near * 0.55);
              size = (4.5 + pt.near * 9) * (1 - b * 0.45);
              aspectX = 1.5;
              rotation = theta;
              spriteKey = i % 3 === 0 ? 'snowCinder' : 'amberEmber';
            }
          }

          const sprite = state.sprites[spriteKey] || state.sprites.amberEmber;
          drawParticleSprite(trCtx, sprite, spriteKey, px * w, py * h, size, alpha, rotation, aspectX, 0, 0, w, h);
        }
        trCtx.restore();
      }
    }

    // 2. 底层常态氛围画布（z-index: 3）：位于文字区、按钮、御容与底栏之下，且主动避让文字阅读区与面部核心
    const profile = EMPEROR_FX_PROFILES[state.emperorKey] || EMPEROR_FX_PROFILES.hongwu;
    const count =
      state.mode === 'opening'
        ? 380
        : state.mode === 'stage'
          ? profile.count
          : 85;

    if (state.mode === 'opening' && !state.mingRect) {
      updateStageSafeZones();
    } else if (state.mode === 'stage' && !state.copyRect) {
      updateStageSafeZones();
    }

    const introP = Math.min(1, (now - state.introStart) / 1450);
    const gather = 1 - Math.pow(1 - introP, 3);

    ambCtx.save();
    ambCtx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < count; i++) {
      const pt = state.particles[i];
      let px = pt.seedA;
      let py = pt.seedB;
      let size = 4 + pt.near * 6.5;
      let alpha = 0.25 + pt.near * 0.35;
      let rotation = 0;
      let aspectX = 1;
      let trailDx = 0;
      let trailDy = 0;
      let spriteKey = 'amberEmber';

      if (state.mode === 'opening') {
        spriteKey = i % 4 === 0 ? 'jadeDust' : 'amberEmber';
        if (i < 290 && state.edgePoints && state.mingRect) {
          const ep = state.edgePoints[pt.edgeIdx % state.edgePoints.length];
          const targetX = state.mingRect.x + ep[0] * state.mingRect.w;
          const targetY = state.mingRect.y + ep[1] * state.mingRect.h;
          const startX = (pt.seedA - 0.5) * 1.55 + 0.5;
          const startY = (pt.seedB - 0.5) * 1.55 + 0.5;
          px = startX + (targetX - startX) * gather + Math.sin(t * 1.5 + pt.seedA * 18) * 0.0022;
          py = startY + (targetY - startY) * gather + Math.cos(t * 1.3 + pt.seedB * 18) * 0.0028;
          const pulse = 0.68 + 0.32 * Math.sin(t * 2.1 + pt.seedA * 14);
          alpha = (0.38 + pt.near * 0.44) * pulse;
          size = 4.2 + pt.near * 5.8;
        } else {
          px = (pt.seedA + Math.sin(t * 0.25 + pt.seedB * 10) * 0.03 + 1) % 1;
          py = (pt.seedB - t * (0.008 + pt.near * 0.01) + 10) % 1;
          alpha = 0.12 + pt.near * 0.22;
          size = 3 + pt.near * 5;
        }
      } else if (state.mode === 'stage') {
        const res = computeEmperorParticle(profile, pt, i, t, w, h);
        px = res.px;
        py = res.py;
        size = res.size;
        alpha = res.alpha;
        rotation = res.rotation;
        aspectX = res.aspectX;
        trailDx = res.trailDx;
        trailDy = res.trailDy;
        spriteKey = profile.sprites[i % profile.sprites.length];

        // 软避让左侧帝王文字信息区与人物面部核心，确保阅读区极度通透、人物五官清爽耐看
        if (w > 820) {
          const copyMask = softBoxFactor(px, py, state.copyRect, 0.045);
          const faceMask = softBoxFactor(px, py, state.faceRect, 0.04);
          alpha *= (1 - copyMask * 0.92) * (1 - faceMask * 0.84);
        }
      } else {
        // 典藏志背景微光金尘
        spriteKey = i % 2 === 0 ? 'jadeDust' : 'amberEmber';
        px = (pt.seedA + Math.sin(t * 0.2 + pt.seedB * 9) * 0.02 + 1) % 1;
        py = (pt.seedB - t * (0.007 + pt.near * 0.008) + 10) % 1;
        alpha = 0.10 + pt.near * 0.18;
        size = 3 + pt.near * 5;
      }

      // 鼠标「烛风互动」（全预设统一保留平滑轻斥）
      if (state.pointerActive && !tr.active) {
        const dx = px - state.pointerX;
        const dy = py - state.pointerY;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.13 && dist > 0.001) {
          const push = (1 - dist / 0.13) * 0.028;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        }
      }

      const sprite = state.sprites[spriteKey] || state.sprites.amberEmber;
      drawParticleSprite(ambCtx, sprite, spriteKey, px * w, py * h, size, alpha, rotation, aspectX, trailDx, trailDy, w, h);
    }

    ambCtx.restore();
  }

  // ==================== 八、智能选择不重复转场类型 ====================
  function pickTransitionType(opts) {
    if (opts && opts.forceType) return opts.forceType;
    const reason = (opts && opts.reason) || 'step';
    const targetKey = (opts && opts.targetEmperorKey) || state.emperorKey;
    const targetProfile = EMPEROR_FX_PROFILES[targetKey];

    let chosen = 'scroll-sweep';
    if (reason === 'view-switch') {
      chosen = 'candle-wipe';
    } else if (reason === 'jump') {
      chosen = 'ink-bloom';
    } else if (targetProfile && targetProfile.preferTransition) {
      chosen = targetProfile.preferTransition;
    }

    // 防止连续两次触发完全相同的转场造成视觉疲劳
    if (chosen === state.lastTransitionType) {
      const rotationMap = {
        'scroll-sweep': 'candle-wipe',
        'candle-wipe': 'ink-bloom',
        'ink-bloom': 'scroll-sweep',
        'ember-collapse': 'ink-bloom',
      };
      chosen = rotationMap[chosen] || 'candle-wipe';
    }
    return chosen;
  }

  const TRANSITION_DURATIONS = {
    'scroll-sweep': 760,
    'ink-bloom': 820,
    'candle-wipe': 700,
    'ember-collapse': 740,
  };

  window.MingGoldFX = {
    PROFILES: EMPEROR_FX_PROFILES,

    getProfile(key) {
      return EMPEROR_FX_PROFILES[key] || EMPEROR_FX_PROFILES.hongwu;
    },

    init(ambientCanvasEl, transitionCanvasEl) {
      if (!ambientCanvasEl || state.canvas === ambientCanvasEl) return;
      state.canvas = ambientCanvasEl;
      state.ctx = ambientCanvasEl.getContext('2d');
      if (transitionCanvasEl) {
        state.trCanvas = transitionCanvasEl;
        state.trCtx = transitionCanvasEl.getContext('2d');
      }
      state.sprites = buildSpriteLibrary();
      createParticles();
      resize();

      window.addEventListener('resize', resize);
      window.addEventListener(
        'pointermove',
        e => {
          state.pointerActive = e.pointerType !== 'touch';
          state.pointerX = e.clientX / Math.max(state.width, 1);
          state.pointerY = e.clientY / Math.max(state.height, 1);
          state.parTargetX = Math.max(-1, Math.min(1, (state.pointerX - 0.5) * 2));
          state.parTargetY = Math.max(-1, Math.min(1, (state.pointerY - 0.5) * 2));
        },
        { passive: true }
      );
      document.addEventListener('pointerleave', () => {
        state.pointerActive = false;
        state.parTargetX = 0;
        state.parTargetY = 0;
      });

      sampleMingEdgePoints().then(pts => {
        state.edgePoints = pts;
        updateStageSafeZones();
      });

      if (!state.reducedMotion) {
        state.rafId = requestAnimationFrame(render);
      }
    },

    setMode(mode, emperorKey) {
      state.mode = mode || 'opening';
      if (emperorKey && EMPEROR_FX_PROFILES[emperorKey]) {
        state.emperorKey = emperorKey;
      }
      if (mode === 'opening') {
        state.introStart = performance.now();
      }
      state.stageEl = null;
      requestAnimationFrame(updateStageSafeZones);
    },

    setParallaxTarget(nx, ny) {
      state.pointerActive = true;
      state.parTargetX = Math.max(-1, Math.min(1, nx));
      state.parTargetY = Math.max(-1, Math.min(1, ny));
    },

    setEnabled(flag) {
      state.enabled = Boolean(flag);
      if (!state.enabled) {
        if (state.ctx) state.ctx.clearRect(0, 0, state.width, state.height);
        if (state.trCtx) state.trCtx.clearRect(0, 0, state.width, state.height);
      }
    },

    /**
     * 触发四态明史转场（固定在顶层转场 Canvas 播放，支持快速连点或连按 ← / → 平滑打断衔接）
     * @param {Function} onMidpoint 在遮罩中点执行的视图/帝王切换回调
     * @param {Object} [opts] { reason: 'step'|'jump'|'view-switch', direction: 1|-1, targetEmperorKey, forceType }
     */
    triggerTransition(onMidpoint, opts) {
      if (!state.enabled || state.reducedMotion || !state.canvas) {
        if (typeof onMidpoint === 'function') onMidpoint();
        return null;
      }

      const tr = state.transition;
      const now = performance.now();
      const nextType = pickTransitionType(opts);
      const nextDuration = TRANSITION_DURATIONS[nextType] || 760;

      // 若上一次转场仍在进行：不叠加鬼影、不阻塞，平滑接管中点回调并缩短起手衔接
      if (tr.active) {
        tr.onMidpoint = onMidpoint;
        tr.direction = (opts && opts.direction) || tr.direction || 1;
        if (tr.swapped) {
          tr.type = nextType;
          tr.duration = nextDuration;
          tr.startTime = now - 90;
          tr.swapped = false;
          state.lastTransitionType = nextType;
        }
        return tr.type;
      }

      tr.active = true;
      tr.type = nextType;
      tr.direction = (opts && opts.direction) || 1;
      tr.duration = nextDuration;
      tr.startTime = now;
      tr.swapped = false;
      tr.onMidpoint = onMidpoint;
      state.lastTransitionType = nextType;
      if (state.trCanvas) state.trCanvas.classList.add('is-active');
      else state.canvas.classList.add('is-sweeping');
      return nextType;
    },

    // 兼容旧调用名
    triggerSweep(onMidpoint, opts) {
      return this.triggerTransition(onMidpoint, opts);
    },

    getDebugState() {
      const p = EMPEROR_FX_PROFILES[state.emperorKey] || EMPEROR_FX_PROFILES.hongwu;
      return {
        mode: state.mode,
        emperorKey: state.emperorKey,
        motif: p.motif,
        motion: p.motion,
        transitionActive: state.transition.active,
        transitionType: state.transition.type,
        lastTransitionType: state.lastTransitionType,
        parallax: {
          x: Number(state.parX.toFixed(3)),
          y: Number(state.parY.toFixed(3)),
        },
      };
    },
  };
})();
