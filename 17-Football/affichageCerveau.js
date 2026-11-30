// Affichage du réseau de neurones des Rouges EN DIRECT (dans l'interface 2D) : les neurones
// d'entrée (capteurs), la couche cachée et les 7 sorties (poids des steering behaviors et
// décisions). Couleur = valeur ; traits = poids (rouge négatif, vert positif).
// Fonction de dessin (pas de classe), inspirée de dessinerReseau() de 11-VoituresNeurones.
function dessinerCerveau(g, cerveau, x, y, largeur, hauteur, titre) {
  let a = cerveau.activations;
  let colonnes = [x + 14, x + largeur * 0.3, x + largeur * 0.48];
  let positions = a.map((couche, c) => {
    let pas = (hauteur - 40) / couche.length;
    return Array.from(couche, (v, i) => ({ x: colonnes[c], y: y + 30 + pas * (i + 0.5) }));
  });
  g.push();
  g.noStroke();
  g.fill(0, 0, 0, 170);
  g.rect(x - 8, y - 4, largeur + 16, hauteur + 8, 10);
  g.fill(255);
  g.textSize(12);
  g.textStyle(BOLD);
  g.textAlign(LEFT, TOP);
  g.text(titre, x, y + 2);
  g.textStyle(NORMAL);
  // liaisons (poids), plus visibles quand le neurone de départ est actif
  for (let c = 0; c < 2; c++) {
    let couche = cerveau.couches[c];
    for (let i = 0; i < couche.n; i++) {
      for (let j = 0; j < couche.m; j++) {
        let w = couche.w[i * couche.m + j];
        let force = min(1, abs(w * a[c][i]));
        if (force < 0.15) {
          continue;
        }
        g.stroke(w > 0 ? color(80, 255, 120, 160 * force) : color(255, 80, 80, 160 * force));
        g.strokeWeight(1);
        g.line(positions[c][i].x, positions[c][i].y, positions[c + 1][j].x, positions[c + 1][j].y);
      }
    }
  }
  // neurones
  g.noStroke();
  positions.forEach((couche, c) => {
    couche.forEach((p, i) => {
      let v = a[c][i];
      let rouge = v < 0 ? 255 : 255 * (1 - v);
      let vert = v > 0 ? 255 : 255 * (1 + v);
      g.fill(constrain(rouge, 0, 255), constrain(vert, 0, 255), 120);
      g.circle(p.x, p.y, c === 2 ? 11 : 7);
    });
  });
  // noms des sorties et barres
  g.textSize(11);
  g.textAlign(LEFT, CENTER);
  positions[2].forEach((p, i) => {
    let v = a[2][i];
    g.fill(230);
    g.text(JoueurNeurones.NOMS_SORTIES[i], p.x + 12, p.y);
    g.fill(255, 255, 255, 30);
    g.rect(x + largeur - 44, p.y - 4, 42, 8, 3);
    g.fill(i >= 5 ? (v > 0.65 ? color(255, 220, 60) : color(150)) : color(90, 200, 255));
    g.rect(x + largeur - 44, p.y - 4, 42 * v, 8, 3);
  });
  g.pop();
}
