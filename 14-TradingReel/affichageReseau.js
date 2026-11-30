// Dessin du réseau de neurones d'une voiture (fonctions, pas de classe) :
// colonnes = couches (entrées, couches cachées, sorties), cercles = neurones
// (clair = activation forte), lignes = poids (vert positif, rouge négatif, épaisseur = force).
// Les poids sont lus une seule fois par voiture (ils ne changent pas pendant sa vie).

const NEURONES_DESSINES_MAX = 14;

const FORMULES_ACTIVATION = {
  sigmoid: 'sigmoïde : f(x) = 1 / (1 + e^-x)   → entre 0 et 1',
  relu: 'ReLU : f(x) = max(0, x)   → 0 si négatif, sinon x',
  tanh: 'tanh : f(x) = tanh(x)   → entre -1 et 1',
};

// La fonction d'activation EN DIRECT : la courbe f(x), et chaque neurone de la 1re couche
// cachée placé dessus (x = somme pondérée + biais, y = sa sortie), à cet instant précis.
function dessinerFonctionActivation(voiture, x, y, largeur, hauteur) {
  if (!voiture.poidsAffiches) {
    voiture.poidsAffiches = voiture.brain.lirePoids();
  }
  let detail = NeuralNetwork.calculDetaille(voiture.poidsAffiches, voiture.derniersInputs, voiture.brain.activation);
  let couche = detail[1];
  let nomFonction = couche.fonction;
  let f = NeuralNetwork.fonction(nomFonction);
  let yMin = nomFonction === 'tanh' ? -1 : 0;
  let yMax = nomFonction === 'relu' ? 6 : 1;
  let xMin = -6;
  let xMax = 6;

  push();
  noStroke();
  fill(6, 12, 26, 215);
  rect(x, y, largeur, hauteur, 12);
  fill(120, 230, 255);
  textSize(12);
  textAlign(LEFT, TOP);
  text(`Fonction d'activation${detail.length > 2 ? ' (couches cachées)' : ' (sortie)'}`, x + 12, y + 10);
  fill(255, 220, 90);
  textSize(11);
  text(FORMULES_ACTIVATION[nomFonction], x + 12, y + 28);

  // repère
  let gx = x + 30;
  let gy = y + 52;
  let gl = largeur - 46;
  let gh = hauteur - 100;
  let px = (v) => map(v, xMin, xMax, gx, gx + gl);
  let py = (v) => map(v, yMin, yMax, gy + gh, gy);
  stroke(255, 255, 255, 40);
  strokeWeight(1);
  line(gx, py(0), gx + gl, py(0));
  line(px(0), gy, px(0), gy + gh);
  noStroke();
  fill(130, 150, 175);
  textSize(9);
  textAlign(RIGHT, CENTER);
  text(yMax, gx - 4, gy);
  text(yMin, gx - 4, gy + gh);
  textAlign(CENTER, TOP);
  text(xMin, gx, gy + gh + 3);
  text(xMax, gx + gl, gy + gh + 3);

  // la courbe
  noFill();
  stroke(255, 220, 90);
  strokeWeight(2);
  beginShape();
  for (let i = 0; i <= 60; i++) {
    let v = lerp(xMin, xMax, i / 60);
    vertex(px(v), py(constrain(f(v), yMin, yMax)));
  }
  endShape();

  // les neurones, maintenant
  let actifs = 0;
  couche.sommes.forEach((s, j) => {
    let sortie = couche.valeurs[j];
    if (sortie > (nomFonction === 'tanh' ? 0 : 0.01)) {
      actifs++;
    }
    let horsCadre = s < xMin || s > xMax;
    noStroke();
    fill(horsCadre ? color(255, 120, 120) : color(62, 255, 139));
    circle(px(constrain(s, xMin, xMax)), py(constrain(sortie, yMin, yMax)), 7);
  });

  noStroke();
  fill(210);
  textSize(11);
  textAlign(LEFT, TOP);
  text(`${couche.sommes.length} neurones : ${actifs} actifs en ce moment`, x + 12, y + hauteur - 40);
  fill(130, 150, 175);
  textSize(10);
  text('point = un neurone (x = somme pondérée + biais, y = sortie)', x + 12, y + hauteur - 22);
  pop();
}

