// Classe de base de tout ce qui bouge dans la course.
// Algorithmes repris EXACTEMENT du professeur (prof-SteeringBehaviours) et de
// l'article de Craig Reynolds (GDC 1999) :
// - seek          : 5-2-PathFollowing/vehicle.js
// - follow        : 5-3-PathFollowingComplex/vehicle.js (path following de Reynolds)
// - findProjection: 5-3-PathFollowingComplex/vehicle.js
// - separate      : séparation de Reynolds (comportement de groupe)
// - tourner / accelerer / freiner : la force de steering de Reynolds décomposée en
//   partie LATÉRALE (tourner) et partie LONGITUDINALE (accélérer ou freiner), comme dans
//   le modèle de locomotion de l'article (« steering force = lateral + longitudinal »).
class Vehicle {
  static debug = false;
  // affichage soigné (herbe, vibreurs, halo des voitures) ; case « Design » du panneau
  static design = true;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.maxSpeed = 6;
    this.maxForce = 0.1;
    this.r = 16;

    // path following : distance de prédiction et distance "un peu plus loin"
    // sur le segment (25 et 25 chez le prof)
    this.distancePrediction = 25;
    this.distanceDevant = 25;

    // séparation : distance en dessous de laquelle on s'écarte des voisins
    this.distanceSeparation = 30;

    // informations de debug du dernier follow()
    this.debugSuivi = null;

