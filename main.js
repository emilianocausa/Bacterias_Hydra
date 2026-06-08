/* ============================================================
   Hydra Visual Explorer — Main Application
   ============================================================
   Architecture:
     - HydraEngine:     Manages Hydra Synth initialization,
                        canvas lifecycle, and dynamic code execution.
     - HydraCodeGenerator: Rule-based generator that composes
                        random executable Hydra sketches.
     - HydraVisualExplorer: Glues the engine and generator
                        together, manages UI interactions.
   ============================================================ */

import Hydra from 'hydra-synth';

/* ============================================================
   HydraEngine
   Encapsulates all Hydra Synth lifecycle management.
   ============================================================ */
class HydraEngine {
  /**
   * @param {HTMLCanvasElement} canvasElement - The <canvas> to render into.
   */
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.hydra = null;
    this.initialized = false;
  }

  /**
   * Initialises the Hydra Synth instance.
   * - Creates Hydra with the provided canvas.
   * - Disables audio detection to avoid permission prompts.
   * - Hydra's functions (osc, noise, shape, etc.) are placed on
   *   the global scope, enabling eval() of standard Hydra code.
   */
  init() {
    this.hydra = new Hydra({
      canvas: this.canvas,
      detectAudio: false,
      // makeGlobal: true is the default — all Hydra functions
      // become globally accessible, matching the standard
      // Hydra live-coding environment.
    });
    this.initialized = true;
  }

  /**
   * Evaluates a Hydra code string and renders it.
   * The code must be syntactically valid Hydra, ending with .out().
   * Hydra's global functions are available because the engine
   * initialises with makeGlobal: true (default).
   *
   * @param {string} code - Hydra source code to execute.
   * @returns {boolean} true if execution succeeded, false otherwise.
   */
  execute(code) {
    if (!this.initialized) {
      throw new Error('HydraEngine not initialised. Call init() first.');
    }
    try {
      // Using eval is the standard approach for Hydra's live-coding
      // paradigm — the official Hydra editor uses the same pattern.
      eval(code);
      return true;
    } catch (err) {
      console.error('[HydraEngine] Execution error:', err);
      throw err; // Re-throw so the caller can handle retries.
    }
  }

  /**
   * Pauses Hydra rendering (hush).
   * Safely stops all Hydra output without destroying the instance.
   */
  hush() {
    if (this.hydra && typeof this.hydra.hush === 'function') {
      this.hydra.hush();
    }
  }

  /**
   * Releases the Hydra instance and clears the canvas.
   * Useful for cleanup if re-initialisation is needed.
   */
  dispose() {
    this.hush();
    this.hydra = null;
    this.initialized = false;
  }
}


/* ============================================================
   HydraCodeGenerator
   Rule-based grammar that produces random, executable Hydra code.
   Uses structured definitions of Hydra operators with meaningful
   parameter ranges, rather than hard-coded examples.

   How it works:
     1. Pick a source oscillator/generator (osc, noise, shape, ...).
     2. Optionally chain geometry transforms (kaleid, pixelate, ...).
     3. Optionally chain colour transforms (color, saturate, ...).
     4. Optionally wrap with modulation (modulate, modulateScale, ...)
        using a nested sub-chain as the modulation texture.
     5. Optionally blend with another sub-chain (add, layer, ...).
     6. Terminate the chain with .out().

   The result is always syntactically valid, visually diverse Hydra code.
   ============================================================ */
