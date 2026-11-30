// Tâche 1 : missile tiré par l'attaquant quand il détecte une cible.
// C'est un Vehicle : il poursuit sa cible avec pursuePerfect() (seek quand il est tout près).
// Il peut être trompé par un leurre plus proche que sa cible.
class Missile extends Vehicle {
  // Tâche 7 : réglages communs à tous les missiles (modifiés par les curseurs)
  static reglages = {
    maxSpeed: 7,
    maxForce: 0.35,
    dureeDeVie: 5000,
    rayonDetection: 150,
    distanceFinale: 80,
  };

  constructor(x, y, cible) {
    super(x, y);
    this.cible = cible;
    this.r = 6;

    // vitesse de départ en direction de la cible
    this.vel = p5.Vector.sub(cible.pos, this.pos);
    this.vel.setMag(4);

    // vitesse, force, distance à laquelle le missile "voit" un leurre,
    // distance en dessous de laquelle il vise directement la cible (seek),
    // durée de vie : lus dans les réglages communs (curseurs)
    this.appliquerReglages();

    this.naissance = millis();
    this.mort = false;
    this.trompe = false;

    // traînée de fumée
    this.trainee = [];
  }

  // Tâche 7 : recopie les réglages communs (appelée à la création et quand un curseur bouge)
  appliquerReglages() {
    this.maxSpeed = Missile.reglages.maxSpeed;
    this.maxForce = Missile.reglages.maxForce;
    this.dureeDeVie = Missile.reglages.dureeDeVie;
    this.rayonDetection = Missile.reglages.rayonDetection;
    this.distanceFinale = Missile.reglages.distanceFinale;
  }

  // si un leurre est plus proche que la cible actuelle, le missile le suit
  choisirCible(leurres) {
    leurres.forEach((leurre) => {
      if (leurre.mort || leurre === this.cible) {
        return;
      }
      let distanceLeurre = p5.Vector.dist(this.pos, leurre.pos);
      let distanceCible = p5.Vector.dist(this.pos, this.cible.pos);
      if (distanceLeurre < this.rayonDetection && distanceLeurre < distanceCible) {
        this.cible = leurre;
        this.trompe = true;
      }
    });
  }

  applyBehaviors(leurres) {
    this.choisirCible(leurres);

    // le leurre poursuivi a disparu : le missile s'autodétruit
    if (this.cible.mort) {
      this.mort = true;
      return;
    }

    let force;
    if (p5.Vector.dist(this.pos, this.cible.pos) < this.distanceFinale) {
      force = this.seek(this.cible.pos);
    } else {
      // poursuite parfaite (loi des sinus) : vise le point de collision prévu
      force = this.pursuePerfect(this.cible);
    }
    this.applyForce(force);

    // Tâche 6 : le missile reste dans l'écran
    let forceBords = this.boundaries();
    forceBords.mult(2);
    this.applyForce(forceBords);
  }

  touche() {
    return p5.Vector.dist(this.pos, this.cible.pos) < this.r + this.cible.r;
  }

  update() {
    super.update();
    // Tâche 6 : sécurité, ne jamais sortir de l'écran
    this.contraindreDansEcran();

    if (frameCount % 2 === 0) {
      this.trainee.push(this.pos.copy());
    }
    if (this.trainee.length > 15) {
      this.trainee.shift();
    }

    if (millis() - this.naissance > this.dureeDeVie) {
      this.mort = true;
    }
  }

  show() {
    // debug : trait vers la cible visée (violet si c'est un leurre) + vie restante
    if (Vehicle.debug) {
      push();
      stroke(this.trompe ? color(238, 130, 238, 160) : color(255, 165, 0, 160));
      strokeWeight(1);
      line(this.pos.x, this.pos.y, this.cible.pos.x, this.cible.pos.y);
      noStroke();
      fill(255);
      textSize(10);
      let vieRestante = (this.dureeDeVie - (millis() - this.naissance)) / 1000;
      text(`${vieRestante.toFixed(1)} s`, this.pos.x + 8, this.pos.y - 8);
      pop();
    }

    // traînée de fumée
    push();
    noStroke();
    this.trainee.forEach((point, index) => {
      fill(200, 200, 200, map(index, 0, this.trainee.length, 20, 150));
      circle(point.x, point.y, 4);
    });
    pop();

    // corps du missile (orange, violet s'il a été trompé par un leurre)
    // Tâche 9 : scène sans design -> corps d'origine (orange, violet si trompé)
    if (!Vehicle.design) {
      push();
      translate(this.pos.x, this.pos.y);
      rotate(this.vel.heading());
      noStroke();
      fill(this.trompe ? 'violet' : 'orange');
      rect(-this.r * 1.5, -this.r / 2, this.r * 2.5, this.r);
      fill('red');
      triangle(this.r, -this.r / 2, this.r, this.r / 2, this.r * 2, 0);
      pop();
      return;
    }

    // Tâche 8 (design) : flamme qui scintille + corps avec halo
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    noStroke();
    let flamme = random(6, 12);
    fill(255, 200, 80, 220);
    triangle(-this.r * 1.5, -this.r / 3, -this.r * 1.5, this.r / 3, -this.r * 1.5 - flamme, 0);
    Vehicle.lueur(14, this.trompe ? 'rgba(200, 120, 255, 0.9)' : 'rgba(255, 140, 40, 0.9)', this.pos.x, this.pos.y);
    fill(this.trompe ? color(200, 120, 255) : color(255, 140, 40));
    rect(-this.r * 1.5, -this.r / 2, this.r * 2.5, this.r, 2);
    fill(255, 60, 70);
    triangle(this.r, -this.r / 2, this.r, this.r / 2, this.r * 2, 0);
    drawingContext.shadowBlur = 0;
    pop();
  }
}
