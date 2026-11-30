// Un fugitif : sous-classe d'Avion. Il fuit le joueur, et il devient plus INTELLIGENT à
// chaque niveau (qi de 0 à 1) : chaque palier débloque un comportement de Reynolds.
//   qi < 0,2   : il se promène (WANDER) et FUIT (flee) le joueur quand il le voit ;
//   qi ≥ 0,2   : EVADE — il fuit la position FUTURE du joueur (il prédit ta trajectoire) ;
//   qi ≥ 0,33  : HIDE — il se cache derrière les montagnes ;
//   qi ≥ 0,45  : il vole en PATROUILLE (alignement + cohésion) et ESQUIVE les missiles (evade) ;
//   qi ≥ 0,58  : il lâche des LEURRES quand un missile le vise.
// Plus son qi monte, plus il voit loin, vole vite et tourne court (maxForce).
class Fugitif extends Avion {
  static COMPETENCES = [
    { qi: 0, texte: 'se promène (wander) et fuit quand il te voit (flee)' },
    { qi: 0.2, texte: 'prédit ta trajectoire (evade)' },
    { qi: 0.33, texte: 'se cache derrière les montagnes (hide)' },
    { qi: 0.45, texte: 'vole en patrouille (alignement + cohésion) et esquive les missiles' },
    { qi: 0.58, texte: 'lâche des leurres contre tes missiles' },
    { qi: 0.7, texte: 'plus rapide, voit encore plus loin' },
  ];

  constructor(x, y, z, qi) {
    super(x, y, z, {
      fuselage: color(200, 60, 50), nez: color(240, 210, 60), ailes: color(170, 45, 40), bande: color(250, 220, 70),
    }, 30);
    this.qi = qi;
    this.vitesseBase = 5.2 + qi * 2.4;
    this.maxSpeed = this.vitesseBase;
    this.maxForce = 0.17 + qi * 0.14;
    this.rayonDetection = 650 + qi * 900;
    this.facteurPrediction = 0.03 + qi * 0.04;
    this.vel = p5.Vector.random2D().mult(this.vitesseBase);
    this.vel.z = 0;
    this.rechargeLeurre = 0;
    this.etat = 'balade';
  }

  // contexte = { joueur, missiles, fugitifs, montagnes, boite, lacherLeurre }
  applyBehaviors(contexte) {
    let joueur = contexte.joueur;
    let force = createVector(0, 0, 0);
    this.etat = 'balade';
    this.maxSpeed = this.vitesseBase;

    // un missile me vise ?
    let missile = contexte.missiles.find((m) => m.cible === this && p5.Vector.dist(m.pos, this.pos) < 550);
    if (missile) {
      this.etat = 'missile';
      if (this.qi >= 0.45) {
        force.add(this.evade(missile).mult(2.5));
      } else {
        force.add(this.flee(missile.pos));
      }
      if (this.qi >= 0.58 && this.rechargeLeurre === 0) {
        contexte.lacherLeurre(this);
        this.rechargeLeurre = 150;
      }
    }

    let d = p5.Vector.dist(this.pos, joueur.pos);
    if (d < this.rayonDetection) {
      this.etat = missile ? this.etat : 'fuite';
      this.maxSpeed = this.vitesseBase * 1.15;
      force.add(this.qi >= 0.2 ? this.evade(joueur).mult(1.3) : this.flee(joueur.pos));
      if (this.qi >= 0.33 && contexte.montagnes.length > 0 && d > 250) {
        force.add(this.hide(joueur, contexte.montagnes).mult(1.2));
        this.etat = missile ? this.etat : 'cache';
      }
    } else {
      force.add(this.wander());
    }

    let proches = this.voisins(contexte.fugitifs, 320);
    if (this.qi >= 0.45) {
      force.add(this.align(proches).mult(0.7));
      force.add(this.cohesion(proches).mult(0.5));
    }
    force.add(this.separation(this.voisins(contexte.fugitifs, 90)).mult(2));
    force.add(this.avoid(contexte.montagnes).mult(4));
    force.add(this.resterDansBoite(contexte.boite, 250).mult(3));
    force.add(this.eviterSol(140).mult(4));
    this.applyForce(force);
  }

  update() {
    super.update();
    this.rechargeLeurre = max(0, this.rechargeLeurre - 1);
  }
}
