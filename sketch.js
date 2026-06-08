// ============================================================
// sketch.js — main entry point for the procedural bacteria demo
// ============================================================

let bacteria = [];

// ---- Animation parameters for the sinusoidal deformation ----
let spatialPeriod = 480;       // radial distance for one sine cycle (pixels)
let angularAmplitude = Math.PI / 20.; // max angular displacement (±15°)
let temporalPeriod = 4;        // seconds per full oscillation

// ------------------------------------------------------------
// setup
// Creates a collection of bacteria with random parameters.
// ------------------------------------------------------------
function setup() {
  createCanvas(windowWidth, windowHeight);
  // HSB: hue 0-360, saturation 0-100, brightness 0-100
  colorMode(HSB, 360, 100, 100, 100);

  // Generate a population of bacteria
  let count = floor(random(6, 12));
  for (let i = 0; i < count; i++) {
    bacteria.push(new Bacteria(random(60, 180)));
  }
}

// ------------------------------------------------------------
// draw
// Renders all bacteria with animated sinusoidal deformation.
// ------------------------------------------------------------
function draw() {
  // Dark navy background
  background(0, 0, 5);

  // Arrange bacteria in a grid with slight random offsets
  let cols = ceil(sqrt(bacteria.length));
  let rows = ceil(bacteria.length / cols);
  let cellW = width / cols;
  let cellH = height / rows;

  for (let i = 0; i < bacteria.length; i++) {
    let col = i % cols;
    let row = floor(i / cols);
    // Fixed positions (only random once) — use a seeded approach
    // by using the index as seed for predictable placement
    let angleOff = i * 1.7;
    let radOff = i * 0.3;
    let xOff = cos(angleOff) * cellW * 0.08;
    let yOff = sin(angleOff) * cellH * 0.08;
    let x = cellW * (col + 0.5) + xOff;
    let y = cellH * (row + 0.5) + yOff;
    let size = min(cellW, cellH) * 0.55;

    // Use the animated renderer with sinusoidal deformation
    bacteria[i].drawAnimated(x, y, size, spatialPeriod, angularAmplitude, temporalPeriod);
  }
}

// ------------------------------------------------------------
// windowResized
// ------------------------------------------------------------
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
