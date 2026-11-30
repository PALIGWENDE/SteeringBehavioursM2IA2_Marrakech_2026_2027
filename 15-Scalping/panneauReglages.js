// Panneau de réglages HTML (pas un élément du canvas) :
// une zone en haut de l'écran, semi-transparente, repliable comme un
// accordéon grâce à l'élément HTML <details>.
class PanneauReglages {
  constructor(titre) {
    this.details = createElement('details');
    this.details.addClass('panneau');
    this.details.attribute('open', '');

    let resume = createElement('summary', titre);
    resume.parent(this.details);

    this.contenu = createDiv();
    this.contenu.addClass('panneau-contenu');
    this.contenu.parent(this.details);

    this.groupeCourant = this.contenu;
  }

  // un groupe de réglages avec un titre (ex. "Vaisseaux")
  ajouterGroupe(titre) {
    let groupe = createDiv();
    groupe.addClass('groupe');
    groupe.parent(this.contenu);

    let entete = createElement('h3', titre);
    entete.parent(groupe);

    this.groupeCourant = groupe;
    return groupe;
  }

  // curseur : libellé + slider + valeur affichée ; surChangement(valeur) à chaque mouvement
  ajouterCurseur(libelle, min, max, valeur, pas, surChangement) {
    let ligne = createDiv();
    ligne.addClass('ligne');
    ligne.parent(this.groupeCourant);

    let etiquette = createSpan(libelle);
    etiquette.addClass('libelle');
    etiquette.parent(ligne);

    let curseur = createSlider(min, max, valeur, pas);
    curseur.parent(ligne);

    let decimales = this.nombreDeDecimales(pas);
    let affichage = createSpan(Number(valeur).toFixed(decimales));
    affichage.addClass('valeur');
    affichage.parent(ligne);

    curseur.input(() => {
      affichage.html(Number(curseur.value()).toFixed(decimales));
      surChangement(Number(curseur.value()));
    });
    return curseur;
  }

  // menu déroulant : options = [[valeur, texte], ...] ; surChangement(valeur) au changement
  ajouterMenuDeroulant(libelle, options, valeurInitiale, surChangement) {
    let ligne = createDiv();
    ligne.addClass('ligne');
    ligne.parent(this.groupeCourant);

    let etiquette = createSpan(libelle);
    etiquette.addClass('libelle');
    etiquette.parent(ligne);

    let menu = createSelect();
    menu.parent(ligne);
    options.forEach(([valeur, texte]) => {
      menu.option(texte, valeur);
    });
    menu.selected(String(valeurInitiale));
    menu.changed(() => {
      surChangement(menu.value());
    });
    return menu;
  }

  // bouton : action() est appelée au clic
  ajouterBouton(libelle, action) {
    let bouton = createButton(libelle);
    bouton.addClass('bouton');
    bouton.parent(this.groupeCourant);
    bouton.mousePressed(action);
    return bouton;
  }

  // champ texte (ex. le nom d'un cerveau) ; retourne l'élément p5
  ajouterChampTexte(libelle, valeur) {
    let ligne = createDiv();
    ligne.addClass('ligne');
    ligne.parent(this.groupeCourant);

    let etiquette = createSpan(libelle);
    etiquette.addClass('libelle');
    etiquette.parent(ligne);

    let champ = createInput(valeur);
    champ.addClass('champ');
    champ.parent(ligne);
    return champ;
  }

  // texte d'information (mis à jour avec .html())
  ajouterTexte(texte) {
    let info = createDiv(texte);
    info.addClass('info');
    info.parent(this.groupeCourant);
    return info;
  }

  ajouterCaseACocher(libelle, valeur, surChangement) {
    let caseACocher = createCheckbox(libelle, valeur);
    caseACocher.addClass('ligne');
    caseACocher.parent(this.groupeCourant);
    caseACocher.changed(() => {
      surChangement(caseACocher.checked());
    });
    return caseACocher;
  }

  nombreDeDecimales(pas) {
    if (pas === 0) {
      return 2;
    }
    let texte = String(pas);
    return texte.includes('.') ? texte.split('.')[1].length : 0;
  }
}
