// Joueur des Rouges (AVEC neurones) : sous-classe de Joueur. Il se déplace TOUJOURS avec
// des steering behaviors ; c'est son réseau de neurones qui choisit, à chaque image, le
// POIDS de chacun (la couche « choix de l'action » est apprise au lieu d'être écrite) :
//   sortie 0 : PURSUE du ballon        sortie 1 : ARRIVE à son poste
//   sortie 2 : SEEK du but adverse     sortie 3 : EVADE de l'adversaire le plus proche
//   sortie 4 : INTERPOSE entre ballon et son but
//   sortie 5 : tirer (> 0,65, seulement à moins de 420 du but)   sortie 6 : passer (> 0,65)
// Les 4 joueurs de champ partagent le même cerveau (entraîné par l'algorithme génétique).
class JoueurNeurones extends Joueur {
  static NB_ENTREES = 17;
  static NB_CACHES = 12;
  static NB_SORTIES = 7;
  static NOMS_ENTREES = ['moi x', 'moi y', 'ballon dx', 'ballon dy', 'ballon vx', 'ballon vy', 'but dx', 'but dy',
    'adv. dx', 'adv. dy', 'partenaire dx', 'partenaire dy', "j'ai le ballon", 'équipe', 'adversaire', 'poste dx', 'poste dy'];
  static NOMS_SORTIES = ['Pursue ballon', 'Arrive poste', 'Seek but', 'Evade', 'Interpose', 'Tirer', 'Passer'];

  constructor(x, y, equipe, role, numero) {
    super(x, y, equipe, role, numero);
    this.entrees = new Float64Array(JoueurNeurones.NB_ENTREES);
  }

  // capteurs, dans le repère de l'équipe (x vers le but adverse), normalisés
  capteurs(match) {
    let e = this.equipe;
    let L = match.L;
    let W = match.W;
    let b = match.ballon;
    let s = e.sens;
    let adversaire = this.lePlusProche(match.adversaires(e));
    let partenaire = this.lePlusProche(e.joueurs);
    let but = e.butAdverse();
    let poste = e.poste(this, match);
    let v = this.entrees;
    v[0] = e.xr(this.pos.x) / L;
    v[1] = this.pos.y / W - 0.5;
    v[2] = (b.pos.x - this.pos.x) * s / L * 2;
    v[3] = (b.pos.y - this.pos.y) / W * 2;
    v[4] = b.vel.x * s / 12;
    v[5] = b.vel.y / 12;
    v[6] = (but.x - this.pos.x) * s / L;
    v[7] = (but.y - this.pos.y) / W;
    v[8] = adversaire ? (adversaire.pos.x - this.pos.x) * s / 200 : 0;
    v[9] = adversaire ? (adversaire.pos.y - this.pos.y) / 200 : 0;
    v[10] = partenaire ? (partenaire.pos.x - this.pos.x) * s / 300 : 0;
    v[11] = partenaire ? (partenaire.pos.y - this.pos.y) / 300 : 0;
    v[12] = match.porteur === this ? 1 : 0;
    v[13] = match.porteur !== null && match.porteur.equipe === e ? 1 : 0;
    v[14] = match.porteur !== null && match.porteur.equipe !== e ? 1 : 0;
    v[15] = (poste.x - this.pos.x) * s / 200;
    v[16] = (poste.y - this.pos.y) / 200;
    return v;
  }

  comportementIA(match) {
    let e = this.equipe;
    let sorties = e.cerveau.predire(this.capteurs(match));
    this.maxSpeed = this.vitesseBase;
    let adversaire = this.lePlusProche(match.adversaires(e));
    let force = this.pursue(match.ballon).mult(sorties[0] * 2);
    force.add(this.arrive(e.poste(this, match)).mult(sorties[1] * 2));
    force.add(this.seek(e.butAdverse()).mult(sorties[2] * 2));
    if (adversaire && p5.Vector.dist(adversaire.pos, this.pos) < 120) {
      force.add(this.evade(adversaire).mult(sorties[3] * 2));
    }
    force.add(this.interpose(match.ballon, { pos: e.butPropre(), vel: createVector(0, 0) }, 0.5).mult(sorties[4] * 2));
    this.applyForce(force);

    if (match.porteur === this && this.recharge === 0) {
      let distanceBut = p5.Vector.dist(this.pos, e.butAdverse());
      if (sorties[5] > 0.65 && distanceBut < 420) {
        this.tirer(match);
      } else if (sorties[6] > 0.65) {
        let passe = this.meilleurePasse(match);
        if (passe.partenaire) {
          this.passer(match, passe.partenaire);
        }
      }
    }
  }

  show3D(match) {
    super.show3D(match);
    // petit « cerveau » lumineux au-dessus de la tête : il s'allume selon l'action choisie
    let s = this.equipe.cerveau.activations[2];
    push();
    noStroke();
    translate(this.pos.x, this.pos.y, this.r * 3.6);
    emissiveMaterial(255 * s[0], 120 * s[2], 255 * s[1]);
    fill(255, 140, 220);
    sphere(2.4, 6, 4);
    pop();
  }
}
