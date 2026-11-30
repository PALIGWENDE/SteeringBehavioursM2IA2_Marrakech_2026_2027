// Classe de base des souris et des chats : comportements de l'article de Craig
// Reynolds (GDC 1999). Chaque comportement RETOURNE une force (vitesse désirée -
// vitesse courante, limitée à maxForce) ; les sous-classes les combinent.
class Vehicle {
  static debug = false;
  static design = true;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D();
    this.acc = createVector(0, 0);
    this.maxSpeed = 3;
    this.maxForce = 0.15;
    this.r = 8;

    // wander (cercle devant le véhicule, point qui glisse au hasard dessus)
    this.distanceCercle = 60;
    this.wanderRadius = 25;
    this.wanderTheta = 0;
    this.displaceRange = 0.3;

    // pursue / evade : temps de prédiction T = distance × facteurPrediction
    this.facteurPrediction = 0.05;

    // boundaries : marge près des bords
    this.margeEcran = 40;
  }

  // SEEK : vitesse désirée vers la cible
  seek(cible) {
    let vitesseDesiree = p5.Vector.sub(cible, this.pos);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // FLEE : vitesse désirée à l'opposé de la menace
  flee(menace) {
    let vitesseDesiree = p5.Vector.sub(this.pos, menace);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // position future d'un véhicule : pos + vel × T, avec T = distance × c (Reynolds)
  positionFuture(vehicule) {
    let T = p5.Vector.dist(this.pos, vehicule.pos) * this.facteurPrediction;
    return p5.Vector.add(vehicule.pos, p5.Vector.mult(vehicule.vel, T));
  }

  // PURSUIT : seek de la position future de la proie
  pursue(proie) {
    return this.seek(this.positionFuture(proie));
  }

  // EVASION : flee de la position future du poursuivant
  evade(poursuivant) {
    return this.flee(this.positionFuture(poursuivant));
  }

  // WANDER : petit déplacement aléatoire d'un point sur un cercle devant le véhicule
  wander() {
    let centre = this.vel.copy();
    if (centre.magSq() === 0) {
      centre = createVector(1, 0);
    }
    centre.setMag(this.distanceCercle);
    centre.add(this.pos);
    let theta = this.wanderTheta + this.vel.heading();
    let point = createVector(this.wanderRadius * cos(theta), this.wanderRadius * sin(theta));
    point.add(centre);
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);
    let force = p5.Vector.sub(point, this.pos);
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

  // SÉPARATION : chaque voisin trop proche repousse, avec un poids 1/distance
  separation(voisins, distanceMin) {
    let somme = createVector(0, 0);
    let compte = 0;
    voisins.forEach((voisin) => {
      let d = p5.Vector.dist(this.pos, voisin.pos);
      if (d > 0 && d < distanceMin) {
        let ecart = p5.Vector.sub(this.pos, voisin.pos);
        ecart.normalize();
        ecart.div(d);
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

  // sécurité : ne jamais sortir de l'écran
  contraindreDansEcran() {
    this.pos.x = constrain(this.pos.x, this.r, width - this.r);
    this.pos.y = constrain(this.pos.y, this.r, height - this.r);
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
