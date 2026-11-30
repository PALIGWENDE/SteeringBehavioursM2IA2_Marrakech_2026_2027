// Tâche 20 : couche de lumières dessinée par un SHADER (carte graphique).
// Pendant l'image, chaque objet lumineux déclare son halo avec Vehicle.lueur() ;
// à la fin, un seul shader calcule tous les halos d'un coup dans une image
// WEBGL (à demi-résolution : les halos sont flous de toute façon), puis on
// l'ajoute par-dessus le dessin (mélange ADD = la lumière s'additionne).
// C'est beaucoup plus rapide que shadowBlur, recalculé forme par forme par le Canvas 2D.
// Comme le fond shader, c'est un Vehicle immobile (règle : tout élément animé est un Vehicle).
class CoucheLumieres extends Vehicle {
  static MAX_LUMIERES = 128;

  static VERTEX = `
    attribute vec3 aPosition;
    void main() {
      vec4 position = vec4(aPosition, 1.0);
      position.xy = position.xy * 2.0 - 1.0;
      gl_Position = position;
    }`;

  static FRAGMENT = `
    precision mediump float;
    #define MAX_LUMIERES 128
    uniform int uNombre;
    uniform vec3 uLumieres[MAX_LUMIERES];   // x, y (pixels de la couche), rayon
    uniform vec4 uCouleurs[MAX_LUMIERES];   // r, g, b, intensité
    uniform vec2 uTaille;
    void main() {
      vec2 p = vec2(gl_FragCoord.x, uTaille.y - gl_FragCoord.y);
      vec3 couleur = vec3(0.0);
      for (int i = 0; i < MAX_LUMIERES; i++) {
        if (i >= uNombre) { break; }
        vec3 lumiere = uLumieres[i];
        vec2 ecart = p - lumiere.xy;
        float r2 = lumiere.z * lumiere.z;
        float attenuation = r2 / (dot(ecart, ecart) + r2);
        couleur += uCouleurs[i].rgb * uCouleurs[i].a * attenuation * attenuation;
      }
      gl_FragColor = vec4(couleur, 1.0);
    }`;

  constructor() {
    super(0, 0);
    this.maxSpeed = 0;
    // la couche est calculée à demi-résolution
    this.echelle = 0.5;
    // intensité globale des halos
    this.intensite = 0.7;
    this.lumieres = [];
    this.positions = new Array(CoucheLumieres.MAX_LUMIERES * 3).fill(0);
    this.couleurs = new Array(CoucheLumieres.MAX_LUMIERES * 4).fill(0);
    this.disponible = this.initialiser();
  }

  // crée l'image WEBGL et compile le shader ; false si le navigateur ne sait pas faire
  initialiser() {
    try {
      this.couche = createGraphics(ceil(width * this.echelle), ceil(height * this.echelle), WEBGL);
      this.couche.pixelDensity(1);
      this.couche.noStroke();
      this.programme = this.couche.createShader(CoucheLumieres.VERTEX, CoucheLumieres.FRAGMENT);
      return true;
    } catch (erreur) {
      console.warn('Shader de lumières indisponible, retour à shadowBlur :', erreur);
      return false;
    }
  }

  redimensionner() {
    if (this.couche) {
      this.couche.remove();
    }
    this.disponible = this.initialiser();
  }

  // une lumière en (x, y) écran, de rayon "rayon", couleur r, g, b (0..1), intensité a
  ajouter(x, y, rayon, r, g, b, a) {
    if (this.lumieres.length < CoucheLumieres.MAX_LUMIERES) {
      this.lumieres.push([x, y, rayon, r, g, b, a]);
    }
  }

  // dessine tous les halos de l'image, puis vide la liste pour l'image suivante
  show() {
    let nombre = this.lumieres.length;
    if (!this.disponible || nombre === 0) {
      this.lumieres = [];
      return;
    }
    // si la fenêtre a changé de taille, on recrée la couche à la bonne taille
    // (sinon elle serait étirée et les halos décalés par rapport aux objets)
    if (this.couche.width !== ceil(width * this.echelle) || this.couche.height !== ceil(height * this.echelle)) {
      this.redimensionner();
      if (!this.disponible) {
        this.lumieres = [];
        return;
      }
    }
    // conversion écran -> pixels de la couche, d'après sa taille réelle
    let echelleX = this.couche.width / width;
    let echelleY = this.couche.height / height;
    this.lumieres.forEach((lumiere, i) => {
      this.positions[i * 3] = lumiere[0] * echelleX;
      this.positions[i * 3 + 1] = lumiere[1] * echelleY;
      this.positions[i * 3 + 2] = max(1, lumiere[2] * echelleX);
      this.couleurs[i * 4] = lumiere[3];
      this.couleurs[i * 4 + 1] = lumiere[4];
      this.couleurs[i * 4 + 2] = lumiere[5];
      this.couleurs[i * 4 + 3] = lumiere[6] * this.intensite;
    });

    this.couche.shader(this.programme);
    this.programme.setUniform('uNombre', nombre);
    this.programme.setUniform('uLumieres', this.positions);
    this.programme.setUniform('uCouleurs', this.couleurs);
    this.programme.setUniform('uTaille', [this.couche.width, this.couche.height]);
    this.couche.rect(0, 0, this.couche.width, this.couche.height);

    push();
    blendMode(ADD);
    image(this.couche, 0, 0, width, height);
    pop();
    blendMode(BLEND);
    this.lumieres = [];
  }
}