    // accélérer / freiner : forces longitudinales maximales (le frein est plus fort)
    this.maxAcceleration = 0.15;
    this.maxFreinage = 0.3;
    // dernière action sur les pédales : > 0 accélère, < 0 freine (pour l'affichage)
    this.pedale = 0;
  }

  // direction actuelle (vecteur unitaire), même à l'arrêt
  direction() {
    if (this.vel.magSq() < 0.000001) {
      return p5.Vector.fromAngle(this.cap || 0);
    }
    return this.vel.copy().normalize();
  }

  // TOURNER (partie latérale du steering) : vitesse souhaitée = même vitesse, cap tourné
  // de "angle" radians ; force = souhaitée - vitesse, limitée à maxForce.
  // Ne change (presque) pas la norme de la vitesse : seulement la direction.
  tourner(angle) {
    let vitesse = max(this.vel.mag(), 0.1);
    let souhaitee = p5.Vector.fromAngle(this.direction().heading() + angle).setMag(vitesse);
    let force = p5.Vector.sub(souhaitee, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // ACCÉLÉRER (partie longitudinale) : force dans la direction du véhicule,
  // intensite entre 0 et 1 -> jusqu'à maxAcceleration
  accelerer(intensite) {
    intensite = constrain(intensite, 0, 1);
    this.pedale = intensite;
    return this.direction().mult(intensite * this.maxAcceleration);
  }

  // FREINER (partie longitudinale) : force opposée à la vitesse, intensite entre 0 et 1
  // -> jusqu'à maxFreinage, sans jamais faire reculer le véhicule
  freiner(intensite) {
    intensite = constrain(intensite, 0, 1);
    this.pedale = -intensite;
    let vitesse = this.vel.mag();
    let force = min(intensite * this.maxFreinage, vitesse);
    return this.direction().mult(-force);
  }

  // SEEK (Reynolds) : force = vitesse désirée - vitesse courante
  seek(target) {
    let force = p5.Vector.sub(target, this.pos);
    force.setMag(this.maxSpeed);
    force.sub(this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // PATH FOLLOWING (Reynolds), algorithme du prof (5-3-PathFollowingComplex) :
  // 1. position future = position + vitesse normalisée × distancePrediction
  // 2. projection de cette position sur chaque segment du chemin ; on garde la plus proche
  //    (si la projection tombe hors du segment, on prend le bout b et le segment suivant)
  // 3. cible = point projeté + direction du segment × distanceDevant
  // 4. si la position future est hors de la route (distance > rayon) : seek(cible),
  //    sinon aucune force
  //
  // Optimisation (même algorithme) : indexDebut / nbSegments limitent la boucle aux
  // segments autour de la voiture. Sans ces paramètres, on parcourt tout le chemin
  // comme le prof ; le segment le plus proche est de toute façon dans cette fenêtre.
  follow(path, indexDebut = 0, nbSegments = path.points.length) {
    let predict = this.vel.copy();
    predict.normalize();
    predict.mult(this.distancePrediction);
    let predictpos = p5.Vector.add(this.pos, predict);

    let normal = null;
    let target = null;
    let worldRecord = 1000000;
    let n = path.points.length;

    for (let k = 0; k < min(nbSegments, n); k++) {
      let i = ((indexDebut + k) % n + n) % n;
      let a = path.points[i];
      let b = path.points[(i + 1) % path.points.length];

      let normalPoint = findProjection(predictpos, a, b);

      let dir = p5.Vector.sub(b, a);
      if (
        normalPoint.x < min(a.x, b.x) ||
        normalPoint.x > max(a.x, b.x) ||
        normalPoint.y < min(a.y, b.y) ||
        normalPoint.y > max(a.y, b.y)
      ) {
        normalPoint = b.copy();
        a = path.points[(i + 1) % path.points.length];
        b = path.points[(i + 2) % path.points.length];
        dir = p5.Vector.sub(b, a);
      }

      let d = p5.Vector.dist(predictpos, normalPoint);
      if (d < worldRecord) {
        worldRecord = d;
        normal = normalPoint;
        dir.normalize();
        dir.mult(this.distanceDevant);
        target = normal.copy();
        target.add(dir);
      }
    }

    this.debugSuivi = { predictpos: predictpos, normal: normal, target: target, horsRoute: worldRecord > path.radius };

    if (worldRecord > path.radius) {
      return this.seek(target);
    }
    return createVector(0, 0);
  }

  // SEPARATION (Reynolds) : chaque voisin trop proche repousse, avec un poids 1/distance
  separate(vehicles) {
    let somme = createVector(0, 0);
    let compte = 0;
    vehicles.forEach((autre) => {
      if (autre === this) {
        return;
      }
      let d = p5.Vector.dist(this.pos, autre.pos);
      if (d > 0 && d < this.distanceSeparation) {
        let diff = p5.Vector.sub(this.pos, autre.pos);
        diff.normalize();
        diff.div(d);
        somme.add(diff);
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

  // debug : position future (rouge), point projeté (vert), cible (jaune si hors de la route)
  dessinerDebugSuivi() {
    if (!Vehicle.debug || this.debugSuivi === null) {
      return;
    }
    let infos = this.debugSuivi;
    push();
    stroke(255, 255, 255, 120);
    line(this.pos.x, this.pos.y, infos.predictpos.x, infos.predictpos.y);
    noStroke();
    fill(255, 0, 0);
    circle(infos.predictpos.x, infos.predictpos.y, 6);
    fill(0, 255, 0);
    circle(infos.normal.x, infos.normal.y, 6);
    if (infos.horsRoute) {
      stroke(255, 220, 0);
      line(infos.predictpos.x, infos.predictpos.y, infos.target.x, infos.target.y);
      noStroke();
      fill(255, 220, 0);
      circle(infos.target.x, infos.target.y, 8);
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

// Point normal (projection) du point p sur la droite (a, b) — fonction du prof (5-3)
function findProjection(p, a, b) {
  let ap = p5.Vector.sub(p, a);
  let ab = p5.Vector.sub(b, a);
  ab.normalize();
  ab.mult(ap.dot(ab));
  let normalPoint = p5.Vector.add(a, ab);
  return normalPoint;
}

// Distance entre un point p et un segment [a, b] — fonction du prof (9b, utils.js)
function distPointToSegment(p, a, b) {
  let pa = p5.Vector.sub(p, a);
  let ba = p5.Vector.sub(b, a);
  let h = constrain(pa.dot(ba) / ba.magSq(), 0, 1);
  return pa.sub(ba.mult(h)).mag();
}
