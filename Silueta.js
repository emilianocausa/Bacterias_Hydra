// ============================================================
// Seccion — helper class representing a segment of the silhouette
// contour: either a smooth body arc or an organic appendage.
// ============================================================
class Seccion {
  constructor(apendice, desde, hasta, estrangula, largo) {
    this.apendice = apendice;   // true = appendage, false = body arc
    this.desde = desde;         // start segment index
    this.hasta = hasta;         // end segment index
    this.estrangula = estrangula; // base constriction factor (appendage)
    this.largo = largo;         // extension length (0 = short bump)
  }
}

// ============================================================
// Silueta — procedural organic silhouette used as a mask for
// circle distribution. Rendered white-on-black into an offscreen
// p5.Graphics buffer. Designed to be used by Bacteria.
// ============================================================
class Silueta {
  constructor(radius) {
    this.radius = radius;               // base body radius
    this.bufferSize = ceil(radius * 8); // large margin for long appendages
    this.pg = null;                     // offscreen graphics buffer

    // --- Geometry constants (translated from silueta.pde) ---
    this.arcoGrados = 10;                                  // degrees per segment
    this.f20g = 0.27;                                      // control-point scale
    this.f180g = 2;                                        // tip control-point scale
    this.largoArco = map(this.arcoGrados, 0, 360, 0, TWO_PI * this.radius);
    this.distControl = 0.2333 * this.radius * 0.5;         // arc control distance
    this.cantidad = floor(360 / this.arcoGrados);           // total segments (36)

    this.secciones = []; // ordered list of Seccion objects
  }

  // ----------------------------------------------------------
  // generate
  // Procedurally builds the silhouette contour and renders it
  // into the offscreen buffer. Call once per organism.
  // ----------------------------------------------------------
  generate() {
    this.pg = createGraphics(this.bufferSize, this.bufferSize);
    this.pg.pixelDensity(1);
    this.pg.colorMode(RGB, 255);

    // ---- 1. Build the section list (translated from Processing) ----
    this.secciones = [];
    let aps = [];

    let radial = random(1) < 0.5;

    if (radial) {
      // ---- RADIAL SYMMETRY ----
      let cuantos = floor(random(3, 9));
      let paso = floor(this.cantidad / cuantos);
      let offset = floor(random(paso));
      let anchoBase = floor(random(3, 6));
      let estrangulaBase = random(0.6, 1.3);
      let largoBase = 0;

      if (random(1) < 0.4) {
        largoBase = this.largoArco * anchoBase * random(0.8, 1.25);
      }

      for (let i = 0; i < cuantos; i++) {
        let desde = offset + i * paso;
        let ancho = max(3, anchoBase + floor(random(-1, 2)));
        let hasta = min(desde + ancho, this.cantidad);
        let estrangula = constrain(estrangulaBase + random(-0.15, 0.15), 0.5, 1.4);
        let largo = max(0, largoBase + this.largoArco * random(-0.3, 0.3));

        aps.push(new Seccion(true, desde, hasta, estrangula, largo));
      }
    } else {
      // ---- BILATERAL SYMMETRY ----
      let pares = floor(random(2, 4));
      let ocupado = new Array(this.cantidad).fill(false);

      for (let p = 0; p < pares; p++) {
        let intentos = 0;
        while (intentos < 200) {
          let ancho = floor(random(3, 6));
          let desde = floor(random(0, 18 - ancho));
          let hasta = desde + ancho;
          let desde2 = this.cantidad - hasta;
          let hasta2 = this.cantidad - desde;

          let libre = true;
          for (let i = desde - 1; i <= hasta; i++) {
            if (i >= 0 && i < this.cantidad && ocupado[i]) {
              libre = false;
              break;
            }
          }
          if (libre) {
            for (let i = desde2 - 1; i <= hasta2; i++) {
              if (i >= 0 && i < this.cantidad && ocupado[i]) {
                libre = false;
                break;
              }
            }
          }

          if (libre) {
            for (let i = desde; i < hasta; i++) ocupado[i] = true;
            for (let i = desde2; i < hasta2; i++) ocupado[i] = true;

            let estrangula = random(0.5, 1.4);
            let largo = 0;
            if (random(1) < 0.4) {
              largo = this.largoArco * ancho * random(0.8, 1.25);
            }

            aps.push(new Seccion(true, desde, hasta, estrangula, largo));
            aps.push(new Seccion(true, desde2, hasta2, estrangula, largo));
            break;
          }
          intentos++;
        }
      }

      // Optional central appendage
      if (random(1) < 0.5) {
        let ancho = 3;
        aps.push(new Seccion(
          true,
          18 - floor(ancho / 2),
          18 + floor(ancho / 2) + 1,
          random(0.5, 1.4),
          random(1) < 0.5 ? this.largoArco * random(1.5, 2.0) : 0
        ));
      }
    }

    // ---- Bubble-sort appendages by start index ----
    for (let i = 0; i < aps.length - 1; i++) {
      for (let j = i + 1; j < aps.length; j++) {
        if (aps[j].desde < aps[i].desde) {
          let temp = aps[i];
          aps[i] = aps[j];
          aps[j] = temp;
        }
      }
    }

    // ---- Fill gaps with smooth arc sections ----
    let cursor = 0;
    for (let ap of aps) {
      if (ap.desde > cursor) {
        this.secciones.push(new Seccion(false, cursor, ap.desde, 0, 0));
      }
      this.secciones.push(ap);
      cursor = ap.hasta;
    }

    if (cursor < this.cantidad) {
      this.secciones.push(new Seccion(false, cursor, this.cantidad, 0, 0));
    }

    // ---- 2. Render the silhouette to the offscreen buffer ----
    this._renderToBuffer();
  }