class HydraCodeGenerator {
  constructor() {
    /* ---- Source generators (these start a chain) ---- */
    this.sources = [
      { name: 'osc',        params: [['freq', 1, 60], ['sync', 0, 1], ['offset', 0, 2]] },
      { name: 'noise',      params: [['scale', 0.1, 20], ['offset', 0, 10]] },
      { name: 'shape',      params: [['sides', 3, 20], ['radius', 0.1, 1], ['smoothing', 0, 0.4]] },
      { name: 'gradient',   params: [['speed', 0, 0.5]] },
      { name: 'voronoi',    params: [['scale', 1, 20], ['speed', 0, 0.4], ['blending', 0, 1]] },
    ];

    /* ---- Geometry / coordinate transforms ---- */
    this.geometryTransforms = [
      { name: 'rotate',    params: [['angle', 0, 6.28], ['speed', 0, 0.15]] },
      { name: 'scale',     params: [['amount', 0.2, 3], ['x', 0, 1], ['y', 0, 1]] },
      { name: 'pixelate',  params: [['x', 2, 150], ['y', 2, 150]] },
      { name: 'repeat',    params: [['x', 0.1, 5], ['y', 0.1, 5], ['nx', 1, 8], ['ny', 1, 8]] },
      { name: 'scrollX',   params: [['speed', 0, 0.4], ['offset', 0, 1]] },
      { name: 'scrollY',   params: [['speed', 0, 0.4], ['offset', 0, 1]] },
      { name: 'kaleid',    params: [['n_sides', 2, 12]] },
    ];

    /* ---- Colour / pixel adjustments ---- */
    this.colorTransforms = [
      { name: 'color',      params: [['r', 0.3, 2], ['g', 0.3, 2], ['b', 0.3, 2], ['a', 0.5, 2]] },
      { name: 'brightness', params: [['amount', 0, 2]] },
      { name: 'contrast',   params: [['amount', 0, 3]] },
      { name: 'saturate',   params: [['amount', 0, 3]] },
      { name: 'posterize',  params: [['bins', 2, 20], ['gamma', 0.5, 2]] },
      { name: 'luma',       params: [['threshold', 0, 1], ['tolerance', 0, 1]] },
      { name: 'thresh',     params: [['threshold', 0, 1], ['tolerance', 0, 0.5]] },
      { name: 'invert',     params: [] },
    ];

    /* ---- Modulation transforms (take a texture as first arg) ---- */
    this.modulationTransforms = [
      { name: 'modulate',           params: [['amount', 0.1, 3]] },
      { name: 'modulateScale',      params: [['multiple', 0.1, 3], ['offset', 0, 1]] },
      { name: 'modulateRotate',     params: [['multiple', 0.1, 3], ['offset', 0, 1]] },
      { name: 'modulatePixelate',   params: [['multiple', 0.1, 3], ['offset', 0, 1]] },
    ];

    /* ---- Blend / layer operations (take a texture as first arg) ---- */
    this.blendOps = [
      { name: 'add',   params: [['amount', 0.1, 2]] },
      { name: 'mult',  params: [['amount', 0.1, 2]] },
      { name: 'diff',  params: [] },
      { name: 'layer', params: [] },
      { name: 'mask',  params: [] },
    ];
  }

  /* ---- Utility helpers ---- */

  /** Random float in [min, max]. */
  rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  /** Random integer in [min, max] inclusive. */
  randInt(min, max) {
    return Math.floor(this.rand(min, max + 1));
  }

  /** Pick a random element from an array. */
  pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /**
   * Generate formatted parameter values for a given param definition.
   * Integers for large ranges, floats rounded to 2 decimal places otherwise.
   */
  formatParams(paramDefs) {
    if (!paramDefs || paramDefs.length === 0) return [];
    return paramDefs.map(([, min, max]) => {
      const raw = this.rand(min, max);
      // Use integers when the range spans more than 50 units
      if (max - min > 50) {
        return String(Math.round(raw));
      }
      return String(parseFloat(raw.toFixed(2)));
    });
  }

  /* ---- Chain builders ---- */

