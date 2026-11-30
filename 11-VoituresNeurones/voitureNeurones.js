// Une voiture pilotée par un réseau de neurones : sous-classe de Vehicle.
// Algorithmes du professeur (9b - Voiture suit circuit version 2/js/Car.js) :
// - look()  : des rayons répartis sur l'angle de vue ; chaque entrée = proximité du mur
//             (1 = tout près, 0 = rien jusqu'à la distance de vue) + la vitesse normalisée ;
// - think() : le réseau donne 2 sorties (virage, poussée) -> vitesse SOUHAITÉE ->
//             STEERING de Reynolds : force = vitesse souhaitée - vitesse, limitée à maxForce ;
// - mort    : mur touché, sortie de l'écran, sur place, sens inverse, trop longtemps sans checkpoint ;
// - score   : +50 par checkpoint, +200 au tour complet.
// Les compteurs sont en IMAGES (pas en millisecondes) pour que l'accélération
// (plusieurs cycles par image) ne change rien aux règles.
class VoitureNeurones extends Vehicle {
  // règles anti-camping (en images ; 60 images = 1 seconde simulée)
  static antiCamping = {
    actif: true,
    // délai maximal sans passer de checkpoint (prof 9b : 1200 images = 20 s)
    delaiCheckpoint: 300,
    // vitesse moyenne minimale sur la fenêtre, en fraction de la vitesse max
    vitesseMin: 0.2,
    fenetre: 120,
  };

  // capteurs : { nbRayons, angleVue (degrés), distanceVue, vitesse (booléen) }
  // cerveau : { couches: [20], activation: 'sigmoid' } ou un NeuralNetwork à copier
  constructor(x, y, angle, capteurs, cerveau, vitesseMax, forceMax) {
    super(x + random(-3, 3), y + random(-3, 3));
    this.vel = p5.Vector.fromAngle(angle);
    // cap gardé même à l'arrêt (après un freinage complet)
    this.cap = angle;
    // 'pedales' (accélérer / freiner) ou 'prof' (poussée = vitesse souhaitée, 9b)
    this.pilotage = 'pedales';
    // distance parcourue : sert à récompenser la vitesse moyenne
    this.distanceParcourue = 0;
    this.maxSpeed = vitesseMax;
    this.maxForce = forceMax;
    this.largeur = 10;
    this.longueur = 20;
    // couleur [r, g, b] (donnée par le sketch) ; couleurPropre : toujours dessinée dans sa
    // couleur, bien opaque (championnat), au lieu du vert de la voiture en tête
    this.couleur = [255, 255, 255];
    this.couleurPropre = false;

    this.capteurs = capteurs;
    this.rays = [];
    for (let i = 0; i < capteurs.nbRayons; i++) {
      this.rays.push(new Ray(createVector(x, y), 0));
    }
    let nbEntrees = capteurs.nbRayons + (capteurs.vitesse ? 1 : 0);
    if (cerveau instanceof NeuralNetwork) {
      this.brain = cerveau.copy();
    } else {
      this.brain = new NeuralNetwork(nbEntrees, cerveau.couches, 2, cerveau.activation);
    }
    this.derniersInputs = new Array(nbEntrees).fill(0);
    this.dernieresSorties = [0.5, 0.5];

    this.dead = false;
    this.finished = false;
    this.score = 0;
    this.fitness = 0;
    this.checkpointIndex = 0;
    this.checkpointsPasses = 0;
    this.laps = 0;
    // 1 tour comme chez le prof ; plus en duel
    this.toursAFaire = 1;
    // nom du cerveau (duel)
    this.nom = '';
    this.wrongWayCount = 0;
    this.frameCount = 0;
    this.startPos = this.pos.copy();
    this.prevPos = this.pos.copy();
    this.framesStalled = 0;
    this.framesMovingSlowly = 0;
    this.framesSinceLastCheckpoint = 0;
    this.causeMort = '';

    // optimisation : point du chemin le plus proche (on ne regarde que les murs voisins)
    this.indexChemin = null;

    // pour VOIR l'apprentissage : identité, famille, mutations reçues, trajet
    VoitureNeurones.compteur = (VoitureNeurones.compteur || 0) + 1;
    this.id = VoitureNeurones.compteur;
    this.parentId = null;
    this.parentScore = 0;
    this.nbMutations = 0;
    this.generationNaissance = 0;
    this.trace = [];
  }

