// Le circuit : murs, checkpoints, ligne centrale (chemin) et dessin.
// (copié de 8-CourseVoitures ; ajout de fenetreRayons pour les capteurs des voitures)
// @conteneur (cf. ARCHITECTURE.md : il regroupe des segments, il n'est pas animé)
//
// Deux générateurs repris EXACTEMENT du professeur :
// - genererPerlin : 9-VoitureSuitCircuit genetic algo/sketch.js, buildTrack()
//   (60 points sur un cercle déformé par le bruit de Perlin)
// - genererLego   : 9b - Voiture suit circuit version 2/js/Track.js, setupTrack()
//   (boucle sur une grille par recherche en profondeur avec retour arrière,
//    interpolation, lissage, rééchantillonnage, murs décalés le long de la normale)
class Circuit {
  constructor() {
    this.murs = [];
    this.checkpoints = [];
    this.interieur = [];
    this.exterieur = [];
    this.chemin = new Chemin(30);
    this.largeur = 100;
    // index du point du chemin et du checkpoint qui servent de ligne de départ
    this.indexPointDepart = 0;
    this.indexCheckpointDepart = 0;
    this.type = 'perlin';
    // distance de vue des rayons des voitures (sert à calculerFenetres)
    this.distanceVue = 150;
  }

  // ---------------------------------------------------------------------------
  // Générateur 1 (prof, version 9) : cercle déformé par le bruit de Perlin
  // ---------------------------------------------------------------------------
  // Contrôle ajouté (l'algorithme du prof reste identique) : comme les murs sont décalés
  // RADIALEMENT (depuis le centre de l'écran) et non perpendiculairement à la route, la piste
  // peut se pincer jusqu'à 0 px là où le rayon change vite (murs qui se croisent : passage
  // impossible). On tire alors un autre circuit (même graine -> tirages suivants, reproductible).
  // On garde le meilleur essai (piste la plus large en son point le plus étroit) ; on
  // s'arrête dès qu'un essai dépasse le seuil (5 largeurs de voiture : à 30 px, une épingle
  // restait infranchissable en pratique).
  genererPerlin(largeur) {
    let seuil = min(50, largeur * 0.5);
    let meilleur = null;
    for (let essai = 0; essai < 80; essai++) {
      this.construirePerlin(largeur);
      let l = this.largeurReelleMin();
      if (meilleur === null || l > meilleur.largeurMinReelle) {
        meilleur = {
          largeurMinReelle: l,
          checkpoints: this.checkpoints,
          interieur: this.interieur,
          exterieur: this.exterieur,
          murs: this.murs,
          chemin: this.chemin,
        };
      }
      if (l >= seuil) {
        break;
      }
    }
    Object.assign(this, meilleur);
    this.calculerFenetres();
    this.preparerRendu();
  }

  // vraie largeur la plus faible : 2 × distance du centre de la piste au mur le plus proche
  largeurReelleMin() {
    let record = Infinity;
    this.chemin.points.forEach((pt) => {
      this.murs.forEach((mur) => {
        record = min(record, distPointToSegment(pt, mur.a, mur.b));
      });
    });
    return 2 * record;
  }

  construirePerlin(largeur) {
    this.type = 'perlin';
    this.largeur = largeur;
    this.checkpoints = [];
    this.interieur = [];
    this.exterieur = [];

    let noiseMax = 4;
    const total = 60;
    const pathWidth = largeur / 2;
    let startX = random(1000);
    let startY = random(1000);
    for (let i = 0; i < total; i++) {
      let a = map(i, 0, total, 0, TWO_PI);
      let xoff = map(cos(a), -1, 1, 0, noiseMax) + startX;
      let yoff = map(sin(a), -1, 1, 0, noiseMax) + startY;
      let xr = map(noise(xoff, yoff), 0, 1, 100, width * 0.5);
      let yr = map(noise(xoff, yoff), 0, 1, 100, height * 0.5);
      let x1 = width / 2 + (xr - pathWidth) * cos(a);
      let y1 = height / 2 + (yr - pathWidth) * sin(a);
      let x2 = width / 2 + (xr + pathWidth) * cos(a);
      let y2 = height / 2 + (yr + pathWidth) * sin(a);
      this.checkpoints.push(new Bordure(x1, y1, x2, y2));
      this.interieur.push(createVector(x1, y1));
      this.exterieur.push(createVector(x2, y2));
    }

    this.construireMurs();

    // la ligne centrale = milieux des checkpoints ; départ au checkpoint 0
    this.chemin = new Chemin(this.rayonChemin());
    this.checkpoints.forEach((cp) => {
      let milieu = cp.midpoint();
      this.chemin.addPoint(milieu.x, milieu.y);
    });
    this.indexPointDepart = 0;
    this.indexCheckpointDepart = 0;
  }

