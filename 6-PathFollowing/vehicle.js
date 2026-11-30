// Classe de base de tous les éléments animés du sketch.
// Basée sur les vehicle.js des exemples 3-Arrival_correction et 4-Wander,
// complétée avec les comportements de l'article de Craig Reynolds (GDC 1999).
//
// Règle : chaque comportement RETOURNE une force (il ne l'applique pas).
// La combinaison des forces se fait dans applyBehaviors() des sous-classes.
class Vehicle {
  static debug = false;

  constructor(x, y, image = null) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxSpeed = 4;
    this.maxForce = 0.2;
    this.mass = 1;
    this.r = 16;
    this.couleur = 'white';

    // sprite image du véhicule (optionnel)
    this.image = image;

    // pour comportement arrive
    this.rayonZoneDeFreinage = 100;

    // pour comportement pursue : temps de prédiction T = distance * c (Reynolds)
    this.facteurPrediction = 0.05;

    // pour comportement wander
    this.distanceCercle = 150;
    this.wanderRadius = 50;
    this.wanderTheta = -Math.PI / 2;
    this.displaceRange = 0.3;

    // pour comportement avoid : longueur du "couloir" devant le véhicule
    this.distanceAnticipation = 100;

    // pour comportement followPath
    this.distancePrediction = 25;
    this.distanceAvantSurChemin = 25;

    // pour comportements de groupe
    this.rayonSeparation = 50;
    this.rayonVoisinage = 100;
    this.poidsSeparation = 1.5;
    this.poidsAlignement = 1;
    this.poidsCohesion = 1;

