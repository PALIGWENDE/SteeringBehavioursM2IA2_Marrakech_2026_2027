// Tâche 12 (partie Serpent) : serpent, sous-classe de Vehicle (repris de 3-Arrival/snake.js).
// - Le Snake LUI-MÊME est la tête : il fait arrive() vers la souris.
// - Chaque anneau est un Vehicle qui fait arrive() vers l'anneau précédent
//   (la tête pour le premier), en s'arrêtant à "espacement" pixels de lui.
class Snake extends Vehicle {
  constructor(x, y, nbAnneaux = 20, espacement = 20) {
    super(x, y);
    this.r = 16;
    // Tâche 14 / 15 : tête très réactive, elle colle à la souris
    // (au départ : vitesse 6, force 0,4, freinage 100 px)
    this.maxSpeed = 25;
    this.maxForce = 5;
    this.rayonFreinage = 25;
    this.espacement = espacement;

    // Tâche 13 : vitesse des anneaux (curseur), indépendante de celle de la tête
    // Tâche 15 : 45 par défaut pour suivre la tête rapide
    this.vitesseAnneaux = 45;
    // Tâche 13 : poids de la séparation entre anneaux non voisins (le corps ne se replie pas sur lui-même)
    // Tâche 16 : 0 depuis que les anneaux suivent la trace de la tête : quand la trace
    // fait un virage serré près de la tête, la séparation éjectait l'anneau de sa place
    // et le faisait osciller à l'arrêt
    this.poidsSeparation = 0;

    // Tâche 16 : comme un vrai serpent, la tête ONDULE de gauche à droite en
    // avançant ; les anneaux suivent son chemin, donc tout le corps forme des "S".
    // amplitude (curseur, 1 = ampleurMaxOndulation pixels de chaque côté) ;
    // frequence = vitesse à laquelle la vague avance
    this.amplitudeOndulation = 0.5;
    this.ampleurMaxOndulation = 40;
    this.frequenceOndulation = 0.15;
    this.phaseOndulation = 0;
    // mouvement de la cible (souris), lissé : l'ondulation se règle sur lui
    this.ciblePrecedente = null;
    this.mouvementCible = createVector(0, 0);

    // Tâche 16 : trace de la tête (au départ, une ligne droite derrière elle)
    this.trace = [];
    for (let k = 0; k <= (nbAnneaux + 2) * espacement; k += 4) {
      this.trace.push(createVector(x - k, y));
    }

    // Tâche 18 : true = comportement simple (arrive en chaîne, cf. applyBehaviorsSimple)
    this.modeSimple = false;

    // Tâche 19 : couleurs { corps, queue, motif } en [r, g, b] ; null = vert du joueur
    this.palette = null;

    // Tâche 16 : langue fourchue qui sort régulièrement
    this.periodeLangue = 1400;
    this.dureeLangue = 350;

    this.anneaux = [];
    for (let i = 0; i < nbAnneaux; i++) {
      let anneau = new Vehicle(x - (i + 1) * espacement, y);
      // le cou est plus fin que la tête, puis le corps s'affine vers la queue
      anneau.r = map(i, 0, nbAnneaux, this.r * 0.8, this.r * 0.25);
      this.anneaux.push(anneau);
    }
    this.appliquerVitesseAnneaux(this.vitesseAnneaux);
  }

