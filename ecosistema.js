/* ============================================================
   ecosistema.js — Ecosystem de Bacterias v2
   ============================================================
   High-level interaction layer around the existing Bacteria /
   Silueta / HydraCodeGenerator classes.

   Three-column layout:
     Normal: [Ecosystem ~85% ][Management ~15%]
     Viz:    [Residual ~5%   ][Management ~15%][Viz Panel ~80%]

   No existing files are modified.
   ============================================================ */

// ---- HydraCodeGenerator — self-contained, copied from main.js ---- //

class HydraCodeGenerator {
  constructor() {
    this.sources = [
      { name: 'osc',        params: [['freq', 1, 60], ['sync', 0, 1], ['offset', 0, 2]] },
      { name: 'noise',      params: [['scale', 0.1, 20], ['offset', 0, 10]] },
      { name: 'shape',      params: [['sides', 3, 20], ['radius', 0.1, 1], ['smoothing', 0, 0.4]] },
      { name: 'gradient',   params: [['speed', 0, 0.5]] },
      { name: 'voronoi',    params: [['scale', 1, 20], ['speed', 0, 0.4], ['blending', 0, 1]] },
    ];
    this.geometryTransforms = [
      { name: 'rotate',    params: [['angle', 0, 6.28], ['speed', 0, 0.15]] },
      { name: 'scale',     params: [['amount', 0.2, 3], ['x', 0, 1], ['y', 0, 1]] },
      { name: 'pixelate',  params: [['x', 2, 150], ['y', 2, 150]] },
      { name: 'repeat',    params: [['x', 0.1, 5], ['y', 0.1, 5], ['nx', 1, 8], ['ny', 1, 8]] },
      { name: 'scrollX',   params: [['speed', 0, 0.4], ['offset', 0, 1]] },
      { name: 'scrollY',   params: [['speed', 0, 0.4], ['offset', 0, 1]] },
      { name: 'kaleid',    params: [['n_sides', 2, 12]] },
    ];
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
    this.modulationTransforms = [
      { name: 'modulate',           params: [['amount', 0.1, 3]] },
      { name: 'modulateScale',      params: [['multiple', 0.1, 3], ['offset', 0, 1]] },
      { name: 'modulateRotate',     params: [['multiple', 0.1, 3], ['offset', 0, 1]] },
      { name: 'modulatePixelate',   params: [['multiple', 0.1, 3], ['offset', 0, 1]] },
    ];
    this.blendOps = [
      { name: 'add',   params: [['amount', 0.1, 2]] },
      { name: 'mult',  params: [['amount', 0.1, 2]] },
      { name: 'diff',  params: [] },
      { name: 'layer', params: [] },
      { name: 'mask',  params: [] },
    ];
  }

  rand(min, max) { return Math.random() * (max - min) + min; }
  randInt(min, max) { return Math.floor(this.rand(min, max + 1)); }
  pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  formatParams(paramDefs) {
    if (!paramDefs || paramDefs.length === 0) return [];
    return paramDefs.map(([, min, max]) => {
      const raw = this.rand(min, max);
      if (max - min > 50) return String(Math.round(raw));
      return String(parseFloat(raw.toFixed(2)));
    });
  }

