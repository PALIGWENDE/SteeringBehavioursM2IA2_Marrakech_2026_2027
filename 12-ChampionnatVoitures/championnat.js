// Le championnat : une suite de manches sur des circuits de plus en plus complexes,
// avec des points (barème de la Formule 1) et un classement général.
// @conteneur : il regroupe les résultats, il n'est pas animé (pas un Vehicle).
class Championnat {
  static POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

  // manches : [{ nom, type, complexite, largeur, graine }]
  constructor(manches) {
    this.manches = manches;
    this.indexManche = 0;
    this.points = {};
    this.resultats = [];
  }

  recommencer(noms) {
    this.indexManche = 0;
    this.resultats = [];
    this.points = {};
    noms.forEach((nom) => {
      this.points[nom] = 0;
    });
  }

  mancheCourante() {
    return this.manches[this.indexManche];
  }

  // classement d'une course : arrivées d'abord (la plus rapide), puis les autres
  // selon leur progression (tours, checkpoints)
  static classer(voitures) {
    return voitures.slice().sort((a, b) => {
      if (a.finished !== b.finished) {
        return a.finished ? -1 : 1;
      }
      if (a.finished) {
        return a.frameCount - b.frameCount;
      }
      return b.checkpointsPasses - a.checkpointsPasses;
    });
  }

  // fin d'une manche : on attribue les points selon le classement
  enregistrerManche(voitures) {
    let lignes = Championnat.classer(voitures).map((v, i) => {
      let points = Championnat.POINTS[i] || 0;
      this.points[v.nom] = (this.points[v.nom] || 0) + points;
      return {
        nom: v.nom,
        position: i + 1,
        arrivee: v.finished,
        temps: v.frameCount / 60,
        tours: v.laps,
        checkpoints: v.checkpointsPasses,
        cause: v.causeMort,
        points: points,
      };
    });
    this.resultats[this.indexManche] = { manche: this.mancheCourante(), lignes: lignes };
    return lignes;
  }

  mancheSuivante() {
    if (this.indexManche < this.manches.length - 1) {
      this.indexManche++;
      return true;
    }
    return false;
  }

  termine() {
    return this.resultats.length === this.manches.length && this.resultats.every((r) => r);
  }

  // classement général : points, puis nombre de victoires
  classementGeneral() {
    let victoires = {};
    this.resultats.forEach((r) => {
      if (r) {
        let premier = r.lignes[0].nom;
        victoires[premier] = (victoires[premier] || 0) + 1;
      }
    });
    return Object.keys(this.points)
      .map((nom) => ({ nom: nom, points: this.points[nom], victoires: victoires[nom] || 0 }))
      .sort((a, b) => b.points - a.points || b.victoires - a.victoires);
  }
}