  // ----------------------------------------------------------
  // _renderToBuffer
  // Draws the complete silhouette contour into the p5.Graphics
  // buffer using beginShape / bezierVertex.
  // ----------------------------------------------------------
  _renderToBuffer() {
    let pg = this.pg;
    let cx = this.bufferSize / 2;
    let cy = this.bufferSize / 2;

    pg.background(0, 0, 0);    // black background
    pg.noStroke();
    pg.fill(255, 255, 255);    // white silhouette

    pg.beginShape();

    // Draw each section in order; bezier chain flows continuously
    for (let s of this.secciones) {
      if (s.apendice) {
        this._drawAppendage(pg, cx, cy, s);
      } else {
        this._drawArc(pg, cx, cy, s);
      }
    }

    pg.endShape(CLOSE);

    // Load pixels for fast isInside() / occupy() access
    pg.loadPixels();
  }

  // ----------------------------------------------------------
  // _drawArc
  // Draws a smooth body arc from segment 'desde' to 'hasta'
  // using a sequence of cubic Bézier curves.
  // ----------------------------------------------------------
  _drawArc(pg, cx, cy, s) {
    for (let i = s.desde; i < s.hasta; i++) {
      let alfa = i * radians(this.arcoGrados);
      let beta = (i + 1) * radians(this.arcoGrados);

      let x1 = cx + this.radius * cos(alfa);
      let y1 = cy + this.radius * sin(alfa);
      let x2 = cx + this.radius * cos(beta);
      let y2 = cy + this.radius * sin(beta);

      // Control points tangent to the circle
      let x3 = x1 + this.distControl * cos(alfa + HALF_PI);
      let y3 = y1 + this.distControl * sin(alfa + HALF_PI);
      let x4 = x2 + this.distControl * cos(beta - HALF_PI);
      let y4 = y2 + this.distControl * sin(beta - HALF_PI);

      // First vertex of the entire shape is set here
      if (i === 0) {
        pg.vertex(x1, y1);
      }
      pg.bezierVertex(x3, y3, x4, y4, x2, y2);
    }
  }