  // Tâche 16 : ondulation. Le point visé par la tête oscille de part et d'autre
  // de la souris, perpendiculairement au déplacement : la tête trace un "S" et
  // les anneaux, qui suivent son chemin, donnent au corps la forme d'une vague.
  // La vague se règle sur le MOUVEMENT DE LA SOURIS (direction et vitesse lissées),
  // pas sur celui de la tête (sinon la tête relancerait sa propre ondulation) :
  // souris immobile -> décalage nul -> la tête se pose sur la souris.
  decalageOndulation(cible) {
    if (this.ciblePrecedente !== null) {
      let mouvement = p5.Vector.sub(cible, this.ciblePrecedente);
      this.mouvementCible.lerp(mouvement, 0.15);
    }
    this.ciblePrecedente = cible.copy();

    let vitesseCible = this.mouvementCible.mag();
    if (vitesseCible < 0.05 || this.amplitudeOndulation === 0) {
      return createVector(0, 0);
    }
    this.phaseOndulation += this.frequenceOndulation * min(vitesseCible / 3, 2);
    let facteurVitesse = constrain(vitesseCible / 2, 0, 1);
    // perpendiculaire à la direction dans laquelle la souris avance
    let cote = createVector(-this.mouvementCible.y, this.mouvementCible.x);
    cote.setMag(this.ampleurMaxOndulation * this.amplitudeOndulation * facteurVitesse * sin(this.phaseOndulation));
    return cote;
  }

  // Tâche 19 : longueur du serpent (tête + anneaux) : sert à savoir qui avale qui
  longueur() {
    return this.anneaux.length + 1;
  }

  // Tâche 19 : grandir de plusieurs anneaux d'un coup (après avoir avalé un serpent)
  ajouterAnneaux(nombre) {
    for (let i = 0; i < nombre; i++) {
      this.ajouterAnneau();
    }
  }

  // Tâche 19 : perdre un anneau (touché par un crachat ou un obstacle).
  // index : anneau touché (par défaut le dernier). Les anneaux suivants suivent
  // la trace : le corps se referme tout seul.
  perdreAnneau(index = this.anneaux.length - 1) {
    if (this.anneaux.length === 0) {
      return;
    }
    this.anneaux.splice(constrain(index, 0, this.anneaux.length - 1), 1);
    this.recalculerRayons();
  }

  // Tâche 19 : toutes les parties du corps (tête + anneaux)
  parties() {
    return [this, ...this.anneaux];
  }

  // Tâche 17 (jeu) : le serpent grandit d'un anneau, ajouté au bout de la queue
  ajouterAnneau() {
    let queue = this.anneaux.length > 0 ? this.anneaux[this.anneaux.length - 1].pos : this.pos;
    let anneau = new Vehicle(queue.x, queue.y);
    anneau.maxSpeed = this.vitesseAnneaux;
    anneau.maxForce = this.vitesseAnneaux * 0.15;
    this.anneaux.push(anneau);
    this.recalculerRayons();
  }

  // Tâche 17 : le corps s'affine toujours du cou vers la queue, quelle que soit sa longueur
  recalculerRayons() {
    let n = this.anneaux.length;
    this.anneaux.forEach((anneau, i) => {
      anneau.r = map(i, 0, max(n, 1), this.r * 0.8, this.r * 0.25);
    });
  }

  // Tâche 17 (jeu) : la tête touche-t-elle son propre corps ?
  // On ignore les 6 premiers anneaux (le cou) : comme dans les jeux de serpent,
  // un serpent trop court ne peut pas se mordre, et la tête peut faire demi-tour
  // sans toucher son cou.
  toucheSonCorps() {
    return this.anneaux.some((anneau, i) => i >= 6
      && p5.Vector.dist(this.pos, anneau.pos) < (this.r + anneau.r) * 0.6);
  }

  // Tâche 13 : règle la vitesse des anneaux (et leur force, pour qu'ils tournent aussi vite)
  appliquerVitesseAnneaux(vitesse) {
    this.vitesseAnneaux = vitesse;
    this.anneaux.forEach((anneau) => {
      anneau.maxSpeed = vitesse;
      anneau.maxForce = vitesse * 0.15;
    });
  }

  // Tâche 18 : comportement SIMPLE (Reynolds, comme 3-Arrival) : la tête fait
  // arrive vers la souris, chaque anneau fait arrive vers l'anneau précédent en
  // s'arrêtant à "espacement" pixels ; pas d'ondulation, pas de trace.
  applyBehaviorsSimple(cible) {
    this.applyForce(this.arrive(cible));
    this.anneaux.forEach((anneau, index) => {
      let precedent = index === 0 ? this : this.anneaux[index - 1];
      let distance = p5.Vector.dist(anneau.pos, precedent.pos);
      let force;
      if (distance > this.espacement) {
        force = anneau.arrive(precedent.pos, this.espacement + this.vitesseAnneaux, this.espacement);
      } else {
        // arrivé derrière le précédent : on freine jusqu'à l'arrêt
        force = p5.Vector.mult(anneau.vel, -1);
        force.limit(anneau.maxForce);
      }
      anneau.applyForce(force);
    });
  }

