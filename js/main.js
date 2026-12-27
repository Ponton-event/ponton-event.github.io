/* Ponton — construit l'agenda, les tarifs et les boutons à partir de config.js.
   Rien à modifier ici : tout se règle dans config.js. */
(function () {
  "use strict";
  var C = window.PONTON || {};

  /* Statistiques : charge GoatCounter (sans cookie) seulement si un code est renseigné dans config.js.
     « visite » n'est compté qu'une fois par visiteur : c'est le nombre de visiteurs du tableau de bord. */
  if (C.statistiques && /^[a-z0-9-]{2,50}$/.test(C.statistiques) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
    var gs = document.createElement("script");
    gs.async = true; gs.src = "https://gc.zgo.at/count.js";
    gs.setAttribute("data-goatcounter", "https://" + C.statistiques + ".goatcounter.com/count");
    gs.setAttribute("data-goatcounter-settings", JSON.stringify({ path: location.pathname.replace(/index\.html$/, "") })); // sans les « ?fbclid=… » ajoutés par les réseaux
    gs.onload = function () { track("visite"); };
    document.head.appendChild(gs);
  }
  var DAY = 86400000;
  var JOURS_COMPTE = 30; // le compte à rebours apparaît à J-30
  var OPEN = false; // devient vrai dès que la prochaine date a son lien HelloAsso (calculé plus bas)
  var MS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
  var MS_SHORT = ["janv.","févr.","mars","avril","mai","juin","juil.","août","sept.","oct.","nov.","déc."];
  var JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function parse(d) { var p = d.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function heure(h) { var p = (h || "").split(":"); return p[1] === "00" ? +p[0] + " h" : +p[0] + " h " + p[1]; }
  function prix(n) { return (n % 1 ? n.toFixed(2).replace(".", ",") : n) + " €"; }
  function jourLong(d) { return JOURS[d.getDay()] + " " + d.getDate() + (d.getDate() === 1 ? "er" : "") + " " + MS[d.getMonth()]; }
  function jourCourt(d) { return d.getDate() + " " + MS[d.getMonth()]; }
  function tz(d) { var m = d.getMonth(); return m >= 3 && m <= 9 ? "+02:00" : "+01:00"; }
  function iso(dateStr, h) { return dateStr + "T" + h + ":00" + tz(parse(dateStr)); }

  var today = new Date(); today.setHours(0, 0, 0, 0);

  var VILLES = C.villes || {};
  var PRINC = C.villePrincipale || Object.keys(VILLES)[0] || "Cahors";
  function active(nom) {
    if (!VILLES[nom]) return false;
    if (nom === PRINC) return true;
    return VILLES[nom].afficher !== false;
  }
  function ville(nom) { var n = active(nom) ? nom : PRINC; var v = VILLES[n] || {}; v.nom = n; return v; }
  var V0 = ville(PRINC);
  var ACTIVES = Object.keys(VILLES).filter(active);
  if (!ACTIVES.length) ACTIVES = [PRINC];
  var MULTI = ACTIVES.length > 1;
  document.documentElement.classList.toggle("multi", MULTI);
  $$("[data-solo]").forEach(function (el) { el.hidden = MULTI; });
  $$("[data-multi]").forEach(function (el) { el.hidden = !MULTI; });
  $$("[data-villes]").forEach(function (el) { el.textContent = ACTIVES.join(" · "); });
  $$("[data-villes-et]").forEach(function (el) { el.textContent = ACTIVES.length > 1 ? ACTIVES.slice(0, -1).join(", ") + " et " + ACTIVES[ACTIVES.length - 1] : ACTIVES[0]; });

  var dates = (C.dates || []).filter(function (x) { return active(x.ville || PRINC); }).map(function (x) {
    var d = parse(x.date);
    return {
      raw: x, d: d, v: ville(x.ville || PRINC),
      past: d < today,
      jours: Math.round((d - today) / DAY),
      lien: x.lien || C.lienHelloAsso,
      ouvert: !!x.lien // la billetterie d'une date est ouverte dès que son lien est renseigné
    };
  });
  dates.sort(function (a, b) { return a.d - b.d; });
  var next = dates.filter(function (x) { return !x.past && !x.raw.complet; })[0] || dates.filter(function (x) { return !x.past; })[0] || null;
  OPEN = !!(next && next.ouvert && !next.raw.complet);
  var plusieursVilles = MULTI;

  /* Tarifs d'une ville : entrées (hors options) et prix d'appel */
  function entrees(v) { return (v.tarifs || []).filter(function (t) { return !t.option && typeof t.prix === "number"; }); }
  function prixAppel(v) {
    var e = entrees(v);
    if (!e.length) return "";
    var min = Math.min.apply(null, e.map(function (t) { return t.prix; }));
    return e.length === 1 ? prix(min) : "dès " + prix(min);
  }
  function decompte(j) {
    if (j === 0) return "C'est ce soir";
    if (j === 1) return "C'est demain";
    if (j < 0) return "Soirée passée";
    return "Dans " + j + " jours";
  }

  /* ---------- Boutons principaux : un seul interrupteur ---------- */
  $$("[data-cta]").forEach(function (a) {
    var base = a.getAttribute("data-base") || "";
    if (OPEN) {
      a.innerHTML = "Réserver <span class='arr' aria-hidden='true'>→</span>";
      a.href = next.lien;
      a.rel = "noopener";
      a.setAttribute("data-track", "reserver");
    } else {
      // Version longue là où il y a la place (haut de l'accueil, bas de page), courte dans le menu
      a.textContent = a.hasAttribute("data-long") && next && !next.raw.complet ? "Être prévenu de l'ouverture" : "Être prévenu";
      a.href = base + "#club";
    }
  });

  /* Textes qui changent selon que la billetterie est ouverte ou non */
  $$("[data-billetterie]").forEach(function (el) {
    el.hidden = (el.getAttribute("data-billetterie") === "ouverte") !== !!OPEN;
  });

  /* ---------- Infos de la prochaine date (hero, barre mobile) ---------- */
  if (next) {
    var aVille = MULTI ? " · " + next.v.nom : "";
    $$("[data-next-long]").forEach(function (el) { el.textContent = cap(jourLong(next.d)) + " " + next.d.getFullYear() + aVille; });
    $$("[data-next-short]").forEach(function (el) { el.textContent = cap(JOURS[next.d.getDay()].slice(0, 3)) + ". " + jourCourt(next.d) + aVille; });
    // Compte à rebours seulement dans les 30 derniers jours ; avant, on affiche le prix d'entrée à la place
    var proche = next.jours <= JOURS_COMPTE, prixNext = prixAppel(next.v);
    $$("[data-next-label]").forEach(function (el) { el.textContent = proche || !prixNext ? "Prochaine date" : "Entrée"; });
    $$("[data-next-count]").forEach(function (el) { el.textContent = proche ? decompte(next.jours) : prixNext ? cap(prixNext) : jourCourt(next.d); });
  } else {
    $$("[data-next-long],[data-next-short]").forEach(function (el) { el.textContent = "Nouvelles dates bientôt"; });
    $$("[data-next-label]").forEach(function (el) { el.textContent = "Prochaine date"; });
    $$("[data-next-count]").forEach(function (el) { el.textContent = "Bientôt"; });
  }
  if (dates.length) {
    var a = dates[0].d, b = dates[dates.length - 1].d;
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    $$("[data-season-range]").forEach(function (el) { el.textContent = a.getTime() === b.getTime() ? "Dès le " + pad(a.getDate()) + "." + pad(a.getMonth() + 1) : pad(a.getDate()) + "." + pad(a.getMonth() + 1) + " → " + pad(b.getDate()) + "." + pad(b.getMonth() + 1); });
    $$("[data-season-count]").forEach(function (el) { el.textContent = dates.length; });
    var MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    var jm = function (d) { return (d.getDate() === 1 ? "1er" : d.getDate()) + " " + MOIS[d.getMonth()]; };
    $$("[data-season-long]").forEach(function (el) { el.textContent = "du " + jm(a) + " au " + jm(b); });
    $$("[data-season-year]").forEach(function (el) { el.textContent = a.getFullYear(); });
    var num = C.premiereSaison ? a.getFullYear() - C.premiereSaison + 1 : 0;
    $$("[data-season-num]").forEach(function (el) { el.textContent = num; });
    $$("[data-season-num-wrap]").forEach(function (el) { el.hidden = num < 2; });
  }
  var VN = next ? next.v : V0;
  $$("[data-rdv]").forEach(function (el) { el.textContent = heure(VN.rendezVous); });
  $$("[data-depart]").forEach(function (el) { el.textContent = heure(VN.depart); });
  $$("[data-retour]").forEach(function (el) { el.textContent = heure(VN.retour); });
  var appel = prixAppel(next ? next.v : V0);
  $$("[data-prix-min]").forEach(function (el) { if (appel) el.textContent = appel; else el.parentNode.removeChild(el); });

  /* ---------- Agenda ---------- */
  var list = $("#agenda-list");
  if (list) {
    list.innerHTML = dates.map(function (x) {
      var ap = prixAppel(x.v);
      var pill, btn, sous = "";
      if (x.past) {
        pill = "<span class='pill'>Soirée passée</span>";
        btn = "";
      } else if (x.raw.complet) {
        pill = "<span class='pill full'>Complet</span>";
        if (C.formulaireAttente) {
          btn = "<button class='btn' type='button' data-attente='" + esc(x.raw.date) + "'>Liste d'attente</button>";
          sous = "<small>On vous écrit si une place se libère.</small>";
        } else {
          btn = "<a class='btn' href='#club' aria-disabled='true' tabindex='-1'>Complet</a>";
          sous = "<small>Inscrivez-vous à la newsletter pour les prochaines dates.</small>";
        }
      } else if (x.ouvert) {
        pill = x.raw.dernieresPlaces ? "<span class='pill hot'>Dernières places</span>" : "<span class='pill open'>Billetterie ouverte</span>";
        btn = "<a class='btn' href='" + esc(x.lien) + "' rel='noopener' data-track='reserver'>Réserver <span class='arr' aria-hidden='true'>→</span></a>";
        if (ap) sous = "<small>" + cap(ap) + " l'entrée</small>";
      } else {
        pill = "<span class='pill'>Billetterie bientôt</span>";
        btn = "<a class='btn' href='#club' data-cta>Être prévenu de l'ouverture</a>";
        if (ap) sous = "<small>" + cap(ap) + " l'entrée</small>";
      }
      var titre = esc(x.raw.titre || "Soirée Ponton");
      var ics = x.past ? "" : "<a class='ics' href='" + icsHref(x) + "' download='ponton-" + x.raw.date + ".ics'>Ajouter à mon agenda</a>";
      return "<article class='date-row" + (x.past ? " past" : "") + "' data-ville='" + esc(x.v.nom) + "'>" +
        "<div class='d'><span class='num'>" + (x.d.getDate() < 10 ? "0" : "") + x.d.getDate() + "</span><span class='mon'>" + MS_SHORT[x.d.getMonth()] + "<small>" + x.d.getFullYear() + "</small></span></div>" +
        "<div>" + (plusieursVilles ? "<span class='ville-tag'>" + esc(x.v.nom) + "</span>" : "") + "<h3>" + titre + "</h3>" +
        "<p class='meta'>" + cap(JOURS[x.d.getDay()]) + "<span class='dot'>·</span>Embarquement " + heure(x.v.rendezVous) + "</p>" +
        "<div class='extra'>" + pill + (x.past || x.jours > JOURS_COMPTE ? "" : "<span class='countdown'>" + decompte(x.jours) + "</span>") + ics + "</div></div>" +
        "<div class='act'>" + btn + sous + "</div>" +
        "</article>";
    }).join("") + (C.autresDatesBientot ?
      "<article class='date-row date-bientot'>" +
        "<div class='d' aria-hidden='true'><span class='num'>?</span></div>" +
        "<div><h3>Prochaine date bientôt dévoilée</h3>" +
        "<p class='meta'>D'autres soirées arrivent. Les inscrits à la newsletter l'apprennent en premier.</p></div>" +
        "<div class='act'><a class='btn ghost' href='#club' data-cta>Être prévenu</a></div>" +
      "</article>" : "");
  }

  function icsHref(x) {
    var ymd = x.raw.date.replace(/-/g, "");
    var t = function (h) { return h.replace(":", "") + "00"; };
    var lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ponton//FR", "BEGIN:VEVENT",
      "UID:ponton-" + ymd + "@ponton",
      "DTSTAMP:" + ymd + "T000000Z",
      "DTSTART;TZID=Europe/Paris:" + ymd + "T" + t(x.v.rendezVous),
      "DTEND;TZID=Europe/Paris:" + ymd + "T" + t(x.v.retour),
      "SUMMARY:Ponton · " + (x.raw.titre || "soirée sur l'eau"),
      "LOCATION:" + String(x.v.lieu || "").replace(/,/g, "\\,") + "\\, " + x.v.nom,
      "DESCRIPTION:Rendez-vous " + heure(x.v.rendezVous) + "\\, départ " + heure(x.v.depart) + "\\, retour vers " + heure(x.v.retour) + ".",
      "END:VEVENT", "END:VCALENDAR"
    ];
    return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n")).replace(/'/g, "%27"); // l'apostrophe casserait le lien
  }

  /* ---------- Choix de la ville (agenda, tarifs, infos pratiques) ----------
     Un clic sur une ville (en haut, dans l'agenda ou dans les onglets)
     met tout le site sur cette ville. */
  function onglets(box, avecToutes) {
    if (!box || !MULTI) return;
    box.hidden = false;
    box.innerHTML = (avecToutes ? "<button type='button' data-choix=''>Toutes</button>" : "") +
      ACTIVES.map(function (n) { return "<button type='button' data-choix='" + esc(n) + "'>" + esc(n) + "</button>"; }).join("");
  }
  // FAQ « Où embarque-t-on ? » : ajoute les autres villes affichées, s'il y en a
  $$("[data-autres-lieux]").forEach(function (el) {
    el.textContent = ACTIVES.filter(function (n) { return n !== PRINC; }).map(function (n) {
      var v = VILLES[n];
      return " À " + n + " : " + (v.adresse || v.lieu || "") + (v.precision ? ", " + v.precision.charAt(0).toLowerCase() + v.precision.slice(1) : ".");
    }).join("");
  });
  $$("[data-villes-select]").forEach(function (s) {
    s.innerHTML = ACTIVES.map(function (n) { return "<option>" + esc(n) + "</option>"; }).join("") + (MULTI ? "<option>Peu importe</option>" : "");
  });
  onglets($("#agenda-filtre"), true);
  onglets($("#tarifs-onglets"), false);
  onglets($("#venir-onglets"), false);
  $$("[data-villes-chips]").forEach(function (el) {
    el.innerHTML = ACTIVES.map(function (n) {
      return ACTIVES.length > 1
        ? "<a class='vchip' href='#agenda' data-choix='" + esc(n) + "'>" + esc(n) + "</a>"
        : "<span class='vchip seule'>" + esc(n) + "</span>"; // une seule ville : simple étiquette
    }).join("");
  });

  function rendreTarifs(v) {
    var tiers = $("#tiers");
    if (!tiers) return;
    $$("[data-tarif-resume]").forEach(function (el) { el.textContent = v.resumeTarif || ""; });
    tiers.innerHTML = (v.tarifs || []).map(function (t) {
      var p = typeof t.prix === "number" ? prix(t.prix) : "Bientôt";
      return "<li class='tier" + (t.option ? " opt" : "") + "'><span class='n'>" + esc(t.nom) + "</span><span class='p'>" + p + "</span>" +
        (t.detail ? "<span class='w'>" + esc(t.detail) + "</span>" : "") + "</li>";
    }).join("");
  }
  function rendreVenir(v) {
    var box = $("#venir-infos");
    if (!box) return;
    var ICO = {
      heure: "<circle cx='12' cy='12' r='9'/><path d='M12 7v5l3 2'/>",
      billet: "<path d='M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z'/><path d='M14 6v12' stroke-dasharray='2 2'/>",
      verre: "<path d='M7 3h10l-1 7a4 4 0 0 1-8 0z'/><path d='M12 14v6M8 21h8'/>",
      lune: "<path d='M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z'/>"
    };
    var ligne = function (ic, lab, titre, txt) {
      return "<li><span class='pratique-ico' aria-hidden='true'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'>" + ICO[ic] + "</svg></span><div><span class='eyebrow'>" + lab + "</span><h4>" + titre + "</h4><p>" + txt + "</p></div></li>";
    };
    box.innerHTML =
      ligne("heure", "Horaires", heure(v.rendezVous) + " → " + heure(v.retour), "Rendez-vous à " + heure(v.rendezVous) + ", départ à " + heure(v.depart) + " : le bateau n'attend pas. Retour à quai vers " + heure(v.retour) + ".") +
      ligne("billet", "Entrée", "Dès 18 ans", "Votre billet HelloAsso sur le téléphone, et c'est parti.") +
      ligne("verre", "À bord", "Bar &amp; planches", "Boissons au bar. Planches de charcuterie locale (ou végétariennes) en option, à réserver avec le billet.");
    $$("[data-venir-adresse]").forEach(function (el) { el.textContent = v.adresse || v.lieu || ""; });
    $$("[data-venir-precision]").forEach(function (el) { el.textContent = v.precision || ""; });    $$("[data-itineraire]").forEach(function (a) {
      // Guidage direct vers le point exact (sinon vers l'adresse) ; lienGoogleMaps reste prioritaire.
      var dest = (v.pointCarte || "").replace(/\s/g, "") || ((v.adresse || v.lieu || "") + ", " + (v.codePostal || "") + " " + v.nom);
      a.href = v.lienGoogleMaps || "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(dest);
    });
    $$("[data-venir-ville]").forEach(function (el) { el.textContent = v.intro || ""; });
    $$("[data-carte-btn]").forEach(function (bt) { // image de carte fixe (sans cookies), si fournie
      bt.classList.toggle("avec-image", !!v.imageCarte);
      bt.style.backgroundImage = v.imageCarte ? "url('" + v.imageCarte + "')" : "";
    });

  }
  function choisir(n) {
    var v = n ? ville(n) : VN;
    $$("#agenda-filtre button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-choix") === (n || "")); });
    $$("#tarifs-onglets button, #venir-onglets button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-choix") === v.nom); });
    $$("#agenda-list .date-row").forEach(function (r) { r.hidden = !!n && r.getAttribute("data-ville") !== n; });
    rendreTarifs(v);
    rendreVenir(v);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-choix]");
    if (!b) return;
    choisir(b.getAttribute("data-choix"));
  });
  choisir("");

  /* ---------- Témoignages (masqués si vides) ---------- */
  var tq = $("#temoignages");
  if (tq) {
    var T = C.temoignages || [];
    if (T.length) {
      $(".quotes", tq).innerHTML = T.map(function (q) { return "<blockquote class='quote'><p>« " + esc(q.texte) + " »</p><footer>" + esc(q.auteur || "") + "</footer></blockquote>"; }).join("");
      tq.hidden = false;
    }
  }

  /* ---------- Vidéo (masquée si vide) ---------- */
  var vw = $("#video");
  if (vw && C.video) {
    vw.innerHTML = "<p class='video-titre'>L'aftermovie <span>· 1 min, montez le son</span></p>" +
      "<video src='" + esc(C.video) + "' playsinline controls preload='none' poster='" + esc(C.videoAffiche || "img/coucher-1200.webp") + "'></video>";
    vw.hidden = false;
  }

  /* ---------- Vidéo en fond du haut de page ----------
     Pas de vidéo si la personne a demandé moins d'animations ou
     économise ses données : la photo reste affichée. */
  var hb = $(".hero-bg");
  var eco = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ""));
  if (hb && (C.videoFond || C.videoFondMobile) && !eco && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var hv = document.createElement("video");
    hv.className = "hero-video";
    // Réglages exigés par les iPhone, à poser AVANT le fichier
    hv.muted = true; hv.defaultMuted = true; hv.loop = true; hv.playsInline = true; hv.autoplay = true; hv.preload = "auto";
    ["muted", "playsinline", "webkit-playsinline", "autoplay", "loop"].forEach(function (k) { hv.setAttribute(k, ""); });
    hv.setAttribute("aria-hidden", "true");
    // Selon la forme réelle du haut de page (pas de la fenêtre) : plus haut que large = vidéo verticale, plus nette
    var portrait = hb.clientHeight ? hb.clientWidth < hb.clientHeight : matchMedia("(max-aspect-ratio: 4/5)").matches;
    if (portrait && C.videoFondMobile) hv.classList.add("cadre-bas");
    var visible = true;
    var lire = function () {
      if (!visible || !hv.paused) return;
      hv.muted = true;
      var pr = hv.play(); if (pr && pr.catch) pr.catch(function () {});
    };
    // Mode économie d'énergie : l'iPhone refuse le démarrage automatique.
    // On réessaie quand la vidéo est prête, au retour sur la page, et au premier toucher.
    var gestes = ["touchend", "click", "keydown"];
    hv.addEventListener("playing", function () {
      hb.classList.add("video-ok");
      gestes.forEach(function (g) { document.removeEventListener(g, lire, true); });
    }, { once: true });
    gestes.forEach(function (g) { document.addEventListener(g, lire, true); });
    hv.addEventListener("canplay", lire);
    window.addEventListener("pageshow", lire);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) lire(); });
    hb.insertBefore(hv, hb.firstChild);
    var finale = portrait && C.videoFondMobile ? C.videoFondMobile : C.videoFond;
    var debut = portrait && C.videoFondMobile && C.videoFondMobileDebut;
    hv.src = debut || finale;
    // La version légère joue déjà : on charge la pleine qualité derrière, puis on passe le relais en fin de boucle
    var eco = navigator.connection && navigator.connection.saveData;
    var releve = false, leg = hv;
    // On attend que la version légère soit entièrement arrivée (ou 5 s de lecture) pour ne pas la ralentir
    if (debut && !eco && window.fetch) hv.addEventListener("timeupdate", function () {
      var bf = leg.buffered, fini = bf.length && bf.end(bf.length - 1) >= leg.duration - 0.3;
      if (releve || !(fini || leg.currentTime > 5)) return;
      releve = true;
      fetch(finale).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) {
        var leger = hv, hd = hv.cloneNode(false);
        hd.removeAttribute("autoplay"); hd.autoplay = false; // elle attend son tour, au début du film
        hd.muted = true; hd.src = URL.createObjectURL(b);
        leger.loop = false;
        leger.addEventListener("ended", function () {
          hb.insertBefore(hd, leger);          // sous la version légère, qui garde sa dernière image
          hd.addEventListener("playing", function () { setTimeout(function () { leger.remove(); }, 80); }, { once: true });
          hd.addEventListener("error", function () { hd.remove(); hv = leger; leger.loop = true; lire(); }, { once: true });
          hv = hd; lire();
        }, { once: true });
      }).catch(function () {});                 // en cas de souci, la version légère continue
    });
    lire();
    // En pause quand on ne la voit plus : moins de batterie, défilement plus fluide
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) {
      visible = e[e.length - 1].isIntersecting;
      if (visible) lire(); else hv.pause();
    }).observe(hb);
  }
  /* ---------- Liens contact / réseaux ---------- */
  /* Réseaux sociaux : liens du pied de page + pastilles avec icônes */
  var RESEAUX = [
    ["instagram", "Instagram", "<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><rect x='3' y='3' width='18' height='18' rx='5'/><circle cx='12' cy='12' r='4'/><circle cx='17.5' cy='6.5' r='1' fill='currentColor' stroke='none'/></svg>"],
    ["tiktok", "TikTok", "<svg viewBox='0 0 24 24' fill='currentColor'><path d='M16 3c.3 2.4 1.9 4.1 4.2 4.3v3.3c-1.6 0-3-.5-4.2-1.3v6.2A5.6 5.6 0 1 1 10.4 10v3.4a2.3 2.3 0 1 0 2.3 2.3V3z'/></svg>"],
    ["facebook", "Facebook", "<svg viewBox='0 0 24 24' fill='currentColor'><path d='M13.5 21v-7.5H16l.4-3.2h-2.9V8.5c0-.9.3-1.5 1.6-1.5h1.5V4.1c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.5H8.2v3.2h2.5V21z'/></svg>"]
  ];
  $$("[data-reseau]").forEach(function (a) {
    var url = C[a.getAttribute("data-reseau")];
    if (url) { a.href = url; a.target = "_blank"; } else (a.closest("li") || a).hidden = true;
  });
  $$("[data-reseaux]").forEach(function (box) {
    var html = RESEAUX.filter(function (r) { return C[r[0]]; }).map(function (r) {
      return "<a href='" + esc(C[r[0]]) + "' target='_blank' rel='noopener' aria-label='Ponton sur " + r[1] + "'>" + r[2] + "</a>";
    }).join("");
    if (html) box.insertAdjacentHTML("beforeend", html); else box.hidden = true;
  });
  $$("[data-email]").forEach(function (a) { if (C.email) { a.href = "mailto:" + C.email; a.textContent = C.email; } else { a.closest("li") ? a.closest("li").hidden = true : a.hidden = true; } });
  $$("[data-helloasso]").forEach(function (a) { a.href = C.lienHelloAsso; });

  /* ---------- Données structurées « Event » (référencement Google) ---------- */
  if ($("#agenda-list")) {
    var site = (C.domaine || location.origin).replace(/\/$/, "");
    var evs = dates.filter(function (x) { return !x.past; }).map(function (x) {
      var e = entrees(x.v), minP = e.length ? Math.min.apply(null, e.map(function (t) { return t.prix; })) : null;
      var cahors = x.v.nom === "Cahors";
      return {
        "@context": "https://schema.org", "@type": "Event",
        "name": "Ponton · " + (x.raw.titre || "soirée sur l'eau") + " (" + x.v.nom + ")",
        "description": "Soirée festive sur l'eau" + (cahors ? " à bord du bateau Le Valentré, à Cahors" : ", à " + x.v.nom) + " : DJ set années 80, 90 & 2000, bar à bord, planches à partager et coucher de soleil. Réservé aux plus de 18 ans.",
        "startDate": iso(x.raw.date, x.v.depart), "endDate": iso(x.raw.date, x.v.retour), "doorTime": iso(x.raw.date, x.v.rendezVous),
        "eventStatus": "https://schema.org/EventScheduled",
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
        "location": { "@type": "Place", "name": cahors ? "Bateau Le Valentré, embarquement allée des Soupirs" : x.v.lieu, "address": { "@type": "PostalAddress", "streetAddress": x.v.lieu, "addressLocality": x.v.nom, "postalCode": x.v.codePostal || "", "addressCountry": "FR" } },
        "image": [site + "/img/partage.jpg"],
        "organizer": { "@type": "Organization", "name": "Ponton", "url": site + "/", "sameAs": [C.instagram, C.tiktok, C.facebook].filter(Boolean) },
        "offers": minP !== null ? { "@type": "Offer", "price": minP, "priceCurrency": "EUR", "url": x.lien, "availability": x.raw.complet ? "https://schema.org/SoldOut" : (x.ouvert ? "https://schema.org/InStock" : "https://schema.org/PreOrder") } : undefined,
        "typicalAgeRange": "18-"
      };
    });
    if (evs.length) {
      var s = document.createElement("script");
      s.type = "application/ld+json";
      s.textContent = JSON.stringify(evs);
      document.head.appendChild(s);
    }
  }

  /* ---------- En-tête : transparent sur la photo, puis plein ---------- */
  var top = $(".top"), hero = $(".hero");
  function onScroll() {
    if (!top || !hero) return;
    top.classList.toggle("solid", window.scrollY > hero.offsetHeight - 90);
    top.classList.toggle("descend", window.scrollY > 12); // fond bleu nuit dès qu'on descend, pour garder le menu lisible
  }
  if (hero) { window.addEventListener("scroll", onScroll, { passive: true }); onScroll(); }

  /* Accueil : le menu indique la partie que l'on regarde (Agenda, La soirée) */
  var debut = $("#en-bref"), dates = $("#agenda"), finDates = $("#agenda-list"), fin = $("#soiree");
  function reperer() {
    var ligne = window.innerHeight * .4, ici = "";
    function haut(el) { return el.getBoundingClientRect().top <= ligne; }
    function bas(el) { return el.getBoundingClientRect().bottom > ligne; }
    if (haut(dates) && bas(finDates)) ici = "#agenda";
    else if (haut(debut) && bas(fin)) ici = "#ambiance";
    $$("#nav a[href^='#']:not(.btn)").forEach(function (a) {
      if (a.getAttribute("href") === ici) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
  }
  if (hero && debut && dates && finDates && fin) { window.addEventListener("scroll", reperer, { passive: true }); window.addEventListener("resize", reperer); reperer(); }

  /* ---------- Menu mobile ---------- */
  var mb = $(".menu-btn"), nav = $("#nav");
  if (mb && nav) {
    mb.addEventListener("click", function () {
      var o = nav.classList.toggle("open");
      mb.setAttribute("aria-expanded", o);
      top.classList.toggle("menu-open", o);
      mb.setAttribute("aria-label", o ? "Fermer le menu" : "Ouvrir le menu");
    });
    $$("a", nav).forEach(function (a) { a.addEventListener("click", function () { nav.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); mb.setAttribute("aria-label", "Ouvrir le menu"); top.classList.remove("menu-open"); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("open")) { mb.click(); mb.focus(); } });
  }

  /* ---------- Barre mobile : cachée quand le formulaire club est à l'écran ---------- */
  var bar = $(".bar"), club = $("#club");
  if (bar && club && "IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { bar.classList.toggle("hide", e[0].isIntersecting); }, { threshold: .25 }).observe(club);
  }

  /* ---------- « flotte » : une lettre après l'autre, pour l'animation ---------- */
  var fl = $(".hero h1 em");
  if (fl && !fl.querySelector(".fl")) {
    var mot = fl.textContent;
    fl.innerHTML = "<span class='sr-only'>" + esc(mot) + "</span><span aria-hidden='true'>" +
      mot.split("").map(function (c, i) { return "<span class='fl' style='--i:" + i + "'>" + esc(c) + "</span>"; }).join("") + "</span>";
  }

  /* ---------- Apparition douce au défilement ---------- */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Formulaires ---------- */
  function show(el, txt, err) { el.textContent = txt; el.className = "msg show" + (err ? " err" : ""); }
  function busy(form, on, label) {
    var b = $("button[type=submit]", form);
    if (!b) return;
    if (on) { b.dataset.label = b.textContent; b.textContent = label; b.disabled = true; }
    else { b.textContent = b.dataset.label || b.textContent; b.disabled = false; }
  }
  var MAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  /* Newsletter → Brevo.
     On envoie comme le fait le formulaire officiel Brevo (POST + ?isAjax=1).
     Si le navigateur ne peut pas lire la réponse (sécurité entre sites),
     la demande est quand même partie : Brevo envoie alors l'e-mail de confirmation. */
  /* Fenêtre « Être prévenu » : s'ouvre sur place au lieu de faire défiler toute la page.
     Sur l'accueil, on y déplace le vrai formulaire ; sur les autres pages, on le crée. */
  var pop = null, chezLui = null;
  if (window.HTMLDialogElement) {
    pop = document.createElement("dialog");
    pop.className = "pop club";
    pop.setAttribute("aria-labelledby", "pop-titre");
    pop.innerHTML = "<button type='button' class='pop-x' aria-label='Fermer'>×</button>" +
      "<span class='eyebrow'>Newsletter</span><h2 class='h2' id='pop-titre'>Pour ne rien manquer</h2>" +
      "<p class='lead'>Complet à chaque date depuis 2 ans : les places partent vite. Recevez les dates avant tout le monde et l'ouverture de la billetterie en avant-première. Un message de temps en temps, jamais plus.</p><div class='pop-form'></div>";
    document.body.appendChild(pop);
    if (!$("#form-club")) {
      $(".pop-form", pop).innerHTML = "<form class='club-form' id='form-club' novalidate><label class='sr-only' for='c-mail'>Votre e-mail</label><div class='line'>" +
        "<input class='input' type='email' id='c-mail' name='email' autocomplete='email' placeholder='Votre e-mail' required><button class='btn' type='submit'>M'inscrire</button></div>" +
        "<label class='consent' for='c-ok'><input type='checkbox' id='c-ok' name='consent' required><span>J'accepte de recevoir les annonces de Ponton par e-mail (dates, ouverture de la billetterie, nouveautés). Désinscription en un clic dans chaque message. <a href='confidentialite.html' style='color:#fff'>Confidentialité</a></span></label>" +
        "<label class='hp' aria-hidden='true'>Ne pas remplir<input type='text' name='website' tabindex='-1' autocomplete='off'></label><p class='msg' id='club-msg' role='status' aria-live='polite'></p></form>";
    }
    var fermer = function () { pop.close(); };
    $(".pop-x", pop).addEventListener("click", fermer);
    pop.addEventListener("click", function (e) { if (e.target === pop) fermer(); }); // clic à côté
    pop.addEventListener("close", function () {
      if (chezLui) { chezLui.parent.insertBefore($("#form-club"), chezLui.avant); chezLui = null; }
      document.documentElement.classList.remove("pop-open");
    });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-cta]");
      if (!a || !/#club$/.test(a.getAttribute("href") || "")) return;
      e.preventDefault();
      var f = $("#form-club");
      if (!pop.contains(f)) { chezLui = { parent: f.parentNode, avant: f.nextSibling }; $(".pop-form", pop).appendChild(f); }
      $$(".msg", f).forEach(function (m) { if (!/err/.test(m.className)) m.className = "msg"; });
      document.documentElement.classList.add("pop-open");
      pop.showModal();
      setTimeout(function () { $("#c-mail").focus(); }, 60);
      track("ouverture-club");
    });
  }

  /* Réservation : le formulaire HelloAsso de la date s'ouvre dans une fenêtre,
     sans quitter le site. Il suffit de mettre le lien de la billetterie dans config.js. */
  var HA = /^https:\/\/www\.helloasso\.com\/associations\/[^\/]+\/evenements\/[^\/?#]+/;
  var resa = null;
  if (window.HTMLDialogElement && C.billetterieIntegree !== false) {
    resa = document.createElement("dialog");
    resa.className = "pop resa";
    resa.setAttribute("aria-label", "Réserver sur HelloAsso");
    resa.innerHTML = "<button type='button' class='pop-x' aria-label='Fermer'>×</button>" +
      "<div class='resa-in'><p class='resa-charge'>Chargement de la billetterie…</p></div>" +
      "<p class='resa-pied'>Paiement sécurisé par HelloAsso · <a class='resa-ext' href='#' target='_blank' rel='noopener'>Ouvrir dans un nouvel onglet</a></p>";
    document.body.appendChild(resa);
    var fermerResa = function () { resa.close(); };
    $(".pop-x", resa).addEventListener("click", fermerResa);
    resa.addEventListener("click", function (e) { if (e.target === resa) fermerResa(); });
    resa.addEventListener("close", function () {
      $(".resa-in", resa).innerHTML = "<p class='resa-charge'>Chargement de la billetterie…</p>";
      document.documentElement.classList.remove("pop-open");
    });
    window.addEventListener("message", function (e) {
      var f = $("iframe", resa);
      if (!f || e.source !== f.contentWindow || !e.data || !e.data.height) return;
      f.style.height = e.data.height + "px";
    });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[data-track='reserver']");
      if (!a) return;
      var m = (a.getAttribute("href") || "").match(HA);
      if (!m) return; // pas un lien de billetterie : on laisse le lien normal
      e.preventDefault();
      var src = m[0] + "/widget";
      $(".resa-ext", resa).href = m[0];
      $(".resa-in", resa).innerHTML = "<iframe title='Billetterie HelloAsso' src='" + esc(src) + "' allow=\"payment 'self' https://paymenthub.helloassopay.com https://helloasso.com\" allowtransparency='true' scrolling='auto'></iframe>";
      document.documentElement.classList.add("pop-open");
      resa.showModal();
      track("reserver");
    });
  }
  var fn = $("#form-club");
  if (fn) fn.addEventListener("submit", function (e) {
    e.preventDefault();
    var m = $("#club-msg");
    var mail = fn.email.value.trim();
    if (!MAIL_OK.test(mail)) { show(m, "Indiquez un e-mail valide, par exemple prenom@exemple.fr.", true); fn.email.focus(); return; }
    if (!fn.consent.checked) { show(m, "Cochez la case pour accepter de recevoir nos annonces.", true); fn.consent.focus(); return; }
    if (fn.website && fn.website.value) return; // robot
    var B = C.brevo || {};
    if (!B.url) { show(m, "Aperçu du site : l'inscription n'est pas encore enregistrée (Brevo n'est pas encore relié)."); return; }

    var data = new FormData();
    data.append(B.champEmail || "EMAIL", mail);
    if (B.champConsentement) data.append(B.champConsentement, "1");
    data.append("email_address_check", "");
    data.append("locale", "fr");

    var ok = "C'est presque fini ! Un e-mail de confirmation vient de partir vers " + mail + ". Cliquez sur le lien qu'il contient pour valider votre inscription (pensez à regarder dans les spams).";
    busy(fn, true, "Envoi…");
    fetch(B.url + (B.url.indexOf("?") > -1 ? "&" : "?") + "isAjax=1", { method: "POST", body: data })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.success) { show(m, ok); fn.reset(); track("newsletter"); }
        else {
          var err = j && j.errors ? Object.keys(j.errors).map(function (k) { return j.errors[k]; }).join(" ") : "";
          show(m, err || (j && j.message) || "L'inscription n'a pas pu être enregistrée. Réessayez dans un instant.", true);
        }
      })
      .catch(function () {
        if (navigator.onLine === false) { show(m, "Pas de connexion internet. Réessayez une fois connecté.", true); return; }
        // Réponse illisible : soit Brevo a bien reçu la demande (réponse cachée par le navigateur),
        // soit l'envoi a été bloqué. On vérifie que Brevo est joignable avant d'annoncer une réussite.
        return fetch(B.url, { mode: "no-cors", cache: "no-store" }).then(function () {
          show(m, ok); fn.reset(); track("newsletter");
        }, function () {
          show(m, "Votre inscription n'a pas pu partir. Un bloqueur de publicités ou la connexion en est peut-être la cause. Réessayez, ou écrivez-nous à " + C.email + ".", true);
        });
      })
      .then(function () { busy(fn, false); });
  });

  /* Privatisation → Google Sheets (script Google) : une ligne par demande + e-mail d'alerte. */
  var fp = $("#form-prive");
  if (fp) fp.addEventListener("submit", function (e) {
    e.preventDefault();
    var m = $("#prive-msg");
    var nb = parseInt(fp.personnes.value, 10);
    var manque = function (champ, txt) { show(m, txt, true); champ.focus(); };
    if (!fp.nom.value.trim()) return manque(fp.nom, "Indiquez votre prénom et votre nom.");
    if (!MAIL_OK.test(fp.email.value.trim())) return manque(fp.email, "Indiquez un e-mail valide pour que l'on puisse vous répondre.");
    if (fp.tel.value.replace(/\D/g, "").length < 9) return manque(fp.tel, "Indiquez un numéro de téléphone pour que l'on puisse vous rappeler.");
    if (!nb || nb < 1) return manque(fp.personnes, "Indiquez le nombre de personnes envisagé.");
    if (fp._gotcha && fp._gotcha.value) return; // robot
    if (!C.formulairePrivatisation) {
      show(m, "Aperçu du site : la demande n'est pas encore envoyée (le formulaire n'est pas encore relié à la boîte e-mail).");
      return;
    }
    busy(fp, true, "Envoi…");
    var demande = new URLSearchParams(new FormData(fp));
    if (!fp.date.value.trim()) demande.set("date", "À définir");
    fetch(C.formulairePrivatisation, { method: "POST", body: demande })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.result === "ok") {
          show(m, "Merci ! On vous appelle sous 48 h au " + fp.tel.value.trim() + " pour en parler.");
          fp.reset(); track("privatisation");
        } else {
          show(m, (j && j.error) || "La demande n'a pas pu partir. Réessayez, ou écrivez-nous directement par e-mail.", true);
        }
      })
      .catch(function () { show(m, "La demande n'a pas pu partir (problème de connexion). Réessayez dans un instant.", true); })
      .then(function () { busy(fp, false); });
  });

  /* Liste d'attente d'une date complète → son propre Google Sheets (script Code-liste-attente.gs).
     Rien à voir avec la newsletter : l'adresse ne sert qu'à prévenir si une place se libère. */
  if (window.HTMLDialogElement && C.formulaireAttente) {
    var att = document.createElement("dialog"), soiree = "";
    att.className = "pop club attente";
    att.setAttribute("aria-labelledby", "att-titre");
    att.innerHTML = "<button type='button' class='pop-x' aria-label='Fermer'>×</button>" +
      "<span class='eyebrow' data-att-date></span><h2 class='h2' id='att-titre'>Liste d'attente</h2>" +
      "<p class='lead'>La soirée est complète, mais une place peut se libérer. Laissez-nous vos coordonnées, on vous écrit si c'est le cas.</p>" +
      "<form class='club-form' id='form-attente' novalidate>" +
      "<label class='field' for='a-nom'>Prénom et nom<input class='input' type='text' id='a-nom' name='nom' autocomplete='name' required></label>" +
      "<label class='field' for='a-mail'>E-mail<input class='input' type='email' id='a-mail' name='email' autocomplete='email' required></label>" +
      "<label class='field' for='a-places'>Nombre de places<select class='input' id='a-places' name='places'><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>" +
      "<label class='hp' aria-hidden='true'>Ne pas remplir<input type='text' name='_gotcha' tabindex='-1' autocomplete='off'></label>" +
      "<button class='btn' type='submit'>M'inscrire sur la liste</button><p class='msg' id='attente-msg' role='status' aria-live='polite'></p>" +
      "<p class='att-note'>S'inscrire ne réserve pas de place. Vos informations servent uniquement à vous prévenir pour cette soirée. <a href='confidentialite.html'>Confidentialité</a></p></form>";
    document.body.appendChild(att);
    var fa = $("#form-attente");
    $(".pop-x", att).addEventListener("click", function () { att.close(); });
    att.addEventListener("click", function (e) { if (e.target === att) att.close(); });
    att.addEventListener("close", function () { document.documentElement.classList.remove("pop-open"); });
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-attente]");
      if (!b) return;
      var x = dates.filter(function (y) { return y.raw.date === b.getAttribute("data-attente"); })[0];
      if (!x) return;
      soiree = cap(jourLong(x.d)) + " " + x.d.getFullYear() + (MULTI ? " · " + x.v.nom : "");
      $("[data-att-date]", att).textContent = soiree;
      $("#attente-msg").className = "msg";
      document.documentElement.classList.add("pop-open");
      att.showModal();
      setTimeout(function () { fa.nom.focus(); }, 60);
      track("ouverture-attente");
    });
    fa.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = $("#attente-msg"), mail = fa.email.value.trim();
      if (!fa.nom.value.trim()) { show(m, "Indiquez votre prénom et votre nom.", true); fa.nom.focus(); return; }
      if (!MAIL_OK.test(mail)) { show(m, "Indiquez un e-mail valide, par exemple prenom@exemple.fr.", true); fa.email.focus(); return; }
      if (fa._gotcha.value) return; // robot
      var d = new URLSearchParams(new FormData(fa));
      d.set("soiree", soiree);
      busy(fa, true, "Envoi…");
      fetch(C.formulaireAttente, { method: "POST", body: d })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.result === "ok") { show(m, "C'est noté ! Si une place se libère, on vous écrit à " + mail + "."); fa.reset(); track("liste-attente"); }
          else show(m, (j && j.error) || "L'inscription n'a pas pu partir. Réessayez, ou écrivez-nous directement par e-mail.", true);
        })
        .catch(function () { show(m, "L'inscription n'a pas pu partir (problème de connexion). Réessayez dans un instant.", true); })
        .then(function () { busy(fa, false); });
    });
  }

  /* Bénévoles → son propre Google Sheets (script Code-benevoles.gs) + e-mail d'alerte. */
  var fb = $("#form-benevole");
  /* Cases « dates disponibles » : fabriquées à partir des dates à venir de config.js. */
  $$("[data-bene-dates]").forEach(function (box) {
    var futures = dates.filter(function (x) { return !x.past; });
    box.innerHTML = futures.length
      ? futures.map(function (x) {
          var t = cap(jourLong(x.d)) + (MULTI ? " · " + x.v.nom : "");
          return "<label><input type='checkbox' name='dates' value='" + esc(t) + "'> " + esc(t) + "</label>";
        }).join("")
      : "<label><input type='checkbox' name='dates' value='Prochaines dates'> Prévenez-moi des prochaines dates</label>";
  });
  if (fb) fb.addEventListener("submit", function (e) {
    e.preventDefault();
    var m = $("#benevole-msg");
    var manque = function (champ, txt) { show(m, txt, true); champ.focus(); };
    var coches = function (n) { return $$("input[name=" + n + "]:checked", fb).map(function (c) { return c.value; }).join(", "); };
    if (!fb.nom.value.trim()) return manque(fb.nom, "Indiquez votre prénom et votre nom.");
    if (!fb.age.value) return manque(fb.age, "Indiquez votre tranche d'âge.");
    if (fb.tel.value.replace(/\D/g, "").length < 9) return manque(fb.tel, "Indiquez un numéro de téléphone pour que l'on puisse vous joindre.");
    if (!MAIL_OK.test(fb.email.value.trim())) return manque(fb.email, "Indiquez un e-mail valide, par exemple prenom@exemple.fr.");
    if (!coches("dates")) { var d1 = $("input[name=dates]", fb); return manque(d1 || fb.nom, "Cochez au moins une date qui vous conviendrait."); }
    if (!fb.engagement.checked) return manque(fb.engagement, "Pour envoyer votre candidature, cochez la case juste au-dessus du bouton.");
    if (fb._gotcha && fb._gotcha.value) return; // robot
    if (!C.formulaireBenevoles) { show(m, "Aperçu du site : la candidature n'est pas encore envoyée (formulaire pas encore relié)."); return; }
    var data = new URLSearchParams();
    data.append("type", "benevole");
    ["nom", "age", "tel", "email", "message", "_gotcha"].forEach(function (k) { if (fb[k]) data.append(k, fb[k].value); });
    data.append("dispos", coches("dates"));
    data.append("envies", coches("envies"));
    data.append("deja", coches("deja"));
    data.append("experience", coches("experience"));
    var prenom = fb.nom.value.trim().split(/\s+/)[0];
    busy(fb, true, "Envoi…");
    fetch(C.formulaireBenevoles, { method: "POST", body: data })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.result === "ok") {
          show(m, "Merci " + prenom + ", votre candidature est bien arrivée ! Nous l'étudions et revenons vers vous pour vous dire si nous pouvons vous compter dans l'équipe.");
          fb.reset(); track("benevole");
        } else {
          show(m, (j && j.error) || "La candidature n'a pas pu partir. Réessayez, ou écrivez-nous directement par e-mail.", true);
        }
      })
      .catch(function () { show(m, "La candidature n'a pas pu partir (problème de connexion). Réessayez dans un instant.", true); })
      .then(function () { busy(fb, false); });
  });

  /* Petit relais vers l'outil de statistiques */
  function track(name) { try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: name, title: name, event: true }); } catch (x) {} }

  /* Clics mesurés : « Être prévenu », « Voir les dates », réseaux sociaux, e-mail, carte, agenda */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a");
    if (!a) return;
    var h = a.getAttribute("href") || "";
    if (a.getAttribute("data-track") === "reserver") return; // déjà compté plus haut
    if (a.hasAttribute("data-cta")) return track("etre-prevenu");
    if (/#agenda$/.test(h)) return track("voir-les-dates");
    if (a.classList.contains("ics")) return track("ajout-agenda");
    if (/^mailto:/.test(h)) return track("email");
    if (/instagram\.com/.test(h)) return track("instagram");
    if (/tiktok\.com/.test(h)) return track("tiktok");
    if (/facebook\.com/.test(h)) return track("facebook");
    if (/google\.[a-z.]+\/maps|maps\.(app\.goo\.gl|google)|openstreetmap/.test(h) || a.hasAttribute("data-carte-btn")) return track("carte");
    if (/benevoles\.html/.test(h)) return track("vers-benevoles");
    if (/privatisations\.html/.test(h)) return track("vers-privatiser");
  }, true);

  /* Mesures détaillées, anonymes : parties de page vraiment regardées, temps passé, formulaires commencés.
     Chaque mesure part une seule fois par page, et n'est comptée qu'une fois par visiteur. */
  if (gs && "IntersectionObserver" in window) {
    var mesurees = {}, attente = [];
    var mesurer = function (nom) { if (!mesurees[nom]) { mesurees[nom] = true; attente.push(nom); } };
    setInterval(function () { if (attente.length && window.goatcounter && window.goatcounter.count) track(attente.shift()); }, 350);
    // « Vu » : la partie est restée au milieu de l'écran pendant le temps donné
    var regarder = function (el, nom, duree) {
      var minuteur;
      if (el) new IntersectionObserver(function (e) {
        clearTimeout(minuteur);
        if (e[e.length - 1].isIntersecting) minuteur = setTimeout(function () { mesurer(nom); }, duree);
      }, { rootMargin: "-40% 0px -40% 0px" }).observe(el);
    };
    if ($("#agenda-list")) {
      [[".briques", "soiree"], ["#agenda-list", "dates"], [".photos .duo", "photos"], ["#video", "video"], ["#soiree .steps", "deroule"], ["#venir", "infos"], ["#privatiser", "privatiser"], [".aussi", "rejoindre"], ["#club", "newsletter"]]
        .forEach(function (p) { regarder($(p[0]), "vu-" + p[1], 1000); });
    }
    $$(".faq-cat").forEach(function (s) { regarder(s, "faq-" + s.id, 3000); });
    [["#form-prive", "privatisation"], ["#form-benevole", "benevole"]].forEach(function (p) {
      var f = $(p[0]);
      if (f) f.addEventListener("input", function () { mesurer("debut-" + p[1]); });
    });
    // Temps passé sur la page, seulement quand elle est affichée et que la personne est active
    var secondes = 0, actif = Date.now();
    ["pointerdown", "pointermove", "touchstart", "scroll", "keydown"].forEach(function (t) { addEventListener(t, function () { actif = Date.now(); }, { passive: true }); });
    setInterval(function () {
      if (document.hidden || Date.now() - actif > 60000) return;
      secondes++;
      if (secondes === 10 || secondes === 30 || secondes === 60 || secondes === 180) mesurer("temps-" + secondes);
    }, 1000);
  }
})();
