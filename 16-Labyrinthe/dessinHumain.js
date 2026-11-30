// Dessin 3D d'un personnage (voleur, complice, policier). Ce n'est pas une classe : juste
// une fonction de dessin partagée par plusieurs sous-classes de Vehicle.
// Repère local : le personnage regarde vers +x, z vers le haut, r = rayon du corps.
// tenue = { haut, bas, peau, rayures, masque, chapeau: 'bonnet' | 'casquette', couleurChapeau, sac }
function dessinerHumain(r, tenue, marche) {
  noStroke();
  let balance = sin(marche) * r * 0.35;

  // jambes
  fill(tenue.bas);
  [-1, 1].forEach((cote) => {
    push();
    translate(balance * cote, cote * r * 0.28, r * 0.55);
    box(r * 0.36, r * 0.36, r * 1.1);
    pop();
  });

  // torse (avec rayures pour le voleur)
  push();
  translate(0, 0, r * 1.65);
  fill(tenue.haut);
  box(r * 0.75, r * 1.2, r * 1.15);
  if (tenue.rayures) {
    fill(tenue.rayures);
    for (let k = -1; k <= 1; k++) {
      push();
      translate(0, 0, k * r * 0.36);
      box(r * 0.79, r * 1.24, r * 0.14);
      pop();
    }
  }
  pop();

  // bras qui se balancent à l'inverse des jambes
  fill(tenue.haut);
  [-1, 1].forEach((cote) => {
    push();
    translate(-balance * cote, cote * r * 0.75, r * 1.7);
    box(r * 0.3, r * 0.3, r * 1.0);
    pop();
  });

  // tête
  push();
  translate(0, 0, r * 2.6);
  fill(tenue.peau);
  sphere(r * 0.45, 10, 8);
  if (tenue.masque) {
    fill(20);
    push();
    translate(r * 0.1, 0, r * 0.05);
    box(r * 0.75, r * 0.95, r * 0.2);
    pop();
    fill(255);
  } else {
    fill(30);
  }
  [-1, 1].forEach((cote) => {
    push();
    translate(r * 0.47, cote * r * 0.16, r * 0.05);
    sphere(r * 0.07, 5, 3);
    pop();
  });
  fill(tenue.couleurChapeau);
  if (tenue.chapeau === 'bonnet') {
    translate(0, 0, r * 0.22);
    ellipsoid(r * 0.48, r * 0.48, r * 0.32, 10, 6);
  } else if (tenue.chapeau === 'casquette') {
    push();
    translate(0, 0, r * 0.3);
    rotateX(HALF_PI);
    cylinder(r * 0.47, r * 0.25, 12, 1);
    pop();
    push();
    translate(r * 0.42, 0, r * 0.2);
    box(r * 0.4, r * 0.7, r * 0.06);
    pop();
  }
  pop();

  // sac du butin dans le dos
  if (tenue.sac) {
    push();
    translate(-r * 0.65, 0, r * 1.85);
    fill(150, 110, 60);
    sphere(r * 0.5, 8, 6);
    fill(255, 215, 0);
    translate(-r * 0.48, 0, 0);
    box(r * 0.08, r * 0.3, r * 0.3);
    pop();
  }
}
