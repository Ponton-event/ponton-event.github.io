/* =====================================================================
   PONTON — LE SEUL FICHIER À MODIFIER
   ---------------------------------------------------------------------
   Tu changes ici les dates, les tarifs, les liens, et tu ouvres la
   billetterie. Rien d'autre à toucher. Garde bien les guillemets "..."
   et les virgules en fin de ligne.
   ===================================================================== */

window.PONTON = {

  /* ---------------------------------------------------------------
     1. L'INTERRUPTEUR
     false = billetterie fermée : tous les boutons disent « Être prévenu »
     true  = billetterie ouverte : tous les boutons disent « Réserver »
             et mènent à la page HelloAsso de la date.
     --------------------------------------------------------------- */
  billetterieOuverte: false,

  /* true  = le formulaire HelloAsso s'ouvre dans une fenêtre, sur le site
     false = le bouton « Réserver » emmène simplement sur la page HelloAsso */
  billetterieIntegree: true,

  /* Statistiques de visite (Umami, sans cookie).
     Collez entre les guillemets l'identifiant du site donné par Umami
     (« Website ID »). Laissez "" pour ne rien mesurer. */
  statistiques: "",

  /* ---------------------------------------------------------------
     1 bis. LE BOUTON TOULOUSE
     false = le site ne parle que de Cahors (comme aujourd'hui)
     true  = le site présente Cahors ET Toulouse : villes en haut de page,
             agenda commun avec filtre, tarifs et infos pratiques par ville.
             Pense à remplir la ville Toulouse (section 3) et ses dates.
     --------------------------------------------------------------- */
  afficherToulouse: false,

  /* Page HelloAsso de l'association (utilisée si une date n'a pas son lien) */
  lienHelloAsso: "https://www.helloasso.com/associations/ponton-nb",

  /* ---------------------------------------------------------------
     2. LES DATES DE LA SAISON (dans l'ordre)
     date      : "AAAA-MM-JJ"
     ville     : "Cahors" (ou une autre ville décrite en section 3)
     titre     : le petit nom de la soirée
     complet   : true quand la date est épuisée (affiche « Complet »)
     dernieresPlaces : true SEULEMENT si c'est vrai (ex. plus de 80 % vendu)
     lien      : le lien HelloAsso de CETTE date (quand il existe)
     --------------------------------------------------------------- */
  dates: [
    { date: "2027-06-12", ville: "Cahors", titre: "La soirée qui annonce l'été", complet: false, dernieresPlaces: false, lien: "" },

    /* Pour annoncer une nouvelle date : copiez la ligne du dessus et changez la date et le titre.
       N'écrivez pas ici une date encore secrète : ce fichier est lisible par tout le monde. */
  ],

  /* Carte « Prochaine date bientôt dévoilée » sous les dates de l'Agenda.
     true  = d'autres soirées arrivent (vous les annoncez au fur et à mesure)
     false = toutes les dates de l'année sont déjà affichées */
  autresDatesBientot: true,

  /* ---------------------------------------------------------------
     3. LES VILLES : lieu, horaires et tarifs
     tarifs : une ligne par prix affiché sur le site.
       nom    : ce que le visiteur voit (« Entrée », « Early »…)
       prix   : en euros, avec un point (19.5 = 19,50 €).
                null = affiche « Bientôt » (prix pas encore annoncé)
       detail : une courte phrase sous le prix
       option : true pour un supplément (ex. planche), pas une entrée
     Les prix réels et les quantités se règlent sur HelloAsso :
     le site les affiche, il ne les calcule pas.

     adresse    : le nom du lieu, en gros (ex. « Allée des Soupirs »)
     precision  : une phrase pour trouver (ex. « Sous les Terrasses… »)
     repere     : le repère connu, en court (ex. « Pont Valentré »)
     intro      : la phrase d'accroche de la ville
     resumeTarif: une phrase au-dessus des prix
     --------------------------------------------------------------- */
  // Année de la toute première saison : sert à écrire « Saison 2027 · la 3e ».
  premiereSaison: 2025,

  villePrincipale: "Cahors",
  villes: {
    Cahors: {
      adresse: "Allée des Soupirs",
      precision: "Sous les Terrasses du Valentré, à Cahors.",
      lieu: "Allée des Soupirs, sous les Terrasses du Valentré",
      repere: "Pont Valentré",
      // Bouton « Itinéraire » et clic sur la carte : vide = guidage Google Maps direct vers pointCarte (recommandé).
      // Une fois la fiche Google Ponton créée, vous pouvez coller ici son lien (bouton « Partager »).
      lienGoogleMaps: "https://maps.app.goo.gl/XSX7Mb2UDgBSaCNr6",
      // Point exact sur la carte : sur Google Maps, clic droit sur le lieu d'embarquement,
      // puis clic sur les chiffres en haut du menu (ils sont copiés). Collez-les ici, ex. "44.44700, 1.43200".
      // Vide = la carte se centre sur l'adresse.
      pointCarte: "44.4430379,1.4333341",
      // Image de carte affichée tout de suite (vide = simple bouton « Voir le point d'embarquement »)
      imageCarte: "img/carte-cahors-da.jpg",
      codePostal: "46000",
      rendezVous: "19:15",
      depart: "19:30",
      retour: "22:00",
      intro: "Au pied du pont Valentré, sur le Lot, à bord du bateau Le Valentré.",
      resumeTarif: "Un seul prix d'entrée, quel que soit le moment où vous réservez. Les planches à partager s'ajoutent en option.",
      tarifs: [
        { nom: "Entrée",         prix: 19.5, detail: "Votre place à bord pour toute la soirée" },
        { nom: "Planche à partager", prix: 18.5, detail: "Charcuterie & fromage, ou végétarienne (fromage). En option, à précommander sur HelloAsso", option: true }
      ]
    }
  },

  /* ---------------------------------------------------------------
     5. CONTACTS ET RÉSEAUX (à compléter)
     --------------------------------------------------------------- */
  email: "ponton.asso@gmail.com",              // ex. "contact@ponton-cahors.fr"
  // Réseaux sociaux : laissez "" pour cacher un réseau.
  instagram: "https://www.instagram.com/ponton_asso/",
  tiktok: "https://www.tiktok.com/@ponton.asso",
  facebook: "https://www.facebook.com/profile.php?id=61574880407300",
  domaine: "https://ponton-event.github.io",            // ex. "https://www.ponton-cahors.fr"

  /* ---------------------------------------------------------------
     6. NEWSLETTER (Brevo)
     url : l'adresse du formulaire Brevo, celle qui est écrite après
           action="..." dans le code HTML du formulaire.
           Elle ressemble à https://xxxx.sibforms.com/serve/MUIF...
           Laisse "" tant que ce n'est pas prêt : le site reste en aperçu.
     champEmail / champConsentement : à ne changer que si le code
           HTML Brevo utilise d'autres noms (name="EMAIL", name="OPT_IN").
     --------------------------------------------------------------- */
  brevo: {
    url: "https://83ee1c8b.sibforms.com/v2/serve/MUIFAFRWjj5ODLRPCq3r3ZVe7vkXUe0L2jNWpNwKN1WFkfPOJGkH2YvNlCNs_4MupkJ4a-U2iosYtOseAWyXeEjlpo3sCCmejmY8v-URRLHdz8Z_lPurQm47Bvgs1c2GGgOWybjU0vIc8g5QecUmfQCcdmbpxPuVYvFQDiPKoWW4YS1w3tikW_FMVmfemt3Nh_DzsPBygNirguR0hA==",
    champEmail: "EMAIL",
    champConsentement: ""   // "" : ton formulaire Brevo n'a pas de case RGPD, la case du site suffit
  },

  /* ---------------------------------------------------------------
     7. FORMULAIRE DE PRIVATISATION (Google Sheets)
     L'adresse du script Google, qui finit par /exec, ex.
     "https://script.google.com/macros/s/AKfy.../exec".
     Chaque demande devient une ligne du tableau + un e-mail d'alerte.
     Laisse "" tant que ce n'est pas prêt.
     --------------------------------------------------------------- */
  formulairePrivatisation: "https://script.google.com/macros/s/AKfycbzrkMlf_4Gh7aJKV-4zbHctvazEPDgiWfDi5N0kgRnErNOiWkvXQ_UIOqFHhzJ482i2/exec",

  /* FORMULAIRE BÉNÉVOLES (un autre Google Sheets, script Code-benevoles.gs)
     Collez entre les guillemets l'adresse de ce script, qui finit par /exec.
     Laissez "" tant que ce n'est pas prêt : le formulaire ne part pas. */
  formulaireBenevoles: "https://script.google.com/macros/s/AKfycbzMYWq2V5fB58qSQgdnGdSWPSqnXbtl4iJM1gw8x_3cmTN1olnVsHllZWHWCEDVjIXj/exec",

  /* ---------------------------------------------------------------
     8. TÉMOIGNAGES (laisser vide [] pour masquer la section)
     Format : { texte: "...", auteur: "Prénom, 38 ans" }
     --------------------------------------------------------------- */
  temoignages: [],

  /* ---------------------------------------------------------------
     9. VIDÉOS (fichiers .mp4 dans le dossier video/), "" pour masquer
     videoFond       : boucle muette en fond du haut de page, ordinateurs (horizontale)
     videoFondMobile : la même chose pour les téléphones (verticale)
     video           : l'aftermovie complet, avec le son, dans « La soirée »
     --------------------------------------------------------------- */
  videoFond: "video/fond-2.mp4",
  videoFondMobile: "video/fond-mobile-2.mp4",
  // Version légère du même film : elle démarre tout de suite, puis laisse la place à videoFondMobile (pleine qualité).
  videoFondMobileDebut: "video/fond-mobile-debut-2.mp4",
  video: "video/aftermovie.mp4",
  videoAffiche: "video/aftermovie-affiche.jpg"
};
