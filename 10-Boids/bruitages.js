// Les sons du prof (7-Boids/assets) : requin qui mange, "aïe" du poisson, "ouuu" de
// l'attaque. Classe non graphique. On utilise l'élément <audio> du navigateur (pas
// p5.sound) ; le navigateur n'autorise le son qu'après un premier clic ou une touche.
class Bruitages {
  constructor() {
    this.actif = true;
    this.sons = {
      mange: new Audio('assets/eating.wav'),
      aie: new Audio('assets/aie.wav'),
      attaque: new Audio('assets/ouuuu.ogg'),
    };
    this.sons.mange.volume = 0.6;
    this.sons.aie.volume = 0.5;
    this.sons.attaque.volume = 0.35;
  }

  // relancer = true : rejoue depuis le début ; false : ne joue que si le son est fini
  jouer(nom, relancer) {
    if (!this.actif) {
      return;
    }
    let son = this.sons[nom];
    if (!relancer && !son.paused) {
      return;
    }
    son.currentTime = 0;
    // play() échoue tant que l'utilisateur n'a pas interagi : on ignore l'erreur
    son.play().catch(() => {});
  }
}
