// Ciel et campagne autour de la ville (décor fixe, pas de classe : seulement des fonctions).
// Le ciel est une grande sphère texturée (dégradé, nuages ou étoiles et lune) centrée sur la
// caméra ; la campagne est un grand plan d'herbe sous la ville.

let texturesCiel = {};
let textureHerbe = null;

function textureCiel(nuit) {
  let cle = nuit ? 'nuit' : 'jour';
  if (texturesCiel[cle]) {
    return texturesCiel[cle];
  }
  let g = createGraphics(1024, 512);
  g.pixelDensity(1);
  g.noStroke();
  // dégradé vertical : haut du ciel (v = 0) -> horizon (v = 0,5) -> sous l'horizon
  let haut = nuit ? color(5, 8, 25) : color(70, 130, 210);
  let horizon = nuit ? color(30, 35, 70) : color(205, 225, 240);
  for (let y = 0; y < g.height; y++) {
    let v = y / g.height;
    g.fill(v < 0.5 ? lerpColor(haut, horizon, pow(v / 0.5, 1.6)) : horizon);
    g.rect(0, y, g.width, 1);
  }
  if (nuit) {
    // étoiles et lune
    for (let i = 0; i < 500; i++) {
      g.fill(255, 255, 255, random(80, 255));
      g.circle(random(g.width), random(g.height * 0.45), random(0.8, 2.2));
    }
    g.fill(240, 240, 220);
    g.circle(g.width * 0.3, g.height * 0.18, 40);
    g.fill(5, 8, 25);
    g.circle(g.width * 0.3 + 12, g.height * 0.18 - 6, 36);
  } else {
    // nuages
    for (let i = 0; i < 40; i++) {
      let x = random(g.width);
      let y = random(g.height * 0.15, g.height * 0.45);
      for (let k = 0; k < 6; k++) {
        g.fill(255, 255, 255, 50);
        g.ellipse(x + random(-50, 50), y + random(-8, 8), random(60, 130), random(14, 26));
      }
    }
  }
  texturesCiel[cle] = g;
  return g;
}

function dessinerCiel(oeil, nuit) {
  push();
  noStroke();
  translate(oeil.x, oeil.y, oeil.z);
  // les pôles de sphere() sont sur l'axe y : on les remet sur l'axe z (le haut)
  rotateX(-HALF_PI);
  texture(textureCiel(nuit));
  sphere(9000, 24, 16);
  pop();
}

function dessinerCampagne(centre, nuit) {
  if (textureHerbe === null) {
    let g = createGraphics(256, 256);
    g.pixelDensity(1);
    g.noStroke();
    g.background(85, 125, 60);
    for (let i = 0; i < 2500; i++) {
      g.fill(random(60, 110), random(105, 150), random(40, 70), 160);
      g.rect(random(256), random(256), 2, 2);
    }
    textureHerbe = g;
  }
  push();
  noStroke();
  translate(centre.x, centre.y, -1.5);
  texture(textureHerbe);
  if (nuit) {
    tint(90, 100, 130);
  }
  plane(16000, 16000);
  pop();
}
