// Un rayon (capteur) de la voiture : lancer de rayon de Daniel Shiffman,
// repris du professeur (9b : Ray.js). Classe non graphique.
class Ray {
  constructor(pos, angle) {
    this.pos = pos || createVector(0, 0);
    this.dir = p5.Vector.fromAngle(angle || 0);
    // point du mur touché le plus proche (ou null)
    this.end = null;
  }

  setPos(x, y) {
    this.pos.x = x;
    this.pos.y = y;
  }

  setDir(angle) {
    this.dir = p5.Vector.fromAngle(angle);
  }

  // intersection du rayon avec un mur (segment) : point ou undefined
  cast(wall) {
    const x1 = wall.a.x;
    const y1 = wall.a.y;
    const x2 = wall.b.x;
    const y2 = wall.b.y;

    const x3 = this.pos.x;
    const y3 = this.pos.y;
    const x4 = this.pos.x + this.dir.x;
    const y4 = this.pos.y + this.dir.y;

    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (den === 0) {
      return undefined;
    }

    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    if (t > 0 && t < 1 && u > 0) {
      return createVector(x1 + t * (x2 - x1), y1 + t * (y2 - y1));
    }
    return undefined;
  }
}
