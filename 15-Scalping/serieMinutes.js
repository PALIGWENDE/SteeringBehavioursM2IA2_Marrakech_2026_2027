// Série de cours MINUTE PAR MINUTE (Bitcoin / USDT, archives publiques Binance).
// Classe non graphique. Ce que voit le scalpeur à la minute t n'utilise QUE le passé.
//
// Capteurs (tout entre 0 et 1) :
// - rendements sur 1, 2, 5, 15 et 60 minutes (les « rayons » à plusieurs distances) ;
// - volume des 5 dernières minutes comparé à la moyenne de l'heure ;
// - part d'achats agressifs sur 5 minutes (qui pousse : acheteurs ou vendeurs ?) ;
// - volatilité de la dernière heure ;
// - position du cours dans la fourchette (plus bas, plus haut) de la dernière heure ;
// - heure de la journée (2 entrées : sinus et cosinus) ;
// - (ajouté au moment de décider) la position actuelle.
class SerieMinutes {
  static HORIZONS = [1, 2, 5, 15, 60];

  // fichiers : tableaux de lignes CSV (date,cours,haut,bas,volume,achats), dans l'ordre
  constructor(fichiers) {
    this.nom = 'btc-1m';
    this.dates = [];
    this.prix = [];
    this.haut = [];
    this.bas = [];
    this.volume = [];
    this.achats = [];
    fichiers.forEach((lignes) => {
      for (let i = 1; i < lignes.length; i++) {
        if (lignes[i].trim() === '') {
          continue;
        }
        let c = lignes[i].split(',');
        this.dates.push(c[0]);
        this.prix.push(parseFloat(c[1]));
        this.haut.push(parseFloat(c[2]));
        this.bas.push(parseFloat(c[3]));
        this.volume.push(parseFloat(c[4]));
        this.achats.push(parseFloat(c[5]));
      }
    });
    let n = this.prix.length;
    this.rendements = new Float64Array(n);
    for (let t = 1; t < n; t++) {
      this.rendements[t] = this.prix[t] / this.prix[t - 1] - 1;
    }
    this.premierJour = 60;
    this.calculerCaracteristiques();
    this.calculerTendance();
  }

  // DÉTECTEUR DE TENDANCE HAUSSIÈRE (n'utilise que le passé) :
  // on ENTRE en hausse si le cours dépasse sa moyenne des 24 dernières heures de plus de 0,2 %
  // ET si cette moyenne monte depuis 4 heures ; on en SORT si le cours passe 0,2 % sous la
  // moyenne ou si elle se met à baisser. L'état n'est réexaminé qu'une fois par heure :
  // sans cette marge et ce rythme, le détecteur « clignotait » et les frais explosaient.
  calculerTendance() {
    let n = this.prix.length;
    let fenetre = 24 * 60;
    let pente = 4 * 60;
    let moyenne = new Float64Array(n);
    let somme = 0;
    for (let t = 0; t < n; t++) {
      somme += this.prix[t];
      if (t >= fenetre) {
        somme -= this.prix[t - fenetre];
      }
      moyenne[t] = somme / Math.min(t + 1, fenetre);
    }
    this.hausse = new Uint8Array(n);
    let nb = 0;
    let etat = 0;
    let marge = 0.002;
    for (let t = fenetre + pente; t < n; t++) {
      if (t % 60 === 0) {
        let monte = moyenne[t] > moyenne[t - pente];
        if (etat === 0 && monte && this.prix[t] > moyenne[t] * (1 + marge)) {
          etat = 1;
        } else if (etat === 1 && (!monte || this.prix[t] < moyenne[t] * (1 - marge))) {
          etat = 0;
        }
      }
      this.hausse[t] = etat;
      nb += etat;
    }
    this.partHausse = nb / Math.max(1, n - fenetre - pente);
  }

  calculerCaracteristiques() {
    let n = this.prix.length;
    let nb = SerieMinutes.nbEntrees() - 1;
    this.caracteristiques = new Array(n).fill(null);
    // sommes glissantes pour aller vite
    let volHeure = 0;
    let carres = 0;
    for (let t = 0; t < n; t++) {
      volHeure += this.volume[t];
      carres += this.rendements[t] * this.rendements[t];
      if (t >= 60) {
        volHeure -= this.volume[t - 60];
        carres -= this.rendements[t - 60] * this.rendements[t - 60];
      }
      if (t < this.premierJour) {
        continue;
      }
      let c = new Array(nb);
      let k = 0;
      SerieMinutes.HORIZONS.forEach((h) => {
        let r = this.prix[t] / this.prix[t - h] - 1;
        c[k++] = 0.5 + 0.5 * Math.tanh((r * 1500) / Math.sqrt(h));
      });
      let vol5 = 0;
      let achats5 = 0;
      for (let i = t - 4; i <= t; i++) {
        vol5 += this.volume[i];
        achats5 += this.achats[i];
      }
      c[k++] = 0.5 + 0.5 * Math.tanh(Math.log((vol5 / 5 + 1e-9) / (volHeure / 60 + 1e-9)));
      c[k++] = constrain(0.5 + (achats5 / 5 - 0.5) * 2, 0, 1);
      c[k++] = Math.min(1, Math.sqrt(Math.max(0, carres) / 60) * 1000);
      let hautH = -Infinity;
      let basH = Infinity;
      for (let i = t - 59; i <= t; i++) {
        hautH = Math.max(hautH, this.haut[i]);
        basH = Math.min(basH, this.bas[i]);
      }
      c[k++] = hautH > basH ? (this.prix[t] - basH) / (hautH - basH) : 0.5;
      let heure = int(this.dates[t].slice(11, 13)) + int(this.dates[t].slice(14, 16)) / 60;
      c[k++] = 0.5 + 0.5 * Math.sin((TWO_PI * heure) / 24);
      c[k++] = 0.5 + 0.5 * Math.cos((TWO_PI * heure) / 24);
      this.caracteristiques[t] = c;
    }
  }

  static nbEntrees() {
    return SerieMinutes.HORIZONS.length + 6 + 1;
  }

  static nomsEntrees() {
    return [...SerieMinutes.HORIZONS.map((h) => `r${h}m`), 'vol', 'achat', 'agit', 'fourch', 'h-sin', 'h-cos', 'pos'];
  }

  // index de la première minute d'une semaine (numéro de semaine depuis le début)
  indexSemaine(k) {
    return Math.min(this.prix.length - 1, k * 7 * 24 * 60);
  }

  nbSemaines() {
    return Math.floor(this.prix.length / (7 * 24 * 60));
  }
}