  generateSourceChain(depth = 0) {
    if (depth > 2) {
      const src = this.pick(this.sources);
      const args = this.formatParams(src.params);
      return `${src.name}(${args.join(', ')})`;
    }
    const source = this.pick(this.sources);
    let chain = `${source.name}(${this.formatParams(source.params).join(', ')})`;
    const numGeo = this.randInt(0, 3);
    for (let i = 0; i < numGeo; i++) {
      const t = this.pick(this.geometryTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }
    const numColor = this.randInt(0, 2);
    for (let i = 0; i < numColor; i++) {
      const t = this.pick(this.colorTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }
    return chain;
  }

  generate() {
    const strategy = this.rand(0, 1);
    if (strategy < 0.5) return this._generateModulated();
    if (strategy < 0.8) return this._generateBlended();
    return this._generateComplex();
  }

  _generateModulated() {
    const primary = this.generateSourceChain(0);
    const modOp = this.pick(this.modulationTransforms);
    const modArgs = this.formatParams(modOp.params);
    const modulator = this.generateSourceChain(1);
    let chain = `${primary}.${modOp.name}(${modulator}${modArgs.length > 0 ? ', ' + modArgs.join(', ') : ''})`;
    const numPostGeo = this.randInt(0, 2);
    for (let i = 0; i < numPostGeo; i++) {
      const t = this.pick(this.geometryTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }
    const numPostColor = this.randInt(0, 2);
    for (let i = 0; i < numPostColor; i++) {
      const t = this.pick(this.colorTransforms);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }
    return chain + '.out()';
  }

  _generateBlended() {
    const primary = this.generateSourceChain(0);
    const blendOp = this.pick(this.blendOps);
    const blendArgs = this.formatParams(blendOp.params);
    const secondary = this.generateSourceChain(1);
    let chain = `(${primary}).${blendOp.name}(${secondary}${blendArgs.length > 0 ? ', ' + blendArgs.join(', ') : ''})`;
    const numPost = this.randInt(0, 2);
    for (let i = 0; i < numPost; i++) {
      const t = this.pick([...this.geometryTransforms, ...this.colorTransforms]);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }
    return chain + '.out()';
  }

  _generateComplex() {
    let chain = this.generateSourceChain(0);
    const modOp = this.pick(this.modulationTransforms);
    const modArgs = this.formatParams(modOp.params);
    const modulator = this.generateSourceChain(1);
    chain += `.${modOp.name}(${modulator}${modArgs.length > 0 ? ', ' + modArgs.join(', ') : ''})`;
    const numTransforms = this.randInt(1, 3);
    for (let i = 0; i < numTransforms; i++) {
      const allOps = [...this.geometryTransforms, ...this.colorTransforms];
      const t = this.pick(allOps);
      chain += `.${t.name}(${this.formatParams(t.params).join(', ')})`;
    }
    if (Math.random() < 0.5) {
      const blendOp = this.pick(this.blendOps);
      const blendArgs = this.formatParams(blendOp.params);
      const secondary = this.generateSourceChain(1);
      chain = `(${chain}).${blendOp.name}(${secondary}${blendArgs.length > 0 ? ', ' + blendArgs.join(', ') : ''})`;
    }
    return chain + '.out()';
  }
}


// ============================================================
// Hydra Code Recombination
// Blends two parent Hydra programs into a child program.
// ============================================================

function recombineHydra(code1, code2, generator) {
  // Strip .out() from both
  let c1 = (code1 || '').replace(/\.out\s*\(\s*\)\s*$/, '').trim();
  let c2 = (code2 || '').replace(/\.out\s*\(\s*\)\s*$/, '').trim();

  // Fallback if either code is empty
  if (!c1 || !c2) return generator.generate();

  // Pick a random blend operation
  const blendOps = ['add', 'mult', 'diff', 'layer'];
  const op = blendOps[Math.floor(Math.random() * blendOps.length)];

  // Blend the two parent chains
  let result = `(${c1}).${op}(${c2})`;

  // Optionally add transforms inherited from either parent
  const numPost = generator.randInt(0, 2);
  for (let i = 0; i < numPost; i++) {
    const allOps = [...generator.geometryTransforms, ...generator.colorTransforms];
    const t = generator.pick(allOps);
    result += `.${t.name}(${generator.formatParams(t.params).join(', ')})`;
  }

  return result + '.out()';
}


// ============================================================
// Section drag ghost element
// A floating DOM element that follows the mouse when dragging
// a bacterium from a section.
// ============================================================

let _sectionDragGhost = null;

function _ensureGhost() {
  if (!_sectionDragGhost) {
    _sectionDragGhost = document.createElement('div');
    _sectionDragGhost.id = 'section-drag-ghost';
    _sectionDragGhost.style.cssText =
      'position:fixed;pointer-events:none;z-index:9999;' +
      'display:none;align-items:center;gap:6px;' +
      'padding:4px 10px;border-radius:6px;' +
      'background:rgba(12,12,30,0.9);' +
      'border:1px solid rgba(255,255,255,0.12);' +
      'font-size:11px;color:rgba(255,255,255,0.7);' +
      'font-family:"Segoe UI",sans-serif;white-space:nowrap;';
    document.body.appendChild(_sectionDragGhost);
  }
  return _sectionDragGhost;
}


// ============================================================
// EcoApp — Ecosystem Application Controller
// ============================================================

const EcoApp = {

  // ---- State ---- //
  bacteria:      [],    // { instance, x, y, vx, vy, size, hydraCode, hue, name, ... }
  vizBacterium:  null,  // single bacterium in Visualization (or null)
  combParents:   [],    // 0–2 parent bacteria in Combination
  combChild:     null,  // child bacterium (or null)
  vizMode:       false, // visualization mode (slid left) active?

  // Dragging state (p5 — from ecosystem)
  draggingIndex: -1,
  dragOffX: 0,
  dragOffY: 0,

  // Dragging state (DOM — from sections)
  sectionDragData: null, // { bacterium, source, startX, startY, hue }

  // Animation parameters
  spatialPeriod:      480,
  angularAmplitude:   Math.PI / 20,
  temporalPeriod:     4,

  // Hydra
  hydraEngine: null,
  hydraCanvas: null,
  hydraCodeGen: null,
  _hydraTimeout: null,
  _canvasCreated: false,

  // Misc
  initialized: false,
  nameCounter: 0,
  dom: {},


  // ============================================================
  // setup
  // ============================================================
  setup() {
    if (this.initialized) return;

    // DOM refs
    this.dom = {
      row:          document.getElementById('row'),
      canvasLayer:  document.getElementById('p5-canvas-layer'),
      ecoArea:      document.getElementById('ecosystem-area'),
      mgmtColumn:   document.getElementById('management-column'),
      vizPanel:     document.getElementById('visualization-panel'),
      vizPreview:   document.getElementById('viz-preview-wrap'),
      vizCode:      document.getElementById('viz-code-display'),
      btnGenerar:   document.getElementById('btn-generar'),
      btnCopyHydra: document.getElementById('btn-copy-hydra'),
      counter:      document.getElementById('bacteria-counter'),
      vizContent:   document.getElementById('viz-section-content'),
      combContent:  document.getElementById('comb-section-content'),
      libContent:   document.getElementById('lib-section-content'),
    };

    // Create full-viewport canvas
    this._resizeCanvas();
    colorMode(HSB, 360, 100, 100, 100);

    // Hydra code generator
    this.hydraCodeGen = new HydraCodeGenerator();

    // Initial population: exactly 3 bacteria
    let initCount = 3;
    for (let i = 0; i < initCount; i++) {
      this._createBacterium();
    }

    // Buttons
    this.dom.btnGenerar.addEventListener('click', () => this._onGenerate());
    if (this.dom.btnCopyHydra) {
      this.dom.btnCopyHydra.addEventListener('click', () => this._copyHydraCode());
    }

    // Document-level mouse listeners for section drags
    document.addEventListener('mousemove', (e) => this._onDocMouseMove(e));
    document.addEventListener('mouseup',   (e) => this._onDocMouseUp(e));

    console.log('[Ecosistema] Inicializado correctamente —', initCount, 'bacterias creadas');
    this.initialized = true;
  },


  // ============================================================
  // draw / windowResized
  // ============================================================
  draw() {
    if (!this.initialized) return;

    // Get current ecosystem area bounds (handles transitions)
    let ecoRect = this.dom.ecoArea.getBoundingClientRect();

    // Full-viewport background (covers entire canvas behind panels)
    background(0, 0, 5);

    // If ecosystem is collapsed to a narrow strip in viz mode,
    // we still draw the background in that strip so it looks
    // like a dark column.
    // The non-ecosystem area is already black from the background call.

    let w = ecoRect.width;
    let h = ecoRect.height;

    if (w < 20) {
      // Ecosystem strip too narrow to show bacteria — just draw
      // the management column background extends to the canvas
      // (the management column DOM element covers it with its
      // own background).
    }

    // ---- Update & draw ecosystem bacteria ---- //
    let visualW = this.vizMode ? w : ecoRect.width;
    let visualH = h;

    for (let i = 0; i < this.bacteria.length; i++) {
      let b = this.bacteria[i];

      if (i === this.draggingIndex) {
        // Dragged bacterium drawn separately
        continue;
      }

      // Movement update (skip in viz mode — freeze ecosystem bacteria)
      if (!this.vizMode) {
        this._updateMovement(b, ecoRect.left, ecoRect.top, visualW, visualH, this.bacteria);
      }

      // Draw the bacterium
      this._drawBacterium(b, ecoRect.left, ecoRect.top);
    }

    // ---- Draw dragged bacterium (on top, anywhere on canvas) ---- //
    if (this.draggingIndex >= 0 && this.draggingIndex < this.bacteria.length) {
      let b = this.bacteria[this.draggingIndex];
      // Draw at mouse position
      b.instance.drawAnimated(
        mouseX, mouseY, b.size,
        this.spatialPeriod, this.angularAmplitude, this.temporalPeriod
      );
      // Selection glow at mouse
      noFill();
      stroke(42, 80, 90, 50);
      strokeWeight(2);
      circle(mouseX, mouseY, b.size * 0.55 * 2 + 8);
      noStroke();
    }

    // ---- Draw selection glow for non-dragged selected bacterium ---- //
    // (When in viz mode, the selected bacterium is in a section, not drawn here)

    // Update counter
    this.dom.counter.textContent = `${this.bacteria.length} bacterias`;
  },

  windowResized() {
    this._resizeCanvas();
  },


  // ============================================================
  // _drawBacterium
  // Draws a single bacterium at its ecosystem position.
  // ============================================================
  _drawBacterium(b, ecoLeft, ecoTop) {
    // Selection glow
    if (b === this._selectedBacterium()) {
      noFill();
      stroke(42, 80, 90, 50);
      strokeWeight(2);
      circle(b.x, b.y, b.size * 0.55 * 2 + 8);
      noStroke();
    }

    b.instance.drawAnimated(
      b.x, b.y, b.size,
      this.spatialPeriod, this.angularAmplitude, this.temporalPeriod
    );
  },

  // Helper: returns the bacterium that is "selected" (in viz or waiting in comb)
  _selectedBacterium() {
    if (this.vizBacterium) return this.vizBacterium;
    return null;
  },


  // ============================================================
  // Mouse handlers (p5 — ecosystem drag)
  // ============================================================
  mousePressed() {
    // Ignore clicks outside ecosystem area
    let ecoRect = this.dom.ecoArea.getBoundingClientRect();
    if (winMouseX < ecoRect.left || winMouseX > ecoRect.right) return false;

    for (let i = this.bacteria.length - 1; i >= 0; i--) {
      let b = this.bacteria[i];
      let d = dist(mouseX, mouseY, b.x, b.y);
      if (d < b.size * 0.55) {
        this.draggingIndex = i;
        this.dragOffX = mouseX - b.x;
        this.dragOffY = mouseY - b.y;
        return false;
      }
    }
    return false;
  },

  mouseDragged() {
    if (this.draggingIndex >= 0) {
      let b = this.bacteria[this.draggingIndex];
      b.x = mouseX - this.dragOffX;
      b.y = mouseY - this.dragOffY;

      // Check section hover for highlighting
      this._updateSectionHighlight(winMouseX, winMouseY);

      return false;
    }
    return false;
  },

  mouseReleased() {
    if (this.draggingIndex < 0) return false;

    let idx = this.draggingIndex;
    let b = this.bacteria[idx];

    this.draggingIndex = -1;
    this._clearSectionHighlights();
    document.body.classList.remove('dragging-active');

    // Determine drop target
    let mx = winMouseX;
    let my = winMouseY;

    // Check sections first
    let section = this._getDropSection(mx, my);

    // Process
    this._processDrop(section, b, idx, 'ecosystem');

    return false;
  },


  // ============================================================
  // Section drag (DOM — from sections back to ecosystem)
  // ============================================================
  _startSectionDrag(bacterium, source, event) {
    this.sectionDragData = {
      bacterium: bacterium,
      source: source, // 'viz', 'comb', 'lib'
      startX: event.clientX,
      startY: event.clientY,
      hue: bacterium.hue || 0,
      name: bacterium.name || 'Bacteria',
      size: bacterium.size || 30,
    };

    // Show ghost
    let ghost = _ensureGhost();
    ghost.innerHTML =
      `<span style="display:inline-block;width:10px;height:10px;` +
      `border-radius:50%;background:hsla(${this.sectionDragData.hue},80%,70%,0.8);"></span>` +
      `<span>${this.sectionDragData.name}</span>`;
    ghost.style.display = 'flex';
    ghost.style.left = (event.clientX + 10) + 'px';
    ghost.style.top  = (event.clientY + 10) + 'px';
    document.body.classList.add('dragging-active');
  },

  _onDocMouseMove(event) {
    // Update section drag ghost
    if (this.sectionDragData) {
      let ghost = _ensureGhost();
      ghost.style.left = (event.clientX + 10) + 'px';
      ghost.style.top  = (event.clientY + 10) + 'px';

      // Check section hover
      this._updateSectionHighlight(event.clientX, event.clientY);
    }

    // Update section highlighting for p5 drag
    if (this.draggingIndex >= 0) {
      this._updateSectionHighlight(event.clientX, event.clientY);
    }
  },

  _onDocMouseUp(event) {
    if (!this.sectionDragData) return;

    let data = this.sectionDragData;
    this.sectionDragData = null;

    // Hide ghost
    if (_sectionDragGhost) {
      _sectionDragGhost.style.display = 'none';
    }
    this._clearSectionHighlights();
    document.body.classList.remove('dragging-active');

    let mx = event.clientX;
    let my = event.clientY;

    // Check if dropped over ecosystem area (return to ecosystem)
    let ecoRect = this.dom.ecoArea.getBoundingClientRect();
    let isOverEco = (mx >= ecoRect.left && mx <= ecoRect.right);

    // Check if dropped over a section
    let section = this._getDropSection(mx, my);

    if (section === 'lib') {
      // Liberate this bacterium
      this._liberateBacterium(data.bacterium, data.source);
    } else if (isOverEco) {
      // Return to ecosystem
      this._returnFromSection(data.bacterium, data.source);
    } else if (section === 'comb' && data.source === 'viz') {
      // Drag from Visualization directly into Combination
      this._moveVizToComb(data.bacterium);
    }
    // Otherwise (dropped elsewhere) — do nothing, bacterium stays in section
  },


  // ============================================================
  // Drop target detection
  // ============================================================
  _getDropSection(mx, my) {
    // Check management column sections
    let sections = ['viz', 'comb', 'lib'];
    for (let id of sections) {
      let el = document.getElementById('section-' + id);
      if (!el) continue;
      let rect = el.getBoundingClientRect();
      if (mx >= rect.left && mx <= rect.right &&
          my >= rect.top  && my <= rect.bottom) {
        return id;
      }
    }
    return null;
  },

  _updateSectionHighlight(mx, my) {
    let section = this._getDropSection(mx, my);
    this._clearSectionHighlights();
    if (section) {
      let el = document.getElementById('section-' + section);
      if (el) el.classList.add('drop-highlight');
      document.body.classList.add('dragging-active');
    } else {
      document.body.classList.remove('dragging-active');
    }
  },

  _clearSectionHighlights() {
    ['viz', 'comb', 'lib'].forEach(id => {
      let el = document.getElementById('section-' + id);
      if (el) el.classList.remove('drop-highlight');
    });
  },


  // ============================================================
  // _processDrop
  // Unified drop processing for ecosystem-origin drags.
  // ============================================================
  _processDrop(section, b, idx, origin) {
    if (section === 'viz') {
      this._moveToViz(idx);
    } else if (section === 'comb') {
      this._moveToComb(idx);
    } else if (section === 'lib') {
      this._liberateEcoBacterium(idx);
    } else {
      // Released in ecosystem — keep it, constrain position
      let ecoRect = this.dom.ecoArea.getBoundingClientRect();
      let margin = b.size * 0.6;
      b.x = constrain(b.x, ecoRect.left + margin, ecoRect.right - margin);
      b.y = constrain(b.y, ecoRect.top + margin, ecoRect.bottom - margin);
    }
  },


  // ============================================================
  // Section management
  // ============================================================

  // ---- Visualization ---- //

  _moveToViz(idx) {
    if (idx < 0 || idx >= this.bacteria.length) return;
    let b = this.bacteria.splice(idx, 1)[0];

    // If another bacterium is already in viz, return it first
    if (this.vizBacterium) {
      this._returnSingleToEcosystem(this.vizBacterium);
    }

    this.vizBacterium = b;

    // Enter visualization mode
    this._enterVizMode();

    // Show Hydra code
    this._showHydraCode(b.hydraCode);
    this._initHydra(b.hydraCode);

    this._updateSectionDisplays();
  },

  // ---- Combination ---- //

  _moveToComb(idx) {
    if (idx < 0 || idx >= this.bacteria.length) return;
    let b = this.bacteria.splice(idx, 1)[0];

    this.combParents.push(b);

    // If we now have 2 parents, create child
    if (this.combParents.length === 2) {
      this._createChild();
    }

    this._updateSectionDisplays();
  },

  // ---- Liberation (from ecosystem) ---- //

  _liberateEcoBacterium(idx) {
    if (idx < 0 || idx >= this.bacteria.length) return;
    let b = this.bacteria.splice(idx, 1)[0];
    this._updateSectionDisplays();
  },

  // ---- Liberation (from sections) ---- //

  _liberateBacterium(bacterium, source) {
    if (source === 'viz') {
      if (this.vizBacterium === bacterium) {
        this.vizBacterium = null;
        this._exitVizMode();
      }
    } else if (source === 'comb') {
      // Remove from combParents or combChild
      let pIdx = this.combParents.indexOf(bacterium);
      if (pIdx >= 0) {
        this.combParents.splice(pIdx, 1);
      }
      if (this.combChild === bacterium) {
        this.combChild = null;
      }
      // If both parents are gone, exit viz mode if active
      if (this.combParents.length === 0 && !this.combChild) {
        this._exitVizMode();
      }
      // If child is removed but parents remain, keep viz mode
    }
    this._updateSectionDisplays();
  },

  // ---- Move from Visualization to Combination ---- //

  _moveVizToComb(bacterium) {
    console.log('[Ecosistema] Moviendo de Visualización a Combinación:', bacterium.name);

    // Clear the viz bacterium
    if (this.vizBacterium === bacterium) {
      this.vizBacterium = null;
    }

    // Add to comb parents
    this.combParents.push(bacterium);

    if (this.combParents.length === 2) {
      // Case 2: second parent — create child (enters viz mode)
      console.log('[Ecosistema] Segundo padre añadido. Generando hijo...');
      this._createChild();
    } else {
      // Case 1: first parent — exit viz mode, wait for second
      console.log('[Ecosistema] Primer padre añadido. Saliendo de visualización.');
      this._exitVizMode();
    }

    this._updateSectionDisplays();
  },


  // ---- Return to ecosystem ---- //

  _returnFromSection(bacterium, source) {
    if (source === 'viz') {
      if (this.vizBacterium === bacterium) {
        this.vizBacterium = null;
        this._exitVizMode();
        this._returnSingleToEcosystem(bacterium);
      }
    } else if (source === 'comb') {
      // All three members return
      this._returnAllCombToEcosystem();
    }
    this._updateSectionDisplays();
  },

  _returnSingleToEcosystem(b) {
    // getBoundingClientRect() includes transform effects.
    // In viz mode, the row is shifted left by 80vw, so
    // ecoArea rect left = -80vw and right = 5vw.
    // We must place bacteria in the LAYOUT rectangle
    // (the non-transformed position) so they appear in
    // the ecosystem after the slide-back transition.
    let ecoRect = this.dom.ecoArea.getBoundingClientRect();
    let margin = b.size * 0.6;

    if (this.vizMode || this.dom.row.classList.contains('viz-mode')) {
      // The row is shifted left. Use offsetLeft / offsetWidth
      // which are NOT affected by CSS transforms.
      let layoutLeft = this.dom.ecoArea.offsetLeft;
      let layoutWidth = this.dom.ecoArea.offsetWidth;
      b.x = random(layoutLeft + margin, layoutLeft + layoutWidth - margin);
      b.y = random(ecoRect.top + margin, ecoRect.bottom - margin);
    } else {
      b.x = random(ecoRect.left + margin, ecoRect.right - margin);
      b.y = random(ecoRect.top + margin, ecoRect.bottom - margin);
    }

    b.vx = random(-0.5, 0.5);
    b.vy = random(-0.5, 0.5);
    this.bacteria.push(b);
  },

  _returnAllCombToEcosystem() {
    console.log('[Ecosistema] Devolviendo grupo de combinación al ecosistema —',
      'padres:', this.combParents.length,
      'hijo:', this.combChild ? this.combChild.name : 'null');

    // Return parents
    for (let p of this.combParents) {
      this._returnSingleToEcosystem(p);
    }
    // Return child
    if (this.combChild) {
      this._returnSingleToEcosystem(this.combChild);
      console.log('[Ecosistema] Hijo devuelto. Bacteria total:', this.bacteria.length);
    } else {
      console.warn('[Ecosistema] ERROR: combChild es null durante _returnAllCombToEcosystem');
    }
    this.combParents = [];
    this.combChild = null;
    this._exitVizMode();
    this._updateSectionDisplays();
  },


  // ============================================================
  // Combination — child creation
  // ============================================================
  _createChild() {
    if (this.combParents.length < 2) return;

    let p1 = this.combParents[0];
    let p2 = this.combParents[1];

    // Create a new bacterium instance with a new random form
    let designR = random(40, 80);
    let childInstance = new Bacteria(designR);
    let childSize = max(childInstance.maxExtent * 2 * random(0.9, 1.2) * 0.6, 40);

    // Generate child's Hydra code via recombination
    let childHydraCode = recombineHydra(p1.hydraCode, p2.hydraCode, this.hydraCodeGen);

    // Create child bacterium object
    // IMPORTANT: include ALL properties that _createBacterium adds,
    // especially wanderTimer, targetVx, targetVy. Without them,
    // _updateMovement produces NaN values and the child becomes
    // invisible when returned to the ecosystem.
    let angle = random(TWO_PI);
    let speed = random(0.3, 0.8);
    this.combChild = {
      instance:  childInstance,
      x:         0,
      y:         0,
      vx:        cos(angle) * speed,
      vy:        sin(angle) * speed,
      size:      childSize,
      hydraCode: childHydraCode,
      hue:       childInstance.hueStart || 0,
      name:      generarNombreBacteria(),
      wanderTimer: random(100, 300),
      targetVx:  cos(angle) * speed,
      targetVy:  sin(angle) * speed,
    };
    this._attachThumbnailRenderer(this.combChild);

    // Enter viz mode (show child's Hydra)
    this._enterVizMode();
    this._showHydraCode(childHydraCode);
    this._initHydra(childHydraCode);

    this._updateSectionDisplays();
  },


  // ============================================================
  // Interface mode switching
  // ============================================================
  _enterVizMode() {
    if (this.vizMode) return;
    this.vizMode = true;

    // Slide the entire #row left by -80vw via transform.
    // This moves ALL three panels as a single unit —
    // they can never overlap or desynchronize.
    this.dom.row.classList.add('viz-mode');

    // After transition, resize canvas
    this._transitionResize();
  },

  _exitVizMode() {
    if (!this.vizMode) return;
    this.vizMode = false;

    // Slide the entire #row back to translateX(0)
    this.dom.row.classList.remove('viz-mode');

    // Clear Hydra
    if (this.hydraEngine && this.hydraEngine.hush) {
      this.hydraEngine.hush();
    }

    // Hide code
    this.dom.vizCode.innerHTML =
      '<span class="code-placeholder">Selecciona una bacteria para ver su código Hydra</span>';

    // After transition, resize canvas
    this._transitionResize();
  },


  // ============================================================
  // transitionResize — resize canvas after CSS transition completes
  // ============================================================
  _copyHydraCode() {
    if (!this.vizBacterium || !this.vizBacterium.hydraCode) return;
    let code = this.vizBacterium.hydraCode;
    navigator.clipboard.writeText(code).catch(() => {
      // Fallback for older browsers
      let textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    });
    let btn = this.dom.btnCopyHydra;
    if (btn) {
      btn.textContent = '✓ Copiado';
      btn.style.color = '#39ff14';
      btn.style.borderColor = 'rgba(57, 255, 20, 0.4)';
      setTimeout(() => {
        btn.textContent = 'Copiar código';
        btn.style.color = '';
        btn.style.borderColor = '';
      }, 1500);
    }
  },

  _transitionResize() {
    let done = false;
    let onEnd = () => {
      if (done) return;
      done = true;
      this.dom.row.removeEventListener('transitionend', onEnd);
      this._resizeCanvas();
    };
    // Fallback timeout in case transitionend doesn't fire
    let fallback = setTimeout(() => {
      if (!done) { done = true; this._resizeCanvas(); }
    }, 600);
    this.dom.row.addEventListener('transitionend', onEnd);
  },


  // ============================================================
  // Hydra code display
  // ============================================================
  _showHydraCode(code) {
    this.dom.vizCode.textContent = code || '// Sin código Hydra';
  },


  // ============================================================
  // Section display updates
  // ============================================================
  _updateSectionDisplays() {
    this._updateVizSection();
    this._updateCombSection();
    this._updateLibSection();
    this.dom.counter.textContent = `${this.bacteria.length} bacterias`;
  },

  _createEntryHTML(b, dimmed) {
    let hue = b.hue !== undefined ? b.hue : 0;
    let thumbData = '';
    // If we have a cached thumbnail data URL, use it
    if (b._thumbDataUrl) {
      thumbData = `<img class="entry-thumb" src="${b._thumbDataUrl}" alt="" draggable="false" />`;
    }
    return `<div class="bacterium-entry${dimmed ? ' dimmed' : ' highlighted'}"
                data-section-entry="true" data-bacthumb="${b.name || ''}">
      ${thumbData}
      <span class="entry-name">${b.name || 'Bacteria'}</span>
    </div>`;
  },

  _setupSectionEntryListeners(container) {
    // We use mousedown on entries to start section drags
    // Listeners are set up fresh each time via event delegation on the container
    if (!container._entryListener) {
      container._entryListener = true;
      container.addEventListener('mousedown', (e) => {
        let entry = e.target.closest('.bacterium-entry');
        if (!entry) return;

        // Find which bacterium this entry corresponds to
        let nameEl = entry.querySelector('.entry-name');
        if (!nameEl) return;
        let name = nameEl.textContent;

        // Determine source from parent section
        let section = entry.closest('.management-section');
        let source = section ? section.dataset.section : null;
        if (!source) return;

        // Find the bacterium by name
        let bacterium = this._findBacteriumInSections(name);
        if (!bacterium) return;

        // Start drag
        this._startSectionDrag(bacterium, source, e);
      });
    }
  },

  _findBacteriumInSections(name) {
    // Check viz
    if (this.vizBacterium && this.vizBacterium.name === name) {
      return this.vizBacterium;
    }
    // Check comb parents
    for (let p of this.combParents) {
      if (p.name === name) return p;
    }
    // Check comb child
    if (this.combChild && this.combChild.name === name) {
      return this.combChild;
    }
    return null;
  },

  _updateVizSection() {
    // Generate thumbnails BEFORE creating HTML so they're ready
    this._generateThumbnails();
    let container = this.dom.vizContent;
    if (this.vizBacterium) {
      container.innerHTML = this._createEntryHTML(this.vizBacterium, false);
    } else {
      container.innerHTML = '<span class="section-placeholder">Arrastra una bacteria aquí</span>';
    }
    this._setupSectionEntryListeners(container);
  },

  _updateCombSection() {
    // Generate thumbnails BEFORE creating HTML so they're ready
    this._generateThumbnails();
    let container = this.dom.combContent;
    let html = '';

    if (this.combParents.length === 0 && !this.combChild) {
      html = '<span class="section-placeholder">Arrastra dos bacterias para combinar</span>';
    } else {
      // Show parents (dimmed if child exists)
      for (let p of this.combParents) {
        html += this._createEntryHTML(p, !!this.combChild);
      }
      // Show child (always bright)
      if (this.combChild) {
        html += this._createEntryHTML(this.combChild, false);
      }
      // If only 1 parent, show waiting message
      if (this.combParents.length === 1 && !this.combChild) {
        html += '<span class="section-placeholder" style="margin-top:4px;">Esperando segunda bacteria...</span>';
      }
    }

    container.innerHTML = html;
    this._setupSectionEntryListeners(container);
  },

  _updateLibSection() {
    // Liberation section shows no state — it's a drop target only
    let container = this.dom.libContent;
    container.innerHTML = '<span class="section-placeholder">Suelta aquí para liberar</span>';
  },


  // ============================================================
  // Thumbnail generation
  // Each bacterium has a renderThumbnail(size) method that
  // returns a static data URL preview using Canvas 2D API.
  // ============================================================

  // Attach renderThumbnail to a bacterium object
  // Renders the bacterium's circles (NOT the silhouette) onto a tiny canvas
  // using Canvas 2D API. The bacterium IS its circles — that's what you see
  // in the ecosystem. No p5 dependency, no sil.vertices (which doesn't exist
  // in Silueta.js).
  _attachThumbnailRenderer(b) {
    b.renderThumbnail = function(thumbSize) {
      thumbSize = thumbSize || 50;
      let inst = this.instance;
      let circles = inst.circles;
      if (!circles || circles.length === 0) return null;

      // Compute the bounding radius from all circles (farthest circle edge from
      // centre). This matches how Bacteria._computeBounds() calculates maxExtent.
      let maxR = 0;
      for (let c of circles) {
        let r = c.radius + c.diameter / 2;
        if (r > maxR) maxR = r;
      }
      if (maxR < 1) return null;

      // Scale so the bacterium fits inside thumbSize with a small padding.
      let pad = Math.max(3, thumbSize * 0.08);
      let s = (thumbSize - pad * 2) / (maxR * 2);

      let canvas = document.createElement('canvas');
      canvas.width = thumbSize;
      canvas.height = thumbSize;
      let ctx = canvas.getContext('2d');

      ctx.save();
      ctx.translate(thumbSize / 2, thumbSize / 2);
      ctx.scale(s, s);

      // Subtle dark background circle so the thumbnail is visible
      ctx.beginPath();
      ctx.arc(0, 0, maxR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fill();

      // Draw all circles at their exact relative positions.
      // Each circle uses its own hue (from the radial gradient) and is
      // rendered at full saturation/brightness — identical to Bacteria.draw().
      for (let c of circles) {
        let px = Math.cos(c.angle || 0) * (c.radius || 0);
        let py = Math.sin(c.angle || 0) * (c.radius || 0);
        let cr = (c.diameter || 1) / 2;

        ctx.beginPath();
        ctx.arc(px, py, cr, 0, Math.PI * 2);
        // p5 HSB fill(hue, 100, 100) → CSS hsl(hue, 100%, 50%) approximates the look
        ctx.fillStyle = `hsla(${c.hue}, 100%, 50%, 0.9)`;
        ctx.fill();
      }

      ctx.restore();
      return canvas.toDataURL();
    };
  },

  _generateThumbnails() {
    let bacteria = [];
    if (this.vizBacterium) bacteria.push(this.vizBacterium);
    for (let p of this.combParents) bacteria.push(p);
    if (this.combChild) bacteria.push(this.combChild);

    for (let b of bacteria) {
      if (b._thumbDataUrl) continue;
      if (typeof b.renderThumbnail === 'function') {
        b._thumbDataUrl = b.renderThumbnail(72);
      }
    }
  },


  // ============================================================
  // Movement with collision avoidance
  // ============================================================
  _updateMovement(b, ecoLeft, ecoTop, w, h, allBacteria) {
    // Wandering
    b.wanderTimer--;
    if (b.wanderTimer <= 0) {
      let newAngle = random(TWO_PI);
      let newSpeed = random(0.3, 0.8);
      b.targetVx = cos(newAngle) * newSpeed;
      b.targetVy = sin(newAngle) * newSpeed;
      b.wanderTimer = random(60, 200);
    }

    // Steer toward target
    b.vx += (b.targetVx - b.vx) * 0.02;
    b.vy += (b.targetVy - b.vy) * 0.02;

    // Collision avoidance — separate from other bacteria
    let sepX = 0, sepY = 0;
    for (let other of allBacteria) {
      if (other === b) continue;
      let dx = b.x - other.x;
      let dy = b.y - other.y;
      let dist = sqrt(dx * dx + dy * dy);
      let minDist = (b.size + other.size) * 0.5;
      if (dist < minDist && dist > 0.01) {
        let force = (minDist - dist) / minDist; // 0 at edge, 1 at overlap
        sepX += (dx / dist) * force * 0.6;
        sepY += (dy / dist) * force * 0.6;
      }
    }
    b.vx += sepX;
    b.vy += sepY;

    // Edge avoidance — ecosystem area bounds
    let margin = b.size * 0.6;
    let leftBound = ecoLeft + margin;
    let rightBound = ecoLeft + w - margin;
    let topBound = ecoTop + margin;
    let bottomBound = ecoTop + h - margin;

    if (b.x < leftBound)     b.vx += 0.3 * (1 - (b.x - ecoLeft) / margin);
    if (b.x > rightBound)    b.vx -= 0.3 * (1 - (ecoLeft + w - b.x) / margin);
    if (b.y < topBound)      b.vy += 0.3 * (1 - (b.y - ecoTop) / margin);
    if (b.y > bottomBound)   b.vy -= 0.3 * (1 - (ecoTop + h - b.y) / margin);

    // Speed limit
    let speed = sqrt(b.vx * b.vx + b.vy * b.vy);
    let maxSpeed = 1.8;
    if (speed > maxSpeed) {
      b.vx = (b.vx / speed) * maxSpeed;
      b.vy = (b.vy / speed) * maxSpeed;
    }

    // Update position
    b.x += b.vx;
    b.y += b.vy;

    // Hard clamp
    b.x = constrain(b.x, ecoLeft + margin * 0.2, ecoLeft + w - margin * 0.2);
    b.y = constrain(b.y, ecoTop + margin * 0.2, ecoTop + h - margin * 0.2);
  },


  // ============================================================
  // Bacterium creation
  // ============================================================
  _createBacterium() {
    let ecoRect = this.dom.ecoArea.getBoundingClientRect();
    let w = ecoRect.width;
    let h = ecoRect.height;
    let ecoLeft = ecoRect.left;
    let ecoTop = ecoRect.top;

    let designR = random(40, 80);
    let bInstance = new Bacteria(designR);
    let maxExt = bInstance.maxExtent;
    let targetSize = maxExt * 2 * random(0.9, 1.2);
    let drawSize = max(targetSize * 0.6, 40);

    // Find free position
    let x, y, attempts = 0;
    let margin = drawSize * 0.6;
    do {
      x = random(ecoLeft + margin, ecoLeft + w - margin);
      y = random(ecoTop + margin, ecoTop + h - margin);
      attempts++;
    } while (attempts < 30 && this._isOverlapping(x, y, drawSize));

    // Hydra code
    let hydraCode = this.hydraCodeGen.generate();
    let hue = bInstance.hueStart;

    let angle = random(TWO_PI);
    let speed = random(0.3, 0.8);

    let newBact = {
      instance:  bInstance,
      x:         x,
      y:         y,
      vx:        cos(angle) * speed,
      vy:        sin(angle) * speed,
      size:      drawSize,
      hydraCode: hydraCode,
      hue:       hue,
      name:      generarNombreBacteria(),
      wanderTimer: random(100, 300),
      targetVx:  cos(angle) * speed,
      targetVy:  sin(angle) * speed,
    };
    this._attachThumbnailRenderer(newBact);
    this.bacteria.push(newBact);

    return this.bacteria.length - 1;
  },

  _isOverlapping(x, y, size) {
    for (let b of this.bacteria) {
      let d = dist(x, y, b.x, b.y);
      if (d < (size + b.size) * 0.5 + size * 0.3) return true;
    }
    return false;
  },

  _onGenerate() {
    let idx = this._createBacterium();
    if (idx >= 0) {
      let b = this.bacteria[idx];
      let ecoRect = this.dom.ecoArea.getBoundingClientRect();
      b.x = ecoRect.left + ecoRect.width / 2 + random(-60, 60);
      b.y = ecoRect.top - b.size * 2;
      b.vy = random(0.5, 1.2);
    }
    this._updateSectionDisplays();
  },


  // ============================================================
  // Canvas management
  // ============================================================
  _resizeCanvas() {
    let w = windowWidth;
    let h = windowHeight;

    if (w <= 0 || h <= 0) return;

    if (this._canvasCreated) {
      resizeCanvas(w, h);
    } else {
      let cnv = createCanvas(w, h);
      cnv.parent('p5-canvas-layer');
      cnv.style('position', 'absolute');
      cnv.style('top', '0');
      cnv.style('left', '0');
      this._canvasCreated = true;
    }
  },


  // ============================================================
  // Hydra initialization
  // ============================================================
  async _initHydra(code) {
    if (this._hydraTimeout) {
      clearTimeout(this._hydraTimeout);
      this._hydraTimeout = null;
    }

    // Remove existing Hydra canvas
    let existing = this.dom.vizPreview.querySelector('canvas');
    if (existing) existing.remove();

    // Show placeholder while loading
    let placeholder = this.dom.vizPreview.querySelector('#viz-preview-placeholder');
    if (placeholder) placeholder.style.display = 'flex';

    try {
      const HydraModule = await import('hydra-synth');
      const Hydra = HydraModule.default || HydraModule;

      // Create fresh canvas
      let canvas = document.createElement('canvas');
      canvas.width  = this.dom.vizPreview.clientWidth  || 400;
      canvas.height = this.dom.vizPreview.clientHeight || 300;
      canvas.style.width  = '100%';
      canvas.style.height = '100%';
      this.dom.vizPreview.appendChild(canvas);
      this.hydraCanvas = canvas;

      // Hide placeholder
      if (placeholder) placeholder.style.display = 'none';

      // Dispose previous engine
      if (this.hydraEngine) {
        try { this.hydraEngine.hush(); } catch (e) { /* ignore */ }
        this.hydraEngine = null;
      }

      // Create new Hydra engine
      this.hydraEngine = new Hydra({
        canvas: canvas,
        detectAudio: false,
      });

      this._hydraTimeout = setTimeout(() => {
        this._hydraTimeout = null;
        try {
          this.hydraEngine.hush();
          eval(code);
        } catch (err) {
          console.warn('[Ecosistema] Hydra error:', err);
        }
      }, 150);

    } catch (err) {
      console.warn('[Ecosistema] Hydra import error:', err);
      if (placeholder) placeholder.style.display = 'flex';
    }
  },
};


// ============================================================
// Registration — p5 global mode setup
// ============================================================
window.__ecoApp = EcoApp;

window.setup         = () => EcoApp.setup();
window.draw          = () => EcoApp.draw();
window.windowResized = () => EcoApp.windowResized();
window.mousePressed  = () => EcoApp.mousePressed();
window.mouseReleased = () => EcoApp.mouseReleased();
window.mouseDragged  = () => EcoApp.mouseDragged();