  dispose() {
    this.brain.dispose();
  }

  mutate(rate, ecart) {
    this.nbMutations = this.brain.mutate(rate, ecart);
    // les poids ont changé : le dessin du réseau doit les relire
    this.poidsAffiches = null;
  }

  // trace du trajet (un point toutes les 4 images) : sert à montrer jusqu'où va la voiture
  memoriserTrace() {
    if (this.frameCount % 4 === 0 && this.trace.length < 3000) {
      this.trace.push([round(this.pos.x), round(this.pos.y)]);
    }
  }

  mourir(cause) {
    if (!this.dead) {
      this.dead = true;
      this.causeMort = cause;
    }
  }

  // ---------------------------------------------------------------------------
  // Optimisation : seulement les murs proches de la voiture
  // (les murs 2i et 2i+1 longent le point i du chemin, cf. Circuit.construireMurs)
  // ---------------------------------------------------------------------------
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

  mursProches(circuit, fenetre) {
    let n = circuit.chemin.points.length;
    let murs = [];
    let nb = min(fenetre * 2 + 1, n);
    for (let k = 0; k < nb; k++) {
      let i = ((this.indexChemin - fenetre + k) % n + n) % n;
      murs.push(circuit.murs[2 * i], circuit.murs[2 * i + 1]);
    }
    return murs;
  }

  // ---------------------------------------------------------------------------
  // Capteurs (prof 9b : look)
  // ---------------------------------------------------------------------------
  look(murs) {
    const inputs = [];
    let heading = this.cap;
    let nb = this.capteurs.nbRayons;
    let fov = radians(this.capteurs.angleVue);
    let vue = this.capteurs.distanceVue;

    for (let i = 0; i < nb; i++) {
      let angle = nb === 1 ? heading : heading - fov / 2 + (i * fov) / (nb - 1);
      let ray = this.rays[i];
      ray.setDir(angle);
      ray.setPos(this.pos.x, this.pos.y);

      let closest = null;
      let record = vue;
      for (let mur of murs) {
        const pt = ray.cast(mur);
        if (pt) {
          const d = p5.Vector.dist(this.pos, pt);
          if (d < record) {
            record = d;
            closest = pt;
          }
        }
      }
      inputs[i] = map(record, 0, vue, 1, 0);
      ray.end = closest;
    }

    // dernière entrée (option) : la vitesse normalisée
    if (this.capteurs.vitesse) {
      inputs.push(map(this.vel.mag(), 0, this.maxSpeed, 0, 1));
    }
    return inputs;
  }

  // ---------------------------------------------------------------------------
  // Décision (prof 9b : think) -> force de STEERING
  // ---------------------------------------------------------------------------
  think(inputs) {
    let outputs = this.brain.predict(inputs);
    this.derniersInputs = inputs;
    this.dernieresSorties = [outputs[0], outputs[1]];

    if (this.pilotage === 'pedales') {
      return this.piloterAvecPedales(outputs);
    }

    // pilotage du prof (9b) — sortie 0 : virage (en radians, entre -maxForce et +maxForce) ; sortie 1 : poussée
    let turnForce = map(outputs[0], 0, 1, -this.maxForce, this.maxForce);
    let thrust = map(outputs[1], 0, 1, 0, this.maxSpeed);

    // aide au démarrage (prof) : la première demi-seconde, on pousse un peu
    if (this.frameCount < 30) {
      thrust = max(thrust, this.maxSpeed * 0.5);
    }

    // vitesse souhaitée = cap actuel + virage, norme = poussée
    let desiredHeading = this.vel.heading() + turnForce;
    let desiredVel = p5.Vector.fromAngle(desiredHeading);
    desiredVel.setMag(thrust);

    // steering de Reynolds
    let steer = p5.Vector.sub(desiredVel, this.vel);
    steer.limit(this.maxForce);
    return steer;
  }

