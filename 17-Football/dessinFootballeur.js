// Dessin 3D d'un footballeur qui COURT (fonction de dessin, pas de classe).
// Repère local : il regarde vers +x, z vers le haut, r = rayon du corps.
// - jambes articulées (cuisse, genou, tibia, chaussure) : la cuisse balance (sinus de la
//   phase de course), le genou se plie quand la jambe revient vers l'avant ;
// - bras opposés aux jambes, coudes pliés ; buste penché vers l'avant quand il va vite ;
// - léger rebond à chaque foulée ; numéro dans le dos ; bras levés pour fêter un but.
// allure = vitesse / vitesse de base (0 : arrêté, 1 : course, > 1 : sprint).

let cacheNumeros = {};

function textureNumero(numero, couleur) {
  let cle = numero + '-' + couleur;
  if (!cacheNumeros[cle]) {
    let g = createGraphics(64, 64);
    g.pixelDensity(1);
    g.clear();
    g.textAlign(CENTER, CENTER);
    g.textStyle(BOLD);
    g.textSize(46);
    g.fill(couleur);
    g.text(String(numero), 32, 35);
    cacheNumeros[cle] = g;
  }
  return cacheNumeros[cle];
}

function dessinerFootballeur(r, tenue, phase, allure, numero, fete) {
  noStroke();
  let a = constrain(allure, 0, 1.4);
  let amplitude = min(a, 1.15);
  let balance = sin(phase) * 0.8 * amplitude;
  let rebond = abs(sin(phase)) * r * 0.1 * min(a, 1);
  let cuisse = r * 0.55;
  let tibia = r * 0.55;
  let hanche = cuisse + tibia + r * 0.1;

  push();
  translate(0, 0, rebond);

  // jambes
  [-1, 1].forEach((cote) => {
    let s = balance * cote;
    push();
    translate(0, cote * r * 0.2, hanche);
    rotateY(-s);
    fill(tenue.bas);
    translate(0, 0, -cuisse / 2);
    box(r * 0.32, r * 0.3, cuisse);
    // genou : la jambe qui revient vers l'avant se plie
    translate(0, 0, -cuisse / 2);
    rotateY(0.1 + max(0, -s) * 1.5 * amplitude + 0.2 * amplitude);
    fill(tenue.chaussettes);
    translate(0, 0, -tibia / 2);
    box(r * 0.25, r * 0.25, tibia);
    fill(tenue.chaussures);
    translate(r * 0.1, 0, -tibia / 2 + r * 0.04);
    box(r * 0.42, r * 0.26, r * 0.13);
    pop();
  });

  // buste (penché quand il court vite)
  push();
  translate(0, 0, hanche);
  rotateY(0.3 * min(a, 1.2));
  // short
  push();
  translate(0, 0, r * 0.1);
  fill(tenue.bas);
  box(r * 0.55, r * 0.75, r * 0.28);
  pop();
  // maillot
  push();
  translate(0, 0, r * 0.66);
  fill(tenue.haut);
  box(r * 0.52, r * 0.9, r * 0.9);
  // numéro dans le dos
  push();
  translate(-r * 0.27, 0, r * 0.05);
  rotateZ(-HALF_PI);
  rotateX(-HALF_PI);
  rotateY(PI);
  texture(textureNumero(numero, tenue.couleurNumero));
  plane(r * 0.6, r * 0.6);
  pop();
  pop();
  // cou et tête, cheveux
  push();
  translate(0, 0, r * 1.5);
  fill(tenue.peau);
  sphere(r * 0.35, 10, 8);
  fill(tenue.cheveux);
  translate(-r * 0.05, 0, r * 0.12);
  ellipsoid(r * 0.37, r * 0.37, r * 0.24, 10, 6);
  pop();
  // bras : opposés aux jambes, coudes pliés ; levés quand il fête un but
  [-1, 1].forEach((cote) => {
    push();
    translate(0, cote * r * 0.56, r * 1.02);
    if (fete) {
      rotateX(cote * -0.35);
      rotateY(PI * 0.92 + sin(frameCount * 0.3 + cote) * 0.15);
    } else {
      rotateX(cote * -0.12);
      rotateY(balance * cote * 0.9);
    }
    fill(tenue.haut);
    translate(0, 0, -r * 0.24);
    box(r * 0.22, r * 0.22, r * 0.48);
    translate(0, 0, -r * 0.24);
    rotateY(fete ? 0 : -0.9 * max(0.3, amplitude));
    fill(tenue.peau);
    translate(0, 0, -r * 0.22);
    box(r * 0.18, r * 0.18, r * 0.44);
    // main (gant blanc pour le gardien)
    fill(tenue.gants || tenue.peau);
    translate(0, 0, -r * 0.25);
    sphere(r * (tenue.gants ? 0.16 : 0.11), 6, 4);
    pop();
  });
  pop();
  pop();
}
