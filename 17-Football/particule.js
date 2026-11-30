// Une particule d'effet spécial : sous-classe de Vehicle (elle bouge par des forces).
// Types :
// - 'poussiere' : petit nuage gris soulevé par les pas (sprint, policiers qui courent) ;
// - 'etincelle' : éclat jaune quand un drone éblouit le voleur (gravité + rebond) ;
// - 'billet'    : billet vert qui vole quand le voleur s'enfuit (WANDER = il virevolte, chute lente) ;
// - 'plume'     : plume quand le faucon attrape un pigeon (wander + chute lente) ;
// - 'confetti'  : papier de couleur lancé par le public après un but (wander, chute lente) ;
// - 'herbe'     : motte d'herbe arrachée par un tir ou un tacle (gravité).
// (Classe reprise de 16-Labyrinthe, avec deux types en plus pour le foot.)
class Particule extends Vehicle {
  constructor(x, y, z, type) {
    super(x, y);
    this.type = type;
    this.z = z;
    this.vz = 0;
    this.angle = random(TWO_PI);
    this.rotation = random(-0.2, 0.2);
    this.afficherDebug = false;
    this.distanceCercle = 10;
    this.wanderRadius = 6;
    this.displaceRange = 0.6;
    if (type === 'poussiere') {
      this.vel = p5.Vector.random2D().mult(random(0.2, 0.8));
      this.vz = random(0.3, 0.8);
      this.vieMax = 35;
      this.r = random(3, 5);
      this.couleur = color(185, 175, 160);
    } else if (type === 'etincelle') {
      this.vel = p5.Vector.random2D().mult(random(1.5, 4));
      this.vz = random(2, 5);
      this.vieMax = 30;
      this.r = 1.6;
      this.couleur = color(255, random(200, 255), 80);
    } else if (type === 'billet') {
      this.vel = p5.Vector.random2D().mult(random(1, 3.5));
      this.vz = random(3, 7);
      this.vieMax = 170;
      this.r = 5;
      this.couleur = color(90, random(170, 210), 100);
    } else if (type === 'confetti') {
      this.vel = p5.Vector.random2D().mult(random(0.5, 2.5));
      this.vz = random(2, 6);
      this.vieMax = 220;
      this.r = 2.5;
      this.couleur = color(random([[255, 220, 0], [255, 60, 90], [60, 200, 255], [120, 255, 120], [255, 255, 255]]));
    } else if (type === 'herbe') {
      this.vel = p5.Vector.random2D().mult(random(0.5, 2));
      this.vz = random(1.5, 3.5);
      this.vieMax = 35;
      this.r = 1.5;
      this.couleur = color(60, random(120, 160), 50);
    } else if (type === 'plume') {
      this.vel = p5.Vector.random2D().mult(random(0.5, 1.5));
      this.vz = random(0, 1);
      this.vieMax = 150;
      this.r = 3;
      this.couleur = color(220, 220, 225);
    } else {
      this.vel = p5.Vector.random2D().mult(random(0.5, 2));
      this.vz = random(1, 2.5);
      this.vieMax = 50;
      this.r = random(3, 6);
      this.couleur = random() < 0.5 ? color(255, 40, 40) : color(40, 90, 255);
    }
    this.maxSpeed = this.vel.mag() + 1;
    this.maxForce = 0.15;
    this.vie = this.vieMax;
  }

  applyBehaviors() {
    // billets et plumes virevoltent (wander) ; les autres freinent doucement
    if (this.type === 'billet' || this.type === 'plume' || this.type === 'confetti') {
      this.applyForce(this.wander());
    } else {
      this.applyForce(p5.Vector.mult(this.vel, -0.04));
    }
  }

  update() {
    super.update();
    this.vie -= 1;
    this.angle += this.rotation;
    if (this.type === 'poussiere' || this.type === 'gyrophare') {
      this.vz *= 0.95;
    } else if (this.type === 'billet' || this.type === 'plume' || this.type === 'confetti') {
      this.vz = max(this.vz - 0.12, -0.6);
    } else {
      this.vz -= 0.25;
    }
    this.z += this.vz;
    if (this.z < 0) {
      this.z = 0;
      this.vz *= -0.35;
      this.vel.mult(0.6);
    }
  }

  morte() {
    return this.vie <= 0;
  }

  show3D() {
    let alpha = 255 * constrain(this.vie / (this.vieMax * 0.4), 0, 1);
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, this.z);
    if (this.type === 'poussiere') {
      let grossit = 1 + (1 - this.vie / this.vieMax) * 1.5;
      fill(red(this.couleur), green(this.couleur), blue(this.couleur), alpha * 0.5);
      sphere(this.r * grossit, 5, 3);
    } else if (this.type === 'billet' || this.type === 'plume' || this.type === 'confetti' || this.type === 'herbe') {
      rotateZ(this.angle);
      rotateX(this.angle * 1.3);
      fill(red(this.couleur), green(this.couleur), blue(this.couleur), alpha);
      box(this.r * 2, this.r * (this.type === 'billet' ? 1 : 0.5), 0.4);
    } else {
      emissiveMaterial(red(this.couleur), green(this.couleur), blue(this.couleur));
      fill(red(this.couleur), green(this.couleur), blue(this.couleur), alpha);
      sphere(this.r, 4, 3);
    }
    pop();
  }
}
