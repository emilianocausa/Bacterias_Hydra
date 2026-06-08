

class Silueta {

  float radio;
  float arcoGrados;
  float f20g;//0.2333;
  float f180g;
  float largoArco;
  float distControl;
  int cantidad;
  ArrayList<Seccion> secciones;
  boolean versionExtragulada = false;

  Silueta( float radio_ ) {
    radio = radio_;
    arcoGrados = 10;
    f20g = 0.27;//0.2333;
    f180g = 2;
    largoArco = map( arcoGrados, 0, 360, 0, TWO_PI*radio);
    distControl = 0.2333 * radio * 0.5;
    cantidad = int(360/arcoGrados);
  }

  void dibujarApendice(int desde, int hasta, float extrangula  ) {
    dibujarApendice(desde, hasta, extrangula, 0 );
  }

  void dibujarApendice(int desde, int hasta, float extrangula, float largo ) {
    
    float alfa = desde * radians(arcoGrados);
    float beta = hasta * radians(arcoGrados);

    float radio2 = largoArco * extrangula;

    //float radio3 = largoArco * (hasta-desde) - radio2*2;

    float x1 = width/2 + radio * cos( alfa );
    float y1 = height/2 + radio * sin( alfa );

    float xa2 = x1 + radio2 * cos( alfa ) + radio2 * cos( alfa + HALF_PI );
    float ya2 = y1 + radio2 * sin( alfa ) + radio2 * sin( alfa + HALF_PI );

    float xa3 = x1 + radio2 * 2 * f20g * cos( alfa + HALF_PI );
    float ya3 = y1 + radio2 * 2 * f20g * sin( alfa + HALF_PI );

    float xa4 = xa2 + radio2 * 2 * f20g * cos( alfa + PI );
    float ya4 = ya2 + radio2 * 2 * f20g * sin( alfa + PI );

    float x2 = width/2 + radio * cos( beta );
    float y2 = height/2 + radio * sin( beta );

    float xb2 = x2 + radio2 * cos( beta ) + radio2 * cos( beta - HALF_PI );
    float yb2 = y2 + radio2 * sin( beta ) + radio2 * sin( beta - HALF_PI );


    if ( desde==0 ) {
      vertex(x1, y1);
    }

    bezierVertex(xa3, ya3, xa4, ya4, xa2, ya2);

    if ( largo == 0 ) {
      float radio3 = dist( xa2, ya2, xb2, yb2 ) * 0.5;

      float xb3  = xa2 + radio3 * 2 * f180g * cos( alfa );
      float yb3  = ya2 + radio3 * 2 * f180g * sin( alfa );

      float xb4  = xb2 + radio3 * 2 * f180g * cos( beta );
      float yb4  = yb2 + radio3 * 2 * f180g * sin( beta );

      bezierVertex(xb3, yb3, xb4, yb4, xb2, yb2);
      
    } else {
      
      float xd1 = xa2 + largo * cos( alfa );
      float yd1 = ya2 + largo * sin( alfa );

      float xd2 = xb2 + largo * cos( beta );
      float yd2 = yb2 + largo * sin( beta );
      //bezierVertex( xd1, yd1, xd2, yd2, xd2, yd2 );
      float radio3 = dist( xd1, yd1, xd2, yd2 ) * 0.5;
      
      float anguloTan = atan2( yb2-ya2 , xb2-xa2 );
      
      //puntos de control del cuello
      float xcu1 = xa2 + largo * 0.75 * cos( anguloTan - HALF_PI );
      float ycu1 = ya2 + largo * 0.75 * sin( anguloTan - HALF_PI );

      float xcu2 = xb2 + largo * 0.75 * cos( anguloTan - HALF_PI );
      float ycu2 = yb2 + largo * 0.75 * sin( anguloTan - HALF_PI );

      float xb3  = xd1 + radio3 * 2 * f180g * cos( alfa );
      float yb3  = yd1 + radio3 * 2 * f180g * sin( alfa );

      float xb4  = xd2 + radio3 * 2 * f180g * cos( beta );
      float yb4  = yd2 + radio3 * 2 * f180g * sin( beta );
      
      float xt1 = lerp( xa2 , xd1 , 0.5 );
      float yt1 = lerp( ya2 , yd1 , 0.5 );

      float xt2 = lerp( xd2 , xb2 , 0.5 );
      float yt2 = lerp( yd2 , yb2 , 0.5 );

      if( versionExtragulada ){
        bezierVertex( xcu1, ycu1, xt1, yt1, xd1, yd1 );
      }else{
        bezierVertex( xa2, ya2, xd1, yd1, xd1, yd1 );
      }
      
      bezierVertex( xb3, yb3, xb4, yb4, xd2, yd2 );

      if( versionExtragulada ){
        bezierVertex( xt2, yt2, xcu2, ycu2, xb2, yb2 );
      }else{
        bezierVertex( xd2, yd2, xb2, yb2, xb2, yb2 );
      }
      
    }

    float xc3  = xb2 +  radio2 * 2 * f20g * cos( beta + PI);
    float yc3  = yb2 +  radio2 * 2 * f20g * sin( beta + PI );

    float xc4  = x2 +  radio2 * 2 * f20g * cos( beta-HALF_PI );
    float yc4  = y2 +  radio2 * 2 * f20g * sin( beta-HALF_PI );

    bezierVertex(xc3, yc3, xc4, yc4, x2, y2);

    //ellipse( x1 , y1 , 20 , 20 );
    //ellipse( xa2 , ya2 , 20 , 20 );
    //ellipse( xb2 , yb2 , 20 , 20 );
    //ellipse( xc3 , yc3 , 10 , 10 );
    //ellipse( xb2 , yb2 , 20 , 20 );
    //ellipse( xb4 , yb4 , 10 , 10 );
  }

