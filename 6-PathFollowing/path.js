// Chemin fermé = une suite de Waypoint (qui sont des Vehicle) + un rayon.
// Path n'est pas lui-même animé : il regroupe ses points et dessine le tube.
// @conteneur (cf. ARCHITECTURE.md : un conteneur de Vehicle n'est pas un Vehicle)
class Path {
  constructor(rayon = 30) {
    this.rayon = rayon;
    this.waypoints = [];
  }

  ajouterPoint(x, y) {
    this.waypoints.push(new Waypoint(x, y));
  }

  // positions des points, utilisées par Vehicle.followPath()
  positions() {
    return this.waypoints.map((waypoint) => waypoint.pos);
  }

  waypointSous(x, y) {
    return this.waypoints.find((waypoint) => waypoint.contient(x, y));
  }

  update(positionSouris) {
    this.waypoints.forEach((waypoint) => {
      waypoint.applyBehaviors(positionSouris);
      waypoint.update();
    });
  }

  show() {
    push();
    noFill();
    strokeJoin(ROUND);

    // le tube (largeur = 2 * rayon)
    stroke(255, 255, 255, 40);
    strokeWeight(this.rayon * 2);
    beginShape();
    this.waypoints.forEach((waypoint) => vertex(waypoint.pos.x, waypoint.pos.y));
    endShape(CLOSE);

    // la ligne centrale
    stroke(255, 255, 255, 160);
    strokeWeight(1);
    beginShape();
    this.waypoints.forEach((waypoint) => vertex(waypoint.pos.x, waypoint.pos.y));
    endShape(CLOSE);
    pop();

    this.waypoints.forEach((waypoint) => waypoint.show());
  }
}
