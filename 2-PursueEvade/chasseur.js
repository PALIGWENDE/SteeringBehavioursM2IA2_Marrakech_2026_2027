// Tâche 10 : chasseur du scénario 2 (plusieurs chasseurs).
// Sous-classe d'Avion (même dessin). Il patrouille (wander) ; il ne détecte une
// cible que si elle est dans son rayon de détection ET pas cachée derrière un bloc.
// Il la poursuit alors (pursuePerfect) et lui tire des missiles.
class Chasseur extends Avion {
  constructor(x, y) {
    super(x, y);
    this.cibleVisee = null;
    // décalage au hasard pour que les chasseurs ne tirent pas tous en même temps
    this.prochainTir = millis() + random(0, 1500);
    // Tâche 11 : vitesse "normale" ; en formation, le leader va moins vite et
    // les ailiers plus vite (cf. escadrille.js)
    this.vitesseBase = this.maxSpeed;
    this.forceBase = this.maxForce;
  }

  // cible visible la plus proche (dans le rayon et sans bloc entre les deux)
  choisirCible(cibles, blocs) {
    let meilleure = null;
    let record = Infinity;
    cibles.forEach((cible) => {
      let distance = p5.Vector.dist(this.pos, cible.pos);
      if (distance < this.rayonDetection && distance < record && this.ligneDeVueLibre(cible, blocs)) {
        record = distance;
        meilleure = cible;
      }
    });
    return meilleure;
  }

  applyBehaviors(cibles, blocs) {
    this.cibleVisee = this.choisirCible(cibles, blocs);

    // cible en vue : poursuite parfaite ; sinon patrouille
    let force = this.cibleVisee !== null ? this.pursuePerfect(this.cibleVisee) : this.wander();
    this.applyForce(force);

    // contourner les blocs et rester dans l'écran
    let forceBlocs = this.avoid(blocs);
    forceBlocs.mult(3);
    this.applyForce(forceBlocs);
    let forceBords = this.boundaries();
    forceBords.mult(3);
    this.applyForce(forceBords);
  }

  // renvoie un nouveau missile si une cible est en vue et que le rechargement est fini
  tirer(rechargement) {
    if (this.cibleVisee === null || millis() < this.prochainTir) {
      return null;
    }
    this.prochainTir = millis() + rechargement;
    return new Missile(this.pos.x, this.pos.y, this.cibleVisee);
  }

  show() {
    super.show();
    // debug : rayon de détection, trait vers la cible vue
    if (Vehicle.debug) {
      push();
      noFill();
      stroke(this.cibleVisee !== null ? color(255, 0, 0, 140) : color(255, 255, 255, 40));
      circle(this.pos.x, this.pos.y, this.rayonDetection * 2);
      if (this.cibleVisee !== null) {
        line(this.pos.x, this.pos.y, this.cibleVisee.pos.x, this.cibleVisee.pos.y);
      }
      pop();
    }
  }
}
