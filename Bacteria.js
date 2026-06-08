// ============================================================
// Bacteria — procedural microorganism composed entirely of
// circles, constrained by an invisible organic silhouette.
//
// Architecture:
//   - Owns a Silueta instance for mask-based placement
//   - Circles stored as polar coordinates for future animation
//   - HSB colour system with radial hue gradient
//   - Scale-independent: positions/diameters are computed at
//     draw time without p5 transform (no pixelation)
//   - Two-phase distribution: radial rings + spiral gap fill
// ============================================================
class Bacteria {
  /**
   * @param {number} designRadius — natural (unscaled) body radius
   * @param {object} [options]
   * @param {number} [options.largestCircleRatioMin=1/6]
   * @param {number} [options.largestCircleRatioMax=1/3]
   * @param {number} [options.minCircleRatio=1/10]
   * @param {number} [options.centralCircleRatioMin=0.30]
   * @param {number} [options.centralCircleRatioMax=0.60]
   * @param {number} [options.spacingRatio=1.5]
   * @param {number} [options.hueStart] — random if omitted
   * @param {number} [options.hueShift=120]
   * @param {number} [options.jitter=0.05]
   * @param {number} [options.phaseVariation=PI] — max random phase offset (±radians)
   * @param {number} [options.spatialPeriodVariation=0.10] — max random spatial period multiplier (±fraction)
   * @param {number} [options.temporalPeriodVariation=0.10] — max random temporal period multiplier (±fraction)
   */
  constructor(designRadius, options = {}) {
    this.designRadius = designRadius;

    // ---- Configurable parameters ----
    this.largestCircleRatioMin = options.largestCircleRatioMin || 1 / 8.;
    this.largestCircleRatioMax = options.largestCircleRatioMax || 1 / 2.;
    this.minCircleRatio        = options.minCircleRatio        || 1 / 10.;
    this.centralCircleRatioMin = options.centralCircleRatioMin || 0.30;
    this.centralCircleRatioMax = options.centralCircleRatioMax || 0.50;
    this.spacingRatio          = options.spacingRatio          || 1.5;
    this.jitter                = options.jitter                !== undefined ? options.jitter : 0.05;

    // ---- Animation individuality ----
    // Per-bacterium multipliers stay close to 1.0, creating subtle
    // variation between organisms without changing global parameters.
    let pv = options.phaseVariation !== undefined ? options.phaseVariation : Math.PI;
    let sv = options.spatialPeriodVariation !== undefined ? options.spatialPeriodVariation : 0.10;
    let tv = options.temporalPeriodVariation !== undefined ? options.temporalPeriodVariation : 0.10;

    this.phaseOffset            = random(-pv, pv);
    this.spatialPeriodMultiplier = 1 + random(-sv, sv);
    this.temporalPeriodMultiplier = 1 + random(-tv, tv);

    // Colour
    this.hueStart     = options.hueStart !== undefined ? options.hueStart : random(720);
    this.hueShift     = options.hueShift !== undefined ? options.hueShift : random(60, 180);
    this.hueDirection = random(1) < 0.5 ? 1 : -1;
    this.innerHue     = this.hueStart;
    // this.outerHue     = (this.hueStart + this.hueDirection * this.hueShift + 360) % 360;
    this.outerHue     = this.hueStart + this.hueDirection * this.hueShift ;

    // ---- Silhouette mask ----
    this.silueta = new Silueta(designRadius);

    // ---- Circle storage (polar coordinates) ----
    // Each entry: { angle, radius, diameter, hue }
    this.circles = [];

    // ---- Bounding box ----
    this.maxExtent = 0;
    this.width     = 0;
    this.height    = 0;

    // ---- Generate once ----
    this.generate();
  }

  // ----------------------------------------------------------
  // generate
  // Builds the silhouette and distributes circles within it.
  // Uses a two-phase approach:
  //   1. Radial rings (main body and appendages)
  //   2. Spiral gap fill (appendage tips and remaining voids)
  // Call once — results are cached for efficient rendering.
  // ----------------------------------------------------------
  generate() {
    this.silueta.generate();
    this.circles = [];

    // Determine the actual silhouette extent from the pixel buffer
    this._computeRadiusFromSilhouette();

    // Phase 1: radial rings
    this._distributeRings();

    // Phase 2: spiral gap fill to cover remaining white areas
    this._fillGaps();

    this._computeBounds();
  }

  // ----------------------------------------------------------
  // _computeRadiusFromSilhouette
  // Scans the silhouette pixel buffer to find the maximum
  // distance from centre to any white pixel. This gives the
  // true extent of the silhouette, including long appendages.
  // ----------------------------------------------------------
  _computeRadiusFromSilhouette() {
    this.silhouetteMaxR = this.designRadius;
    let pg = this.silueta.pg;
    let cx = this.silueta.bufferSize / 2;
    let cy = this.silueta.bufferSize / 2;

    for (let y = 0; y < this.silueta.bufferSize; y++) {
      for (let x = 0; x < this.silueta.bufferSize; x++) {
        let dx = x - cx;
        let dy = y - cy;
        let dist = sqrt(dx * dx + dy * dy);
        if (dist <= this.silhouetteMaxR) continue;

        let index = (y * this.silueta.bufferSize + x) * 4;
        if (pg.pixels[index] > 128) {
          this.silhouetteMaxR = dist;
        }
      }
    }

    // Add a small margin so the outermost circles have room
    this.silhouetteMaxR = this.silhouetteMaxR * 1.05;
  }

