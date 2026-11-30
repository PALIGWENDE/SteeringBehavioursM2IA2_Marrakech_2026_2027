// Tâche 18 : un petit point qui fait partie du texte "MARRAKECH EMSI".
// C'est un Vehicle :
// - il fait ARRIVE vers sa place dans le texte (Reynolds : arrival) ;
// - il FUIT (Reynolds : flee) les parties du serpent qui passent trop près ;
// - quand le serpent est passé, arrive le ramène : le texte se reforme.
class PointTexte extends Vehicle {
  constructor(xPlace, yPlace) {
    // départ au hasard dans l'écran : les points viennent former le texte
    super(random(width), random(height));
    this.place = createVector(xPlace, yPlace);
    this.r = 3;
    this.maxSpeed = 8;
    this.maxForce = 0.6;
    this.rayonFreinage = 100;

    // poids des deux comportements
    this.poidsArrive = 1;
    this.poidsFuite = 4;
  }

  // rayonFuite : distance à laquelle le point s'écarte d'une partie du serpent
  applyBehaviors(partiesDuSerpent, rayonFuite) {
    // revenir à sa place
    let forceArrive = this.arrive(this.place);
    forceArrive.mult(this.poidsArrive);
    this.applyForce(forceArrive);

    // fuir les parties du serpent trop proches
    partiesDuSerpent.forEach((partie) => {
      if (p5.Vector.dist(this.pos, partie.pos) < rayonFuite + partie.r) {
        let forceFuite = this.fuir(partie.pos);
        forceFuite.mult(this.poidsFuite);
        this.applyForce(forceFuite);
      }
    });
  }

  // FLEE selon Reynolds : vitesse désirée = à l'opposé de la menace, à maxSpeed ;
  // force = vitesse désirée - vitesse courante
  // (le flee() de vehicle.js renvoie -(seek), une formule un peu différente)
  fuir(menace) {
    let vitesseDesiree = p5.Vector.sub(this.pos, menace);
    vitesseDesiree.setMag(this.maxSpeed);
    let force = p5.Vector.sub(vitesseDesiree, this.vel);
    force.limit(this.maxForce);
    return force;
  }

  // Tâche 20 : dessin groupé, beaucoup plus rapide que 860 appels à circle().
  // Les points à leur place (la grande majorité) sont dessinés en UN seul chemin
  // et UN seul remplissage du Canvas 2D ; seuls les points déplacés sont dessinés
  // un par un (avec leur couleur orange qui dépend de l'écart).
  static dessinerTous(points) {
    let contexte = drawingContext;
    let auRepos = [];
    let deplaces = [];
    points.forEach((point) => {
      if (p5.Vector.dist(point.pos, point.place) < 3) {
        auRepos.push(point);
      } else {
        deplaces.push(point);
      }
    });

    push();
    contexte.beginPath();
    auRepos.forEach((point) => {
      contexte.moveTo(point.pos.x + point.r, point.pos.y);
      contexte.arc(point.pos.x, point.pos.y, point.r, 0, TWO_PI);
    });
    contexte.fillStyle = Vehicle.design ? 'rgb(62, 224, 255)' : 'rgb(255, 255, 255)';
    contexte.fill();
    pop();

    deplaces.forEach((point) => point.show());
  }

  show() {
    // plus le point est loin de sa place, plus il est orange
    let ecart = constrain(p5.Vector.dist(this.pos, this.place) / 60, 0, 1);
    push();
    noStroke();
    if (Vehicle.design) {
      fill(lerpColor(color(62, 224, 255), color(255, 159, 28), ecart));
    } else {
      fill(lerpColor(color(255), color(255, 120, 0), ecart));
    }
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
