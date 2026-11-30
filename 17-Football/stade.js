// Le stade (décor fixe : seulement des fonctions de dessin, pas de classe) : pelouse rayée
// avec les lignes, bandes avec panneaux publicitaires, buts avec filets, pylônes
// d'éclairage, sol autour. Les textures sont calculées une seule fois (cache).

let cacheStade = {};

function textureBallon() {
  if (!cacheStade.ballon) {
    let g = createGraphics(64, 32);
    g.pixelDensity(1);
    g.background(250);
    g.noStroke();
    g.fill(25);
    [[8, 8], [24, 20], [40, 8], [56, 20], [16, 28], [48, 28], [32, 4]].forEach(([x, y]) => g.circle(x, y, 9));
    cacheStade.ballon = g;
  }
  return cacheStade.ballon;
}

function texturePelouse(match) {
  if (!cacheStade.pelouse) {
    let L = match.L;
    let W = match.W;
    let g = createGraphics(L, W);
    g.pixelDensity(1);
    g.noStroke();
    // bandes de tonte
    for (let k = 0; k < 10; k++) {
      g.fill(k % 2 === 0 ? color(58, 140, 62) : color(66, 152, 70));
      g.rect(k * L / 10, 0, L / 10, W);
    }
    for (let i = 0; i < 4000; i++) {
      g.fill(40, random(110, 160), 45, 60);
      g.rect(random(L), random(W), 2, 2);
    }
    // lignes
    g.noFill();
    g.stroke(245);
    g.strokeWeight(3);
    g.rect(2, 2, L - 4, W - 4);
    g.line(L / 2, 0, L / 2, W);
    g.circle(L / 2, W / 2, 140);
    [0, L].forEach((x) => {
      let s = x === 0 ? 1 : -1;
      g.rect(min(x, x + s * 110), W / 2 - 110, 110, 220);
      g.rect(min(x, x + s * 40), W / 2 - 70, 40, 140);
      g.arc(x, 0, 30, 30, x === 0 ? 0 : HALF_PI, x === 0 ? HALF_PI : PI);
      g.arc(x, W, 30, 30, x === 0 ? -HALF_PI : PI, x === 0 ? 0 : -HALF_PI);
    });
    g.noStroke();
    g.fill(245);
    g.circle(L / 2, W / 2, 8);
    g.circle(80, W / 2, 7);
    g.circle(L - 80, W / 2, 7);
    cacheStade.pelouse = g;
  }
  return cacheStade.pelouse;
}

function texturePanneau() {
  if (!cacheStade.panneau) {
    let g = createGraphics(1024, 32);
    g.pixelDensity(1);
    let couleurs = [[20, 40, 120], [180, 20, 40], [20, 110, 60], [30, 30, 35]];
    let textes = ['MARRAKECH EMSI', 'STEERING BEHAVIORS', 'CRAIG REYNOLDS', 'p5.js'];
    for (let k = 0; k < 4; k++) {
      g.noStroke();
      g.fill(...couleurs[k]);
      g.rect(k * 256, 0, 256, 32);
      g.fill(255);
      g.textAlign(CENTER, CENTER);
      g.textStyle(BOLD);
      g.textSize(17);
      g.text(textes[k], k * 256 + 128, 17);
    }
    cacheStade.panneau = g;
  }
  return cacheStade.panneau;
}

function textureFoule() {
  if (!cacheStade.foule) {
    let g = createGraphics(512, 32);
    g.pixelDensity(1);
    g.background(45, 45, 55);
    g.noStroke();
    for (let x = 3; x < 512; x += 7) {
      for (let y = 4; y < 32; y += 9) {
        let maillot = random() < 0.5 ? color(40, 90, 220) : (random() < 0.7 ? color(215, 40, 50) : color(random(255), random(255), random(255)));
        g.fill(maillot);
        g.rect(x - 2.5, y + 2, 5, 5);
        g.fill(random(150, 230), random(110, 180), random(80, 140));
        g.circle(x, y, 4);
      }
    }
    cacheStade.foule = g;
  }
  return cacheStade.foule;
}

function dessinerStade(match) {
  let L = match.L;
  let W = match.W;
  push();
  noStroke();
  // sol autour du terrain (piste) puis pelouse
  push();
  translate(L / 2, W / 2, -1);
  fill(70, 72, 80);
  plane(L + 700, W + 700);
  pop();
  push();
  translate(L / 2, W / 2, -0.4);
  texture(texturePelouse(match));
  plane(L + 2, W + 2);
  pop();
  // bandes avec panneaux publicitaires
  let h = 14;
  [[L / 2, -6, L, 0], [L / 2, W + 6, L, 0], [-6, W / 4 - 18, W / 2 - 112, HALF_PI], [-6, 3 * W / 4 + 18, W / 2 - 112, HALF_PI],
    [L + 6, W / 4 - 18, W / 2 - 112, HALF_PI], [L + 6, 3 * W / 4 + 18, W / 2 - 112, HALF_PI]].forEach(([x, y, longueur, angle]) => {
    push();
    translate(x, y, h / 2);
    rotateZ(angle);
    fill(240);
    box(longueur, 4, h);
    translate(0, 0, 0);
    // face tournée vers -y : on la retourne pour que le texte ne soit pas en miroir
    push();
    translate(0, -2.2, 0);
    rotateZ(PI);
    rotateX(-HALF_PI);
    texture(texturePanneau());
    plane(longueur, h);
    pop();
    push();
    translate(0, 2.2, 0);
    rotateX(-HALF_PI);
    texture(texturePanneau());
    plane(longueur, h);
    pop();
    pop();
  });
  // buts
  [0, L].forEach((x) => dessinerBut(match, x, x === 0 ? -1 : 1));
  // pylônes d'éclairage
  [[-140, -120], [L + 140, -120], [-140, W + 120], [L + 140, W + 120]].forEach(([x, y]) => {
    push();
    translate(x, y, 150);
    rotateX(HALF_PI);
    fill(150, 155, 165);
    cylinder(4, 300, 8, 1);
    pop();
    push();
    translate(x, y, 305);
    emissiveMaterial(255, 255, 230);
    fill(255, 255, 240);
    box(40, 10, 24);
    pop();
  });
  pop();
}

function dessinerBut(match, x, cote) {
  let W = match.W;
  let demi = match.largeurBut / 2;
  let h = match.hauteurBut;
  let profondeur = 35;
  push();
  noStroke();
  fill(255);
  // poteaux et barre
  [-demi, demi].forEach((dy) => {
    push();
    translate(x, W / 2 + dy, h / 2);
    rotateX(HALF_PI);
    cylinder(2.5, h, 8, 1);
    pop();
  });
  push();
  translate(x, W / 2, h);
  cylinder(2.5, match.largeurBut, 8, 1);
  pop();
  // filet
  stroke(255, 255, 255, 110);
  strokeWeight(1);
  let fond = x + cote * profondeur;
  for (let k = 0; k <= 10; k++) {
    let y = W / 2 - demi + k * match.largeurBut / 10;
    line(fond, y, 0, fond, y, h * 0.7);
    line(x, y, h, fond, y, h * 0.7);
  }
  for (let k = 0; k <= 5; k++) {
    let z = k * h * 0.7 / 5;
    line(fond, W / 2 - demi, z, fond, W / 2 + demi, z);
    line(x, W / 2 - demi, z * h / (h * 0.7), fond, W / 2 - demi, z);
    line(x, W / 2 + demi, z * h / (h * 0.7), fond, W / 2 + demi, z);
  }
  pop();
}