  // ---------------------------------------------------------------------------
  // Générateur 2 (prof, version 9b) : circuit "LEGO" sur une grille
  // ---------------------------------------------------------------------------
  genererLego(difficulte, largeur) {
    this.type = 'lego';
    this.largeur = largeur;

    const cellSize = max(40, largeur * 1.5);
    const gridCols = floor(width / cellSize);
    const gridRows = floor(height / cellSize);
    let grid = [];
    for (let i = 0; i < gridCols; i++) {
      grid[i] = new Array(gridRows).fill(false);
    }

    let path = [];
    let start = [floor(gridCols / 2), floor(gridRows / 2)];
    let attempts = 0;
    const maxAttempts = 50000;

    // recherche en profondeur avec retour arrière d'une boucle fermée
    function findLoop(x, y, targetX, targetY, currentPath, minLen) {
      attempts++;
      if (attempts > maxAttempts) {
        return false;
      }
      if (currentPath.length >= minLen) {
        if (abs(x - targetX) + abs(y - targetY) === 1) {
          return true;
        }
      }
      if (currentPath.length >= gridCols * gridRows * 0.98) {
        return false;
      }
      let directions = [[0, 1], [0, -1], [1, 0], [-1, 0]].sort(() => random() - 0.5);
      for (let [dx, dy] of directions) {
        let nx = x + dx;
        let ny = y + dy;
        if (nx >= 0 && nx < gridCols && ny >= 0 && ny < gridRows && !grid[nx][ny]) {
          grid[nx][ny] = true;
          currentPath.push([nx, ny]);
          if (findLoop(nx, ny, targetX, targetY, currentPath, minLen)) {
            return true;
          }
          currentPath.pop();
          grid[nx][ny] = false;
        }
      }
      return false;
    }

    grid[start[0]][start[1]] = true;
    path.push(start);
    const gridCap = gridCols * gridRows;
    const targetLen = min(gridCap - 2, 10 + floor(difficulte * 2.5));
    let success = findLoop(start[0], start[1], start[0], start[1], path, targetLen);
    if (!success || path.length < 4) {
      // circuit de secours : un ovale sur la grille
      path = [[1, 1], [gridCols - 2, 1], [gridCols - 2, gridRows - 2], [1, gridRows - 2]];
    }

    // grille -> monde
    let worldPointsArray = [];
    let cellW = width / gridCols;
    let cellH = height / gridRows;
    for (let [gx, gy] of path) {
      worldPointsArray.push([(gx + 0.5) * cellW, (gy + 0.5) * cellH]);
    }

    // lissage adaptatif : moins de lissage = virages plus serrés
    let smoothPasses = max(3, 15 - floor(difficulte / 4));
    let smooth = Circuit.interpolatePoints(worldPointsArray, 15);
    smooth = Circuit.smoothPoints(smooth, 0.5, smoothPasses, difficulte);
    let centerPoints = Circuit.resamplePoints(smooth, 8);

    // murs : décalage de la ligne centrale le long de sa normale (± largeur / 2)
    const innerPoints = [];
    const outerPoints = [];
    for (let i = 0; i < centerPoints.length; i++) {
      let p1 = centerPoints[(i - 15 + centerPoints.length) % centerPoints.length];
      let p2 = centerPoints[(i + 15) % centerPoints.length];
      let normal = createVector(-(p2[1] - p1[1]), p2[0] - p1[0]).normalize();
      let pCurr = centerPoints[i];
      let halfW = largeur / 2;
      innerPoints.push([pCurr[0] + normal.x * halfW, pCurr[1] + normal.y * halfW]);
      outerPoints.push([pCurr[0] - normal.x * halfW, pCurr[1] - normal.y * halfW]);
    }

    // normalisation : on recentre et on met à l'échelle de l'écran
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    [...innerPoints, ...outerPoints].forEach((p) => {
      minX = min(minX, p[0]);
      maxX = max(maxX, p[0]);
      minY = min(minY, p[1]);
      maxY = max(maxY, p[1]);
    });
    let margin = 100;
    let trackW = (maxX - minX) || 1;
    let trackH = (maxY - minY) || 1;
    let scale = min(1, min((width - margin) / trackW, (height - margin) / trackH));
    let shiftX = (width - trackW * scale) / 2 - minX * scale;
    let shiftY = (height - trackH * scale) / 2 - minY * scale;
    const apply = (pts) => pts.forEach((p) => {
      p[0] = p[0] * scale + shiftX;
      p[1] = p[1] * scale + shiftY;
    });
    apply(innerPoints);
    apply(outerPoints);
    apply(centerPoints);

    // murs et checkpoints (un checkpoint tous les 4 points)
    this.interieur = innerPoints.map((p) => createVector(p[0], p[1]));
    this.exterieur = outerPoints.map((p) => createVector(p[0], p[1]));
    this.construireMurs();
    this.checkpoints = [];
    const cpStep = 4;
    for (let i = 0; i < innerPoints.length; i += cpStep) {
      this.checkpoints.push(new Bordure(innerPoints[i][0], innerPoints[i][1], outerPoints[i][0], outerPoints[i][1]));
    }

    this.chemin = new Chemin(this.rayonChemin());
    centerPoints.forEach((p) => this.chemin.addPoint(p[0], p[1]));

    // départ à 5 % du tracé (comme le prof), sur le checkpoint le plus proche devant
    let startIdx = floor(centerPoints.length * 0.05);
    this.indexCheckpointDepart = ceil(startIdx / cpStep) % this.checkpoints.length;
    this.indexPointDepart = this.indexCheckpointDepart * cpStep;
    this.calculerFenetres();
    this.preparerRendu();
  }

