// Tâche 19 (arène) : un soldat de l'escouade de cafards (Reynolds : leader following).
// - il fait ARRIVE vers sa place dans la formation 4×4 derrière le chef ;
// - s'il se trouve dans la zone devant le chef, il s'en écarte latéralement ;
// - il garde ses distances avec les autres soldats (separation) ;
// - il fuit la tête du serpent du joueur si elle approche (flee).
class CafardSoldat extends Vehicle {
  constructor(x, y, numeroPlace) {
    super(x, y);
    this.r = 8;
    this.maxSpeed = 3;
    this.maxForce = 0.25;
    this.numeroPlace = numeroPlace;
    this.rayonPeur = 60;
    this.rayonSeparation = 18;
    this.mort = false;
  }

  applyBehaviors(place, chef, soldats, teteJoueur, obstacles) {
    // 1. rejoindre sa place dans la formation
    this.applyForce(this.arrive(place, 40));

    // 2. laisser libre la zone devant le chef : on s'écarte sur le côté
    if (chef !== null && chef.dansZoneDevant(this.pos)) {
      let avant = chef.vel.magSq() > 0 ? chef.vel.copy().normalize() : createVector(1, 0);
      let cote = createVector(-avant.y, avant.x);
      let versSoldat = p5.Vector.sub(this.pos, chef.pos);
      if (versSoldat.dot(cote) < 0) {
        cote.mult(-1);
      }
      cote.setMag(this.maxForce * 2);
      this.applyForce(cote);
    }

    // 3. séparation avec les autres soldats
    this.applyForce(this.separationSoldats(soldats).mult(1.5));

    // 4. fuir la tête du serpent du joueur
    if (teteJoueur !== null && p5.Vector.dist(this.pos, teteJoueur.pos) < this.rayonPeur) {
      let vitesseDesiree = p5.Vector.sub(this.pos, teteJoueur.pos);
      vitesseDesiree.setMag(this.maxSpeed);
      let fuite = p5.Vector.sub(vitesseDesiree, this.vel);
      fuite.limit(this.maxForce * 2);
      this.applyForce(fuite.mult(2));
    }

    this.applyForce(this.avoid(obstacles).mult(3));
    this.applyForce(this.boundaries().mult(3));
  }

  // SEPARATION (Reynolds) : s'éloigner des soldats trop proches, chacun pesant 1/distance
  separationSoldats(soldats) {
    let somme = createVector(0, 0);
    let compte = 0;
    soldats.forEach((autre) => {
      if (autre === this) {
        return;
      }
      let distance = p5.Vector.dist(this.pos, autre.pos);
      if (distance > 0 && distance < this.rayonSeparation) {
        let ecart = p5.Vector.sub(this.pos, autre.pos);
        ecart.setMag(1 / distance);
        somme.add(ecart);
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

  show() {
    dessinerCafard(this.pos, this.vel, this.r, false);
  }
}
