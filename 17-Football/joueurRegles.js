// Joueur des Bleus (SANS neurones) : sous-classe de Joueur. Ses décisions sont des règles
// écrites à la main (la couche « choix de l'action » de Reynolds), et chaque décision est
// un steering behavior :
// - il a le ballon : dribble = SEEK du but adverse + EVADE du défenseur le plus proche ;
//   il TIRE près du but, il PASSE s'il est pressé ou si un partenaire est bien démarqué ;
// - un partenaire a le ballon : ARRIVE à son poste offensif (+ evade pour se démarquer) ;
// - l'adversaire a le ballon : le plus proche le PRESSE (pursue), le 2e s'INTERPOSE entre
//   le porteur et le but, les autres MARQUENT chacun un attaquant (interpose entre lui et le but) ;
// - ballon libre : le plus proche va le chercher (PURSUE du ballon), les autres arrive.
class JoueurRegles extends Joueur {
  comportementIA(match) {
    let equipe = this.equipe;
    let porteur = match.porteur;
    this.maxSpeed = this.vitesseBase;
    let force;
    if (porteur === this) {
      this.deciderAvecBallon(match);
      force = this.dribbler(match);
    } else if (match.receveur === this) {
      force = this.pursue(match.ballon);
    } else if (porteur !== null && porteur.equipe === equipe) {
      force = this.arrive(equipe.poste(this, match));
      let adversaire = this.lePlusProche(match.adversaires(equipe));
      if (adversaire && p5.Vector.dist(adversaire.pos, this.pos) < 50) {
        force.add(this.evade(adversaire).mult(0.6));
      }
    } else if (porteur !== null) {
      let classement = equipe.joueursDeChamp().sort((a, b) => p5.Vector.dist(a.pos, porteur.pos) - p5.Vector.dist(b.pos, porteur.pos));
      if (classement[0] === this) {
        this.maxSpeed = this.vitesseBase * 1.1;
        force = this.pursue(porteur).mult(1.2);
      } else if (classement[1] === this) {
        force = this.interpose(porteur, { pos: equipe.butPropre(), vel: createVector(0, 0) }, 0.35);
      } else {
        // marquage : l'attaquant (hors porteur et gardien) le plus proche de son propre but,
        // un par défenseur, dans l'ordre du classement
        let attaquants = match.adversaires(equipe).filter((a) => a !== porteur && a.role !== 'gardien')
          .sort((a, b) => p5.Vector.dist(a.pos, equipe.butPropre()) - p5.Vector.dist(b.pos, equipe.butPropre()));
        let cible = attaquants[classement.indexOf(this) - 2];
        force = cible ? this.interpose(cible, { pos: equipe.butPropre(), vel: createVector(0, 0) }, 0.25) : this.arrive(equipe.poste(this, match));
      }
    } else if (equipe.plusProcheDuBallon(match) === this) {
      force = this.pursue(match.ballon);
    } else {
      force = this.arrive(equipe.poste(this, match));
    }
    this.applyForce(force);
  }

  dribbler(match) {
    let force = this.seek(this.equipe.butAdverse());
    let adversaire = this.lePlusProche(match.adversaires(this.equipe));
    if (adversaire && p5.Vector.dist(adversaire.pos, this.pos) < 70) {
      force.add(this.evade(adversaire).mult(1.3));
    }
    return force;
  }

  deciderAvecBallon(match) {
    if (this.recharge > 0) {
      return;
    }
    let distanceBut = p5.Vector.dist(this.pos, this.equipe.butAdverse());
    if (distanceBut < 260 || (distanceBut < 380 && random() < 0.02)) {
      this.tirer(match);
      return;
    }
    let adversaire = this.lePlusProche(match.adversaires(this.equipe));
    let presse = adversaire && p5.Vector.dist(adversaire.pos, this.pos) < 40;
    let passe = this.meilleurePasse(match);
    if (passe.partenaire && ((presse && passe.score > 0.2) || (random() < 0.015 && passe.score > 0.6))) {
      this.passer(match, passe.partenaire);
    }
  }
}