  // Pilotage « accélérateur + frein » : sortie 0 = volant, sortie 1 = pédale
  // (0 = frein à fond, 0,5 = rien, 1 = accélérateur à fond). Les deux forces viennent
  // des comportements tourner / accelerer / freiner de Vehicle (steering décomposé).
  piloterAvecPedales(outputs) {
    let angle = map(outputs[0], 0, 1, -this.maxForce, this.maxForce);
    let pedale = outputs[1] * 2 - 1;
    // aide au démarrage (comme le prof) : la première demi-seconde, on accélère un peu
    if (this.frameCount < 30) {
      pedale = max(pedale, 0.5);
    }
    let force = this.tourner(angle);
    force.add(pedale >= 0 ? this.accelerer(pedale) : this.freiner(-pedale));
    return force;
  }

  applyBehaviors(circuit) {
    if (this.dead) {
      return;
    }
    this.mettreAJourIndexChemin(circuit);
    let murs = this.mursProches(circuit, circuit.fenetreRayons);
    let inputs = this.look(murs);
    this.applyForce(this.think(inputs));
  }

  // ---------------------------------------------------------------------------
  // Physique et règles de mort (prof 9b : update)
  // ---------------------------------------------------------------------------
  update() {
    if (this.dead) {
      return;
    }
    this.frameCount++;

    // coup de pouce radical : après 60 images, moins de 40 px parcourus = éliminée
    if (this.frameCount === 60 && p5.Vector.dist(this.pos, this.startPos) < 40) {
      this.mourir('immobile au départ');
      return;
    }

    super.update();
    this.distanceParcourue += this.vel.mag();
    if (this.vel.magSq() > 0.0001) {
      this.cap = this.vel.heading();
    }
    this.memoriserTrace();

    // anti-camping : moins de 20 px en 60 images = sur place ou toupie
    this.framesMovingSlowly++;
    if (this.framesMovingSlowly > 60) {
      if (p5.Vector.dist(this.pos, this.prevPos) < 20) {
        this.framesStalled += 60;
      } else {
        this.framesStalled = 0;
        this.prevPos = this.pos.copy();
      }
      this.framesMovingSlowly = 0;
    }
    this.framesSinceLastCheckpoint++;
    if (this.framesStalled > 120) {
      this.mourir('sur place');
      return;
    }
    this.verifierCamping();
  }

  // ANTI-CAMPING (renforcé, réglable dans VoitureNeurones.antiCamping) :
  // avec le frein, une voiture peut « camper » : rouler au pas ou tourner en rond pour ne
  // jamais toucher de mur. Elle est éliminée si :
  // - sa vitesse moyenne sur la dernière fenêtre est trop basse (camping : trop lente) ;
  // - elle ne passe aucun checkpoint pendant trop longtemps (camping : aucun checkpoint).
  verifierCamping() {
    let regles = VoitureNeurones.antiCamping;
    if (!regles.actif) {
      if (this.framesSinceLastCheckpoint > 1200) {
        this.mourir('trop lente');
      }
      return;
    }
    if (this.framesSinceLastCheckpoint > regles.delaiCheckpoint) {
      this.mourir('camping (aucun checkpoint)');
      return;
    }
    if (this.frameCount % regles.fenetre === 0) {
      let parcouru = this.distanceParcourue - (this.distanceFenetre || 0);
      this.distanceFenetre = this.distanceParcourue;
      if (this.frameCount > regles.fenetre && parcouru / regles.fenetre < regles.vitesseMin * this.maxSpeed) {
        this.mourir('camping (trop lente)');
      }
    }
  }

  // murs touchés ou sortie de l'écran (prof 9b : checkCollisions)
  checkCollisions(circuit) {
    if (this.dead) {
      return;
    }
    let murs = this.mursProches(circuit, circuit.fenetreMurs);
    for (let mur of murs) {
      if (distPointToSegment(this.pos, mur.a, mur.b) < this.largeur / 1.8) {
        this.mourir('mur');
        return;
      }
    }
    if (this.pos.x < 0 || this.pos.x > width || this.pos.y < 0 || this.pos.y > height) {
      this.mourir('hors écran');
    }
  }

