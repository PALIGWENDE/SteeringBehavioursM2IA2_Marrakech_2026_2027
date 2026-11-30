// Classe de base des poissons, du requin et des obstacles : comportements de
// l'article de Craig Reynolds (GDC 1999) et du sketch 7-Boids du professeur.
// Chaque comportement RETOURNE une force (vitesse désirée - vitesse courante,
// limitée à maxForce) ; les sous-classes les combinent dans applyBehaviors().
class Vehicle {
  static debug = false;
  static design = true;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D();
    this.acc = createVector(0, 0);
    this.maxSpeed = 5;
    this.maxForce = 0.2;
    this.r = 6;

    // wander (valeurs du prof en 7-Boids)
    this.distanceCercle = 150;
    this.wanderRadius = 50;
    this.wanderTheta = 0;
    this.displaceRange = 0.1;

    // boundaries : marge près des bords (boundariesDistance du prof)
    this.margeEcran = 25;

    // arrive : rayon de freinage
    this.rayonFreinage = 100;

    // false : ce véhicule ne dessine pas ses aides de debug (ex. les bulles du décor)
    this.afficherDebug = true;
  }

  // SEEK : vitesse désirée vers la cible
  seek(cible) {
    let vitesseDesiree = p5.Vector.sub(cible, this.pos);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // FLEE : l'inverse de seek (comme le prof : seek × -1)
  flee(menace) {
    return this.seek(menace).mult(-1);
  }

  // ARRIVAL : comme seek, mais la vitesse désirée diminue dans le rayon de freinage
  arrive(cible) {
    let vitesseDesiree = p5.Vector.sub(cible, this.pos);
    let d = vitesseDesiree.mag();
    let vitesse = this.maxSpeed;
    if (d < this.rayonFreinage) {
      vitesse = map(d, 0, this.rayonFreinage, 0, this.maxSpeed);
    }
    vitesseDesiree.setMag(vitesse);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // FUITE DANS UN RAYON (fleeWithTargetRadius du prof) : on ne fuit que si la menace
  // est à moins de (son rayon + marge) ; sinon force nulle
  fleeDansRayon(menace, marge) {
    let rayonZone = menace.r + marge;
    if (p5.Vector.dist(this.pos, menace.pos) < rayonZone) {
      return this.flee(menace.pos);
    }
    return createVector(0, 0);
  }

  // WANDER (prof 7-Boids) : point qui glisse au hasard sur un cercle devant le véhicule
  wander() {
    let centre = this.vel.copy();
    if (centre.magSq() === 0) {
      centre = createVector(1, 0);
    }
    centre.setMag(this.distanceCercle);
    centre.add(this.pos);
    let angle = this.vel.heading() + this.wanderTheta;
    let pointSurCercle = createVector(this.wanderRadius * cos(angle), this.wanderRadius * sin(angle));
    pointSurCercle.add(centre);
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    if (Vehicle.debug && this.afficherDebug) {
      push();
      noFill();
      stroke(255, 255, 255, 90);
      line(this.pos.x, this.pos.y, centre.x, centre.y);
      circle(centre.x, centre.y, this.wanderRadius * 2);
      noStroke();
      fill(120, 255, 120);
      circle(pointSurCercle.x, pointSurCercle.y, 8);
      pop();
    }

    let force = p5.Vector.sub(pointSurCercle, this.pos);
    force.sub(this.vel);
    force.setMag(this.maxForce);
    return force;
  }

  // BOUNDARIES (containment) : près d'un bord, la vitesse désirée repart vers l'intérieur
  boundaries() {
    let d = this.margeEcran;
    let vx = null;
    let vy = null;
    if (this.pos.x < d) {
      vx = this.maxSpeed;
    } else if (this.pos.x > width - d) {
      vx = -this.maxSpeed;
    }
    if (this.pos.y < d) {
      vy = this.maxSpeed;
    } else if (this.pos.y > height - d) {
      vy = -this.maxSpeed;
    }
    if (vx === null && vy === null) {
      return createVector(0, 0);
    }
    let vitesseDesiree = createVector(vx !== null ? vx : this.vel.x, vy !== null ? vy : this.vel.y);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // ÉVITEMENT D'OBSTACLES (algorithme du prof en 7-Boids) :
  // deux points devant le véhicule (vel × 30 et vel × 15) + sa position ; on prend celui
  // qui est le plus près du centre de l'obstacle le plus proche. S'il est dans
  // (rayon de l'obstacle + demi-largeur du véhicule), la force pousse ce point hors du cercle.
  avoid(obstacles) {
    if (obstacles.length === 0) {
      return createVector(0, 0);
    }
    let ahead = p5.Vector.mult(this.vel, 30);
    let ahead2 = p5.Vector.mult(this.vel, 15);
    let pointAhead = p5.Vector.add(this.pos, ahead);
    let pointAhead2 = p5.Vector.add(this.pos, ahead2);

    let obstacle = this.lePlusProche(obstacles);
    let distance = p5.Vector.dist(obstacle.pos, pointAhead);
    let pointLePlusProche = pointAhead;
    let distance2 = p5.Vector.dist(obstacle.pos, pointAhead2);
    if (distance2 < distance) {
      distance = distance2;
      pointLePlusProche = pointAhead2;
    }
    let distance3 = p5.Vector.dist(obstacle.pos, this.pos);
    if (distance3 < distance) {
      distance = distance3;
      pointLePlusProche = this.pos;
    }

    let largeurZone = this.r / 2;
    if (Vehicle.debug && this.afficherDebug) {
      push();
      stroke(255, 255, 255, 40);
      strokeWeight(largeurZone * 2);
      line(this.pos.x, this.pos.y, pointAhead.x, pointAhead.y);
      pop();
    }

    if (distance < obstacle.r + largeurZone) {
      let force = p5.Vector.sub(pointLePlusProche, obstacle.pos);
      force.setMag(this.maxForce / 2);
      if (Vehicle.debug && this.afficherDebug) {
        push();
        stroke(255, 220, 0);
        strokeWeight(2);
        line(obstacle.pos.x, obstacle.pos.y, pointLePlusProche.x, pointLePlusProche.y);
        pop();
      }
      return force;
    }
    return createVector(0, 0);
  }

  // le véhicule le plus proche dans une liste (getVehiculeLePlusProche du prof)
  lePlusProche(liste) {
    let record = Infinity;
    let plusProche = null;
    liste.forEach((autre) => {
      if (autre === this) {
        return;
      }
      let d = p5.Vector.dist(this.pos, autre.pos);
      if (d < record) {
        record = d;
        plusProche = autre;
      }
    });
    return plusProche;
  }

  // VOISINAGE (Reynolds) : à moins de "rayon" (CERCLE) et, si angleVue < 360,
  // dans un ARC de cercle devant soi (angle total en degrés)
  voisins(liste, rayon, angleVue = 360) {
    let cap = this.vel.magSq() > 0 ? this.vel : createVector(1, 0);
    let demiAngle = radians(angleVue) / 2;
    return liste.filter((autre) => {
      if (autre === this) {
        return false;
      }
      let versAutre = p5.Vector.sub(autre.pos, this.pos);
      if (versAutre.magSq() > rayon * rayon) {
        return false;
      }
      return angleVue >= 360 || abs(cap.angleBetween(versAutre)) <= demiAngle;
    });
  }

  // ALIGNEMENT : vitesse désirée = vitesse moyenne des voisins
  align(voisins) {
    if (voisins.length === 0) {
      return createVector(0, 0);
    }
    let moyenne = createVector(0, 0);
    voisins.forEach((voisin) => moyenne.add(voisin.vel));
    moyenne.div(voisins.length);
    moyenne.setMag(this.maxSpeed);
    let force = p5.Vector.sub(moyenne, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // COHÉSION : seek du barycentre des voisins
  cohesion(voisins) {
    if (voisins.length === 0) {
      return createVector(0, 0);
    }
    let barycentre = createVector(0, 0);
    voisins.forEach((voisin) => barycentre.add(voisin.pos));
    barycentre.div(voisins.length);
    return this.seek(barycentre);
  }

  // SÉPARATION : chaque voisin repousse, avec un poids 1/distance (prof : diff / d²)
  separation(voisins) {
    let somme = createVector(0, 0);
    let compte = 0;
    voisins.forEach((voisin) => {
      let d = p5.Vector.dist(this.pos, voisin.pos);
      if (d > 0) {
        let ecart = p5.Vector.sub(this.pos, voisin.pos);
        ecart.div(d * d);
        somme.add(ecart);
        compte += 1;
      }
    });
    if (compte === 0) {
      return createVector(0, 0);
    }
    somme.div(compte);
    somme.setMag(this.maxSpeed);
    let force = p5.Vector.sub(somme, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  // bords en tore (edges du prof) : ce qui sort d'un côté revient de l'autre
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

  // debug : voisinage (cercle ou arc de cercle)
  dessinerVoisinage(rayon, angleVue, couleur) {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.magSq() > 0 ? this.vel.heading() : 0);
    noStroke();
    fill(couleur);
    if (angleVue >= 360) {
      circle(0, 0, rayon * 2);
    } else {
      let demi = radians(angleVue) / 2;
      arc(0, 0, rayon * 2, rayon * 2, -demi, demi, PIE);
    }
    pop();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    fill(255);
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    pop();
  }
}
