(() => {
  'use strict';

  /* ---------------------------------------------------------------- config */

  const CFG = {
    down: 'https://speed.cloudflare.com/__down?bytes=',
    up: 'https://speed.cloudflare.com/__up',
    historyKey: 'pulsespeed.history.v1',
    settingsKey: 'pulsespeed.settings.v1',
    maxHistory: 12,
    maxUploadMB: 16,
  };

  const RING_R = 132;
  const RING_C = 2 * Math.PI * RING_R;
  const SCALES = [10, 25, 50, 100, 250, 500, 1000, 2500];

  const EDGE_CITIES = {
    KHI: 'Karachi', LHE: 'Lahore', ISB: 'Islamabad', DXB: 'Dubai', DOH: 'Doha',
    RUH: 'Riyadh', BAH: 'Manama', KWI: 'Kuwait City', MCT: 'Muscat', BOM: 'Mumbai',
    DEL: 'New Delhi', BLR: 'Bengaluru', MAA: 'Chennai', SIN: 'Singapore',
    KUL: 'Kuala Lumpur', BKK: 'Bangkok', HKG: 'Hong Kong', TPE: 'Taipei',
    NRT: 'Tokyo', KIX: 'Osaka', ICN: 'Seoul', SYD: 'Sydney', MEL: 'Melbourne',
    AKL: 'Auckland', LHR: 'London', MAN: 'Manchester', CDG: 'Paris',
    AMS: 'Amsterdam', FRA: 'Frankfurt', MUC: 'Munich', MAD: 'Madrid',
    BCN: 'Barcelona', MXP: 'Milan', FCO: 'Rome', WAW: 'Warsaw', ARN: 'Stockholm',
    OSL: 'Oslo', CPH: 'Copenhagen', HEL: 'Helsinki', DUB: 'Dublin',
    JFK: 'New York', EWR: 'Newark', IAD: 'Ashburn', ATL: 'Atlanta',
    ORD: 'Chicago', DFW: 'Dallas', LAX: 'Los Angeles', SFO: 'San Francisco',
    SEA: 'Seattle', YYZ: 'Toronto', YVR: 'Vancouver', MEX: 'Mexico City',
    GRU: 'São Paulo', EZE: 'Buenos Aires', JNB: 'Johannesburg', CPT: 'Cape Town',
    LOS: 'Lagos', CAI: 'Cairo', NBO: 'Nairobi', IST: 'Istanbul', TLV: 'Tel Aviv',
    BOG: 'Bogotá', LIM: 'Lima', SCL: 'Santiago',
  };

  const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.6c0-.8.9-1.3 1.6-.9l9.1 6.4c.6.4.6 1.4 0 1.8l-9.1 6.4c-.7.4-1.6-.1-1.6-.9V5.6Z"/></svg>';
  const STOP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.4"/></svg>';

  const ICONS = {
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2.5" y="6" width="13" height="12" rx="3"/><path d="m15.5 10.5 5-3v9l-5-3"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M7.5 7h9a4.5 4.5 0 0 1 4.4 5.4l-.8 4a3 3 0 0 1-5.1 1.5L13 16h-2l-2 1.9a3 3 0 0 1-5.1-1.5l-.8-4A4.5 4.5 0 0 1 7.5 7Z"/><path d="M8 11v3M6.5 12.5h3M16 12h.01M18 14h.01"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18a4.5 4.5 0 0 1-.7-8.95A5.5 5.5 0 0 1 17 8.5a4.5 4.5 0 0 1 .5 9H7Z"/><path d="M12 16v-5m0 0-2 2m2-2 2 2"/></svg>',
  };

  const USE_CASES = [
    { name: 'Web browsing', need: '3 Mbps down', metric: 'download', needVal: 3, icon: ICONS.globe },
    { name: 'HD streaming', need: '5 Mbps down', metric: 'download', needVal: 5, icon: ICONS.monitor },
    { name: '4K streaming', need: '25 Mbps down', metric: 'download', needVal: 25, icon: ICONS.monitor },
    { name: 'HD video calls', need: '4 Mbps up', metric: 'upload', needVal: 4, icon: ICONS.camera },
    { name: 'Cloud gaming', need: '35 Mbps · ping < 60 ms', metric: 'download', needVal: 35, maxPing: 60, icon: ICONS.gamepad },
    { name: 'Large uploads', need: '20 Mbps up', metric: 'upload', needVal: 20, icon: ICONS.cloud },
  ];

  const FILE_SIZES = [
    { gb: 1, label: '1 GB', desc: 'HD movie or app update' },
    { gb: 4, label: '4 GB', desc: 'Full HD movie' },
    { gb: 15, label: '15 GB', desc: '4K movie' },
    { gb: 50, label: '50 GB', desc: 'Modern game download' },
    { gb: 100, label: '100 GB', desc: 'Large game or full backup' },
  ];

  const SCORE_RING_C = 2 * Math.PI * 56;

  /* ------------------------------------------------------------------ dom */

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const els = {
    netStatus: $('#netStatus'),
    netStatusText: $('#netStatusText'),
    chipEdge: $('#chipEdge'),
    chipIp: $('#chipIp'),
    chipAsn: $('#chipAsn'),
    liveFlag: $('#liveFlag'),
    cardBtn: $('#cardBtn'),
    shareBtn: $('#shareBtn'),
    gaugeArc: $('#gaugeArc'),
    gaugeValue: $('#gaugeValue'),
    gaugePhase: $('#gaugePhase'),
    gaugeScale: $('#gaugeScale'),
    phases: $('#phases'),
    progressBar: $('#progressBar'),
    startBtn: $('#startBtn'),
    startIcon: $('#startIcon'),
    startLabel: $('#startLabel'),
    durationSelect: $('#durationSelect'),
    streamSelect: $('#streamSelect'),
    testHint: $('#testHint'),
    chart: $('#chart'),
    chartPeak: $('#chartPeak'),
    connEdge: $('#connEdge'),
    connIp: $('#connIp'),
    connAsn: $('#connAsn'),
    connLocation: $('#connLocation'),
    connProtocol: $('#connProtocol'),
    connHint: $('#connHint'),
    connTransport: $('#connTransport'),
    connTcp: $('#connTcp'),
    connData: $('#connData'),
    privacyBtn: $('#privacyBtn'),
    privacyLabel: $('#privacyLabel'),
    diagIdle: $('#diagIdle'),
    diagIdleRange: $('#diagIdleRange'),
    diagLoaded: $('#diagLoaded'),
    diagLoadedSub: $('#diagLoadedSub'),
    diagBloat: $('#diagBloat'),
    diagBloatLabel: $('#diagBloatLabel'),
    diagBadge: $('#diagBadge'),
    diagLoss: $('#diagLoss'),
    diagLossSub: $('#diagLossSub'),
    diagStability: $('#diagStability'),
    mDownload: $('#mDownload'),
    mUpload: $('#mUpload'),
    mPing: $('#mPing'),
    mJitter: $('#mJitter'),
    deltaDownload: $('#deltaDownload'),
    deltaUpload: $('#deltaUpload'),
    deltaPing: $('#deltaPing'),
    deltaJitter: $('#deltaJitter'),
    useCases: $('#useCases'),
    historyList: $('#historyList'),
    clearBtn: $('#clearBtn'),
    exportBtn: $('#exportBtn'),
    copyModal: $('#copyModal'),
    copyTextArea: $('#copyText'),
    copyRetry: $('#copyRetry'),
    scoreRing: $('#scoreRing'),
    scoreArc: $('#scoreArc'),
    scoreNum: $('#scoreNum'),
    scoreLabel: $('#scoreLabel'),
    scoreRows: $$('.score__row'),
    calcChips: $$('.calc-chip'),
    calcSpeed: $('#calcSpeed'),
    calcTime: $('#calcTime'),
    calcDesc: $('#calcDesc'),
    pbInline: $('#pbInline'),
    confetti: $('#confetti'),
    toast: $('#toast'),
  };

  /* ---------------------------------------------------------------- state */

  const state = {
    running: false,
    abort: null,
    settings: { duration: 18, streams: 4, privacy: false },
    server: {},
    serverAt: 0,
    history: [],
    result: null,
    chart: null,
    plan: null,
    startedAt: 0,
    progressTimer: null,
    ema: 0,
    peak: 0,
    gaugeMax: 100,
    bytes: 0,
    selectedSize: 1,
  };

  let toastTimer = null;
  let confettiTimer = null;

  /* -------------------------------------------------------------- helpers */

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const mean = (arr) => (arr.length ? arr.reduce((sum, v) => sum + v, 0) / arr.length : 0);
  const rand = () => Math.random().toString(36).slice(2);

  const formatSpeed = (v) => {
    if (!Number.isFinite(v)) return '—';
    if (v >= 1000) return Math.round(v).toLocaleString('en-US');
    if (v >= 100) return v.toFixed(0);
    if (v >= 10) return v.toFixed(1);
    return v.toFixed(2);
  };

  const formatGauge = (v) => {
    if (!Number.isFinite(v) || v <= 0) return '0.0';
    if (v >= 1000) return Math.round(v).toLocaleString('en-US');
    if (v >= 100) return String(Math.round(v));
    if (v >= 10) return v.toFixed(1);
    return v.toFixed(2);
  };

  const formatPing = (v) => {
    if (!Number.isFinite(v)) return '—';
    return v >= 100 ? v.toFixed(0) : v.toFixed(1);
  };

  const formatData = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '—';
    const mb = bytes / 1048576;
    if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
    if (mb >= 100) return `${Math.round(mb)} MB`;
    return `${mb.toFixed(1)} MB`;
  };

  const round = (v, places) => {
    const p = 10 ** places;
    return Math.round(v * p) / p;
  };

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const cleanText = (value, max = 80) =>
    String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);

  const median = (values) => {
    if (!values.length) return NaN;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  };

  function gradeBloat(increase) {
    if (!Number.isFinite(increase)) return null;
    if (increase <= 30) return { grade: 'A', label: 'Excellent', increase };
    if (increase <= 60) return { grade: 'B', label: 'Good', increase };
    if (increase <= 100) return { grade: 'C', label: 'Fair', increase };
    if (increase <= 200) return { grade: 'D', label: 'Poor', increase };
    return { grade: 'F', label: 'Bad', increase };
  }

  const abortError = () => new DOMException('Test aborted', 'AbortError');

  const sleep = (ms, signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(abortError());
      const timer = setTimeout(() => {
        signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(timer);
        reject(abortError());
      }
      signal?.addEventListener('abort', onAbort, { once: true });
    });

  async function timedFetch(url, signal, timeoutMs) {
    const local = new AbortController();
    const onAbort = () => local.abort();
    if (signal) signal.addEventListener('abort', onAbort, { once: true });
    const timer = setTimeout(() => local.abort(), timeoutMs);
    try {
      return await fetch(url, { cache: 'no-store', signal: local.signal });
    } finally {
      clearTimeout(timer);
      if (signal) signal.removeEventListener('abort', onAbort);
    }
  }

  function toast(message, kind = 'info') {
    els.toast.textContent = message;
    els.toast.className = 'toast is-visible' + (kind === 'error' ? ' is-error' : kind === 'success' ? ' is-success' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 3400);
  }

  function pickScale(mbps) {
    for (const s of SCALES) if (mbps <= s) return s;
    return SCALES[SCALES.length - 1];
  }

  /* ------------------------------------------------------------ throughput */

  class Meter {
    constructor() {
      this.bytes = 0;
      this.t0 = performance.now();
      this.log = [{ t: 0, bytes: 0 }];
      this.lastSample = 0;
    }

    add(n) {
      if (n > 0) this.bytes += n;
    }

    sample(force = false) {
      const now = performance.now() - this.t0;
      if (!force && now - this.lastSample < 90) return;
      if (this.log.length > 1600) this.log.shift();
      this.log.push({ t: now, bytes: this.bytes });
      this.lastSample = now;
    }

    instant(windowMs = 800) {
      this.sample(true);
      const last = this.log[this.log.length - 1];
      const minT = last.t - windowMs;
      let base = this.log[0];
      for (let i = this.log.length - 1; i >= 0; i -= 1) {
        if (this.log[i].t <= minT) { base = this.log[i]; break; }
      }
      const dt = (last.t - base.t) / 1000;
      if (dt < 0.08) return 0;
      return ((last.bytes - base.bytes) * 8) / dt / 1e6;
    }

    rateBetween(startMs, endMs) {
      this.sample(true);
      let first = this.log[0];
      let last = this.log[0];
      for (const entry of this.log) {
        if (entry.t >= startMs) { first = entry; break; }
      }
      for (const entry of this.log) {
        if (entry.t <= endMs) last = entry;
        else break;
      }
      if (last.t <= first.t) return this.instant(1000);
      const dt = (last.t - first.t) / 1000;
      return ((last.bytes - first.bytes) * 8) / dt / 1e6;
    }

    stability() {
      this.sample(true);
      const rates = [];
      let anchor = this.log[0];
      for (const entry of this.log) {
        const dt = (entry.t - anchor.t) / 1000;
        if (dt >= 1) {
          rates.push(((entry.bytes - anchor.bytes) * 8) / dt / 1e6);
          anchor = entry;
        }
      }
      if (rates.length < 2) return null;
      const trimmed = rates.slice(Math.max(1, Math.floor(rates.length * 0.2)));
      const med = median(trimmed);
      if (!(med > 0.01)) return null;
      const deviation = median(trimmed.map((rate) => Math.abs(rate - med)));
      return clamp(100 - (deviation / med) * 100, 0, 100);
    }
  }

  function getUploadBuffer() {
    if (!getUploadBuffer.buffer) getUploadBuffer.buffer = new Uint8Array(CFG.maxUploadMB * 1024 * 1024);
    return getUploadBuffer.buffer;
  }

  function summarizePing(samples) {
    const usable = samples.length > 3 ? samples.slice(1) : samples;
    const avg = mean(usable);
    let jitter = 0;
    if (usable.length > 1) {
      jitter = mean(usable.slice(1).map((v, i) => Math.abs(v - usable[i])));
    }
    const sorted = [...usable].sort((a, b) => a - b);
    return {
      avg,
      jitter,
      samples,
      min: sorted[0] ?? NaN,
      max: sorted[sorted.length - 1] ?? NaN,
      median: median(usable),
    };
  }

  async function runPing({ signal, budgetMs, onSample }) {
    const samples = [];
    const started = performance.now();
    let attempts = 0;
    let failures = 0;

    while (attempts < 12) {
      if (attempts >= 4 && performance.now() - started >= budgetMs) break;
      if (performance.now() - started > budgetMs * 2.4) break;
      attempts += 1;
      const t0 = performance.now();
      try {
        const res = await timedFetch(`${CFG.down}0&r=${rand()}`, signal, 3000);
        await res.arrayBuffer();
        samples.push(performance.now() - t0);
        if (onSample && samples.length >= 3) onSample(samples, { attempts, failures });
      } catch (err) {
        if (signal.aborted) throw abortError();
        failures += 1;
      }
      if (attempts < 12) await sleep(35, signal);
    }

    if (!samples.length) throw new Error('Ping measurement failed');
    const summary = summarizePing(samples);
    return { ...summary, attempts, failures, loss: attempts ? (failures / attempts) * 100 : 0 };
  }

  async function monitorLoadedLatency(signal, samples, onSample) {
    while (!signal.aborted) {
      try {
        await sleep(800, signal);
        const t0 = performance.now();
        const res = await timedFetch(`${CFG.down}0&r=${rand()}`, signal, 6000);
        await res.arrayBuffer();
        samples.push(performance.now() - t0);
        if (onSample) onSample(samples);
      } catch {
        if (signal.aborted) return;
        // A single failed probe is ignored; the monitor tries again on the next tick.
      }
    }
  }

  async function runDownload({ planMs, streams, signal, meter, onSample }) {
    const t0 = performance.now();
    const local = new AbortController();
    const onOuterAbort = () => local.abort();
    signal.addEventListener('abort', onOuterAbort, { once: true });

    let estimate = 40;
    let failure = null;

    const ticker = setInterval(() => {
      meter.sample();
      if (onSample) onSample(meter.instant(700));
    }, 120);

    const worker = async () => {
      while (!local.signal.aborted) {
        const elapsed = performance.now() - t0;
        if (elapsed >= planMs - 120) break;

        const perStream = Math.max(2, estimate / streams);
        let bytes = Math.round((perStream * 1e6 * 1.3) / 8);
        bytes = clamp(bytes, 256 * 1024, 24 * 1024 * 1024);
        bytes = Math.ceil(bytes / 65536) * 65536;

        const res = await fetch(`${CFG.down}${bytes}&r=${rand()}`, { cache: 'no-store', signal: local.signal });
        if (!res.ok || !res.body) throw new Error(`Download request failed (${res.status})`);
        const reader = res.body.getReader();
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            meter.add(value.byteLength);
            if (performance.now() - t0 >= planMs) {
              reader.cancel().catch(() => {});
              break;
            }
          }
        } finally {
          try { reader.releaseLock(); } catch { /* already released */ }
        }
        estimate = Math.max(2, meter.instant(900));
      }
    };

    const tasks = Array.from({ length: streams }, () =>
      worker().catch((err) => {
        if (err && err.name === 'AbortError') return;
        failure = failure || err;
        local.abort();
      })
    );

    try {
      await Promise.all(tasks);
    } finally {
      clearInterval(ticker);
      meter.sample(true);
      signal.removeEventListener('abort', onOuterAbort);
    }

    if (signal.aborted) throw abortError();
    if (failure) throw failure;
    const mbps = meter.rateBetween(planMs * 0.12, planMs);
    if (!(mbps > 0) || meter.bytes < 8192) throw new Error('Download stalled');
    return { mbps, bytes: meter.bytes };
  }

  async function runUpload({ planMs, streams, signal, meter, onSample }) {
    const t0 = performance.now();
    const local = new AbortController();
    const onOuterAbort = () => local.abort();
    signal.addEventListener('abort', onOuterAbort, { once: true });

    const buffer = getUploadBuffer();
    let estimate = 30;
    let failure = null;

    const ticker = setInterval(() => {
      meter.sample();
      if (onSample) onSample(meter.instant(700));
    }, 120);

    const deadline = setTimeout(() => local.abort(), planMs);

    const worker = () =>
      new Promise((resolve) => {
        let credited = 0;
        let activeXhr = null;
        let settled = false;

        const finish = () => {
          if (settled) return;
          settled = true;
          local.signal.removeEventListener('abort', onAbortRequest);
          resolve();
        };

        function onAbortRequest() {
          if (activeXhr) {
            try { activeXhr.abort(); } catch { /* ignore */ }
          }
        }

        const fail = (err) => {
          if (!failure) failure = err;
          local.abort();
          finish();
        };

        const next = () => {
          if (settled) return;
          if (local.signal.aborted) return finish();
          const elapsed = performance.now() - t0;
          if (elapsed >= planMs - 120) return finish();

          const perStream = Math.max(2, estimate / streams);
          let size = Math.round((perStream * 1e6 * 1.25) / 8);
          size = clamp(size, 256 * 1024, CFG.maxUploadMB * 1024 * 1024);
          size = Math.ceil(size / 65536) * 65536;
          const payload = buffer.subarray(0, Math.min(size, buffer.length));

          const xhr = new XMLHttpRequest();
          activeXhr = xhr;
          xhr.open('POST', CFG.up, true);
          xhr.setRequestHeader('Content-Type', 'application/octet-stream');
          xhr.timeout = 25000;

          xhr.upload.onprogress = (event) => {
            const delta = event.loaded - credited;
            if (delta > 0) {
              credited = event.loaded;
              meter.add(delta);
            }
          };
          xhr.onload = () => {
            if (xhr.status < 200 || xhr.status >= 300) return fail(new Error(`Upload request failed (${xhr.status})`));
            activeXhr = null;
            credited = 0;
            estimate = Math.max(2, meter.instant(900));
            next();
          };
          xhr.onerror = () => fail(new Error('Upload network error'));
          xhr.onabort = () => {
            activeXhr = null;
            finish();
          };
          xhr.ontimeout = () => fail(new Error('Upload timed out'));
          xhr.send(payload);
        };

        local.signal.addEventListener('abort', onAbortRequest, { once: true });
        next();
      });

    const tasks = Array.from({ length: streams }, () => worker());

    try {
      await Promise.all(tasks);
    } finally {
      clearTimeout(deadline);
      clearInterval(ticker);
      meter.sample(true);
      signal.removeEventListener('abort', onOuterAbort);
    }

    if (signal.aborted) throw abortError();
    if (failure) throw failure;
    const mbps = meter.rateBetween(planMs * 0.15, planMs);
    if (!(mbps > 0) || meter.bytes < 8192) throw new Error('Upload stalled');
    return { mbps, bytes: meter.bytes };
  }

  /* ---------------------------------------------------------------- chart */

  class ThroughputChart {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.series = { download: [], upload: [] };
      this.total = 18;
      this.peak = 0;
      this.phaseEnds = { download: 0, upload: 0 };
      this.placeholder = 'Run a test to see live throughput';
      this.raf = null;
      this.w = 320;
      this.h = 196;
      if ('ResizeObserver' in window) {
        this.ro = new ResizeObserver(() => this.resize());
        this.ro.observe(canvas.parentElement);
      } else {
        window.addEventListener('resize', () => this.resize());
      }
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.w = Math.max(240, rect.width || 320);
      this.h = Math.max(140, rect.height || 196);
      this.canvas.width = Math.round(this.w * dpr);
      this.canvas.height = Math.round(this.h * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }

    reset(totalSeconds, placeholder) {
      this.series = { download: [], upload: [] };
      this.total = Math.max(1, totalSeconds || 18);
      this.peak = 0;
      this.phaseEnds = { download: 0, upload: 0 };
      this.placeholder = placeholder || '';
      this.draw();
    }

    setPlaceholder(text) {
      this.placeholder = text || '';
      this.schedule();
    }

    add(key, t, value) {
      const arr = this.series[key];
      if (!arr) return;
      arr.push({ t: Number.isFinite(t) ? t : 0, v: Number.isFinite(value) ? Math.max(0, value) : 0 });
      if (arr.length > 1200) arr.shift();
      if (Number.isFinite(value) && value > this.peak) this.peak = value;
      this.schedule();
    }

    markEnd(key, t) {
      if (key in this.phaseEnds) this.phaseEnds[key] = Math.max(0, t || 0);
    }

    schedule() {
      if (this.raf) return;
      this.raf = requestAnimationFrame(() => {
        this.raf = null;
        this.draw();
      });
    }

    niceMax(value) {
      if (!Number.isFinite(value) || value <= 0) return 10;
      const exponent = Math.floor(Math.log10(value));
      const base = 10 ** exponent;
      const n = value / base;
      let mult = 10;
      if (n <= 1) mult = 1;
      else if (n <= 2) mult = 2;
      else if (n <= 5) mult = 5;
      return mult * base;
    }

    axisLabel(value, step) {
      if (value >= 1000) {
        const k = value / 1000;
        return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
      }
      if (step < 1) return value.toFixed(2);
      if (step < 10) return Number.isInteger(value) ? String(value) : value.toFixed(1);
      return String(Math.round(value));
    }

    draw() {
      const { ctx, w, h } = this;
      if (!ctx || !w || !h) return;
      ctx.clearRect(0, 0, w, h);

      const pad = { l: 36, r: 10, t: 10, b: 20 };
      const pw = Math.max(10, w - pad.l - pad.r);
      const ph = Math.max(10, h - pad.t - pad.b);
      const yMax = this.niceMax(Math.max(this.peak * 1.18, 10));
      const maxT = Math.max(this.total, 1);
      const X = (t) => pad.l + pw * clamp(t / maxT, 0, 1);
      const Y = (v) => pad.t + ph * (1 - clamp(v / yMax, 0, 1));
      const baseY = pad.t + ph;

      const light = document.documentElement.getAttribute('data-theme') === 'light';
      const gridStrong = light ? 'rgba(15, 23, 42, 0.2)' : 'rgba(148, 163, 184, 0.22)';
      const gridSoft = light ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.09)';
      const axisColor = light ? '#475569' : '#5f7190';
      const placeholderColor = light ? '#64748b' : '#647696';

      if (this.phaseEnds.download > 0) {
        ctx.fillStyle = light ? 'rgba(8, 145, 178, 0.07)' : 'rgba(34, 211, 238, 0.045)';
        ctx.fillRect(pad.l, pad.t, pw * clamp(this.phaseEnds.download / maxT, 0, 1), ph);
      }
      if (this.phaseEnds.upload > 0) {
        const x0 = X(this.phaseEnds.download || 0);
        ctx.fillStyle = light ? 'rgba(124, 58, 237, 0.06)' : 'rgba(167, 139, 250, 0.05)';
        ctx.fillRect(x0, pad.t, Math.max(0, X(this.phaseEnds.upload) - x0), ph);
      }

      ctx.font = '10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 4; i += 1) {
        const value = (yMax * i) / 4;
        const y = pad.t + ph * (1 - i / 4);
        ctx.strokeStyle = i === 0 ? gridStrong : gridSoft;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.l, y + 0.5);
        ctx.lineTo(w - pad.r, y + 0.5);
        ctx.stroke();
        ctx.fillStyle = axisColor;
        ctx.fillText(this.axisLabel(value, yMax / 4), pad.l - 6, y);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = axisColor;
      ctx.fillText('0s', pad.l, h - 8);
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(maxT)}s`, w - pad.r, h - 8);

      if (!this.series.download.length && !this.series.upload.length) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = placeholderColor;
        ctx.font = '11.5px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(this.placeholder || 'No data yet', pad.l + pw / 2, pad.t + ph / 2);
        return;
      }

      this.drawSeries('download', '#22d3ee', 'rgba(34, 211, 238, 0.26)', X, Y, pad, baseY);
      this.drawSeries('upload', '#a78bfa', 'rgba(167, 139, 250, 0.24)', X, Y, pad, baseY);
    }

    drawSeries(key, color, fill, X, Y, pad, baseY) {
      const pts = this.series[key];
      if (!pts.length) return;
      const { ctx } = this;

      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(X(p.t), Y(p.v)) : ctx.moveTo(X(p.t), Y(p.v))));
      ctx.lineTo(X(pts[pts.length - 1].t), baseY);
      ctx.lineTo(X(pts[0].t), baseY);
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, pad.t, 0, baseY);
      grad.addColorStop(0, fill);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(X(p.t), Y(p.v)) : ctx.moveTo(X(p.t), Y(p.v))));
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      ctx.stroke();
      ctx.shadowBlur = 0;

      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(X(last.t), Y(last.v), 3, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  /* ------------------------------------------------------------------- ui */

  function setGauge(mbps, phaseText, scaleValue) {
    const value = Number.isFinite(mbps) ? Math.max(0, mbps) : 0;
    const target = Math.max(10, Number.isFinite(scaleValue) ? scaleValue : value);
    state.gaugeMax = pickScale(target);
    const fraction = Math.min(1, value / state.gaugeMax);
    els.gaugeArc.style.strokeDashoffset = String(RING_C * (1 - fraction));
    els.gaugeValue.textContent = formatGauge(value);
    if (phaseText !== undefined) els.gaugePhase.textContent = phaseText;
    els.gaugeScale.textContent = `Scale 0 – ${state.gaugeMax.toLocaleString('en-US')} Mbps`;
  }

  function setProgress(pct) {
    els.progressBar.style.width = `${clamp(pct, 0, 100)}%`;
  }

  function setPhase(name) {
    $$('.phase').forEach((el) => {
      el.classList.toggle('is-active', el.dataset.phase === name);
    });
  }

  function completePhase(name, text) {
    const el = $(`.phase[data-phase="${name}"]`);
    if (!el) return;
    el.classList.remove('is-active');
    el.classList.add('is-done');
    const value = el.querySelector('.phase__val');
    if (value) value.textContent = text;
  }

  function resetPhases() {
    $$('.phase').forEach((el) => {
      el.classList.remove('is-active', 'is-done');
      const value = el.querySelector('.phase__val');
      if (value) value.textContent = '—';
    });
  }

  function setMetric(name, value) {
    const target = {
      download: els.mDownload,
      upload: els.mUpload,
      ping: els.mPing,
      jitter: els.mJitter,
    }[name];
    if (!target) return;
    if (value === null || value === undefined || !Number.isFinite(value)) {
      target.textContent = '—';
    } else if (name === 'ping' || name === 'jitter') {
      target.textContent = formatPing(value);
    } else {
      target.textContent = formatSpeed(value);
    }
  }

  function clearMetrics() {
    ['download', 'upload', 'ping', 'jitter'].forEach((name) => setMetric(name, null));
    [els.deltaDownload, els.deltaUpload, els.deltaPing, els.deltaJitter].forEach((el) => { el.hidden = true; });
  }

  function showDelta(el, metric, value, previous) {
    if (!el) return;
    if (!previous || !Number.isFinite(previous[metric]) || !Number.isFinite(value)) {
      el.hidden = true;
      return;
    }
    const base = previous[metric];
    if (!base) { el.hidden = true; return; }
    const diff = value - base;
    const pct = Math.abs((diff / base) * 100);
    el.hidden = false;
    if (pct < 1) {
      el.className = 'delta is-flat';
      el.textContent = '±0%';
      return;
    }
    const up = diff > 0;
    const good = metric === 'ping' || metric === 'jitter' ? !up : up;
    el.className = `delta ${good ? 'is-good' : 'is-bad'}`;
    el.textContent = `${up ? '↑' : '↓'} ${pct >= 100 ? Math.round(pct) : pct.toFixed(0)}%`;
  }

  function verdict(result) {
    if (result.download >= 300) return 'Blazing fast connection';
    if (result.download >= 100) return 'Excellent connection';
    if (result.download >= 50) return 'Very good connection';
    if (result.download >= 25) return 'Good connection';
    if (result.download >= 10) return 'Fair connection';
    return 'Basic connection';
  }

  function renderUseCases(result) {
    els.useCases.innerHTML = USE_CASES.map((uc) => {
      const value = result ? Number(result[uc.metric]) : null;
      const ratio = result && Number.isFinite(value) ? value / uc.needVal : 0;
      const pct = result ? clamp(ratio * 100, 0, 100) : 0;
      let status = '—';
      let cls = '';
      let barCls = '';

      if (result) {
        const speedOk = ratio >= 1;
        const pingOk = !uc.maxPing || result.ping <= uc.maxPing;
        if (speedOk && pingOk) { status = 'Ready'; cls = 'is-ready'; }
        else if (speedOk && !pingOk) { status = 'High ping'; cls = 'is-limited'; }
        else if (ratio >= 0.5) { status = 'Limited'; cls = 'is-limited'; }
        else { status = 'Not ready'; cls = 'is-slow'; }
        if (ratio < 0.5) barCls = 'is-slow';
      }

      return `<div class="use__row">
        <span class="use__icon" aria-hidden="true">${uc.icon}</span>
        <div class="use__label">
          <div class="use__name">${escapeHtml(uc.name)}</div>
          <div class="use__need">Needs ${escapeHtml(uc.need)}</div>
        </div>
        <div class="use__bar"><span class="${barCls}" style="width:${pct.toFixed(1)}%"></span></div>
        <span class="use__status ${cls}">${status}</span>
      </div>`;
    }).join('');
  }

  /* -------------------------------------------------------------- insights */

  function computeScore(result) {
    if (!result) return null;
    const dl = Math.max(0, Number(result.download) || 0);
    const ul = Math.max(0, Number(result.upload) || 0);
    const ping = Number.isFinite(Number(result.ping)) && Number(result.ping) > 0 ? Number(result.ping) : 0;
    const jitter = Number.isFinite(Number(result.jitter)) ? Math.max(0, Number(result.jitter)) : 0;

    const dlPts = clamp(Math.log10(dl + 1) / Math.log10(501), 0, 1) * 45;
    const ulPts = clamp(Math.log10(ul + 1) / Math.log10(101), 0, 1) * 15;
    const latPts = ping > 0 ? clamp((150 - ping) / 140, 0, 1) * 20 : 0;
    const jitPts = clamp((25 - jitter) / 25, 0, 1) * 10;
    const bloatMap = { A: 10, B: 7.5, C: 5, D: 2.5, F: 0 };
    const bloatGrade = String(result.bloatGrade || '').toUpperCase();
    const bloatKnown = Object.prototype.hasOwnProperty.call(bloatMap, bloatGrade);
    const bloatPts = bloatKnown ? bloatMap[bloatGrade] : 0;

    let rawTotal = dlPts + ulPts + latPts + jitPts + bloatPts;
    if (!bloatKnown) rawTotal = rawTotal / 0.9;
    const total = clamp(Math.round(rawTotal), 0, 100);
    let label = 'Slow';
    let grade = 'f';
    if (total >= 85) { label = 'Elite'; grade = 'a'; }
    else if (total >= 70) { label = 'Great'; grade = 'b'; }
    else if (total >= 55) { label = 'Good'; grade = 'c'; }
    else if (total >= 40) { label = 'Fair'; grade = 'd'; }

    return {
      total,
      label,
      grade,
      groups: [
        { key: 'speed', pts: dlPts + ulPts, max: 60 },
        { key: 'latency', pts: latPts, max: 20 },
        { key: 'jitter', pts: jitPts, max: 10 },
        { key: 'bloat', pts: bloatPts, max: 10, unknown: !bloatKnown },
      ],
    };
  }

  function renderScore(result) {
    if (!els.scoreArc) return;
    const score = computeScore(result);
    if (!score) {
      els.scoreArc.style.strokeDashoffset = String(SCORE_RING_C);
      els.scoreNum.textContent = '—';
      els.scoreLabel.textContent = '—';
      els.scoreLabel.className = 'pill pill--grade';
      els.scoreRing.setAttribute('aria-label', 'Connection score not measured yet');
      els.scoreRows.forEach((row) => {
        const bar = row.querySelector('.score__bar span');
        const val = row.querySelector('.score__row-val');
        if (bar) bar.style.width = '0%';
        if (val) val.textContent = '—';
      });
      return;
    }

    els.scoreArc.style.strokeDashoffset = String(SCORE_RING_C * (1 - score.total / 100));
    els.scoreNum.textContent = String(score.total);
    els.scoreLabel.textContent = score.label;
    els.scoreLabel.className = `pill pill--grade grade-${score.grade}`;
    els.scoreRing.setAttribute('aria-label', `Connection score ${score.total} out of 100 — ${score.label}`);
    els.scoreRows.forEach((row) => {
      const group = score.groups.find((g) => g.key === row.dataset.score);
      if (!group) return;
      const bar = row.querySelector('.score__bar span');
      const val = row.querySelector('.score__row-val');
      if (bar) bar.style.width = group.unknown ? '0%' : `${clamp((group.pts / group.max) * 100, 0, 100).toFixed(1)}%`;
      if (val) val.textContent = group.unknown ? '—' : `${Math.round(group.pts)}/${group.max}`;
    });
  }

  function formatDuration(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) return '—';
    if (seconds < 1) return '< 1 sec';
    if (seconds < 60) return `${Math.round(seconds)} sec`;
    if (seconds < 3600) {
      const m = Math.floor(seconds / 60);
      const s = Math.round(seconds - m * 60);
      if (s >= 60) return `${m + 1} min`;
      return s ? `${m} min ${s} sec` : `${m} min`;
    }
    if (seconds < 86400) {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor((seconds - h * 3600) / 60);
      return m ? `${h} h ${m} min` : `${h} h`;
    }
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds - d * 86400) / 3600);
    return h ? `${d} d ${h} h` : `${d} d`;
  }

  function renderCalculator(result) {
    if (!els.calcTime) return;
    const size = FILE_SIZES.find((s) => s.gb === state.selectedSize) || FILE_SIZES[0];
    els.calcChips.forEach((chip) => {
      const active = Number(chip.dataset.size) === size.gb;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    });
    const speed = result && Number(result.download) > 0 ? Number(result.download) : 0;
    if (!speed) {
      els.calcSpeed.textContent = '—';
      els.calcTime.textContent = '—';
      els.calcDesc.textContent = 'Run a speed test to estimate download times.';
      return;
    }
    const seconds = (size.gb * 8000) / speed;
    els.calcSpeed.textContent = `${formatSpeed(speed)} Mbps`;
    els.calcTime.textContent = `≈ ${formatDuration(seconds)}`;
    els.calcDesc.textContent = `${size.label} — ${size.desc} at ${formatSpeed(speed)} Mbps`;
  }

  function updateBestInline(result, isNew) {
    if (!els.pbInline) return;
    const best = state.history.reduce((max, row) => Math.max(max, Number(row.download) || 0), 0);
    els.pbInline.classList.remove('is-pb');
    if (!result || !best || !state.history.length) {
      els.pbInline.textContent = '';
      return;
    }
    if (isNew) {
      els.pbInline.textContent = ' · ★ New personal best!';
      els.pbInline.classList.add('is-pb');
    } else if (Number(result.download) >= best) {
      els.pbInline.textContent = ` · ★ Personal best · ${formatSpeed(best)} Mbps`;
      els.pbInline.classList.add('is-pb');
    } else {
      els.pbInline.textContent = ` · ★ Best ${formatSpeed(best)} Mbps`;
    }
  }

  function celebrate() {
    if (!els.confetti) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    clearTimeout(confettiTimer);
    const colors = ['#22d3ee', '#60a5fa', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#f472b6'];
    const host = els.confetti;
    host.innerHTML = '';
    const total = 110;
    const reach = Math.max(180, Math.min(window.innerWidth, window.innerHeight) * 0.46);
    for (let i = 0; i < total; i += 1) {
      const piece = document.createElement('span');
      const angle = Math.random() * Math.PI * 2;
      const dist = reach * (0.35 + Math.random() * 0.85);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist + 140 + Math.random() * 160;
      const w = 5 + Math.random() * 6;
      const h = Math.random() < 0.3 ? w : 8 + Math.random() * 9;
      piece.style.setProperty('--dx', `${dx.toFixed(0)}px`);
      piece.style.setProperty('--dy', `${dy.toFixed(0)}px`);
      piece.style.setProperty('--rot', `${((Math.random() * 2 - 1) * 760).toFixed(0)}deg`);
      piece.style.setProperty('--w', `${w.toFixed(1)}px`);
      piece.style.setProperty('--h', `${h.toFixed(1)}px`);
      piece.style.setProperty('--r', h === w ? '50%' : '2px');
      piece.style.setProperty('--c', colors[i % colors.length]);
      piece.style.setProperty('--dur', `${(1100 + Math.random() * 900).toFixed(0)}ms`);
      piece.style.setProperty('--delay', `${(Math.random() * 120).toFixed(0)}ms`);
      host.appendChild(piece);
    }
    confettiTimer = setTimeout(() => { host.innerHTML = ''; }, 2600);
  }

  /* ------------------------------------------------------------- server ui */

  function countryName(code) {
    const iso = cleanText(code, 2).toUpperCase();
    if (!iso) return '';
    try {
      return new Intl.DisplayNames(['en'], { type: 'region' }).of(iso) || iso;
    } catch {
      return iso;
    }
  }

  function parseTrace(text) {
    const map = {};
    for (const line of String(text || '').split('\n')) {
      const i = line.indexOf('=');
      if (i > 0) map[line.slice(0, i)] = line.slice(i + 1);
    }
    return map;
  }

  function parseL4(header) {
    const match = /cfL4;desc="([^"]*)"/.exec(String(header || ''));
    if (!match) return {};
    const out = {};
    for (const part of match[1].replace(/^\?/, '').split('&')) {
      const i = part.indexOf('=');
      if (i > 0) out[part.slice(0, i)] = part.slice(i + 1);
    }
    return out;
  }

  function niceProtocol(value) {
    const raw = String(value || '').toLowerCase();
    if (raw === 'h3' || raw.includes('http/3')) return 'HTTP/3';
    if (raw === 'h2' || raw.includes('http/2')) return 'HTTP/2';
    if (raw.includes('http/1.1')) return 'HTTP/1.1';
    return 'HTTPS';
  }

  async function fetchServerInfo(signal) {
    const info = {
      ip: '',
      colo: '',
      city: '',
      edgeCity: '',
      country: '',
      asn: '',
      org: '',
      protocol: 'HTTPS',
      tls: '',
      tcpRtt: NaN,
      tcpLost: NaN,
      tcpRetrans: NaN,
    };

    try {
      const res = await timedFetch(`https://speed.cloudflare.com/cdn-cgi/trace?r=${Date.now()}`, signal, 6000);
      const trace = parseTrace(await res.text());
      info.ip = info.ip || trace.ip || '';
      info.colo = trace.colo || '';
      info.country = trace.loc || '';
      info.protocol = niceProtocol(trace.http);
      info.tls = cleanText(trace.tls, 12);
    } catch {
      // Trace is the fast path; the response headers below can still supply the IP.
    }

    try {
      const res = await timedFetch(`${CFG.down}0&r=${rand()}`, signal, 6000);
      await res.arrayBuffer();
      const h = res.headers;
      info.ip = info.ip || h.get('cf-meta-ip') || '';
      info.colo = info.colo || h.get('cf-meta-colo') || '';
      info.country = info.country || h.get('cf-meta-country') || '';
      info.asn = h.get('cf-meta-asn') || '';
      const l4 = parseL4(h.get('server-timing'));
      const rtt = Number(l4.rtt);
      if (Number.isFinite(rtt) && rtt > 0) info.tcpRtt = rtt / 1000;
      if (l4.lost !== undefined) info.tcpLost = Number(l4.lost);
      if (l4.retrans !== undefined) info.tcpRetrans = Number(l4.retrans);
      if (l4.proto) info.tcpProto = cleanText(l4.proto, 8).toUpperCase();
    } catch {
      // Headers are optional once trace has answered.
    }

    info.asn = cleanText(info.asn, 12);
    info.ip = cleanText(info.ip, 45);
    info.colo = cleanText(info.colo, 8).toUpperCase();
    info.country = cleanText(info.country, 4).toUpperCase();
    info.edgeCity = cleanText(EDGE_CITIES[info.colo] || '', 60);
    info.city = info.city || info.edgeCity;
    info.protocol = niceProtocol(info.protocol);
    info.tls = cleanText(info.tls, 12);
    return info;
  }

  function renderServer() {
    const s = state.server || {};
    const hidden = !!state.settings.privacy;
    const edgeCity = s.edgeCity || EDGE_CITIES[s.colo] || '';
    const where = countryName(s.country);

    els.chipEdge.textContent = s.colo ? `Edge ${s.colo}` : 'Cloudflare edge';
    els.chipIp.textContent = hidden ? 'Hidden' : s.ip || '—';
    els.chipAsn.textContent = s.asn ? `AS${s.asn}` : '—';

    const edge = [s.colo, edgeCity].filter(Boolean).join(' · ');
    els.connEdge.textContent = edge || 'Cloudflare edge';

    els.connIp.textContent = hidden ? 'Hidden' : s.ip || '—';
    els.connAsn.textContent = hidden
      ? 'Hidden'
      : s.asn
        ? `AS${s.asn}${s.org ? ` · ${s.org}` : ''}`
        : 'Not exposed';
    els.connAsn.title = hidden ? '' : (s.org || 'The edge network did not expose ASN details for this connection.');

    els.connLocation.textContent = hidden ? 'Hidden' : ([edgeCity, where].filter(Boolean).join(', ') || s.country || '—');
    els.connProtocol.textContent = [s.protocol, s.tls].filter(Boolean).join(' · ');
    els.connTcp.textContent = Number.isFinite(s.tcpRtt)
      ? [
        `${Math.round(s.tcpRtt)} ms`,
        Number.isFinite(s.tcpLost) ? `${s.tcpLost} lost` : '',
        Number.isFinite(s.tcpRetrans) ? `${s.tcpRetrans} retrans` : '',
      ].filter(Boolean).join(' · ')
      : '—';
    els.connTcp.title = 'TCP round-trip, packet loss and retransmits reported by the edge node for the probe request.';
  }

  function updateTransport() {
    const https = location.protocol === 'https:';
    const local = ['localhost', '127.0.0.1', '::1'].includes(location.hostname);
    let label = 'Encrypted · HTTPS';
    let warn = false;
    if (!https) {
      if (local) label = 'Local · HTTP';
      else {
        label = 'Not encrypted · HTTP';
        warn = true;
      }
    }
    els.connTransport.textContent = label;
    els.connTransport.classList.toggle('is-warn', warn);
  }

  function applyPrivacy() {
    const on = !!state.settings.privacy;
    els.privacyBtn.setAttribute('aria-pressed', String(on));
    els.privacyBtn.classList.toggle('is-on', on);
    els.privacyLabel.textContent = on ? 'Private' : 'Privacy';
    els.privacyBtn.title = on
      ? 'Showing private view — IP address and ISP details are hidden'
      : 'Hide your IP address and ISP details on screen';
    renderServer();
  }

  function applyBloatUI(grade, increase) {
    if (!grade) {
      els.diagBadge.textContent = '—';
      els.diagBadge.className = 'pill pill--grade';
      els.diagBloat.textContent = '—';
      els.diagBloat.className = 'diag__grade';
      els.diagBloatLabel.textContent = 'not measured';
      return;
    }
    const key = grade.grade.toLowerCase();
    els.diagBadge.textContent = `${grade.grade} · ${grade.label}`;
    els.diagBadge.className = `pill pill--grade grade-${key}`;
    els.diagBloat.textContent = grade.grade;
    els.diagBloat.className = `diag__grade is-${key}`;
    els.diagBloatLabel.textContent = grade.label +
      (Number.isFinite(increase) && increase > 0 ? ` · +${Math.round(increase)} ms` : '');
  }

  function renderDiagnostics(result) {
    const has = !!result && Number.isFinite(result.ping);
    els.diagIdle.textContent = has ? formatPing(result.ping) : '—';
    els.diagIdleRange.textContent = has
      ? (Number.isFinite(result.minPing) && Number.isFinite(result.maxPing)
        ? `${formatPing(result.minPing)} – ${formatPing(result.maxPing)} ms`
        : 'saved result')
      : 'min – max';
    els.diagLoaded.textContent = has && Number.isFinite(result.loadedPing) ? formatPing(result.loadedPing) : '—';
    els.diagLoadedSub.textContent = has && Number.isFinite(result.bloatIncrease)
      ? (result.bloatIncrease > 0 ? `+${Math.round(result.bloatIncrease)} ms under load` : 'no added latency')
      : 'during download';
    els.diagLoss.textContent = has && Number.isFinite(result.loss)
      ? `${result.loss < 10 ? result.loss.toFixed(1) : Math.round(result.loss)}`
      : '—';
    els.diagLossSub.textContent = has && Number.isFinite(result.attempts) && result.attempts > 0
      ? `${result.failures || 0} of ${result.attempts} probes`
      : 'estimated';
    els.diagStability.textContent = has && Number.isFinite(result.stability) ? String(Math.round(result.stability)) : '—';
    if (has && Number.isFinite(result.bloatIncrease)) applyBloatUI(gradeBloat(result.bloatIncrease), result.bloatIncrease);
    else applyBloatUI(null);
  }

  function updateConnHint() {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!conn) {
      els.connHint.textContent = 'Not exposed by browser';
      return;
    }
    const bits = [];
    if (conn.effectiveType) bits.push(String(conn.effectiveType).toUpperCase());
    if (typeof conn.downlink === 'number') bits.push(`≈${conn.downlink} Mbps`);
    if (typeof conn.rtt === 'number') bits.push(`${conn.rtt} ms RTT`);
    if (conn.saveData) bits.push('Data saver');
    els.connHint.textContent = bits.join(' · ') || 'Unknown';
    els.connHint.title = 'Rough browser estimate — not a measurement';
  }

  async function probeServer() {
    try {
      const info = await fetchServerInfo();
      state.server = { ...state.server, ...info };
      state.serverAt = Date.now();
      renderServer();
    } catch {
      els.chipEdge.textContent = 'Cloudflare edge';
    }
  }

  /* --------------------------------------------------------------- history */

  function loadSettings() {
    const fallback = { duration: 18, streams: 4, privacy: false };
    try {
      const raw = JSON.parse(localStorage.getItem(CFG.settingsKey) || 'null');
      if (!raw) return fallback;
      return {
        duration: [10, 18, 30].includes(Number(raw.duration)) ? Number(raw.duration) : 18,
        streams: [2, 4, 6, 8].includes(Number(raw.streams)) ? Number(raw.streams) : 4,
        privacy: raw.privacy === true,
      };
    } catch {
      return fallback;
    }
  }

  function saveSettings() {
    try { localStorage.setItem(CFG.settingsKey, JSON.stringify(state.settings)); } catch { /* ignore */ }
  }

  function sanitizeResult(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const ts = Number(raw.ts);
    const download = Number(raw.download);
    const upload = Number(raw.upload);
    const ping = Number(raw.ping);
    const jitter = Number(raw.jitter);
    if (![ts, download, upload, ping, jitter].every(Number.isFinite)) return null;
    if (download < 0 || upload < 0 || ping < 0 || jitter < 0) return null;

    const num = (value, max = 100000) => {
      const n = Number(value);
      return Number.isFinite(n) ? round(clamp(n, 0, max), 1) : null;
    };
    const server = raw.server && typeof raw.server === 'object' ? raw.server : {};

    return {
      ts: Math.min(ts, Date.now() + 86400000),
      download: round(clamp(download, 0, 100000), 2),
      upload: round(clamp(upload, 0, 100000), 2),
      ping: round(clamp(ping, 0, 60000), 1),
      jitter: round(clamp(jitter, 0, 60000), 1),
      server: {
        colo: cleanText(server.colo, 8),
        city: cleanText(server.city, 60),
        country: cleanText(server.country, 4),
        asn: cleanText(server.asn, 12),
      },
      bytes: clamp(Number(raw.bytes) || 0, 0, 1e12),
      duration: clamp(Number(raw.duration) || 0, 0, 3600),
      streams: clamp(Number(raw.streams) || 0, 0, 32),
      loadedPing: num(raw.loadedPing),
      bloatGrade: cleanText(raw.bloatGrade, 2),
      bloatLabel: cleanText(raw.bloatLabel, 24),
      bloatIncrease: num(raw.bloatIncrease),
      loss: num(raw.loss, 100),
      stability: num(raw.stability, 100),
      minPing: num(raw.minPing),
      maxPing: num(raw.maxPing),
      attempts: num(raw.attempts, 1000),
      failures: num(raw.failures, 1000),
    };
  }

  function loadHistory() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG.historyKey) || '[]');
      if (!Array.isArray(raw)) return [];
      return raw.map(sanitizeResult).filter(Boolean).slice(0, CFG.maxHistory);
    } catch {
      return [];
    }
  }

  function saveHistory() {
    try { localStorage.setItem(CFG.historyKey, JSON.stringify(state.history)); } catch { /* ignore */ }
  }

  function stamp(ts) {
    const date = new Date(ts);
    if (Number.isNaN(date.getTime())) return '—';
    const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (date.toDateString() === new Date().toDateString()) return `Today · ${time}`;
    return `${date.toLocaleDateString([], { day: 'numeric', month: 'short' })} · ${time}`;
  }

  function renderHistory() {
    els.exportBtn.disabled = state.history.length === 0;
    if (!state.history.length) {
      els.historyList.innerHTML = '<div class="empty">No tests yet.<br>Run your first speed test to start tracking results.</div>';
      return;
    }
    const max = Math.max(...state.history.map((r) => Number(r.download) || 0), 1);
    els.historyList.innerHTML = state.history.map((r) => {
      const width = clamp(((Number(r.download) || 0) / max) * 100, 4, 100);
      const server = r.server || {};
      const detail = [
        server.colo,
        server.asn ? `AS${server.asn}` : '',
        `${formatPing(r.jitter)} ms jitter`,
        r.bloatGrade ? `Bufferbloat ${r.bloatGrade}` : '',
        Number.isFinite(r.stability) ? `${Math.round(r.stability)}% stable` : '',
      ]
        .filter(Boolean)
        .join(' · ');
      return `<div class="history__row" title="${escapeHtml(detail)}">
        <div class="history__head">
          <span class="history__time">${escapeHtml(stamp(r.ts))}</span>
          <span class="history__stats">
            <span class="dl">↓ ${escapeHtml(formatSpeed(r.download))}</span>
            <span class="ul">↑ ${escapeHtml(formatSpeed(r.upload))}</span>
            <span class="ping">${escapeHtml(formatPing(r.ping))} ms</span>
          </span>
        </div>
        <div class="history__track"><span style="width:${width.toFixed(1)}%"></span></div>
      </div>`;
    }).join('');
  }

  function exportCsv() {
    if (!state.history.length) return;
    const csvCell = (value) => {
      let text = String(value ?? '');
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const header = [
      'timestamp', 'download_mbps', 'upload_mbps', 'ping_ms', 'jitter_ms',
      'loaded_ping_ms', 'bufferbloat_grade', 'bufferbloat_increase_ms',
      'packet_loss_pct', 'stability_pct', 'edge', 'asn', 'country',
    ];
    const rows = state.history.map((r) => {
      const s = r.server || {};
      return [
        new Date(r.ts).toISOString(), r.download, r.upload, r.ping, r.jitter,
        r.loadedPing ?? '', r.bloatGrade ?? '', r.bloatIncrease ?? '',
        r.loss ?? '', r.stability ?? '', s.colo || '', s.asn || '', s.country || '',
      ]
        .map(csvCell)
        .join(',');
    });
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pulsespeed-history.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('History exported as CSV', 'success');
  }

  /* ---------------------------------------------------------------- share */

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch { /* fall back below */ }

    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function openCopyModal(text) {
    els.copyTextArea.value = text;
    els.copyModal.hidden = false;
    els.copyTextArea.focus();
    els.copyTextArea.select();
  }

  function closeCopyModal() {
    els.copyModal.hidden = true;
  }

  async function shareResult() {
    const result = state.result;
    if (!result) return;
    const text = [
      `PulseSpeed result — ${new Date(result.ts).toLocaleString()}`,
      `↓ ${formatSpeed(result.download)} Mbps   ↑ ${formatSpeed(result.upload)} Mbps`,
      `Ping ${formatPing(result.ping)} ms · Jitter ${formatPing(result.jitter)} ms`,
      (() => {
        const score = computeScore(result);
        return score ? `Connection score ${score.total}/100 (${score.label})` : '';
      })(),
      [
        result.bloatGrade ? `Bufferbloat ${result.bloatGrade}${result.bloatLabel ? ` (${result.bloatLabel})` : ''}` : '',
        Number.isFinite(result.stability) ? `${Math.round(result.stability)}% stable` : '',
        Number.isFinite(result.loss) ? `${result.loss.toFixed(result.loss < 10 ? 1 : 0)}% loss` : '',
      ].filter(Boolean).join(' · '),
      `Edge ${result.server?.colo || 'Cloudflare'}${result.server?.asn ? ` · AS${result.server.asn}` : ''}`,
      location.href.split('?')[0],
    ].filter(Boolean).join('\n');

    try {
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'PulseSpeed result', text });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }

    if (await copyText(text)) toast('Result copied to clipboard', 'success');
    else openCopyModal(text);
  }

  /* ------------------------------------------------------------ result card */

  function rrPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fileStamp(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function buildResultCard(result) {
    const W = 1200;
    const H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const font = (weight, size) => `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;

    // Background
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#060a13');
    bg.addColorStop(0.55, '#0a1222');
    bg.addColorStop(1, '#101a36');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Glows
    const glow = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    };
    glow(120, 0, 560, 'rgba(34, 211, 238, 0.24)');
    glow(1120, 20, 600, 'rgba(139, 92, 246, 0.24)');
    glow(640, 640, 520, 'rgba(56, 189, 248, 0.10)');

    // Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 54) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 54) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); ctx.stroke();
    }

    // Frame
    rrPath(ctx, 22, 22, W - 44, H - 44, 26);
    ctx.fillStyle = 'rgba(8, 14, 28, 0.42)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Brand mark
    rrPath(ctx, 62, 52, 52, 52, 15);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(103, 232, 249, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.save();
    ctx.translate(74, 64);
    ctx.scale(1.18, 1.18);
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(13, 2); ctx.lineTo(4, 14); ctx.lineTo(10, 14); ctx.lineTo(9, 22); ctx.lineTo(18, 10); ctx.lineTo(12, 10); ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = font(700, 31);
    ctx.fillStyle = '#f1f6ff';
    ctx.fillText('Pulse', 130, 75);
    const pulseW = ctx.measureText('Pulse').width;
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('Speed', 130 + pulseW, 75);

    // Top right
    const when = new Date(result.ts);
    const dateText = when.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    ctx.textAlign = 'right';
    ctx.font = font(700, 14);
    ctx.fillStyle = '#8fa1bf';
    ctx.fillText('FREE INTERNET SPEED TEST', W - 62, 68);
    ctx.font = font(500, 13);
    ctx.fillStyle = '#6f82a2';
    ctx.fillText(dateText, W - 62, 92);

    // Download block
    ctx.textAlign = 'left';
    ctx.font = font(700, 14);
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('DOWNLOAD', 64, 164);
    ctx.font = font(800, 96);
    ctx.fillStyle = '#f2f7ff';
    const dlText = formatSpeed(result.download);
    ctx.fillText(dlText, 62, 240);
    const dlW = ctx.measureText(dlText).width;
    ctx.font = font(600, 24);
    ctx.fillStyle = '#8fa1bf';
    ctx.fillText('Mbps', 62 + dlW + 14, 260);

    // Upload block
    ctx.font = font(700, 14);
    ctx.fillStyle = '#c4b5fd';
    ctx.fillText('UPLOAD', 64, 332);
    ctx.font = font(800, 58);
    ctx.fillStyle = '#dbe6ff';
    const ulText = formatSpeed(result.upload);
    ctx.fillText(ulText, 62, 380);
    const ulW = ctx.measureText(ulText).width;
    ctx.font = font(600, 18);
    ctx.fillStyle = '#8fa1bf';
    ctx.fillText('Mbps', 62 + ulW + 12, 392);

    // Score ring
    const score = computeScore(result) || { total: 0, label: '—', grade: 'f' };
    const cx = 974;
    const cy = 244;
    const radius = 92;
    const ringStart = -Math.PI / 2;
    const ringEnd = ringStart + Math.PI * 2 * (score.total / 100);

    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (score.total > 0) {
      const sg = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
      sg.addColorStop(0, '#22d3ee');
      sg.addColorStop(0.55, '#60a5fa');
      sg.addColorStop(1, '#a78bfa');
      ctx.strokeStyle = sg;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, ringStart, ringEnd);
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(800, 64);
    ctx.fillStyle = '#f2f7ff';
    ctx.fillText(String(score.total), cx, cy - 8);
    ctx.font = font(600, 13);
    ctx.fillStyle = '#8fa1bf';
    ctx.fillText('CONNECTION SCORE', cx, cy + 40);
    const scoreLabels = { a: '#6ee7b7', b: '#67e8f9', c: '#fcd34d', d: '#fdba74', f: '#fda4af' };
    ctx.font = font(700, 19);
    ctx.fillStyle = scoreLabels[score.grade] || '#f2f7ff';
    ctx.fillText(`${score.label} connection`, cx, cy + radius + 36);

    // Divider
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(62, 462);
    ctx.lineTo(W - 62, 462);
    ctx.stroke();

    // Stats row
    const stats = [
      { label: 'PING', value: formatPing(result.ping), unit: 'ms' },
      { label: 'JITTER', value: formatPing(result.jitter), unit: 'ms' },
      {
        label: 'BUFFERBLOAT',
        value: result.bloatGrade ? result.bloatGrade : '—',
        unit: result.bloatLabel ? result.bloatLabel : '',
      },
      {
        label: 'STABILITY',
        value: Number.isFinite(result.stability) ? String(Math.round(result.stability)) : '—',
        unit: Number.isFinite(result.stability) ? '%' : '',
      },
    ];
    const colX = [64, 330, 604, 876];
    stats.forEach((stat, i) => {
      const x = colX[i];
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = font(700, 12);
      ctx.fillStyle = '#8fa1bf';
      ctx.fillText(stat.label, x, 492);
      ctx.font = font(700, 30);
      ctx.fillStyle = '#eef5ff';
      ctx.fillText(stat.value, x, 528);
      const vw = ctx.measureText(stat.value).width;
      if (stat.unit) {
        ctx.font = font(600, 15);
        ctx.fillStyle = '#8fa1bf';
        ctx.fillText(stat.unit, x + vw + 8, 534);
      }
    });

    // Footer
    const s = result.server || {};
    const hidden = !!state.settings.privacy;
    const edgeBits = hidden ? ['Cloudflare edge'] : [s.colo, EDGE_CITIES[s.colo] || s.city].filter(Boolean);
    const edgeLine = `Edge ${edgeBits.join(' · ') || 'Cloudflare'}`;
    ctx.textAlign = 'left';
    ctx.font = font(500, 14);
    ctx.fillStyle = '#7d90ae';
    ctx.fillText(edgeLine, 64, 586);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#67e8f9';
    ctx.fillText('asamullahesafzai.github.io/pulsespeed', W - 64, 586);

    return canvas;
  }

  async function saveResultCard() {
    const result = state.result;
    if (!result) return;
    try {
      const canvas = buildResultCard(result);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Canvas export failed');
      const filename = `pulsespeed-result-${fileStamp(result.ts)}.png`;
      if (typeof File === 'function' && navigator.canShare && window.matchMedia('(pointer: coarse)').matches) {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: 'PulseSpeed result',
              text: `Download ${formatSpeed(result.download)} Mbps · Upload ${formatSpeed(result.upload)} Mbps · Ping ${formatPing(result.ping)} ms`,
            });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast('Result card saved as PNG', 'success');
    } catch (err) {
      console.error('Could not create result card', err);
      toast('Could not create result card', 'error');
    }
  }

  /* ----------------------------------------------------------------- test */

  function tickProgress() {
    if (!state.running || !state.plan || !state.startedAt) return;
    const elapsed = (performance.now() - state.startedAt) / 1000;
    setProgress(Math.min(99, (elapsed / state.plan.totalSec) * 100));
  }

  function handlePhaseSample(phase, mbps) {
    state.ema = state.ema ? state.ema * 0.6 + mbps * 0.4 : mbps;
    const shown = clamp(state.ema, 0, 100000);
    if (shown > state.peak) state.peak = shown;
    setGauge(shown, phase === 'download' ? 'Downloading…' : 'Uploading…', Math.max(state.peak, 10));
    setMetric(phase, shown);
    const elapsed = (performance.now() - state.startedAt) / 1000;
    state.chart.add(phase, elapsed, shown);
    els.chartPeak.textContent = `${formatSpeed(state.peak)} Mbps`;
  }

  function setRunningUI(running) {
    els.startBtn.classList.toggle('is-running', running);
    els.startLabel.textContent = running ? 'Stop test' : 'Start speed test';
    els.startIcon.innerHTML = running ? STOP_ICON : PLAY_ICON;
    els.startBtn.setAttribute('aria-busy', running ? 'true' : 'false');
    els.liveFlag.hidden = !running;
    els.durationSelect.disabled = running;
    els.streamSelect.disabled = running;
    if (!running) els.startBtn.disabled = !navigator.onLine;
  }

  async function startTest() {
    if (state.running) return;
    if (!navigator.onLine) {
      toast('You appear to be offline', 'error');
      return;
    }

    const controller = new AbortController();
    state.abort = controller;
    state.running = true;
    state.result = null;
    state.ema = 0;
    state.peak = 0;
    state.bytes = 0;
    state.gaugeMax = 100;
    state.startedAt = 0;

    const seconds = state.settings.duration;
    const plan = {
      pingMs: 1500,
      downMs: Math.round(seconds * 550),
      upMs: Math.round(seconds * 380),
    };
    plan.totalSec = (plan.pingMs + plan.downMs + plan.upMs) / 1000;
    state.plan = plan;

    resetPhases();
    setProgress(0);
    clearMetrics();
    renderDiagnostics(null);
    renderScore(null);
    renderCalculator(null);
    updateBestInline(null);
    setPhase('ping');
    setGauge(0, 'Connecting to edge…', 10);
    state.chart.reset(plan.totalSec, 'Connecting to edge…');
    els.chartPeak.textContent = '—';
    els.connData.textContent = '—';
    els.cardBtn.disabled = true;
    els.shareBtn.disabled = true;
    els.testHint.classList.remove('is-error');
    els.testHint.textContent = 'Running… keep other tabs and downloads idle for accuracy.';
    setRunningUI(true);

    try {
      if (!state.server.ip || Date.now() - (state.serverAt || 0) > 300000) {
        const info = await fetchServerInfo(controller.signal);
        state.server = { ...state.server, ...info };
        state.serverAt = Date.now();
        renderServer();
      }

      state.startedAt = performance.now();
      state.progressTimer = setInterval(tickProgress, 120);

      setGauge(0, 'Measuring latency…');
      state.chart.setPlaceholder('Measuring latency…');

      const ping = await runPing({
        signal: controller.signal,
        budgetMs: plan.pingMs,
        onSample(samples, meta) {
          const summary = summarizePing(samples);
          setMetric('ping', summary.avg);
          setMetric('jitter', summary.jitter);
          els.diagIdle.textContent = formatPing(summary.avg);
          els.diagIdleRange.textContent = `${formatPing(summary.min)} – ${formatPing(summary.max)} ms`;
          els.diagLoss.textContent = meta.attempts ? ((meta.failures / meta.attempts) * 100).toFixed(1) : '—';
          els.diagLossSub.textContent = `${meta.failures} of ${meta.attempts} probes`;
        },
      });
      setMetric('ping', ping.avg);
      setMetric('jitter', ping.jitter);
      completePhase('ping', `${formatPing(ping.avg)} ms`);

      state.ema = 0;
      setPhase('download');
      setGauge(0, 'Downloading…', 10);
      const downloadMeter = new Meter();
      const loadedSamples = [];
      const loadedCtrl = new AbortController();
      const loadedMonitor = monitorLoadedLatency(loadedCtrl.signal, loadedSamples, (samples) => {
        const loaded = median(samples);
        const added = Math.max(0, loaded - ping.avg);
        els.diagLoaded.textContent = formatPing(loaded);
        els.diagLoadedSub.textContent = added > 0 ? `+${Math.round(added)} ms under load` : 'no added latency';
        applyBloatUI(gradeBloat(added), added);
      });

      let download;
      try {
        download = await runDownload({
          planMs: plan.downMs,
          streams: state.settings.streams,
          signal: controller.signal,
          meter: downloadMeter,
          onSample: (value) => handlePhaseSample('download', value),
        });
      } finally {
        loadedCtrl.abort();
        await loadedMonitor.catch(() => {});
      }

      const loadedPing = loadedSamples.length ? round(median(loadedSamples), 1) : null;
      const bloat = Number.isFinite(loadedPing) ? gradeBloat(Math.max(0, loadedPing - ping.avg)) : null;
      state.bytes += download.bytes;
      setMetric('download', download.mbps);
      completePhase('download', `${formatSpeed(download.mbps)} Mbps`);
      state.chart.markEnd('download', (performance.now() - state.startedAt) / 1000);

      state.ema = 0;
      setPhase('upload');
      setGauge(0, 'Uploading…', 10);
      const uploadMeter = new Meter();
      const upload = await runUpload({
        planMs: plan.upMs,
        streams: state.settings.streams,
        signal: controller.signal,
        meter: uploadMeter,
        onSample: (value) => handlePhaseSample('upload', value),
      });
      state.bytes += upload.bytes;
      setMetric('upload', upload.mbps);
      completePhase('upload', `${formatSpeed(upload.mbps)} Mbps`);
      state.chart.markEnd('upload', (performance.now() - state.startedAt) / 1000);

      setProgress(100);
      const stabilityParts = [downloadMeter.stability(), uploadMeter.stability()].filter(Number.isFinite);
      const stability = stabilityParts.length ? round(mean(stabilityParts), 0) : null;
      const previous = state.history[0];
      const result = {
        ts: Date.now(),
        download: round(download.mbps, 2),
        upload: round(upload.mbps, 2),
        ping: round(ping.avg, 1),
        jitter: round(ping.jitter, 1),
        server: {
          colo: state.server.colo || '',
          city: state.server.city || '',
          country: state.server.country || '',
          asn: state.server.asn || '',
        },
        bytes: Math.round(state.bytes),
        duration: seconds,
        streams: state.settings.streams,
        loadedPing,
        bloatGrade: bloat ? bloat.grade : '',
        bloatLabel: bloat ? bloat.label : '',
        bloatIncrease: bloat ? round(bloat.increase, 1) : null,
        loss: round(ping.loss, 1),
        stability,
        minPing: round(ping.min, 1),
        maxPing: round(ping.max, 1),
        attempts: ping.attempts,
        failures: ping.failures,
      };
      const previousBest = state.history.reduce((max, row) => Math.max(max, Number(row.download) || 0), 0);
      const isNewBest = state.history.length > 0 && result.download > previousBest;

      state.result = result;
      state.history.unshift(result);
      state.history = state.history.slice(0, CFG.maxHistory);
      saveHistory();
      renderHistory();
      renderResult(result, previous);
      if (isNewBest) {
        updateBestInline(result, true);
        celebrate();
        toast(`New personal best download: ${formatSpeed(result.download)} Mbps!`, 'success');
      } else {
        toast('Speed test complete — result saved', 'success');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        setProgress(0);
        setGauge(0, 'Test stopped');
        state.chart.setPlaceholder('Test stopped');
        els.testHint.textContent = 'Test stopped. Press start to try again.';
      } else {
        console.error('Speed test failed', err);
        const stalled = /stalled/i.test(String(err && err.message));
        setProgress(0);
        setGauge(0, 'Test failed');
        state.chart.setPlaceholder('Test failed');
        els.testHint.classList.add('is-error');
        els.testHint.textContent = stalled
          ? 'The test could not transfer data — your connection may be unstable or throttled. Try again.'
          : 'Could not reach the test server. Check your connection, VPN or content blocker, then retry.';
        toast(stalled ? 'Test stalled — connection unstable' : 'Speed test failed — network or CORS blocked', 'error');
      }
    } finally {
      clearInterval(state.progressTimer);
      state.progressTimer = null;
      state.running = false;
      state.abort = null;
      setRunningUI(false);
      if (state.result) {
        els.testHint.classList.remove('is-error');
        els.testHint.textContent = 'Result saved. Run it again to compare and spot latency jitter.';
      }
    }
  }

  function renderResult(result, previous) {
    setMetric('download', result.download);
    setMetric('upload', result.upload);
    setMetric('ping', result.ping);
    setMetric('jitter', result.jitter);
    showDelta(els.deltaDownload, 'download', result.download, previous);
    showDelta(els.deltaUpload, 'upload', result.upload, previous);
    showDelta(els.deltaPing, 'ping', result.ping, previous);
    showDelta(els.deltaJitter, 'jitter', result.jitter, previous);
    els.connData.textContent = formatData(result.bytes);
    els.cardBtn.disabled = false;
    els.shareBtn.disabled = false;
    setGauge(result.download, verdict(result), result.download);
    renderUseCases(result);
    renderDiagnostics(result);
    renderScore(result);
    renderCalculator(result);
    updateBestInline(result, false);
  }

  function stopTest() {
    if (!state.running || !state.abort) return;
    state.abort.abort();
    toast('Stopping test…');
  }

  /* ------------------------------------------------------------------ boot */

  function updateNetStatus() {
    const online = navigator.onLine;
    els.netStatus.classList.toggle('is-offline', !online);
    els.netStatusText.textContent = online ? 'Online' : 'Offline';
    if (!state.running) els.startBtn.disabled = !online;
  }

  function bindEvents() {
    els.startBtn.addEventListener('click', () => {
      if (state.running) stopTest();
      else startTest();
    });

    els.durationSelect.addEventListener('change', () => {
      state.settings.duration = Number(els.durationSelect.value) || 18;
      saveSettings();
    });

    els.streamSelect.addEventListener('change', () => {
      state.settings.streams = Number(els.streamSelect.value) || 4;
      saveSettings();
    });

    els.shareBtn.addEventListener('click', shareResult);
    els.cardBtn.addEventListener('click', saveResultCard);
    els.calcChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const gb = Number(chip.dataset.size);
        if (!FILE_SIZES.some((size) => size.gb === gb)) return;
        state.selectedSize = gb;
        renderCalculator(state.result);
      });
    });
    els.exportBtn.addEventListener('click', exportCsv);

    els.privacyBtn.addEventListener('click', () => {
      state.settings.privacy = !state.settings.privacy;
      saveSettings();
      applyPrivacy();
      toast(
        state.settings.privacy ? 'Private view on — IP and ISP details hidden' : 'Private view off — details visible again',
        'success',
      );
    });
    els.clearBtn.addEventListener('click', () => {
      if (!state.history.length) {
        toast('History is already empty');
        return;
      }
      state.history = [];
      saveHistory();
      renderHistory();
      toast('History cleared');
    });

    window.addEventListener('online', () => {
      updateNetStatus();
      toast('Back online', 'success');
    });
    window.addEventListener('offline', () => {
      updateNetStatus();
      toast('You are offline', 'error');
    });
    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!els.copyModal.hidden) {
        closeCopyModal();
        return;
      }
      if (state.running) stopTest();
    });

    $$('[data-close]').forEach((el) => el.addEventListener('click', closeCopyModal));
    els.copyRetry.addEventListener('click', () => {
      els.copyTextArea.focus();
      els.copyTextArea.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { /* ignore */ }
      if (ok) {
        toast('Result copied', 'success');
        closeCopyModal();
      } else {
        toast('Copy is blocked here — select the text and press Ctrl+C', 'error');
      }
    });

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && typeof conn.addEventListener === 'function') {
      conn.addEventListener('change', updateConnHint);
    }
  }

  function init() {
    state.settings = loadSettings();
    state.history = loadHistory();
    els.durationSelect.value = String(state.settings.duration);
    els.streamSelect.value = String(state.settings.streams);

    els.gaugeArc.style.strokeDasharray = String(RING_C);
    els.gaugeArc.style.strokeDashoffset = String(RING_C);
    setGauge(0, 'Ready when you are', 100);

    state.chart = new ThroughputChart(els.chart);
    document.addEventListener('pulsespeed:themechange', () => {
      if (state.chart) state.chart.draw();
    });
    renderUseCases(null);
    renderHistory();
    els.scoreArc.style.strokeDasharray = String(SCORE_RING_C);
    els.scoreArc.style.strokeDashoffset = String(SCORE_RING_C);
    renderScore(null);
    renderCalculator(null);

    const last = state.history[0];
    if (last) {
      state.result = last;
      renderResult(last, state.history[1]);
      els.testHint.textContent = `Showing your last saved result (${stamp(last.ts)}). Start a test to refresh it.`;
    }
    updateNetStatus();
    updateConnHint();
    updateTransport();
    applyPrivacy();
    els.startIcon.innerHTML = PLAY_ICON;
    bindEvents();
    probeServer();
  }

  init();
})();