  // ----------------------------------------------------------
  // _distributeRings
  // Phase 1: radial ring distribution.
  //
  // Spacing is controlled by spacingRatio:
  //   - Gap between circle edges = spacingRatio * diameter
  //   - Radial step dr = diameter * (1 + spacingRatio)
  //   - Same spacing is used in angular and radial directions
  //     for uniform distribution
  // ----------------------------------------------------------
  _distributeRings() {
    let largestD = this.designRadius * random(
      this.largestCircleRatioMin,
      this.largestCircleRatioMax
    );
    let minD = this.designRadius * this.minCircleRatio;

    let r = 0;
    let maxR = max(
      this.silhouetteMaxR,
      this.designRadius * 3.5
    );

    // Pre-compute padding once: each circle reserves space
    // = diameter/2 + diameter * spacingRatio/2, so the gap
    // between edges is exactly spacingRatio * diameter
    let paddingRatio = this.spacingRatio / 2;

    // Track consecutive empty rings for adaptive stopping
    let emptyRingCount = 0;

    while (r < maxR && emptyRingCount < 3) {
      // ---- Slow diameter decay ----
      let rawT = r / (this.designRadius * 2.5);
      let t = constrain(rawT, 0, 1);
      let tBlend = t * t * 0.4 + t * 0.6;
      let d = lerp(largestD, minD, tBlend);

      // ---- Spacing ----
      // Gap between circles = spacingRatio * diameter
      // Centre-to-centre distance = diameter * (1 + spacingRatio)
      // Same formula for both angular (along ring) and radial
      // (between rings) directions
      let centerDist = d * (1 + this.spacingRatio);

      // ---- Centre circle ----
      if (r === 0) {
        // The central circle uses its own independent sizing, as a
        // fraction of the silhouette's main body DIAMETER (2 * designRadius).
        // This makes it significantly larger and visually correspond
        // to the main body of the organism.
        let centralD = (2 * this.designRadius) * random(
          this.centralCircleRatioMin,
          this.centralCircleRatioMax
        );
        if (this.silueta.isInside(0, 0)) {
          this.circles.push({
            angle:    0,
            radius:   0,
            diameter: centralD,
            hue:      this.innerHue
          });
          // The central circle uses a minimal padding (2 %) so its
          // occupied zone barely extends beyond its visual edge. The
          // standard paddingRatio would create too large a reserved area
          // around the single central circle, pushing the first ring away.
          this.silueta.occupy(0, 0, centralD, 0.02);
        }
        // Position the first ring at approximately the sum of the
        // central circle's radius and the first ring circle's radius,
        // plus a sub-pixel safety margin. At r=0, d = largestD.
        // Distance = centralD/2 + d/2 + 0.5  (< 5 % extra).
        r = centralD / 2 + d / 2 + 0.5;
        continue;
      }

      // ---- Ring at distance r ----
      let circumference = TWO_PI * r;
      // Number of circles that fit: one per centerDist arc length
      // Count circles that fit: no minimum — if the ring only
      // has room for 1-2 circles at this spacing, occupy()
      // will naturally reject any extra candidates
      let count = max(1, floor(circumference / centerDist));

      let placedThisRing = 0;

      for (let i = 0; i < count; i++) {
        // Uniform angular spacing with minimal jitter
        let angle = TWO_PI * i / count + random(-this.jitter, this.jitter);

        // No radial jitter — circles stay on the ring for
        // uniform radial organisation
        let cx = cos(angle) * r;
        let cy = sin(angle) * r;

        if (this.silueta.isInside(cx, cy)) {
          // Radial hue gradient
          let hueT      = constrain(r / (this.designRadius * 2.5), 0, 1);
          let circleHue = lerp(this.innerHue, this.outerHue, hueT);
          circleHue     = (circleHue + 360) % 360;

          this.circles.push({
            angle:    angle,
            radius:   r,
            diameter: d,
            hue:      circleHue
          });

          this.silueta.occupy(cx, cy, d, paddingRatio);
          placedThisRing++;
        }
      }

      // Adaptive stopping
      if (placedThisRing === 0) {
        emptyRingCount++;
      } else {
        emptyRingCount = 0;
      }

      // Step to next ring
      r += centerDist;
    }
  }

