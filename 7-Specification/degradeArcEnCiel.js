// Dégradé radial arc-en-ciel qui suit la souris.
// C'est un Vehicle : son centre rejoint la souris avec arrive(),
// donc la "réactivité" se règle avec maxSpeed / maxForce.
class DegradeArcEnCiel extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 10;
    this.maxForce = 1;
    this.rayonZoneDeFreinage = 150;

    // paramètres réglables par curseurs
    this.rayon = 400;
    this.nbCouleurs = 7;
    this.vitesseCouleurs = 1;
    this.amplitudePulsation = 0.15;
    this.vitessePulsation = 2;
    this.opacite = 0.6;

    // décalage de teinte (en degrés) qui fait tourner les couleurs
    this.decalageTeinte = 0;
  }

  applyBehaviors(positionSouris) {
    this.applyForce(this.arrive(positionSouris));
  }

  update() {
    super.update();
    this.decalageTeinte = (this.decalageTeinte + this.vitesseCouleurs) % 360;
  }

  // rayon courant avec une pulsation sinusoïdale
  rayonCourant() {
    let temps = millis() / 1000;
    let pulsation = 1 + this.amplitudePulsation * Math.sin(temps * this.vitessePulsation);
    return max(1, this.rayon * pulsation);
  }

  show() {
    let rayon = this.rayonCourant();
    let contexte = drawingContext;
    let degrade = contexte.createRadialGradient(
      this.pos.x, this.pos.y, 0,
      this.pos.x, this.pos.y, rayon,
    );

    // les couleurs de l'arc-en-ciel réparties du centre vers le bord
    for (let i = 0; i < this.nbCouleurs; i++) {
      let teinte = (this.decalageTeinte + (i * 360) / this.nbCouleurs) % 360;
      let position = i / this.nbCouleurs;
      degrade.addColorStop(position, `hsla(${teinte}, 100%, 50%, ${this.opacite})`);
    }
    // bord extérieur transparent pour un fondu vers le fond
    degrade.addColorStop(1, 'rgba(0, 0, 0, 0)');

    contexte.save();
    contexte.fillStyle = degrade;
    contexte.beginPath();
    contexte.arc(this.pos.x, this.pos.y, rayon, 0, TWO_PI);
    contexte.fill();
    contexte.restore();

    if (Vehicle.debug) {
      this.drawVelocityVector();
    }
  }
}
