// Tâche 11 (scénario 3) : escadrille de chasseurs qui volent en formation.
// @conteneur (cf. ARCHITECTURE.md : regroupe des Vehicle sans en être un)
//
// - Patrouille : chaque chasseur patrouille seul (wander).
// - Dès qu'un chasseur trouve une cible, il devient le LEADER : il la poursuit
//   (pursuePerfect) un peu moins vite, pour laisser les autres le rejoindre.
// - Les autres chasseurs (AILIERS) se placent en formation en V derrière le leader
//   avec ARRIVE vers leur place, calculée dans le repère du leader.
// - Tous tirent sur la cible quand elle est dans leur rayon de détection.
// - Si plus personne ne voit la cible pendant dureeOubli ms, la formation se disperse.
class Escadrille {
  constructor(chasseurs) {
    this.chasseurs = chasseurs;
    this.leader = null;
    this.cible = null;
    // distance entre deux places de la formation
    this.espacement = 60;
    this.derniereVue = -Infinity;
    this.dureeOubli = 2000;
    // vitesse du leader et des ailiers en formation (multiplie vitesseBase)
    this.facteurVitesseLeader = 0.7;
    this.facteurVitesseAilier = 1.3;
    // en formation, les ailiers tournent plus vite (force max multipliée)
    this.facteurForceAilier = 2;
    // cap lissé du leader : la formation ne "fouette" pas quand il zigzague
    this.capLisse = 0;
    this.lissageCap = 0.05;
    // les ailiers visent leur place là où elle sera dans "anticipation" images
    this.anticipation = 10;
  }

  // fait tourner doucement capLisse vers le cap du leader
  mettreAJourCap() {
    if (this.leader.vel.magSq() === 0) {
      return;
    }
    let cap = this.leader.vel.heading();
    let ecart = atan2(sin(cap - this.capLisse), cos(cap - this.capLisse));
    this.capLisse += ecart * this.lissageCap;
  }

  enFormation() {
    return this.cible !== null;
  }

  ailiers() {
    return this.chasseurs.filter((chasseur) => chasseur !== this.leader);
  }

  // couche "action selection" : trouver / garder / oublier la cible
  mettreAJour(cibles) {
    if (this.cible !== null && !cibles.includes(this.cible)) {
      this.dissoudre();
    }

    // quelqu'un voit-il la cible (ou une cible, si on n'en a pas encore) ?
    let ciblesCherchees = this.cible !== null ? [this.cible] : cibles;
    let chasseurQuiVoit = null;
    let cibleVue = null;
    this.chasseurs.forEach((chasseur) => {
      if (cibleVue === null) {
        let vue = chasseur.choisirCible(ciblesCherchees, []);
        if (vue !== null) {
          cibleVue = vue;
          chasseurQuiVoit = chasseur;
        }
      }
    });

    if (cibleVue !== null) {
      if (this.cible === null) {
        // une cible est trouvée : le chasseur qui l'a vue devient le leader
        this.cible = cibleVue;
        this.leader = chasseurQuiVoit;
        this.capLisse = this.leader.vel.heading();
      }
      this.derniereVue = millis();
    }

    if (this.cible !== null && millis() - this.derniereVue > this.dureeOubli) {
      this.dissoudre();
    }
  }

  dissoudre() {
    this.cible = null;
    this.leader = null;
  }

  // place n° index (0, 1, 2...) de la formation en V, dans le repère du monde
  positionDansFormation(index) {
    let rang = floor(index / 2) + 1;
    let cote = index % 2 === 0 ? -1 : 1;
    // en arrière du leader, de plus en plus écarté sur les côtés
    let decalage = createVector(-rang * this.espacement, cote * rang * this.espacement * 0.8);
    decalage.rotate(this.capLisse);
    return p5.Vector.add(this.leader.pos, decalage);
  }

  appliquerComportements() {
    if (!this.enFormation()) {
      // patrouille : chacun pour soi
      this.chasseurs.forEach((chasseur) => {
        chasseur.cibleVisee = null;
        chasseur.maxSpeed = chasseur.vitesseBase;
        chasseur.maxForce = chasseur.forceBase;
        chasseur.applyForce(chasseur.wander());
        chasseur.applyForce(chasseur.boundaries().mult(3));
      });
      return;
    }

    // le leader poursuit la cible
    this.leader.cibleVisee = this.cible;
    this.leader.maxSpeed = this.leader.vitesseBase * this.facteurVitesseLeader;
    this.leader.maxForce = this.leader.forceBase;
    this.leader.applyForce(this.leader.pursuePerfect(this.cible));
    this.leader.applyForce(this.leader.boundaries().mult(3));
    this.mettreAJourCap();

    // les ailiers rejoignent leur place avec ARRIVE.
    // La place avance avec le leader : on vise l'endroit où elle sera dans
    // "anticipation" images, sinon arrive() freine trop tôt et l'ailier traîne.
    let avanceLeader = p5.Vector.mult(this.leader.vel, this.anticipation);
    this.ailiers().forEach((ailier, index) => {
      let place = this.positionDansFormation(index);
      place.add(avanceLeader);
      ailier.maxSpeed = ailier.vitesseBase * this.facteurVitesseAilier;
      ailier.maxForce = ailier.forceBase * this.facteurForceAilier;
      ailier.applyForce(ailier.arrive(place, 60));
      ailier.applyForce(ailier.boundaries().mult(2));
      // un ailier tire si la cible est dans son rayon de détection
      ailier.cibleVisee = ailier.detecte(this.cible) ? this.cible : null;
    });
  }

  // debug : places de la formation et liens avec le leader
  dessinerDebug() {
    if (!this.enFormation()) {
      return;
    }
    push();
    this.ailiers().forEach((ailier, index) => {
      let place = this.positionDansFormation(index);
      noFill();
      stroke(62, 224, 255, 150);
      circle(place.x, place.y, 14);
      stroke(62, 224, 255, 60);
      line(this.leader.pos.x, this.leader.pos.y, place.x, place.y);
      stroke(255, 255, 255, 60);
      line(ailier.pos.x, ailier.pos.y, place.x, place.y);
    });
    noStroke();
    fill(255, 215, 0);
    textAlign(CENTER, BOTTOM);
    textSize(12);
    text('LEADER', this.leader.pos.x, this.leader.pos.y - 24);
    pop();
  }
}