  // ----------------------------------------------------------
  // _fillGaps
  // Phase 2: spiral gap-filling pass.
  //
  // After the main rings, some areas may still be white
  // (unoccupied) in the silhouette buffer — particularly long,
  // narrow appendage tips or regions between rings.
  //
  // Uses a looser spacing (fraction of the main spacing) so
  // fill circles are slightly tighter than ring circles but
  // still respect the overall spacing budget.
  // ----------------------------------------------------------
  _fillGaps() {
    let minD = this.designRadius * this.minCircleRatio;
    let fillD = max(minD * 1.2, 1.0);

    // Gap-fill uses a fraction of the main spacing
    let gapFillSpacingRatio = this.spacingRatio * 0.3;
    let centerDist = fillD * (1 + gapFillSpacingRatio);
    let stepR = centerDist;
    let paddingRatio = gapFillSpacingRatio / 2;

    let maxR = max(
      this.silhouetteMaxR,
      this.designRadius * 3.5
    );

    let ringIndex = 0;
    for (let r = 0; r < maxR; r += stepR) {
      let circumference = TWO_PI * r;
      let count = max(4, ceil(circumference / centerDist));

      // Golden-angle offset per ring for interleaving
      let offset = ((ringIndex * 0.618 * TWO_PI) % TWO_PI);
      ringIndex++;

      for (let i = 0; i < count; i++) {
        let angle = TWO_PI * i / count + offset;
        let cx = cos(angle) * r;
        let cy = sin(angle) * r;

        if (this.silueta.isInside(cx, cy)) {
          let hueT      = constrain(r / (this.designRadius * 2.5), 0, 1);
          let circleHue = lerp(this.innerHue, this.outerHue, hueT);
          circleHue     = (circleHue + 360) % 360;

          this.circles.push({
            angle:    angle,
            radius:   r,
            diameter: fillD,
            hue:      circleHue
          });

          this.silueta.occupy(cx, cy, fillD, paddingRatio);
        }
      }
    }
  }

  // ----------------------------------------------------------
  // _computeBounds
  // Determines the maximum radial extent of the organism
  // (from centre to farthest circle edge).
  // ----------------------------------------------------------
  _computeBounds() {
    this.maxExtent = 0;
    for (let c of this.circles) {
      let extent = c.radius + c.diameter / 2;
      if (extent > this.maxExtent) this.maxExtent = extent;
    }
    this.width  = this.maxExtent * 2;
    this.height = this.maxExtent * 2;

    // Fallback if no circles were placed
    if (this.maxExtent === 0) {
      this.maxExtent = this.designRadius;
      this.width     = this.designRadius * 2;
      this.height    = this.designRadius * 2;
    }
  }

  // ----------------------------------------------------------
  // draw(x, y, size)
  // Static rendering. Renders the bacterium centred at (x, y),
  // scaled so its bounding box fits within the requested size.
  //
  // IMPORTANT: No p5 scale() transform is used — that would
  // pixelate the circles. Instead, each circle's position and
  // diameter is computed at the final pixel size.
  //
  // Only circles are drawn — the silhouette is never visible.
  // ----------------------------------------------------------
  draw(x, y, size) {
    if (this.circles.length === 0) return;

    // Scale factor: maps the design-radius organism into the
    // requested pixel size without any p5 transform
    let s = size / (this.maxExtent * 2);

    noStroke();

    // Draw all circles at their exact pixel positions and sizes
    for (let c of this.circles) {
      let px = x + cos(c.angle) * c.radius * s;
      let py = y + sin(c.angle) * c.radius * s;
      fill(c.hue, 100, 100);
      circle(px, py, c.diameter * s);
    }
  }

  // ----------------------------------------------------------
  // drawAnimated(x, y, size, spatialPeriod, angularAmplitude,
  //              temporalPeriod)
  //
  // Animated rendering with sinusoidal angular deformation.
  // Each circle's angular coordinate is displaced by a sine
  // wave that propagates outward from the centre.
  //
  // Parameters:
  //   spatialPeriod   — radial distance for one full sine cycle
  //   angularAmplitude — max angular displacement (radians)
  //   temporalPeriod  — seconds for one full oscillation
  //
  // The original polar coordinates are never modified — the
  // deformation exists only during rendering.
  // ----------------------------------------------------------
  drawAnimated(x, y, size, spatialPeriod, angularAmplitude, temporalPeriod) {
    if (this.circles.length === 0) return;

    let s = size / (this.maxExtent * 2);
    // Elapsed time in seconds (p5.js millis() returns ms)
    let time = millis() / 1000;

    // Apply per-bacterium individuality to the global parameters.
    // These multipliers were generated once in the constructor and
    // remain constant for the organism's lifetime.
    let effSpatialPeriod  = spatialPeriod  * this.spatialPeriodMultiplier;
    let effTemporalPeriod = temporalPeriod * this.temporalPeriodMultiplier;

    noStroke();

    for (let c of this.circles) {
      // Sinusoidal offset with per-bacterium phase offset,
      // wavelength multiplier, and frequency multiplier.
      // Never touches c.angle or c.radius.
      let offset = sin(
        TWO_PI * c.radius / effSpatialPeriod
        - TWO_PI * time / effTemporalPeriod
        + this.phaseOffset
      ) * angularAmplitude;

      // Deformed angle = original + offset (original preserved)
      let renderedAngle = c.angle + offset;

      let px = x + cos(renderedAngle) * c.radius * s;
      let py = y + sin(renderedAngle) * c.radius * s;
      fill(c.hue, 100, 100);
      circle(px, py, c.diameter * s);
    }
  }
}