  void dibujarArco( int desde, int hasta ) {
    for ( int i=desde; i<hasta; i++ ) {//cantidad-1 ; i++ ){
      float alfa = i*radians(arcoGrados);
      float beta = (i+1)*radians(arcoGrados);

      float x1 = width/2 + radio * cos( alfa );
      float y1 = height/2 + radio * sin( alfa );

      float x2 = width/2 + radio * cos( beta );
      float y2 = height/2 + radio * sin( beta );

      float x3 = x1 + distControl * cos( alfa+HALF_PI );
      float y3 = y1 + distControl * sin( alfa+HALF_PI );

      float x4 = x2 + distControl * cos( beta-HALF_PI );
      float y4 = y2 + distControl * sin( beta-HALF_PI );

      if ( i==0 ) {
        vertex(x1, y1);
      }
      bezierVertex(x3, y3, x4, y4, x2, y2);
      //bezier(x1, y1, x3, y3, x4, y4, x2, y2);
      //line( width/2, height/2, x1, y1 );
    }
  }


  void generar() {

    secciones = new ArrayList<Seccion>();

    ArrayList<Seccion> aps =
      new ArrayList<Seccion>();

    //--------------------------------------------------
    // tipo de organismo
    //--------------------------------------------------

    boolean radial =
      random(1) < 0.5;

    //--------------------------------------------------
    // SIMETRIA RADIAL
    //--------------------------------------------------

    if (radial) {

      int cuantos =
        int(random(3, 9));

      int paso =
        cantidad / cuantos;

      int offset =
        int(random(paso));

      int anchoBase =
        int(random(3, 6));

      float estrangulaBase =
        random(0.6, 1.3);

      float largoBase = 0;

      if (random(1) < 0.4) {

        largoBase =
          largoArco *
          anchoBase *
          random(0.8, 2.5);
      }

      for (int i=0; i<cuantos; i++) {

        int desde =
          offset + i*paso;

        int ancho =
          max(
          3,
          anchoBase +
          int(random(-1, 2))
          );

        int hasta =
          min(
          desde + ancho,
          cantidad
          );

        float estrangula =
          constrain(
          estrangulaBase +
          random(-0.15, 0.15),
          0.5,
          1.4
          );

        float largo =
          max(
          0,
          largoBase +
          largoArco *
          random(-0.3, 0.3)
          );

        aps.add(

          new Seccion(
          true,
          desde,
          hasta,
          estrangula,
          largo
          )

          );
      }
    }

    //--------------------------------------------------
    // SIMETRIA BILATERAL
    //--------------------------------------------------

    else {

      int pares =
        int(random(2, 4));

      boolean[] ocupado =
        new boolean[cantidad];

      for (int p=0; p<pares; p++) {

        int intentos = 0;

        while (intentos < 200) {

          int ancho =
            int(random(3, 6));

          int desde =
            int(random(0, 18-ancho));

          int hasta =
            desde + ancho;

          int desde2 =
            cantidad - hasta;

          int hasta2 =
            cantidad - desde;

          boolean libre = true;

          for (int i=desde-1; i<=hasta; i++) {

            if (
              i>=0 &&
              i<cantidad &&
              ocupado[i]
              ) {

              libre = false;
              break;
            }
          }

          for (int i=desde2-1; i<=hasta2; i++) {

            if (
              i>=0 &&
              i<cantidad &&
              ocupado[i]
              ) {

              libre = false;
              break;
            }
          }

          if (libre) {

            for (int i=desde; i<hasta; i++) {
              ocupado[i] = true;
            }

            for (int i=desde2; i<hasta2; i++) {
              ocupado[i] = true;
            }

            float estrangula =
              random(0.5, 1.4);

            float largo = 0;

            if (random(1) < 0.4) {

              largo =
                largoArco *
                ancho *
                random(0.8, 2.5);
            }

            aps.add(

              new Seccion(
              true,
              desde,
              hasta,
              estrangula,
              largo
              )

              );

            aps.add(

              new Seccion(
              true,
              desde2,
              hasta2,
              estrangula,
              largo
              )

              );

            break;
          }

          intentos++;
        }
      }

      //------------------------------------------------
      // apéndice central opcional
      //------------------------------------------------

      if (random(1) < 0.5) {

        int ancho = 3;

        aps.add(

          new Seccion(
          true,
          18-ancho/2,
          18+ancho/2+1,
          random(0.5, 1.4),
          random(1) < 0.5 ?
          largoArco *
          random(1.5, 4.0)
          : 0
          )

          );
      }
    }

    //--------------------------------------------------
    // BUBBLE SORT
    //--------------------------------------------------

    for (int i=0; i<aps.size()-1; i++) {

      for (int j=i+1; j<aps.size(); j++) {

        if (
          aps.get(j).desde <
          aps.get(i).desde
          ) {

          Seccion temp =
            aps.get(i);

          aps.set(
            i,
            aps.get(j)
            );

          aps.set(
            j,
            temp
            );
        }
      }
    }

    //--------------------------------------------------
    // ARCOS INTERMEDIOS
    //--------------------------------------------------

    int cursor = 0;

    for (int i=0; i<aps.size(); i++) {

      Seccion ap =
        aps.get(i);

      if (ap.desde > cursor) {

        secciones.add(

          new Seccion(
          false,
          cursor,
          ap.desde,
          0,
          0
          )

          );
      }

      secciones.add(ap);

      cursor = ap.hasta;
    }

    //--------------------------------------------------
    // ARCO FINAL
    //--------------------------------------------------

    if (cursor < cantidad) {

      secciones.add(

        new Seccion(
        false,
        cursor,
        cantidad,
        0,
        0
        )

        );
    }
  }

  void dibujar() {

    beginShape();

    for (Seccion s : secciones) {

      if (s.apendice) {

        dibujarApendice(
          s.desde,
          s.hasta,
          s.estrangula,
          s.largo
          );
      } else {

        dibujarArco(
          s.desde,
          s.hasta
          );
      }
    }

    endShape(CLOSE);
  }

}

class Seccion {

  boolean apendice;

  int desde;
  int hasta;

  float estrangula;

  float largo;

  Seccion(
    boolean apendice,
    int desde,
    int hasta,
    float estrangula,
    float largo
    ) {

    this.apendice = apendice;

    this.desde = desde;
    this.hasta = hasta;

    this.estrangula = estrangula;

    this.largo = largo;
  }
}
