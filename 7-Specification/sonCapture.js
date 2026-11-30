// Petite musique jouée quand une cible est atteinte (pas un élément graphique).
// Générée avec p5.sound (p5.PolySynth) : aucun fichier audio nécessaire.
class SonCapture {
  constructor() {
    this.synth = new p5.PolySynth();
    this.actif = true;
    this.volume = 0.5;

    // arpèges joués à tour de rôle pour varier un peu
    this.melodies = [
      ['C5', 'E5', 'G5', 'C6'],
      ['D5', 'F#5', 'A5', 'D6'],
      ['E5', 'G#5', 'B5', 'E6'],
      ['G4', 'B4', 'D5', 'G5'],
    ];
    this.indexMelodie = 0;

    // écart entre deux notes et durée de chaque note (en secondes)
    this.ecartNotes = 0.08;
    this.dureeNote = 0.12;
  }

  jouer() {
    if (!this.actif || this.volume <= 0) {
      return;
    }
    let melodie = this.melodies[this.indexMelodie];
    this.indexMelodie = (this.indexMelodie + 1) % this.melodies.length;

    melodie.forEach((note, index) => {
      this.synth.play(note, this.volume, index * this.ecartNotes, this.dureeNote);
    });
  }
}
