// Vaisseau : sous-classe de Vehicle dont le comportement dépend du scénario
// choisi dans le menu déroulant (couche "action selection" de Reynolds).
//   Scénario 1 : suivre la souris (seek)
//   Scénario 2 : chaque vaisseau se déplace au hasard de son côté (nouvelle
//                direction toutes les 4 s). Dès qu'UN vaisseau voit une cible,
//                elle devient la cible commune et TOUS foncent dessus (seek).
//                La cible commune est choisie dans sketch.js.
//   Scénario 3 : chaque vaisseau se déplace au hasard ; quand IL voit une cible,
//                elle devient SA cible et il la suit jusqu'à la toucher.
class Vaisseau extends Vehicle {
  constructor(x, y) {
    super(x, y);
    // cible actuellement poursuivie (dessin du trait en debug), null sinon
    this.cibleVue = null;
    // scénario 3 : la cible propre à ce vaisseau, null s'il n'en a pas
    this.cibleSuivie = null;
  }

  applyBehaviors(scenario, positionSouris, cibleCommune, cibles) {
    this.cibleVue = null;

    if (scenario === 1) {
      this.couleur = 'blue';
      this.applyForce(this.seek(positionSouris));
      return;
    }

    if (scenario === 2) {
      this.poursuivreOuErrer(cibleCommune);
      return;
    }

    // scénario 3 : chacun sa cible
    if (this.cibleSuivie !== null && !cibles.includes(this.cibleSuivie)) {
      // la cible a été supprimée avec le curseur
      this.cibleSuivie = null;
    }
    if (this.cibleSuivie === null) {
      this.cibleSuivie = this.cibleVisibleLaPlusProche(cibles);
    }
    this.poursuivreOuErrer(this.cibleSuivie);
  }

  // fonce sur la cible si elle existe, sinon marche aléatoire
  poursuivreOuErrer(cible) {
    if (cible !== null) {
      this.cibleVue = cible;
      this.couleur = 'orange';
      this.applyForce(this.seek(cible.pos));
    } else {
      this.couleur = 'blue';
      this.applyForce(this.marcheAleatoire());
    }
  }

  // le vaisseau touche-t-il cette cible ?
  touche(cible) {
    return p5.Vector.dist(this.pos, cible.pos) < this.r + cible.r;
  }

  show(scenario) {
    if (Vehicle.debug && scenario >= 2) {
      this.dessinerVision();
      if (this.cibleVue !== null) {
        push();
        stroke('orange');
        strokeWeight(1);
        line(this.pos.x, this.pos.y, this.cibleVue.pos.x, this.cibleVue.pos.y);
        pop();
      }
    }
    super.show();
  }
}
