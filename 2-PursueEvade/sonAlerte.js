// Tâche 2 : son qui annonce la collision quand un missile se rapproche de la cible.
// Comme un radar de recul : des bips de plus en plus rapides et aigus
// à mesure que la distance diminue. Généré avec p5.sound (p5.Oscillator),
// sans fichier audio. Ce n'est pas un élément graphique.
class SonAlerte {
  constructor() {
    this.oscillateur = new p5.Oscillator('sine');
    this.oscillateur.amp(0);
    this.oscillateur.start();

    this.actif = true;
    this.volume = 0.3;
    // en dessous de cette distance, l'alerte commence
    this.distanceAlerte = 300;

    // intervalle entre deux bips (ms) : loin -> proche
    this.intervalleLoin = 600;
    this.intervalleProche = 70;
    // fréquence du bip (Hz) : loin -> proche
    this.frequenceLoin = 600;
    this.frequenceProche = 1500;

    this.prochainBip = 0;
  }

  // à appeler à chaque frame avec la distance missile-cible la plus petite
  mettreAJour(distance) {
    if (!this.actif || distance > this.distanceAlerte || millis() < this.prochainBip) {
      return;
    }
    // 0 = au bord de la zone d'alerte, 1 = collision
    let proximite = constrain(1 - distance / this.distanceAlerte, 0, 1);
    this.bip(lerp(this.frequenceLoin, this.frequenceProche, proximite));
    this.prochainBip = millis() + lerp(this.intervalleLoin, this.intervalleProche, proximite);
  }

  // Tâche 19 : petite mélodie = une suite de bips espacés de "ecart" ms
  jouerSequence(frequences, ecart = 90) {
    if (!this.actif) {
      return;
    }
    frequences.forEach((frequence, index) => {
      setTimeout(() => this.bip(frequence), index * ecart);
    });
  }

  bip(frequence) {
    this.oscillateur.freq(frequence);
    // montée rapide puis extinction : un bip court
    this.oscillateur.amp(this.volume, 0.01);
    this.oscillateur.amp(0, 0.05, 0.05);
  }
}
