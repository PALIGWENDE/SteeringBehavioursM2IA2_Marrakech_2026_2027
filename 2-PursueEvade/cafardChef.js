// Tâche 19 (arène) : le chef de l'escouade de cafards (idée reprise du 3-Arrival du professeur).
// - il se promène (wander), contourne les obstacles, reste dans l'écran ;
// - il fuit la tête du serpent du joueur si elle approche (flee) ;
// - toutes les 5 à 10 secondes, il s'arrête et ordonne aux soldats de tirer.
// Devant lui, une zone d'exclusion que les soldats évitent (leader following).
class CafardChef extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = 11;
    this.vitesseNormale = 1.6;
    this.maxSpeed = this.vitesseNormale;
    this.maxForce = 0.12;
    this.vel = p5.Vector.random2D();
    this.distanceCercle = 60;
    this.wanderRadius = 25;

    this.rayonPeur = 70;
    // zone devant le chef que les soldats doivent laisser libre
    this.longueurZone = 90;
    this.largeurZone = 30;

    this.prochainOrdre = millis() + random(5000, 10000);
    this.finArret = 0;
    this.mort = false;
  }

  // renvoie true au moment où le chef donne l'ordre de tirer
  applyBehaviors(teteJoueur, obstacles) {
    let ordre = false;
    if (millis() >= this.prochainOrdre) {
      ordre = true;
      this.finArret = millis() + 1000;
      this.prochainOrdre = millis() + random(5000, 10000);
    }

    // pendant l'arrêt (1 s), il freine ; sinon il se promène
    if (millis() < this.finArret) {
      this.applyForce(p5.Vector.mult(this.vel, -0.2));
    } else {
      this.applyForce(this.wander());
    }

    if (teteJoueur !== null && p5.Vector.dist(this.pos, teteJoueur.pos) < this.rayonPeur) {
      this.applyForce(this.fuir(teteJoueur.pos).mult(2));
    }
    this.applyForce(this.avoid(obstacles).mult(3));
    this.applyForce(this.boundaries().mult(3));
    return ordre;
  }

  // FLEE selon Reynolds
  fuir(menace) {
    let vitesseDesiree = p5.Vector.sub(this.pos, menace);
    vitesseDesiree.setMag(this.maxSpeed * 2);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce * 2);
    return force;
  }

  // true si le point est dans la zone d'exclusion devant le chef
  dansZoneDevant(point) {
    let avant = this.vel.magSq() > 0 ? this.vel.copy().normalize() : createVector(1, 0);
    let versPoint = p5.Vector.sub(point, this.pos);
    let distanceAvant = versPoint.dot(avant);
    let distanceCote = abs(versPoint.dot(createVector(-avant.y, avant.x)));
    return distanceAvant > 0 && distanceAvant < this.longueurZone && distanceCote < this.largeurZone;
  }

  show() {
    dessinerCafard(this.pos, this.vel, this.r, true);
    if (Vehicle.debug) {
      push();
      translate(this.pos.x, this.pos.y);
      rotate(this.vel.heading());
      noFill();
      stroke(255, 80, 80, 140);
      rect(0, -this.largeurZone, this.longueurZone, this.largeurZone * 2);
      pop();
    }
  }
}

// Dessin d'un cafard (fonction partagée par le chef et les soldats, pas une classe).
// Corps ovale brun, tête, antennes, 6 pattes qui bougent ; le chef a une marque dorée.
function dessinerCafard(position, vitesse, r, estChef) {
  push();
  translate(position.x, position.y);
  rotate(vitesse.heading());
  let pas = sin(frameCount * 0.6 + position.x * 0.05) * r * 0.25;

  // pattes
  stroke(60, 35, 20);
  strokeWeight(1.5);
  for (let i = -1; i <= 1; i++) {
    let decalage = (i % 2 === 0 ? pas : -pas);
    line(i * r * 0.5, 0, i * r * 0.5 + decalage, -r * 1.1);
    line(i * r * 0.5, 0, i * r * 0.5 - decalage, r * 1.1);
  }
  // antennes
  line(r * 0.9, -r * 0.2, r * 1.8, -r * 0.8 + pas * 0.5);
  line(r * 0.9, r * 0.2, r * 1.8, r * 0.8 - pas * 0.5);

  // corps et tête
  noStroke();
  if (Vehicle.design) {
    Vehicle.lueur(estChef ? 14 : 6, estChef ? 'rgba(255, 200, 60, 0.8)' : 'rgba(255, 120, 60, 0.4)',
      position.x, position.y);
  }
  fill(estChef ? color(120, 70, 25) : color(95, 55, 25));
  ellipse(0, 0, r * 2.2, r * 1.4);
  drawingContext.shadowBlur = 0;
  fill(60, 35, 15);
  ellipse(r * 0.95, 0, r * 0.7, r * 0.8);
  // ligne entre les ailes
  stroke(50, 30, 15);
  strokeWeight(1);
  line(-r, 0, r * 0.6, 0);
  if (estChef) {
    noStroke();
    fill(255, 205, 60);
    circle(-r * 0.2, 0, r * 0.6);
  }
  pop();
}
