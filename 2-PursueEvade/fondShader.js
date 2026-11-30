// Tâche 20 : fond "radar" dessiné par un SHADER (carte graphique).
// Dégradé bleu nuit, grille radar, balayage radar animé, étoiles qui scintillent.
// Remplace l'image de fond fixe (creerFond) : c'est la carte graphique qui calcule
// chaque pixel, et l'animation ne coûte presque rien.
// Vehicle immobile (règle : tout élément graphique animé est un Vehicle).
class FondShader extends Vehicle {
  static VERTEX = `
    attribute vec3 aPosition;
    void main() {
      vec4 position = vec4(aPosition, 1.0);
      position.xy = position.xy * 2.0 - 1.0;
      gl_Position = position;
    }`;

  static FRAGMENT = `
    precision mediump float;
    uniform vec2 uTaille;
    uniform float uTemps;

    float hasard(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec2 p = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y);
      vec2 centre = uTaille * 0.5;
      float grand = max(uTaille.x, uTaille.y);

      // dégradé radial bleu nuit
      float d = length(p - centre) / (grand * 0.75);
      vec3 couleur = mix(vec3(0.059, 0.125, 0.22), vec3(0.012, 0.024, 0.051), clamp(d, 0.0, 1.0));

      // grille radar (une ligne plus visible toutes les 5)
      vec2 g = mod(p, 40.0);
      vec2 g5 = mod(p, 200.0);
      float ligne = min(step(g.x, 1.0) + step(g.y, 1.0), 1.0);
      float ligne5 = min(step(g5.x, 1.0) + step(g5.y, 1.0), 1.0);
      vec3 cyan = vec3(0.243, 0.878, 1.0);
      couleur += cyan * (ligne * 0.045 + ligne5 * 0.06);

      // balayage radar qui tourne, avec une traînée qui s'efface
      vec2 v = p - centre;
      float angle = atan(v.y, v.x);
      float retard = mod(angle - uTemps * 0.6, 6.2831853);
      float trainee = exp(-retard * 3.0) * (1.0 - smoothstep(0.0, grand * 0.8, length(v)));
      couleur += cyan * trainee * 0.08;

      // étoiles qui scintillent
      vec2 cellule = floor(p / 3.0);
      float h = hasard(cellule);
      if (h > 0.9975) {
        couleur += vec3(0.35 + 0.35 * sin(uTemps * 2.0 + h * 100.0));
      }
      gl_FragColor = vec4(couleur, 1.0);
    }`;

  constructor() {
    super(0, 0);
    this.maxSpeed = 0;
    this.disponible = this.initialiser();
  }

  initialiser() {
    try {
      this.couche = createGraphics(width, height, WEBGL);
      this.couche.pixelDensity(1);
      this.couche.noStroke();
      this.programme = this.couche.createShader(FondShader.VERTEX, FondShader.FRAGMENT);
      return true;
    } catch (erreur) {
      console.warn('Shader de fond indisponible, retour à l\'image fixe :', erreur);
      return false;
    }
  }

  redimensionner() {
    if (this.couche) {
      this.couche.remove();
    }
    this.disponible = this.initialiser();
  }

  show() {
    // si la fenêtre a changé de taille, on recrée la couche à la bonne taille
    if (this.couche.width !== width || this.couche.height !== height) {
      this.redimensionner();
      if (!this.disponible) {
        return;
      }
    }
    this.couche.shader(this.programme);
    this.programme.setUniform('uTaille', [this.couche.width, this.couche.height]);
    this.programme.setUniform('uTemps', millis() / 1000);
    this.couche.rect(0, 0, this.couche.width, this.couche.height);
    image(this.couche, 0, 0, width, height);
  }
}