  // ----------------------------------------------------------
  // _drawAppendage
  // Draws an organic appendage using cubic Bézier curves.
  // Controls constriction (estrangula) and length (largo).
  // ----------------------------------------------------------
  _drawAppendage(pg, cx, cy, s) {
    let alfa = s.desde * radians(this.arcoGrados);
    let beta = s.hasta * radians(this.arcoGrados);
    let radio2 = this.largoArco * s.estrangula;

    // ---- Body anchor points ----
    let x1 = cx + this.radius * cos(alfa);
    let y1 = cy + this.radius * sin(alfa);
    let x2 = cx + this.radius * cos(beta);
    let y2 = cy + this.radius * sin(beta);

    // ---- Points at the base of the appendage (constriction) ----
    let xa2 = x1 + radio2 * cos(alfa) + radio2 * cos(alfa + HALF_PI);
    let ya2 = y1 + radio2 * sin(alfa) + radio2 * sin(alfa + HALF_PI);

    let xa3 = x1 + radio2 * 2 * this.f20g * cos(alfa + HALF_PI);
    let ya3 = y1 + radio2 * 2 * this.f20g * sin(alfa + HALF_PI);

    let xa4 = xa2 + radio2 * 2 * this.f20g * cos(alfa + PI);
    let ya4 = ya2 + radio2 * 2 * this.f20g * sin(alfa + PI);

    let xb2 = x2 + radio2 * cos(beta) + radio2 * cos(beta - HALF_PI);
    let yb2 = y2 + radio2 * sin(beta) + radio2 * sin(beta - HALF_PI);

    // ---- Start vertex if this is the first section ----
    if (s.desde === 0) {
      pg.vertex(x1, y1);
    }

    // Transition from body to appendage base
    pg.bezierVertex(xa3, ya3, xa4, ya4, xa2, ya2);

    if (s.largo === 0) {
      // ---- Short bump ----
      let radio3 = dist(xa2, ya2, xb2, yb2) * 0.5;

      let xb3 = xa2 + radio3 * 2 * this.f180g * cos(alfa);
      let yb3 = ya2 + radio3 * 2 * this.f180g * sin(alfa);
      let xb4 = xb2 + radio3 * 2 * this.f180g * cos(beta);
      let yb4 = yb2 + radio3 * 2 * this.f180g * sin(beta);

      pg.bezierVertex(xb3, yb3, xb4, yb4, xb2, yb2);
    } else {
      // ---- Elongated appendage ----
      let xd1 = xa2 + s.largo * cos(alfa);
      let yd1 = ya2 + s.largo * sin(alfa);
      let xd2 = xb2 + s.largo * cos(beta);
      let yd2 = yb2 + s.largo * sin(beta);

      // Neck control points
      let anguloTan = atan2(yb2 - ya2, xb2 - xa2);
      let xcu1 = xa2 + s.largo * 0.75 * cos(anguloTan - HALF_PI);
      let ycu1 = ya2 + s.largo * 0.75 * sin(anguloTan - HALF_PI);
      let xcu2 = xb2 + s.largo * 0.75 * cos(anguloTan - HALF_PI);
      let ycu2 = yb2 + s.largo * 0.75 * sin(anguloTan - HALF_PI);

      let radio3 = dist(xd1, yd1, xd2, yd2) * 0.5;
      let xb3 = xd1 + radio3 * 2 * this.f180g * cos(alfa);
      let yb3 = yd1 + radio3 * 2 * this.f180g * sin(alfa);
      let xb4 = xd2 + radio3 * 2 * this.f180g * cos(beta);
      let yb4 = yd2 + radio3 * 2 * this.f180g * sin(beta);

      // Neck
      pg.bezierVertex(xa2, ya2, xd1, yd1, xd1, yd1);

      // Tip
      pg.bezierVertex(xb3, yb3, xb4, yb4, xd2, yd2);

      // Back down
      pg.bezierVertex(xd2, yd2, xb2, yb2, xb2, yb2);
    }

    // Return to body contour
    let xc3 = xb2 + radio2 * 2 * this.f20g * cos(beta + PI);
    let yc3 = yb2 + radio2 * 2 * this.f20g * sin(beta + PI);
    let xc4 = x2 + radio2 * 2 * this.f20g * cos(beta - HALF_PI);
    let yc4 = y2 + radio2 * 2 * this.f20g * sin(beta - HALF_PI);

    pg.bezierVertex(xc3, yc3, xc4, yc4, x2, y2);
  }

  // ----------------------------------------------------------
  // isInside(x, y)
  // Check whether a point (in silhouette-local coordinates,
  // where (0,0) is centre) falls within the white silhouette.
  // Returns true if the pixel belongs to the white region.
  // ----------------------------------------------------------
  isInside(x, y) {
    let bx = floor(x + this.bufferSize / 2);
    let by = floor(y + this.bufferSize / 2);

    if (bx < 0 || bx >= this.bufferSize || by < 0 || by >= this.bufferSize) {
      return false;
    }

    let index = (by * this.bufferSize + bx) * 4;
    // White = pixel value > 128 in the red channel
    return this.pg.pixels[index] > 128;
  }

  // ----------------------------------------------------------
  // occupy(x, y, diameter, paddingRatio)
  // Mark a circular region in the buffer as occupied (black) so
  // subsequent isInside() calls return false for that area.
  // This prevents circles from overlapping during distribution.
  // paddingRatio controls the gap: the reserved radius is
  // diameter/2 + diameter * paddingRatio, so the gap between
  // adjacent circles is 2 * paddingRatio * diameter.
  // ----------------------------------------------------------
  occupy(x, y, diameter, paddingRatio = 0.04) {
    let cx = x + this.bufferSize / 2;
    let cy = y + this.bufferSize / 2;
    let r = diameter / 2 + diameter * abs(paddingRatio);

    let minBX = max(0, floor(cx - r));
    let maxBX = min(this.bufferSize - 1, floor(cx + r));
    let minBY = max(0, floor(cy - r));
    let maxBY = min(this.bufferSize - 1, floor(cy + r));

    for (let by = minBY; by <= maxBY; by++) {
      for (let bx = minBX; bx <= maxBX; bx++) {
        let dx = bx - cx;
        let dy = by - cy;
        if (dx * dx + dy * dy <= r * r) {
          let index = (by * this.bufferSize + bx) * 4;
          this.pg.pixels[index]     = 0; // R
          this.pg.pixels[index + 1] = 0; // G
          this.pg.pixels[index + 2] = 0; // B
          // Alpha stays at 255
        }
      }
    }
  }
}
