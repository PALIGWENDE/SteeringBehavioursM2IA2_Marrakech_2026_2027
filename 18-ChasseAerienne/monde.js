// Le décor fixe (fonctions de dessin, pas de classe) : le ciel (grande sphère texturée centrée
// sur la caméra, dégradé et nuages lointains) et la campagne vue d'avion (champs, forêts,
// routes, lac), calculés une seule fois.

let cacheMonde = {};

function textureCiel() {
  if (!cacheMonde.ciel) {
    let g = createGraphics(1024, 512);
    g.pixelDensity(1);
    g.noStroke();
    let haut = color(40, 100, 190);
    let horizon = color(200, 225, 245);
    for (let y = 0; y < g.height; y++) {
      let v = y / g.height;
      g.fill(v < 0.5 ? lerpColor(haut, horizon, pow(v / 0.5, 1.5)) : color(125, 155, 115));
      g.rect(0, y, g.width, 1);
    }
    for (let i = 0; i < 50; i++) {
      let x = random(g.width);
      let y = random(g.height * 0.2, g.height * 0.47);
      for (let k = 0; k < 6; k++) {
        g.fill(255, 255, 255, 45);
        g.ellipse(x + random(-50, 50), y + random(-6, 6), random(60, 130), random(10, 20));
      }
    }
    cacheMonde.ciel = g;
  }
  return cacheMonde.ciel;
}

function dessinerCiel(oeil) {
  push();
  noStroke();
  translate(oeil.x, oeil.y, oeil.z);
  rotateX(-HALF_PI);
  texture(textureCiel());
  sphere(15000, 24, 16);
  pop();
}

function textureSol() {
  if (!cacheMonde.sol) {
    let g = createGraphics(1024, 1024);
    g.pixelDensity(1);
    g.noStroke();
    g.background(95, 140, 70);
    // patchwork de champs
    for (let i = 0; i < 260; i++) {
      g.fill(random([[120, 160, 70], [170, 160, 90], [90, 130, 60], [140, 170, 90], [190, 175, 110], [70, 110, 55]]));
      g.rect(random(1024), random(1024), random(30, 90), random(30, 90));
    }
    // forêts
    for (let i = 0; i < 900; i++) {
      g.fill(40, random(80, 110), 45);
      g.circle(random(1024), random(1024), random(4, 10));
    }
    // lac et routes
    g.fill(60, 120, 170);
    g.ellipse(700, 300, 180, 110);
    g.stroke(160, 150, 140);
    g.strokeWeight(4);
    g.noFill();
    g.bezier(0, 600, 300, 500, 600, 800, 1024, 650);
    g.bezier(400, 0, 450, 400, 300, 700, 380, 1024);
    cacheMonde.sol = g;
  }
  return cacheMonde.sol;
}

function dessinerSol(boite) {
  push();
  noStroke();
  // grande plaine unie jusqu'à l'horizon, puis la campagne détaillée par-dessus
  translate(boite.x + boite.l / 2, boite.y + boite.p / 2, -3);
  fill(105, 145, 85);
  plane(60000, 60000);
  translate(0, 0, 3);
  texture(textureSol());
  plane(boite.l + 6000, boite.p + 6000);
  pop();
}
