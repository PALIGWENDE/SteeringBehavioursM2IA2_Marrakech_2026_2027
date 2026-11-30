// Une voiture de course : sous-classe de Vehicle.
// Pilotage = PATH FOLLOWING de Reynolds (follow, algorithme du prof en 5-3) sur la
// ligne centrale du circuit + SEPARATION avec les autres voitures. Les deux forces
// sont pondérées puis additionnées (comme les poids follow / séparation du prof en 5-3).
// Checkpoints et tours : règle du prof en 9b (distance au segment < 40 px, dans l'ordre).
// Mur touché (distance au mur < demi-largeur de la voiture, comme en 9b) : au lieu de
// mourir comme chez le prof, la voiture a une pénalité et repart au centre de la piste.
class Voiture extends Vehicle {
  constructor(x, y, angle, numero, couleur) {
    super(x, y);
    this.numero = numero;
    this.couleur = couleur;
    this.longueur = 22;
    this.largeur = 11;
    this.r = this.largeur;
    this.vel = p5.Vector.fromAngle(angle).mult(0.5);

    // chaque voiture a un "moteur" un peu différent pour que la course soit disputée
    this.facteurVitesse = random(0.85, 1.1);
    this.facteurVirage = random(0.85, 1.15);

    this.poidsSuivi = 2;
    this.poidsSeparation = 1.2;

    // course
    this.prochainCheckpoint = 0;
    this.checkpointsPasses = 0;
    this.tours = 0;
    this.debutTour = 0;
    this.meilleurTour = Infinity;
    this.dernierTour = null;
    this.finDePenalite = 0;
    this.arrivee = false;
    this.momentArrivee = 0;

    // optimisation : index du point du chemin le plus proche (mis à jour à chaque image
    // en ne regardant que les points voisins)
    this.indexChemin = null;
  }

  // point du chemin le plus proche : recherche complète la première fois, puis
  // seulement autour de l'index précédent (la voiture n'avance que de quelques pixels)
  mettreAJourIndexChemin(circuit) {
    let pts = circuit.chemin.points;
    let n = pts.length;
    let debut = 0;
    let nb = n;
    if (this.indexChemin !== null) {
      debut = this.indexChemin - circuit.fenetreMurs;
      nb = circuit.fenetreMurs * 2 + 1;
    }
    let record = Infinity;
    for (let k = 0; k < min(nb, n); k++) {
      let i = ((debut + k) % n + n) % n;
      let d = p5.Vector.dist(this.pos, pts[i]);
      if (d < record) {
        record = d;
        this.indexChemin = i;
      }
    }
  }

  // règle la vitesse et le virage d'après les curseurs (et le "moteur" de la voiture)
  appliquerReglages(vitesseMax, forceMax) {
    this.maxSpeed = vitesseMax * this.facteurVitesse;
    this.maxForce = forceMax * this.facteurVirage;
  }

  enPenalite() {
    return millis() < this.finDePenalite;
  }

  applyBehaviors(circuit, voitures) {
    if (this.enPenalite()) {
      return;
    }
    // path following du prof, sur les segments autour de la voiture (optimisation)
    this.mettreAJourIndexChemin(circuit);
    let w = circuit.fenetreSuivi;
    let forceSuivi = this.follow(circuit.chemin, this.indexChemin - w, w * 2 + 1);
    forceSuivi.mult(this.poidsSuivi);
    this.applyForce(forceSuivi);

    let forceSeparation = this.separate(voitures);
    forceSeparation.mult(this.poidsSeparation);
    this.applyForce(forceSeparation);
  }

  update() {
    if (this.enPenalite()) {
      return;
    }
    super.update();
  }

  // checkpoints dans l'ordre ; un tour = repasser la ligne de départ
  verifierCheckpoints(circuit) {
    if (this.enPenalite()) {
      return;
    }
    let cps = circuit.checkpoints;
    let goal = cps[this.prochainCheckpoint];
    if (distPointToSegment(this.pos, goal.a, goal.b) < 40) {
      this.checkpointsPasses += 1;
      if (this.prochainCheckpoint === circuit.indexCheckpointDepart) {
        // ligne de départ : début de la course, ou un tour de plus
        if (this.checkpointsPasses > 1) {
          this.tours += 1;
          this.dernierTour = millis() - this.debutTour;
          this.meilleurTour = min(this.meilleurTour, this.dernierTour);
        }
        this.debutTour = millis();
      }
      this.prochainCheckpoint = (this.prochainCheckpoint + 1) % cps.length;
    }
  }

  // mur touché : pénalité d'1 s, puis la voiture repart sur la ligne centrale
  verifierMurs(circuit) {
    if (this.enPenalite()) {
      return false;
    }
    // optimisation : seulement les murs autour du point du chemin le plus proche
    // (les murs n° 2i et 2i+1 longent le point n° i, cf. Circuit.construireMurs)
    this.mettreAJourIndexChemin(circuit);
    let n = circuit.chemin.points.length;
    let touche = false;
    for (let k = -circuit.fenetreMurs; k <= circuit.fenetreMurs && !touche; k++) {
      let i = ((this.indexChemin + k) % n + n) % n;
      [circuit.murs[2 * i], circuit.murs[2 * i + 1]].forEach((mur) => {
        if (mur && distPointToSegment(this.pos, mur.a, mur.b) < this.largeur / 1.8) {
          touche = true;
        }
      });
    }
    if (!touche) {
      return false;
    }
    this.finDePenalite = millis() + 1000;
    let pts = circuit.chemin.points;
    let plusProche = this.indexChemin;
    let direction = p5.Vector.sub(pts[(plusProche + 1) % pts.length], pts[plusProche]);
    this.pos = pts[plusProche].copy();
    this.vel = direction.setMag(0.5);
    return true;
  }

  // progression dans la course : sert au classement
  progression(circuit) {
    let goal = circuit.checkpoints[this.prochainCheckpoint];
    let distanceAuSuivant = p5.Vector.dist(this.pos, goal.midpoint());
    return this.checkpointsPasses * 1000 - distanceAuSuivant;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    rectMode(CENTER);

    // clignote pendant la pénalité
    if (this.enPenalite() && frameCount % 10 < 5) {
      pop();
      return;
    }

    // roues
    noStroke();
    fill(20);
    let L = this.longueur;
    let l = this.largeur;
    [[-L * 0.3, -l * 0.55], [-L * 0.3, l * 0.55], [L * 0.3, -l * 0.55], [L * 0.3, l * 0.55]].forEach(([x, y]) => {
      rect(x, y, L * 0.22, l * 0.25, 1);
    });

    // carrosserie
    if (Vehicle.design) {
      drawingContext.shadowBlur = 10;
      drawingContext.shadowColor = this.couleur;
    }
    fill(this.couleur);
    rect(0, 0, L, l, 4);
    drawingContext.shadowBlur = 0;

    // pare-brise et aileron
    fill(30, 40, 60);
    rect(L * 0.12, 0, L * 0.22, l * 0.7, 2);
    fill(0, 0, 0, 120);
    rect(-L * 0.45, 0, L * 0.1, l * 1.1);

    // numéro
    rotate(HALF_PI);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(8);
    textStyle(BOLD);
    text(this.numero, 0, L * 0.18);
    pop();

    this.dessinerDebugSuivi();
  }
}