    // traînée derrière le véhicule (0 = désactivée)
    this.path = [];
    this.pathLength = 0;
    this.pathSpacingInFrames = 5;
  }

  // ---------------------------------------------------------------
  // SEEK / ARRIVE (Reynolds : Seek, Arrival)
  // desiredSpeed = (cible - position) normalisé * maxSpeed
  // force = desiredSpeed - vitesse courante
  // Avec arrival = true, la vitesse désirée diminue dans la zone de freinage.
  // d = distance à laquelle on veut s'arrêter avant la cible
  // ---------------------------------------------------------------
  seek(target, arrival = false, d = 0) {
    let valueDesiredSpeed = this.maxSpeed;

    if (arrival) {
      if (Vehicle.debug) {
        push();
        stroke(255, 255, 255, 80);
        noFill();
        circle(target.x, target.y, this.rayonZoneDeFreinage * 2);
        pop();
      }

      let distance = p5.Vector.dist(this.pos, target);
      if (distance < this.rayonZoneDeFreinage) {
        valueDesiredSpeed = map(distance, d, this.rayonZoneDeFreinage, 0, this.maxSpeed);
      }
    }

    let desiredSpeed = p5.Vector.sub(target, this.pos);
    desiredSpeed.setMag(valueDesiredSpeed);

    let force = p5.Vector.sub(desiredSpeed, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  arrive(target, d = 0) {
    return this.seek(target, true, d);
  }

  // ---------------------------------------------------------------
  // FLEE (Reynolds : Flee)
  // Inverse de seek : la vitesse désirée pointe à l'opposé de la cible.
  // distancePanique : on ne fuit que si la cible est plus proche que ça.
  // ---------------------------------------------------------------
  flee(target, distancePanique = Infinity) {
    let distance = p5.Vector.dist(this.pos, target);
    if (distance > distancePanique) {
      return createVector(0, 0);
    }

    let desiredSpeed = p5.Vector.sub(this.pos, target);
    desiredSpeed.setMag(this.maxSpeed);

    let force = p5.Vector.sub(desiredSpeed, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // ---------------------------------------------------------------
  // PURSUE / EVADE (Reynolds : Pursuit, Evasion)
  // On vise la position future de la cible : pos + vel * T
  // avec T proportionnel à la distance (T = D * c).
  // ---------------------------------------------------------------
  predictionPosition(vehicle) {
    let distance = p5.Vector.dist(this.pos, vehicle.pos);
    let T = distance * this.facteurPrediction;
    let prediction = p5.Vector.mult(vehicle.vel, T);
    prediction.add(vehicle.pos);

    if (Vehicle.debug) {
      push();
      fill(0, 255, 0);
      noStroke();
      circle(prediction.x, prediction.y, 12);
      pop();
    }
    return prediction;
  }

  pursue(vehicle) {
    return this.seek(this.predictionPosition(vehicle));
  }

  evade(vehicle, distancePanique = Infinity) {
    return this.flee(this.predictionPosition(vehicle), distancePanique);
  }

  // ---------------------------------------------------------------
  // WANDER (Reynolds : Wander) — repris de 4-Wander
  // Un cercle devant le véhicule, un point qui se déplace un peu
  // aléatoirement sur ce cercle à chaque frame. La force va du véhicule
  // vers ce point.
  // ---------------------------------------------------------------
  wander() {
    // point devant le véhicule, centre du cercle
    let pointDevant = this.vel.copy();
    pointDevant.setMag(this.distanceCercle);
    pointDevant.add(this.pos);

    // point sur le cercle, à l'angle wanderTheta par rapport au cap du véhicule
    let theta = this.wanderTheta + this.vel.heading();
    let pointSurLeCercle = createVector(
      this.wanderRadius * cos(theta),
      this.wanderRadius * sin(theta),
    );
    pointSurLeCercle.add(pointDevant);

    if (Vehicle.debug) {
      push();
      noFill();
      stroke(255, 255, 255, 120);
      circle(pointDevant.x, pointDevant.y, this.wanderRadius * 2);

      // ligne en pointillés du véhicule vers le centre du cercle
      drawingContext.setLineDash([5, 15]);
      line(this.pos.x, this.pos.y, pointDevant.x, pointDevant.y);
      drawingContext.setLineDash([]);

      fill('green');
      noStroke();
      circle(pointSurLeCercle.x, pointSurLeCercle.y, 10);

      stroke('yellow');
      line(this.pos.x, this.pos.y, pointSurLeCercle.x, pointSurLeCercle.y);
      pop();
    }

    // petit déplacement aléatoire du point sur le cercle
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    let force = p5.Vector.sub(pointSurLeCercle, this.pos);
    force.setMag(this.maxForce);
    return force;
  }

  // ---------------------------------------------------------------
  // AVOID (Reynolds : Obstacle avoidance)
  // On considère un "couloir" devant le véhicule (largeur = diamètre du
  // véhicule, longueur proportionnelle à la vitesse). Parmi les obstacles
  // qui coupent ce couloir, le plus proche est la menace. La force est
  // latérale, du côté opposé à l'obstacle (+ un léger freinage).
  // Un obstacle seulement à côté (pas devant) ne provoque aucune force.
  // ---------------------------------------------------------------
  avoid(obstacles) {
    let vitesse = this.vel.mag();
    if (vitesse < 0.01) {
      return createVector(0, 0);
    }

    // repère local du véhicule : avant et côté
    let avant = p5.Vector.div(this.vel, vitesse);
    let cote = createVector(-avant.y, avant.x);
    let longueurCouloir = this.r + this.distanceAnticipation * (vitesse / this.maxSpeed);

    let menace = null;
    let distanceMenace = Infinity;
    let lateralMenace = 0;

    obstacles.forEach((obstacle) => {
      if (obstacle === this) {
        return;
      }
      let versObstacle = p5.Vector.sub(obstacle.pos, this.pos);
      let distanceAvant = versObstacle.dot(avant);
      let distanceLaterale = versObstacle.dot(cote);

      // obstacle entièrement derrière ou au-delà du couloir : ignoré
      if (distanceAvant + obstacle.r < 0 || distanceAvant - obstacle.r > longueurCouloir) {
        return;
      }
      // obstacle trop à côté pour toucher le couloir : ignoré
      if (abs(distanceLaterale) > this.r + obstacle.r) {
        return;
      }
      // on garde l'obstacle le plus proche
      if (distanceAvant < distanceMenace) {
        menace = obstacle;
        distanceMenace = distanceAvant;
        lateralMenace = distanceLaterale;
      }
    });

    if (Vehicle.debug) {
      this.dessinerCouloir(longueurCouloir, menace !== null);
      if (menace !== null) {
        push();
        noFill();
        stroke('red');
        strokeWeight(3);
        circle(menace.pos.x, menace.pos.y, menace.r * 2 + 10);
        pop();
      }
    }

    if (menace === null) {
      return createVector(0, 0);
    }

    // plus l'obstacle est proche, plus la réaction est forte
    let urgence = constrain(1 - distanceMenace / longueurCouloir, 0.2, 1);

    // côté opposé à l'obstacle (si pile devant, on choisit un côté)
    let signe = lateralMenace >= 0 ? -1 : 1;
    let force = p5.Vector.mult(cote, signe * this.maxForce * urgence);

    // léger freinage
    let freinage = p5.Vector.mult(avant, -this.maxForce * urgence * 0.5);
    force.add(freinage);
    return force;
  }

  dessinerCouloir(longueur, danger) {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    noFill();
    stroke(danger ? color(255, 0, 0) : color(255, 255, 255, 80));
    rect(0, -this.r, longueur, this.r * 2);
    pop();
  }

  // ---------------------------------------------------------------
  // BOUNDARIES (Reynolds : Containment) — repris de 3-Arrival_correction
  // Près d'un bord du rectangle (bx, by, bw, bh), la vitesse désirée est
  // "réfléchie" vers l'intérieur. d = largeur de la marge.
  // ---------------------------------------------------------------
  boundaries(bx, by, bw, bh, d) {
    let vitesseDesiree = null;

    if (this.pos.x < bx + d) {
      vitesseDesiree = createVector(this.maxSpeed, this.vel.y);
    } else if (this.pos.x > bx + bw - d) {
      vitesseDesiree = createVector(-this.maxSpeed, this.vel.y);
    }

    if (this.pos.y < by + d) {
      vitesseDesiree = createVector(this.vel.x, this.maxSpeed);
    } else if (this.pos.y > by + bh - d) {
      vitesseDesiree = createVector(this.vel.x, -this.maxSpeed);
    }

    if (vitesseDesiree === null) {
      return createVector(0, 0);
    }

    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // ---------------------------------------------------------------
  // FOLLOW PATH (Reynolds : Path following)
  // Le chemin est une polyligne fermée + un rayon (un "tube").
  // 1. on prédit la position future du véhicule
  // 2. on la projette sur le segment du chemin le plus proche
  // 3. si la position future est dans le tube : aucune force
  //    sinon : seek d'un point un peu en avant du projeté
  //    (le "en avant" impose le sens de parcours du chemin)
  // ---------------------------------------------------------------
  followPath(path) {
    let points = path.positions();
    if (points.length < 2) {
      return createVector(0, 0);
    }

    // 1. position future
    let futur = this.vel.copy();
    futur.setMag(this.distancePrediction);
    futur.add(this.pos);

    // 2. projection sur le segment le plus proche
    let meilleurProjete = null;
    let meilleureDirection = null;
    let recordDistance = Infinity;

    for (let i = 0; i < points.length; i++) {
      let a = points[i];
      let b = points[(i + 1) % points.length];
      let projete = this.projectionSurSegment(futur, a, b);
      let distance = p5.Vector.dist(futur, projete);
      if (distance < recordDistance) {
        recordDistance = distance;
        meilleurProjete = projete;
        meilleureDirection = p5.Vector.sub(b, a);
      }
    }

    // point cible : un peu en avant du projeté, dans le sens du chemin
    meilleureDirection.setMag(this.distanceAvantSurChemin);
    let cible = p5.Vector.add(meilleurProjete, meilleureDirection);
    let horsDuTube = recordDistance > path.rayon;

    if (Vehicle.debug) {
      push();
      stroke(255, 255, 255, 120);
      line(this.pos.x, this.pos.y, futur.x, futur.y);
      noStroke();
      fill(horsDuTube ? 'red' : 'white');
      circle(futur.x, futur.y, 8);
      fill('green');
      circle(meilleurProjete.x, meilleurProjete.y, 8);
      if (horsDuTube) {
        stroke('red');
        line(futur.x, futur.y, cible.x, cible.y);
        noStroke();
        fill('yellow');
        circle(cible.x, cible.y, 10);
      }
      pop();
    }

    // 3. dans le tube : pas de correction (Reynolds)
    if (!horsDuTube) {
      return createVector(0, 0);
    }
    return this.seek(cible);
  }

  // point du segment [a, b] le plus proche de p
  projectionSurSegment(p, a, b) {
    let ab = p5.Vector.sub(b, a);
    let longueurCarre = ab.magSq();
    if (longueurCarre === 0) {
      return a.copy();
    }
    let ap = p5.Vector.sub(p, a);
    let t = constrain(ap.dot(ab) / longueurCarre, 0, 1);
    return p5.Vector.add(a, ab.mult(t));
  }

  // ---------------------------------------------------------------
  // SEPARATION (Reynolds) : s'éloigner des voisins trop proches,
  // chaque voisin pèse 1/distance.
  // ---------------------------------------------------------------
  separate(vehicles) {
    let somme = createVector(0, 0);
    let compte = 0;

    vehicles.forEach((autre) => {
      if (autre === this) {
        return;
      }
      let distance = p5.Vector.dist(this.pos, autre.pos);
      if (distance > 0 && distance < this.rayonSeparation) {
        let diff = p5.Vector.sub(this.pos, autre.pos);
        diff.setMag(1 / distance);
        somme.add(diff);
        compte += 1;
      }
    });

    if (compte === 0) {
      return createVector(0, 0);
    }

    somme.setMag(this.maxSpeed);
    let force = p5.Vector.sub(somme, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // ---------------------------------------------------------------
  // ALIGNMENT (Reynolds) : prendre la vitesse moyenne des voisins.
  // ---------------------------------------------------------------
  align(vehicles) {
    let somme = createVector(0, 0);
    let compte = 0;

    vehicles.forEach((autre) => {
      if (autre === this) {
        return;
      }
      if (p5.Vector.dist(this.pos, autre.pos) < this.rayonVoisinage) {
        somme.add(autre.vel);
        compte += 1;
      }
    });

    if (compte === 0) {
      return createVector(0, 0);
    }

    somme.setMag(this.maxSpeed);
    let force = p5.Vector.sub(somme, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // ---------------------------------------------------------------
  // COHESION (Reynolds) : aller vers le centre de gravité des voisins.
  // ---------------------------------------------------------------
  cohesion(vehicles) {
    let centre = createVector(0, 0);
    let compte = 0;

    vehicles.forEach((autre) => {
      if (autre === this) {
        return;
      }
      if (p5.Vector.dist(this.pos, autre.pos) < this.rayonVoisinage) {
        centre.add(autre.pos);
        compte += 1;
      }
    });

    if (compte === 0) {
      return createVector(0, 0);
    }

    centre.div(compte);
    return this.seek(centre);
  }

  // ---------------------------------------------------------------
  // FLOCKING (Reynolds) : somme pondérée séparation + alignement + cohésion.
  // ---------------------------------------------------------------
  flock(vehicles) {
    let separation = this.separate(vehicles).mult(this.poidsSeparation);
    let alignement = this.align(vehicles).mult(this.poidsAlignement);
    let cohesion = this.cohesion(vehicles).mult(this.poidsCohesion);

    let force = createVector(0, 0);
    force.add(separation);
    force.add(alignement);
    force.add(cohesion);
    return force;
  }

  // ---------------------------------------------------------------
  // LOCOMOTION (modèle point-masse de Reynolds)
  // acceleration = force / masse ; vitesse limitée à maxSpeed
  // ---------------------------------------------------------------
  applyForce(force) {
    let acceleration = p5.Vector.div(force, this.mass);
    this.acc.add(acceleration);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);

    // traînée : une position mémorisée tous les pathSpacingInFrames frames
    if (this.pathLength > 0 && frameCount % this.pathSpacingInFrames === 0) {
      this.path.push(this.pos.copy());
    }
    if (this.path.length > this.pathLength) {
      this.path.shift();
    }
  }

  show() {
    // traînée avec un dégradé de couleur (repris de 4-Wander)
    this.path.forEach((p, index) => {
      let inter = map(index, this.path.length, 0, 0, 1);
      let couleurTrainee = lerpColor(color('red'), color('blue'), inter);
      push();
      noStroke();
      fill(couleurTrainee);
      circle(p.x, p.y, 3);
      pop();
    });

    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());

    if (this.image !== null) {
      // l'image de la fusée pointe vers le haut : on la tourne de -90°
      rotate(-PI / 2);
      imageMode(CENTER);
      image(this.image, 0, 0, this.r * 2, this.r * 2);
    } else {
      fill(this.couleur);
      stroke(0);
      strokeWeight(2);
      triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    }
    pop();

    if (Vehicle.debug) {
      // vecteur vitesse (x10 pour être visible)
      this.dessinerVecteur(this.pos, p5.Vector.mult(this.vel, 10), 'cyan');
    }
  }

  dessinerVecteur(origine, vecteur, couleur) {
    push();
    stroke(couleur);
    strokeWeight(2);
    translate(origine.x, origine.y);
    line(0, 0, vecteur.x, vecteur.y);
    rotate(vecteur.heading());
    translate(vecteur.mag(), 0);
    fill(couleur);
    noStroke();
    triangle(0, 0, -6, -3, -6, 3);
    pop();
  }

  // bouclage aux bords de l'écran
  edges() {
    if (this.pos.x > width + this.r) {
      this.pos.x = -this.r;
    } else if (this.pos.x < -this.r) {
      this.pos.x = width + this.r;
    }
    if (this.pos.y > height + this.r) {
      this.pos.y = -this.r;
    } else if (this.pos.y < -this.r) {
      this.pos.y = height + this.r;
    }
  }
}
