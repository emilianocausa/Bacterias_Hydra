class RadialDots {

  constructor(x, y, d0, dMin, innerRadius, outerRadius, spacing, colStart, colEnd, randomFactor = 0){

    this.cx = x;
    this.cy = y;

    this.d0 = d0;
    this.dMin = dMin;

    this.innerRadius = innerRadius;   // nuevo
    this.outerRadius = outerRadius;   // nuevo

    this.spacing = spacing;
    this.randomFactor = randomFactor;

    this.colStart = colStart;
    this.colEnd = colEnd;

    this.rings = [];
    this.currentRing = 0;
    this.currentIndex = 0;

    this._buildRings();
  }

  // ------------------------------------
  // DIÁMETRO SEGÚN RADIO
  // ------------------------------------
  _getDiameter(r){

    if(r < this.innerRadius){
      let t = r / this.innerRadius;
      return lerp(this.d0, this.dMin, t);
    } else {
      return this.dMin;
    }
  }

  // ------------------------------------
  // PRECALCULO DE ANILLOS
  // ------------------------------------
  _buildRings(){

    let r = 0;

    while(r < this.outerRadius){

      let d = this._getDiameter(r);

      let nextD = this._getDiameter(r + 1);

      let spacingVar = this.spacing * this.randomFactor;
      let localSpacing = this.spacing + random(-spacingVar, spacingVar);

      let dr = (d/2 + nextD/2 + localSpacing);

      let circumference = TWO_PI * r;
      let count = max(1, floor(circumference / (d + this.spacing)));

      this.rings.push({
        r: r,
        d: d,
        count: count
      });

      r += dr;
    }
  }

  // ------------------------------------
  // GENERACIÓN PROGRESIVA
  // ------------------------------------
/*generar(pg, layer, n){

  for(let k=0; k<n; k++){

    if(this.currentLine >= this.lineCount) return;

    let half = (this.lineCount - 1) / 2;
    let lineIndex = this.currentLine - half;

    let offsetS = (this.currentLine % 2 === 0) ? 0 : this.dotSpacing * 0.5;

    let s = this.currentS + offsetS;

    if(s > this.totalLength){
      s -= this.totalLength;
    }

    let frame = this._getFrameAtLength(s);

    let offset = lineIndex * this.lineSpacing;

    let pos = p5.Vector.add(
      frame.pos,
      p5.Vector.mult(frame.normal, offset)
    );

    let tLine = this.currentLine / (this.lineCount - 1);

    let d = lerp(this.dStart, this.dEnd, tLine);
    let col = lerpColor(this.colStart, this.colEnd, tLine);

    // jitter
    if(this.randomFactor > 0){

      let jitterAmount = d * this.randomFactor;

      let jitter = p5.Vector.random2D()
        .mult(random(-jitterAmount, jitterAmount));

      pos.add(jitter);
    }

    if(this._canDraw(pg, pos.x, pos.y)){

      // 🔥 en vez de dibujar → crear objeto
      layer.add(new Dot(pos.x, pos.y, d, col));

      this._occupy(pg, pos.x, pos.y, d);
    }

    this.currentS += this.dotSpacing;

    if(this.currentS >= this.totalLength){
      this.currentS = 0;
      this.currentLine++;
    }
  }
}*/

    generar(pg,layer, n){

    for(let k=0; k<n; k++){

      if(this.currentRing >= this.rings.length) return;

      let ring = this.rings[this.currentRing];

      // centro
      if(ring.r === 0){

        if(this._canDraw(pg, this.cx, this.cy)){
          this._drawCircle(this.cx, this.cy, ring.d, 0);
          this._occupy(pg, this.cx, this.cy, ring.d);
        }

        this.currentRing++;
        this.currentIndex = 0;
        continue;
      }

      let angle = TWO_PI * this.currentIndex / ring.count;

      let x = this.cx + cos(angle) * ring.r;
      let y = this.cy + sin(angle) * ring.r;

      // t ahora relativo al radio total
      // let t = ring.r / this.outerRadius;
      let t = constrain(ring.r / this.innerRadius, 0, 1);


      if(this._canDraw(pg, x, y)){

      //  layer.add(new Dot(pos.x, pos.y, d, col));

// ACA HAY QUE REVIsar
        let col = lerpColor(this.colStart, this.colEnd, t);
        layer.add(new Dot(x, y, ring.d, col)); 

        // this._drawCircle(x, y, ring.d, t);
        this._occupy(pg, x, y, ring.d);
      }

      this.currentIndex++;

      if(this.currentIndex >= ring.count){
        this.currentIndex = 0;
        this.currentRing++;
      }
    }
  }

  // ------------------------------------
  _canDraw(pg, x, y){

    let px = floor(x);
    let py = floor(y);

    if(px < 0 || px >= pg.width || py < 0 || py >= pg.height){
      return false;
    }

    let col = pg.get(px, py);
    return col[0] < 10;
  }

  // ------------------------------------
  _occupy(pg, x, y, d){

    pg.noStroke();
    pg.fill(255);

    let r = d * 0.7 + this.spacing;

    pg.circle(x, y, r*2);
  }

  // ------------------------------------
  _drawCircle(x, y, d, t){

    let c = lerpColor(this.colStart, this.colEnd, t);
    fill(c);
    noStroke();

    circle(x, y, d);
  }
}