  // checkpoints dans l'ordre + détection du sens inverse (prof 9b : checkCheckpoints)
  checkCheckpoints(cps, indexDepart) {
    if (this.dead || cps.length === 0) {
      return;
    }
    if (this.frameCount > 100 && this.vel.mag() > 0.5) {
      let cp1 = cps[this.checkpointIndex];
      let cp2 = cps[(this.checkpointIndex + 1) % cps.length];
      let trackDir = p5.Vector.sub(cp2.midpoint(), cp1.midpoint()).normalize();
      let produit = this.vel.copy().normalize().dot(trackDir);
      if (produit < -0.3) {
        this.wrongWayCount++;
        if (this.wrongWayCount > 100) {
          this.mourir('sens inverse');
          return;
        }
      } else if (produit > 0.2) {
        this.wrongWayCount = max(0, this.wrongWayCount - 5);
      }
    }

    let goal = cps[this.checkpointIndex];
    if (distPointToSegment(this.pos, goal.a, goal.b) < 40) {
      this.checkpointIndex = (this.checkpointIndex + 1) % cps.length;
      this.checkpointsPasses++;
      this.score += 50;
      this.framesSinceLastCheckpoint = 0;
      this.wrongWayCount = 0;
      // tour complet : on a repassé la ligne de départ (prof : +200, et la course s'arrête)
      if (this.checkpointsPasses > 1 && goal === cps[indexDepart]) {
        this.laps++;
        this.score += 200;
        if (this.laps >= this.toursAFaire) {
          this.finished = true;
          this.mourir('arrivée');
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Dessin
  // ---------------------------------------------------------------------------
  show(estMeilleure) {
    if (this.dead) {
      return;
    }
    // rayons : ceux de la meilleure voiture, ou de toutes en debug
    if (estMeilleure || Vehicle.debug) {
      push();
      stroke(estMeilleure ? color(255, 230, 0, 170) : color(255, 255, 255, 25));
      strokeWeight(1);
      this.rays.forEach((ray) => {
        if (ray.end) {
          line(this.pos.x, this.pos.y, ray.end.x, ray.end.y);
        } else {
          line(this.pos.x, this.pos.y, this.pos.x + ray.dir.x * this.capteurs.distanceVue,
            this.pos.y + ray.dir.y * this.capteurs.distanceVue);
        }
      });
      pop();
    }

    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.cap);
    rectMode(CENTER);
    let L = this.longueur;
    let l = this.largeur;
    if (!Vehicle.design) {
      // apparence du prof : rectangle blanc transparent, vert pour la meilleure
      noStroke();
      fill(estMeilleure ? color(0, 255, 0) : color(255, 60));
      rect(0, 0, L, l);
      pop();
      return;
    }
    noStroke();
    if (estMeilleure) {
      drawingContext.shadowBlur = 14;
      drawingContext.shadowColor = this.couleurPropre ? `rgb(${this.couleur.join(',')})` : '#3eff8b';
    }
    if (estMeilleure && !this.couleurPropre) {
      fill(62, 255, 139);
    } else {
      fill(this.couleur[0], this.couleur[1], this.couleur[2], this.couleurPropre ? 255 : 140);
    }
    rect(0, 0, L, l, 3);
    drawingContext.shadowBlur = 0;
    fill(20, 30, 50, estMeilleure ? 255 : 150);
    rect(L * 0.12, 0, L * 0.22, l * 0.7, 2);
    this.dessinerPedales(L, l);
    pop();
  }

  // feux stop rouges quand elle freine, flamme bleue quand elle accélère fort
  dessinerPedales(L, l) {
    if (this.pilotage !== 'pedales') {
      return;
    }
    noStroke();
    if (this.pedale < -0.05) {
      drawingContext.shadowBlur = 8;
      drawingContext.shadowColor = '#ff2020';
      fill(255, 30, 30, 120 + 135 * -this.pedale);
      rect(-L / 2, -l * 0.32, 3, 3);
      rect(-L / 2, l * 0.32, 3, 3);
      drawingContext.shadowBlur = 0;
    } else if (this.pedale > 0.6) {
      fill(90, 180, 255, 200 * this.pedale);
      triangle(-L / 2, -2, -L / 2, 2, -L / 2 - 4 - 6 * this.pedale, 0);
    }
  }
}