  // la tête suit la cible (la souris), chaque anneau suit le précédent
  applyBehaviors(cible) {
    if (this.modeSimple) {
      this.applyBehaviorsSimple(cible);
      return;
    }
    // Tâche 16 : arrive vers la souris décalée par l'ondulation
    let cibleOndulee = p5.Vector.add(cible, this.decalageOndulation(cible));
    this.applyForce(this.arrive(cibleOndulee));
    this.suivreTrace();
  }

  // Tâche 19 : les anneaux suivent la trace de la tête (séparé de applyBehaviors
  // pour que les serpents ennemis, dont la tête a sa propre IA, le réutilisent)
  suivreTrace() {
    this.anneaux.forEach((anneau, index) => {
      // Tâche 16 : comme un vrai serpent, le corps passe exactement là où la tête
      // est passée. L'anneau n° k fait ARRIVE vers le point de la trace de la tête
      // situé à (k + 1) × espacement derrière elle (donc juste derrière l'anneau
      // précédent, sur son chemin). Il s'y arrête : le serpent garde sa forme.
      // Zone de freinage = espacement + vitesse des anneaux (un anneau rapide
      // freine plus tôt et ne dépasse pas sa place).
      let place = this.pointSurTrace((index + 1) * this.espacement);
      let rayonFreinage = this.espacement + this.vitesseAnneaux;
      let force = anneau.arrive(place, rayonFreinage, 0);
      anneau.applyForce(force);

      // Tâche 13 : séparation avec les anneaux non voisins
      let separation = this.separationCorps(anneau, index);
      separation.mult(this.poidsSeparation);
      anneau.applyForce(separation);
    });
  }

  // Tâche 13 : SEPARATION (Reynolds) entre un anneau et les anneaux non voisins
  // (et la tête) trop proches : le corps ne se replie pas sur lui-même
  separationCorps(anneau, index) {
    let somme = createVector(0, 0);
    let compte = 0;
    let corps = [this, ...this.anneaux];
    // position de "anneau" dans corps = index + 1 ; on ignore lui-même et ses voisins directs
    corps.forEach((autre, k) => {
      if (abs(k - (index + 1)) <= 1) {
        return;
      }
      let distance = p5.Vector.dist(anneau.pos, autre.pos);
      if (distance > 0 && distance < this.espacement * 0.6) {
        let ecart = p5.Vector.sub(anneau.pos, autre.pos);
        ecart.setMag(1 / distance);
        somme.add(ecart);
        compte += 1;
      }
    });
    if (compte === 0) {
      return createVector(0, 0);
    }
    somme.setMag(anneau.maxSpeed);
    let force = p5.Vector.sub(somme, anneau.vel);
    force.limit(anneau.maxForce);
    return force;
  }

  update() {
    super.update();
    this.mettreAJourTrace();
    this.anneaux.forEach((anneau) => {
      anneau.update();
    });
    this.garderEspacementMinimum();
  }

  // Tâche 16 : la trace = les positions successives de la tête (la plus récente en
  // premier). On ajoute un point dès que la tête a bougé de 2 px, et on ne garde
  // que la longueur utile au corps.
  mettreAJourTrace() {
    if (this.trace.length === 0 || p5.Vector.dist(this.pos, this.trace[0]) >= 2) {
      this.trace.unshift(this.pos.copy());
    }
    let longueurUtile = (this.anneaux.length + 2) * this.espacement;
    let parcouru = 0;
    for (let i = 1; i < this.trace.length; i++) {
      parcouru += p5.Vector.dist(this.trace[i - 1], this.trace[i]);
      if (parcouru > longueurUtile) {
        this.trace.length = i + 1;
        break;
      }
    }
  }