  /**
   * Generates a source chain string (no .out()).
   * A source chain is the core visual generator + optional transforms.
   *
   * Structure:
   *   source(params).geoTransform(params)?.colorTransform(params)?
   *
   * @param {number} depth - Current recursion depth (prevents runaway nesting).
   * @returns {string} A valid Hydra source chain.
   */
  generateSourceChain(depth = 0) {
    // Prevent excessive nesting — at depth > 2, just produce a flat source.
    if (depth > 2) {
      const src = this.pick(this.sources);
      const args = this.formatParams(src.params);
      return `${src.name}(${args.join(', ')})`;
    }

    // 1. Pick a source generator
    const source = this.pick(this.sources);
    let chain = `${source.name}(${this.formatParams(source.params).join(', ')})`;

    // 2. Optionally add 1-3 geometry transforms
    const numGeo = this.randInt(0, 3);
    for (let i = 0; i < numGeo; i++) {
      const t = this.pick(this.geometryTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }

    // 3. Optionally add 0-2 colour transforms
    const numColor = this.randInt(0, 2);
    for (let i = 0; i < numColor; i++) {
      const t = this.pick(this.colorTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }

    return chain;
  }

  /**
   * Generates a complete, self-contained Hydra code string.
   *
   * The generation algorithm branches into one of several strategies
   * to ensure visual diversity:
   *
   * A) Modulated chain:   source.modulate(otherSource, ...).out()
   * B) Blended chain:     source.add(otherSource, ...).out()
   * C) Layered chain:     source.layer(otherSource).out()
   * D) Plain chain:       source.transform(...).out()
   *
   * Each strategy may include additional transforms and colour ops.
   *
   * @returns {string} Executable Hydra code.
   */
  generate() {
    const strategy = this.rand(0, 1);

    // Strategy 1 (≈50%): — Modulation-based compositions
    if (strategy < 0.5) {
      return this._generateModulated();
    }

    // Strategy 2 (≈30%): — Blend/layer compositions
    if (strategy < 0.8) {
      return this._generateBlended();
    }

    // Strategy 3 (≈20%): — Complex chain with feedback-like effects
    return this._generateComplex();
  }

  /** Modulation strategy: source → modulate(otherSource) → geo → colour */
  _generateModulated() {
    // The primary source chain
    const primary = this.generateSourceChain(0);

    // Pick a modulation operator
    const modOp = this.pick(this.modulationTransforms);
    const modArgs = this.formatParams(modOp.params);

    // Generate the modulator texture (a sub-chain)
    const modulator = this.generateSourceChain(1);

    // Build: primary.modulate(modulator, amount, ...).geo().color().out()
    let chain = `${primary}.${modOp.name}(${modulator}${modArgs.length > 0 ? ', ' + modArgs.join(', ') : ''})`;

    // Optionally add post-modulation geometry transforms
    const numPostGeo = this.randInt(0, 2);
    for (let i = 0; i < numPostGeo; i++) {
      const t = this.pick(this.geometryTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }

    // Optionally add post-modulation colour transforms
    const numPostColor = this.randInt(0, 2);
    for (let i = 0; i < numPostColor; i++) {
      const t = this.pick(this.colorTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }

    return chain + '.out()';
  }

  /** Blend strategy: source → blend(otherSource) → geo → colour */
  _generateBlended() {
    const primary = this.generateSourceChain(0);
    const blendOp = this.pick(this.blendOps);
    const blendArgs = this.formatParams(blendOp.params);
    const secondary = this.generateSourceChain(1);

    // Wrap primary in parens for clarity, then blend
    let chain = `(${primary}).${blendOp.name}(${secondary}${blendArgs.length > 0 ? ', ' + blendArgs.join(', ') : ''})`;

    // Post-blend transforms
    const numPost = this.randInt(0, 2);
    for (let i = 0; i < numPost; i++) {
      const t = this.pick([...this.geometryTransforms, ...this.colorTransforms]);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }

    return chain + '.out()';
  }

  /** Complex strategy: dual modulation + blending for rich compositions */
  _generateComplex() {
    // Start with a source chain
    let chain = this.generateSourceChain(0);

    // Add a modulation
    const modOp = this.pick(this.modulationTransforms);
    const modArgs = this.formatParams(modOp.params);
    const modulator = this.generateSourceChain(1);
    chain += `.${modOp.name}(${modulator}${modArgs.length > 0 ? ', ' + modArgs.join(', ') : ''})`;

    // Add some transforms
    const numTransforms = this.randInt(1, 3);
    for (let i = 0; i < numTransforms; i++) {
      const allOps = [...this.geometryTransforms, ...this.colorTransforms];
      const t = this.pick(allOps);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }

    // Optionally blend with another chain
    if (Math.random() < 0.5) {
      const blendOp = this.pick(this.blendOps);
      const blendArgs = this.formatParams(blendOp.params);
      const secondary = this.generateSourceChain(1);
      chain = `(${chain}).${blendOp.name}(${secondary}${blendArgs.length > 0 ? ', ' + blendArgs.join(', ') : ''})`;
    }

    return chain + '.out()';
  }
}


/* ============================================================
   HydraVisualExplorer
   The main application controller that binds the engine,
   generator, and UI together.

   Responsibilities:
     - Initialises the HydraEngine and HydraCodeGenerator.
     - Handles the "Generate" button click → generate + render.
     - Updates the code panel with the current source.
     - Provides copy-to-clipboard and pause/resume controls.
     - Implements auto-retry on generation failure.
   ============================================================ */
class HydraVisualExplorer {
  constructor() {
    // DOM references
    this.canvas = document.getElementById('hydra-canvas');
    this.codeDisplay = document.getElementById('code-display');
    this.codeStatus = document.getElementById('code-status');
    this.sketchCounter = document.getElementById('sketch-counter');
    this.consoleOutput = document.getElementById('console-output');
    this.devConsole = document.getElementById('dev-console');
    this.overlay = document.getElementById('canvas-overlay');

    // Buttons
    this.btnGenerate = document.getElementById('btn-generate');
    this.btnCopy = document.getElementById('btn-copy');
    this.btnToggle = document.getElementById('btn-toggle');
    this.toggleLabel = document.getElementById('toggle-label');
    this.btnConsoleClear = document.getElementById('btn-console-clear');

    // Core modules
    this.engine = new HydraEngine(this.canvas);
    this.generator = new HydraCodeGenerator();

    // State
    this.currentCode = '';
    this.sketchCount = 0;
    this.isPaused = false;
    this.isGenerating = false;
    this.maxRetries = 5;

    // Initialise
    this._init();
  }

  /**
   * Sets up the engine, binds event listeners, and generates
   * the first sketch automatically.
   */
  _init() {
    // Initialise Hydra Synth
    this.engine.init();

    // Bind UI events
    this.btnGenerate.addEventListener('click', () => this.generateNew());
    this.btnCopy.addEventListener('click', () => this._copyCode());
    this.btnToggle.addEventListener('click', () => this._togglePause());
    this.btnConsoleClear.addEventListener('click', () => this._clearConsole());

    // Generate the first sketch immediately
    this.generateNew();
  }

  /**
   * Generates a new random sketch, executes it, and updates the UI.
   * Implements retry logic: if a generated sketch fails to execute,
   * a new one is generated automatically (up to maxRetries attempts).
   */
  generateNew() {
    if (this.isGenerating) return;
    this.isGenerating = true;
    this.btnGenerate.disabled = true;

    let lastError = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      const code = this.generator.generate();
      this._log(`Attempt ${attempt}: ${code}`);

      try {
        this.engine.execute(code);
        // Success!
        this.currentCode = code;
        this.sketchCount++;
        this._onSuccess(code);
        this.isGenerating = false;
        this.btnGenerate.disabled = false;
        return;
      } catch (err) {
        lastError = err;
        this._log(`[Error] ${err.message || err}`);
        if (attempt < this.maxRetries) {
          this._log(`Retrying... (${attempt}/${this.maxRetries})`);
        }
      }
    }

    // All attempts exhausted
    this._onFailure(lastError);
    this.isGenerating = false;
    this.btnGenerate.disabled = false;
  }

  /** Called when a sketch executes successfully. */
  _onSuccess(code) {
    // Update the code panel
    this.codeDisplay.textContent = code;
    this.codeDisplay.className = '';

    // Update status badge
    this.codeStatus.textContent = '✓ running';
    this.codeStatus.className = 'code-status success';

    // Update counter
    this.sketchCounter.textContent = `#${this.sketchCount}`;

    // Hide error overlay
    this.overlay.classList.remove('visible');

    // Auto-scroll the code panel to top
    document.getElementById('code-panel').scrollTop = 0;

    this._log('✓ Sketch rendered successfully');
  }

  /** Called when all retry attempts fail. */
  _onFailure(err) {
    this.codeStatus.textContent = '✗ error';
    this.codeStatus.className = 'code-status error';

    this.overlay.classList.add('visible');

    this._log(`✗ Failed after ${this.maxRetries} attempts: ${err.message}`);
    this.devConsole.classList.remove('hidden');
  }

  /** Copies the current code to the clipboard. */
  async _copyCode() {
    if (!this.currentCode) return;
    try {
      await navigator.clipboard.writeText(this.currentCode);
      this.btnCopy.textContent = '✓ Copied!';
      setTimeout(() => {
        this.btnCopy.innerHTML = '<span class="btn-icon">📋</span> Copy Code';
      }, 1500);
    } catch {
      // Fallback: select and copy via execCommand
      const textarea = document.createElement('textarea');
      textarea.value = this.currentCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  }

  /** Toggles pause/resume of rendering. */
  _togglePause() {
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      // Hush stops all Hydra output; we store the code to resume later.
      this.engine.hush();
      this.toggleLabel.textContent = 'Resume';
      this.codeStatus.textContent = '⏸ paused';
      this.codeStatus.className = 'code-status';
    } else {
      // Re-execute the current code to resume rendering
      if (this.currentCode) {
        try {
          this.engine.execute(this.currentCode);
          this.codeStatus.textContent = '✓ running';
          this.codeStatus.className = 'code-status success';
        } catch (err) {
          this._log(`[Resume error] ${err.message}`);
        }
      }
      this.toggleLabel.textContent = 'Pause';
    }
  }

  /** Logs a message to the developer console area. */
  _log(message) {
    const line = document.createElement('div');
    line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    this.consoleOutput.appendChild(line);
    this.consoleOutput.scrollTop = this.consoleOutput.scrollHeight;
  }

  /** Clears the developer console. */
  _clearConsole() {
    this.consoleOutput.innerHTML = '';
    this.devConsole.classList.add('hidden');
  }
}


/* ============================================================
   Application Entry Point
   ============================================================
   Everything starts here once the DOM is ready.
   ============================================================ */

/**
 * Wait for the DOM to be fully loaded before initialising.
 * Hydra Synth needs the canvas element to be present.
 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new HydraVisualExplorer();
  });
} else {
  new HydraVisualExplorer();
}
