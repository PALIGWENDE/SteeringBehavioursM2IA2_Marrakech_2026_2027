// Le chemin que suivent les voitures (path following de Reynolds) : la ligne
// centrale du circuit (une boucle de points) + un rayon = demi-largeur de la
// route "autorisée". Équivalent de la classe Path du professeur (5-3).
class Chemin {
  constructor(rayon) {
    this.radius = rayon;
    this.points = [];
  }

  addPoint(x, y) {
    this.points.push(createVector(x, y));
  }
}