function dessinerReseau(voiture, x, y, largeur, hauteur) {
  if (!voiture.poidsAffiches) {
    voiture.poidsAffiches = voiture.brain.lirePoids();
  }
  let couches = voiture.poidsAffiches;
  let valeurs = NeuralNetwork.activations(couches, voiture.derniersInputs, voiture.brain.activation);
  let nbColonnes = valeurs.length;

  push();
  noStroke();
  fill(6, 12, 26, 215);
  rect(x, y, largeur, hauteur, 12);

  // titre : topologie et nombre de paramètres
  let topologie = valeurs.map((v) => v.length).join(' → ');
  fill(120, 230, 255);
  textSize(12);
  textAlign(LEFT, TOP);
  text(`Cerveau${voiture.nom ? ' de ' + voiture.nom : voiture.titreCerveau || ' de la voiture en tête'}`, x + 12, y + 10);
  fill(170, 190, 215);
  textSize(11);
  text(`${topologie}  ·  ${voiture.brain.activation}  ·  ${voiture.brain.nbParametres()} paramètres`, x + 12, y + 27);

  // position des neurones dessinés (au plus NEURONES_DESSINES_MAX par couche)
  let haut = y + 52;
  let bas = y + hauteur - 34;
  let gauche = x + 38;
  let droite = x + largeur - 60;
  let positions = valeurs.map((colonne, c) => {
    let nb = min(colonne.length, NEURONES_DESSINES_MAX);
    let cx = nbColonnes === 1 ? gauche : lerp(gauche, droite, c / (nbColonnes - 1));
    let pts = [];
    for (let i = 0; i < nb; i++) {
      let cy = nb === 1 ? (haut + bas) / 2 : lerp(haut, bas, i / (nb - 1));
      pts.push(createVector(cx, cy));
    }
    return pts;
  });

  // connexions (poids)
  couches.forEach((couche, c) => {
    let maxPoids = 0.0001;
    couche.w.forEach((w) => {
      maxPoids = max(maxPoids, abs(w));
    });
    positions[c].forEach((a, i) => {
      positions[c + 1].forEach((b, j) => {
        let w = couche.w[i * couche.sorties + j];
        let force = abs(w) / maxPoids;
        stroke(w > 0 ? color(80, 255, 140, 30 + force * 150) : color(255, 80, 90, 30 + force * 150));
        strokeWeight(0.4 + force * 2);
        line(a.x, a.y, b.x, b.y);
      });
    });
  });

  // neurones (activation)
  positions.forEach((pts, c) => {
    pts.forEach((p, i) => {
      let v = constrain(valeurs[c][i], 0, 1);
      stroke(120, 230, 255, 160);
      strokeWeight(1);
      fill(255 * v, 255 * v, 255 * v);
      circle(p.x, p.y, 13);
    });
    if (valeurs[c].length > NEURONES_DESSINES_MAX) {
      noStroke();
      fill(170, 190, 215);
      textAlign(CENTER, TOP);
      textSize(10);
      text(`(+${valeurs[c].length - NEURONES_DESSINES_MAX})`, pts[0].x, bas + 8);
    }
  });

  // noms des entrées et des sorties
  noStroke();
  textSize(10);
  fill(170, 190, 215);
  textAlign(RIGHT, CENTER);
  let entrees = positions[0];
  // noms des entrées et sorties : fournis par l'objet (trader), sinon ceux des voitures
  let nomsEntrees = voiture.nomsEntrees || null;
  entrees.forEach((p, i) => {
    let nom = nomsEntrees ? nomsEntrees[i] : (i < voiture.capteurs.nbRayons ? `r${i + 1}` : 'v');
    text(nom, p.x - 10, p.y);
  });
  textAlign(LEFT, CENTER);
  let sorties = positions[positions.length - 1];
  let nomsSorties = voiture.nomsSorties || ['virage', voiture.pilotage === 'pedales' ? 'pédale' : 'poussée'];
  sorties.forEach((p, i) => {
    text(`${nomsSorties[i]} ${nf(valeurs[valeurs.length - 1][i], 1, 2)}`, p.x + 10, p.y);
  });

  textAlign(LEFT, BOTTOM);
  fill(130, 150, 175);
  text(voiture.legendeEntrees || 'entrées : r = rayons (1 = mur proche), v = vitesse', x + 12, y + hauteur - 10);
  pop();
}