  // Tâche 16 : point de la trace situé à "distance" pixels derrière la tête
  // (mesuré le long du chemin parcouru, pas à vol d'oiseau)
  pointSurTrace(distance) {
    let precedent = this.pos;
    let parcouru = 0;
    for (let i = 0; i < this.trace.length; i++) {
      let point = this.trace[i];
      let segment = p5.Vector.dist(precedent, point);
      if (segment > 0 && parcouru + segment >= distance) {
        return p5.Vector.lerp(precedent, point, (distance - parcouru) / segment);
      }
      parcouru += segment;
      precedent = point;
    }
    return precedent.copy();
  }

  // Tâche 13 : contrainte de sécurité : un anneau ne passe jamais sur le précédent
  // (s'il est trop près, on le replace à la distance minimale, dans sa direction)
  garderEspacementMinimum() {
    // Tâche 16 : 0,3 × espacement (et non 0,9) : sur une courbe, la distance à vol
    // d'oiseau entre deux anneaux est plus courte que l'espacement le long de la
    // trace ; un seuil trop haut les ferait vibrer à l'arrêt. Simple garde-fou.
    let distanceMin = this.espacement * 0.3;
    this.anneaux.forEach((anneau, index) => {
      let precedent = index === 0 ? this : this.anneaux[index - 1];
      let ecart = p5.Vector.sub(anneau.pos, precedent.pos);
      let distance = ecart.mag();
      if (distance < distanceMin) {
        if (distance === 0) {
          ecart = p5.Vector.random2D();
        }
        ecart.setMag(distanceMin);
        anneau.pos = p5.Vector.add(precedent.pos, ecart);
        // on annule aussi la part de vitesse qui pousse vers le précédent
        let normale = ecart.copy().normalize();
        let vitesseVersPrecedent = anneau.vel.dot(normale);
        if (vitesseVersPrecedent < 0) {
          anneau.vel.sub(p5.Vector.mult(normale, vitesseVersPrecedent));
        }
      }
    });
  }