  // murs = segments entre points intérieurs successifs et entre points extérieurs successifs
  construireMurs() {
    this.murs = [];
    let n = this.interieur.length;
    for (let i = 0; i < n; i++) {
      let a1 = this.interieur[i];
      let b1 = this.interieur[(i + 1) % n];
      this.murs.push(new Bordure(a1.x, a1.y, b1.x, b1.y));
      let a2 = this.exterieur[i];
      let b2 = this.exterieur[(i + 1) % n];
      this.murs.push(new Bordure(a2.x, a2.y, b2.x, b2.y));
    }
  }

  // optimisation : tailles des fenêtres de recherche (en nombre de points du chemin)
  // - fenetreSuivi : segments regardés par follow() (prédiction + cible devant, jusqu'à 160 px, + marge)
  // - fenetreMurs  : murs testés pour les collisions et recherche du point le plus proche
  calculerFenetres() {
    let pts = this.chemin.points;
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      total += p5.Vector.dist(pts[i], pts[(i + 1) % pts.length]);
    }
    this.espacement = total / pts.length;
    this.fenetreSuivi = min(ceil(pts.length / 2), ceil(260 / this.espacement) + 2);
    this.fenetreMurs = min(ceil(pts.length / 2), ceil(60 / this.espacement) + 2);
    // murs regardés par les rayons : jusqu'à la distance de vue (+ marge)
    this.fenetreRayons = min(ceil(pts.length / 2), ceil((this.distanceVue + 40) / this.espacement) + 2);
  }

  // mesures pour comprendre pourquoi un circuit est difficile :
  // longueur, virage le plus serré (plus petit rayon de courbure, mesuré sur des points
  // espacés d'environ 40 px) et nombre de virages serrés (rayon < largeur de piste)
  mesures() {
    let pts = this.chemin.points;
    let n = pts.length;
    let pas = max(1, round(40 / this.espacement));
    let rayonMin = Infinity;
    let indexSerre = 0;
    let nbSerres = 0;
    let dansVirage = false;
    for (let i = 0; i < n; i++) {
      let a = pts[(i - pas + n) % n];
      let b = pts[i];
      let c = pts[(i + pas) % n];
      // rayon du cercle passant par a, b, c : R = |ab|·|bc|·|ca| / (4 · aire)
      let ab = p5.Vector.dist(a, b);
      let bc = p5.Vector.dist(b, c);
      let ca = p5.Vector.dist(c, a);
      let aire = abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
      let rayon = aire > 0.0001 ? (ab * bc * ca) / (4 * aire) : Infinity;
      if (rayon < rayonMin) {
        rayonMin = rayon;
        indexSerre = i;
      }
      let serre = rayon < this.largeur;
      if (serre && !dansVirage) {
        nbSerres++;
      }
      dansVirage = serre;
    }
    return {
      longueur: round(this.espacement * n),
      rayonMin: round(rayonMin),
      pointSerre: pts[indexSerre],
      nbViragesSerres: nbSerres,
      largeur: this.largeur,
    };
  }

  // rayon du path following : un peu moins que la demi-largeur, pour rester loin des murs
  rayonChemin() {
    return max(5, this.largeur / 2 - 20);
  }

  // ---------------------------------------------------------------------------
  // Fonctions de 9b (Track.js), recopiées à l'identique
  // ---------------------------------------------------------------------------

  // interpolation Catmull-Rom entre les points
  static interpolatePoints(points, resolution = 10) {
    let newPoints = [];
    const n = points.length;
    for (let i = 0; i < n; i++) {
      let p0 = points[(i - 1 + n) % n];
      let p1 = points[i];
      let p2 = points[(i + 1) % n];
      let p3 = points[(i + 2) % n];
      for (let t = 0; t < 1; t += 1 / resolution) {
        let t2 = t * t;
        let t3 = t2 * t;
        let x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t
          + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2
          + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        let y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t
          + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2
          + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        newPoints.push([x, y]);
      }
    }
    return newPoints;
  }

  // rééchantillonnage : points espacés régulièrement, boucle parfaite
  static resamplePoints(points, spacing = 8) {
    let resampled = [];
    let totalDist = 0;
    const n = points.length;
    let segmentDistances = [];
    for (let i = 0; i < n; i++) {
      let d = dist(points[i][0], points[i][1], points[(i + 1) % n][0], points[(i + 1) % n][1]);
      segmentDistances.push(d);
      totalDist += d;
    }
    let numSegments = Math.round(totalDist / spacing);
    let actualSpacing = totalDist / numSegments;
    let accumulatedDist = 0;
    let currentSegment = 0;
    for (let i = 0; i < numSegments; i++) {
      let targetDist = i * actualSpacing;
      while (accumulatedDist + segmentDistances[currentSegment] < targetDist && currentSegment < n - 1) {
        accumulatedDist += segmentDistances[currentSegment];
        currentSegment++;
      }
      let t = (targetDist - accumulatedDist) / segmentDistances[currentSegment];
      let p1 = points[currentSegment];
      let p2 = points[(currentSegment + 1) % n];
      resampled.push([lerp(p1[0], p2[0], t), lerp(p1[1], p2[1], t)]);
    }
    return resampled;
  }

  // lissage laplacien multi-passes, avec un peu d'aléa qui dépend de la difficulté
  static smoothPoints(points, factor, iterations, difficulte) {
    let current = JSON.parse(JSON.stringify(points));
    let jaggedness = map(difficulte, 0, 50, 0, 0.15);
    for (let iter = 0; iter < iterations; iter++) {
      let next = [];
      const n = current.length;
      for (let i = 0; i < n; i++) {
        let pPrev = current[(i - 1 + n) % n];
        let pCurr = current[i];
        let pNext = current[(i + 1) % n];
        let jitterX = (random() - 0.5) * jaggedness * 100;
        let jitterY = (random() - 0.5) * jaggedness * 100;
        let midX = (pPrev[0] + pNext[0]) / 2 + jitterX;
        let midY = (pPrev[1] + pNext[1]) / 2 + jitterY;
        next.push([pCurr[0] + (midX - pCurr[0]) * factor, pCurr[1] + (midY - pCurr[1]) * factor]);
      }
      current = next;
    }
    return current;
  }

  // ---------------------------------------------------------------------------
  // Grille de départ : les voitures sont placées derrière la ligne de départ,
  // le long du chemin, sur deux files
  // ---------------------------------------------------------------------------
  placeDepart(numero) {
    let pts = this.chemin.points;
    let n = pts.length;
    let distanceVoulue = 25 + floor(numero / 2) * 35;
    let i = this.indexPointDepart;
    let parcouru = 0;
    while (parcouru < distanceVoulue) {
      let precedent = (i - 1 + n) % n;
      parcouru += p5.Vector.dist(pts[i], pts[precedent]);
      i = precedent;
    }
    let suivant = pts[(i + 1) % n];
    let direction = p5.Vector.sub(suivant, pts[i]).normalize();
    let cote = createVector(-direction.y, direction.x);
    cote.mult((numero % 2 === 0 ? -1 : 1) * this.largeur * 0.2);
    return { pos: p5.Vector.add(pts[i], cote), angle: direction.heading() };
  }

  // ---------------------------------------------------------------------------
  // Dessin
  // ---------------------------------------------------------------------------
  // Optimisation : le circuit ne bouge pas, on le dessine UNE fois dans une image
  // (p5.Graphics) au lieu de redessiner ses centaines de segments à chaque image.
  // À rappeler si le circuit change ou si on bascule le design.
  preparerRendu() {
    if (this.rendu) {
      this.rendu.remove();
    }
    let g = createGraphics(width, height);
    g.pixelDensity(1);
    this.rendu = g;

    // fond (herbe ou gris)
    g.background(Vehicle.design ? g.color(22, 58, 36) : g.color(30));

    // la piste (bitume) : entre le contour extérieur et le contour intérieur
    g.noStroke();
    g.fill(Vehicle.design ? g.color(48, 52, 60) : g.color(70));
    g.beginShape();
    this.exterieur.forEach((p) => g.vertex(p.x, p.y));
    g.beginContour();
    for (let i = this.interieur.length - 1; i >= 0; i--) {
      g.vertex(this.interieur[i].x, this.interieur[i].y);
    }
    g.endContour();
    g.endShape(CLOSE);

    // pointillés au centre de la piste
    g.stroke(255, 255, 255, 60);
    g.strokeWeight(2);
    g.drawingContext.setLineDash([12, 14]);
    g.noFill();
    g.beginShape();
    this.chemin.points.forEach((p) => g.vertex(p.x, p.y));
    g.endShape(CLOSE);
    g.drawingContext.setLineDash([]);

    // les murs : vibreurs rouges et blancs en alternance
    g.strokeWeight(Vehicle.design ? 4 : 2);
    this.murs.forEach((mur, i) => {
      if (Vehicle.design) {
        g.stroke(floor(i / 2) % 2 === 0 ? g.color(220, 40, 40) : g.color(240));
      } else {
        g.stroke(255);
      }
      g.line(mur.a.x, mur.a.y, mur.b.x, mur.b.y);
    });

    // ligne de départ en damier
    let depart = this.checkpoints[this.indexCheckpointDepart];
    let nbCases = 8;
    for (let k = 0; k < nbCases; k++) {
      let p1 = p5.Vector.lerp(depart.a, depart.b, k / nbCases);
      let p2 = p5.Vector.lerp(depart.a, depart.b, (k + 1) / nbCases);
      g.stroke(k % 2 === 0 ? 255 : 0);
      g.strokeWeight(6);
      g.line(p1.x, p1.y, p2.x, p2.y);
    }
  }

  show() {
    image(this.rendu, 0, 0);
    push();
    // debug : les checkpoints et la ligne centrale suivie
    if (Vehicle.debug) {
      stroke(0, 150, 255, 90);
      strokeWeight(1);
      this.checkpoints.forEach((cp) => line(cp.a.x, cp.a.y, cp.b.x, cp.b.y));
      stroke(0, 255, 0, 60);
      strokeWeight(this.chemin.radius * 2);
      noFill();
      beginShape();
      this.chemin.points.forEach((p) => vertex(p.x, p.y));
      endShape(CLOSE);
    }
    pop();
  }
}
