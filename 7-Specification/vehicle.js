// Classe de base, reprise de 1-Seek (mêmes commentaires et même logique),
// avec en plus : mode debug global (Vehicle.debug) et comportement arrive.
class Vehicle {
  // mode debug partagé par tous les véhicules (touche D + checkbox)
  static debug = false;

  constructor(x, y) {
    // position du véhicule
    this.pos = createVector(x, y);
    // vitesse du véhicule
    this.vel = createVector(0, 0);
    // accélération du véhicule
    this.acc = createVector(0, 0);
    // vitesse maximale du véhicule
    this.maxSpeed = 4;
    // force maximale appliquée au véhicule (= accélération max, masse 1)
    this.maxForce = 0.1;
    // rayon du véhicule
    this.r = 16;
    // rayon de la zone de freinage pour arrive
    this.rayonZoneDeFreinage = 100;
    // couleur de remplissage
    this.couleur = 'blue';

    // vision (voisinage de Reynolds : une distance + un angle devant le véhicule)
    this.rayonVision = 200;
    // angle total du cône de vision, en degrés
    this.angleVision = 120;

    // marche aléatoire : nouvelle direction toutes les dureeChangementDirection secondes
    this.dureeChangementDirection = 4;
    this.directionAleatoire = p5.Vector.random2D();
    // décalage au hasard pour que les véhicules ne tournent pas tous en même temps
    this.prochainChangement = millis() + random(this.dureeChangementDirection * 1000);
  }

  applyBehaviors(target) {
    let force = this.seek(target);
    this.applyForce(force);
  }

  // seek : se rapprocher de la cible (un p5.Vector)
  // force = vitesse désirée - vitesse courante (Reynolds)
  seek(target, arrival = false) {
    // ETAPE 1 : la vitesse DESIREE, dirigée vers la cible
    let desiredSpeed = p5.Vector.sub(target, this.pos);
    let valeurVitesse = this.maxSpeed;

    // avec arrival, on ralentit dans la zone de freinage
    if (arrival) {
      let distance = desiredSpeed.mag();
      if (distance < this.rayonZoneDeFreinage) {
        valeurVitesse = map(distance, 0, this.rayonZoneDeFreinage, 0, this.maxSpeed);
      }
    }

    // ETAPE 2 : le pilotage
    desiredSpeed.setMag(valeurVitesse);
    let force = p5.Vector.sub(desiredSpeed, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // arrive : comme seek mais on s'arrête sur la cible
  arrive(target) {
    return this.seek(target, true);
  }

  // fuite (Reynolds : Flee) : vitesse désirée opposée à la menace.
  // distancePanique : on ne fuit que si la menace est plus proche que ça.
  flee(target, distancePanique = Infinity) {
    if (p5.Vector.dist(this.pos, target) > distancePanique) {
      return createVector(0, 0);
    }
    let desiredSpeed = p5.Vector.sub(this.pos, target);
    desiredSpeed.setMag(this.maxSpeed);
    let force = p5.Vector.sub(desiredSpeed, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // marche aléatoire : on garde une direction au hasard et on en change
  // toutes les dureeChangementDirection secondes.
  // force = vitesse désirée (direction * maxSpeed) - vitesse courante
  marcheAleatoire() {
    if (millis() >= this.prochainChangement) {
      this.directionAleatoire = p5.Vector.random2D();
      this.prochainChangement = millis() + this.dureeChangementDirection * 1000;
    }
    let desiredSpeed = p5.Vector.mult(this.directionAleatoire, this.maxSpeed);
    let force = p5.Vector.sub(desiredSpeed, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // le véhicule "voit" la cible si elle est assez proche ET dans son cône de vision
  voit(cible) {
    let versCible = p5.Vector.sub(cible.pos, this.pos);
    if (versCible.magSq() > this.rayonVision * this.rayonVision) {
      return false;
    }
    // angle entre la direction du véhicule et la cible (0 si le véhicule est à l'arrêt)
    let angle = Math.abs(Math.atan2(
      this.vel.x * versCible.y - this.vel.y * versCible.x,
      this.vel.x * versCible.x + this.vel.y * versCible.y,
    ));
    return angle <= radians(this.angleVision) / 2;
  }

  // la cible visible la plus proche, ou null si aucune n'est visible
  cibleVisibleLaPlusProche(cibles) {
    let meilleure = null;
    let record = Infinity;
    cibles.forEach((cible) => {
      if (!this.voit(cible)) {
        return;
      }
      let distanceCarre = p5.Vector.sub(cible.pos, this.pos).magSq();
      if (distanceCarre < record) {
        record = distanceCarre;
        meilleure = cible;
      }
    });
    return meilleure;
  }

  // dessin du cône de vision (mode debug)
  dessinerVision() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    noStroke();
    fill(255, 255, 255, 25);
    let demiAngle = radians(this.angleVision) / 2;
    arc(0, 0, this.rayonVision * 2, this.rayonVision * 2, -demiAngle, demiAngle, PIE);
    pop();
  }

  // --------------------------------------------
  // LES DEUX METHODES SUIVANTES SONT INCHANGEES QUEL QUE SOIT LE COMPORTEMENT
  // --------------------------------------------
  applyForce(force) {
    this.acc.add(force);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  // On dessine le véhicule (triangle bleu, comme dans 1-Seek)
  show() {
    push();
    stroke('white');
    strokeWeight(2);
    fill(this.couleur);
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    pop();

    // vecteur vitesse en rouge, uniquement en mode debug
    if (Vehicle.debug) {
      this.drawVelocityVector();
    }
  }

  drawVelocityVector() {
    push();
    strokeWeight(3);
    stroke('red');
    fill('red');
    let bout = p5.Vector.mult(this.vel, 10);
    line(this.pos.x, this.pos.y, this.pos.x + bout.x, this.pos.y + bout.y);
    // petite flèche au bout du vecteur vitesse
    let arrowSize = 5;
    translate(this.pos.x + bout.x, this.pos.y + bout.y);
    rotate(this.vel.heading());
    translate(-arrowSize / 2, 0);
    triangle(0, arrowSize / 2, 0, -arrowSize / 2, arrowSize, 0);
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