  // Tâche 16 : dessin d'un vrai serpent : corps continu (et non des boules),
  // motif d'écailles en losanges, tête triangulaire arrondie, yeux à pupille
  // fendue, langue fourchue qui sort régulièrement
  show() {
    let corps = [this.pos, ...this.anneaux.map((anneau) => anneau.pos)];
    let rayons = [this.r * 0.85, ...this.anneaux.map((anneau) => anneau.r)];
    // Tâche 19 : palette propre (serpents ennemis), sinon le vert du joueur
    let palette = this.palette || {
      corps: Vehicle.design ? [70, 190, 100] : [90, 160, 60],
      queue: Vehicle.design ? [30, 100, 60] : [50, 100, 35],
      motif: Vehicle.design ? [20, 75, 45] : [45, 80, 25],
    };
    let couleurCorps = color(...palette.corps);
    let couleurQueue = color(...palette.queue);
    let couleurMotif = color(...palette.motif);

    // le corps : des segments épais aux bouts arrondis, de la queue vers la tête
    push();
    strokeCap(ROUND);
    if (Vehicle.design) {
      // Tâche 20 : en mode shader, un halo tous les 3 anneaux suffit (au lieu d'un
      // shadowBlur recalculé sur tout le corps)
      if (Vehicle.effetsShader && Vehicle.coucheLumieres !== null && Vehicle.coucheLumieres.disponible) {
        for (let i = 0; i < corps.length; i += 3) {
          Vehicle.lueur(rayons[i] * 1.6, 'rgba(80, 255, 160, 0.3)', corps[i].x, corps[i].y);
        }
      } else {
        Vehicle.lueur(12, 'rgba(80, 255, 160, 0.35)', this.pos.x, this.pos.y);
      }
    }
    for (let i = corps.length - 1; i > 0; i--) {
      stroke(lerpColor(couleurCorps, couleurQueue, i / corps.length));
      strokeWeight(rayons[i] * 2);
      line(corps[i].x, corps[i].y, corps[i - 1].x, corps[i - 1].y);
    }
    drawingContext.shadowBlur = 0;

    // le motif : un losange sombre un anneau sur deux, orienté le long du corps
    noStroke();
    fill(couleurMotif);
    for (let i = 1; i < corps.length; i += 2) {
      let angle = atan2(corps[i - 1].y - corps[i].y, corps[i - 1].x - corps[i].x);
      let r = rayons[i];
      push();
      translate(corps[i].x, corps[i].y);
      rotate(angle);
      quad(-r * 0.8, 0, 0, -r * 0.55, r * 0.8, 0, 0, r * 0.55);
      pop();
    }
    pop();

    // la tête, orientée dans l'axe du cou (plus stable que la vitesse qui ondule)
    let cap = this.anneaux.length > 0
      ? atan2(this.pos.y - this.anneaux[0].pos.y, this.pos.x - this.anneaux[0].pos.x)
      : this.vel.heading();
    let r = this.r;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(cap);

    // la langue fourchue : sort puis rentre pendant dureeLangue, toutes les periodeLangue ms
    let tempsLangue = millis() % this.periodeLangue;
    if (tempsLangue < this.dureeLangue) {
      let sortie = sin(PI * tempsLangue / this.dureeLangue);
      let longueur = r * 1.6 * sortie;
      stroke(220, 30, 60);
      strokeWeight(2);
      line(r * 1.2, 0, r * 1.2 + longueur, 0);
      line(r * 1.2 + longueur, 0, r * 1.2 + longueur + r * 0.4 * sortie, -r * 0.3 * sortie);
      line(r * 1.2 + longueur, 0, r * 1.2 + longueur + r * 0.4 * sortie, r * 0.3 * sortie);
    }

    // tête triangulaire arrondie, plus large que le cou
    noStroke();
    if (Vehicle.design) {
      Vehicle.lueur(18, 'rgba(80, 255, 160, 0.6)', this.pos.x, this.pos.y);
    }
    fill(couleurCorps);
    let contour = [
      [r * 1.3, 0], [r * 0.7, -r * 0.75], [-r * 0.3, -r * 1.0], [-r * 0.9, -r * 0.6],
      [-r * 0.9, r * 0.6], [-r * 0.3, r * 1.0], [r * 0.7, r * 0.75],
    ];
    beginShape();
    curveVertex(contour[contour.length - 1][0], contour[contour.length - 1][1]);
    contour.forEach((point) => {
      curveVertex(point[0], point[1]);
    });
    curveVertex(contour[0][0], contour[0][1]);
    curveVertex(contour[1][0], contour[1][1]);
    endShape(CLOSE);
    drawingContext.shadowBlur = 0;

    // motif en V sur le dessus de la tête
    fill(couleurMotif);
    triangle(-r * 0.7, -r * 0.45, r * 0.2, 0, -r * 0.7, r * 0.45);

    // yeux jaunes à pupille fendue (verticale par rapport à la tête)
    fill(240, 210, 60);
    ellipse(r * 0.45, -r * 0.55, r * 0.45, r * 0.4);
    ellipse(r * 0.45, r * 0.55, r * 0.45, r * 0.4);
    fill(0);
    ellipse(r * 0.47, -r * 0.55, r * 0.1, r * 0.32);
    ellipse(r * 0.47, r * 0.55, r * 0.1, r * 0.32);
    pop();

    // debug : chaque anneau vise le précédent
    if (Vehicle.debug) {
      push();
      stroke(255, 255, 255, 120);
      let precedent = this.pos;
      this.anneaux.forEach((anneau) => {
        line(anneau.pos.x, anneau.pos.y, precedent.x, precedent.y);
        precedent = anneau.pos;
      });
      noFill();
      stroke(255, 255, 255, 60);
      circle(mouseX, mouseY, this.rayonFreinage * 2);
      pop();
    }
  }
}
