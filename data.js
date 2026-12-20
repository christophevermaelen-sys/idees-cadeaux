'use strict';
/* Données statiques : statuts, occasions, avatars, magasins, banque d'inspiration. */

const STATUSES = [
  { k: 'idea', label: 'Idée' },
  { k: 'tobuy', label: 'À acheter' },
  { k: 'bought', label: 'Acheté' },
  { k: 'wrapped', label: 'Emballé' },
  { k: 'given', label: 'Offert' },
];
const STATUS_IDX = Object.fromEntries(STATUSES.map((s, i) => [s.k, i]));
const STATUS_LABEL = Object.fromEntries(STATUSES.map(s => [s.k, s.label]));
const isBought = s => (STATUS_IDX[s] ?? 0) >= 2;

const OCCASIONS = [
  { k: 'noel', label: 'Noël' },
  { k: 'anniv', label: 'Anniversaire' },
  { k: 'autre', label: 'Autre' },
];
const OCC_LABEL = Object.fromEntries(OCCASIONS.map(o => [o.k, o.label]));

const EMOJIS = ['🙂', '😎', '👩', '👨', '👧', '👦', '👵', '👴', '👶', '🧑', '🐱', '🐶', '⭐', '💝', '🎓', '🌸'];
const COLORS = ['#C62E5B', '#D9701C', '#B7861A', '#2E8B5C', '#1F8A8A', '#3B72C8', '#7A55C9', '#A04A8E'];

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

const KNOWN_STORES = ['Amazon', 'Fnac', 'Decathlon', 'Cultura', 'Sephora', 'Nature & Découvertes', 'IKEA', 'Leroy Merlin',
  'Zara', 'H&M', 'Darty', 'Boulanger', 'Action', 'Maisons du Monde', 'Vinted', 'Cdiscount', 'Leclerc', 'Carrefour',
  'Auchan', 'Picard', 'Lego', 'Lush', 'Yves Rocher', 'Rituals', 'Kiabi', 'Micromania', 'Furet du Nord', 'Monoprix',
  'Gifi', 'Truffaut', 'Jardiland', 'Castorama', 'Lidl', 'Intersport', 'Galeries Lafayette', 'Marionnaud', 'Nocibé',
  'Oxybul', 'King Jouet', 'JouéClub', 'La Grande Récré', 'Etsy', 'Veepee', 'Back Market'];

/* Centres d'intérêt, utilisés pour filtrer l'inspiration. */
const INTERESTS = [
  ['lecture', 'Lecture'], ['cuisine', 'Cuisine'], ['cafe', 'Café & thé'], ['apero', 'Apéro & vin'],
  ['sport', 'Sport'], ['jeux', 'Jeux'], ['tech', 'Tech'], ['deco', 'Déco'], ['beaute', 'Beauté'],
  ['bienetre', 'Bien-être'], ['jardin', 'Jardin'], ['voyage', 'Voyage'], ['musique', 'Musique'],
  ['creatif', 'Loisirs créatifs'], ['mode', 'Mode'], ['enfants', 'Enfants'], ['experience', 'Expériences'],
  ['gourmand', 'Gourmandises'],
];
const INTEREST_LABEL = Object.fromEntries(INTERESTS);

/* [titre, centre d'intérêt, prix indicatif en €] */
const INSPIRATION = [
  ['Liseuse', 'lecture', 110], ['Lampe de lecture clipsable', 'lecture', 18], ['Coffret de trois romans policiers', 'lecture', 30],
  ['Abonnement à un magazine', 'lecture', 45], ['Beau livre de photographies', 'lecture', 35], ['Marque-pages en métal gravé', 'lecture', 12],
  ['Poêle en fonte', 'cuisine', 45], ['Planche à découper en bois d\u2019olivier', 'cuisine', 30], ['Atelier de cuisine en duo', 'cuisine', 90],
  ['Coffret d\u2019épices du monde', 'cuisine', 25], ['Balance de précision', 'cuisine', 20], ['Robot pâtissier', 'cuisine', 350],
  ['Coffret de thés', 'cafe', 25], ['Théière en fonte', 'cafe', 40], ['Moulin à café manuel', 'cafe', 35],
  ['Mug isotherme', 'cafe', 22], ['Abonnement café en grains', 'cafe', 60], ['Cafetière à piston', 'cafe', 25],
  ['Coffret dégustation de fromages', 'apero', 40], ['Carafe à décanter', 'apero', 30], ['Set à cocktails', 'apero', 35],
  ['Bouteille de vin d\u2019un domaine à découvrir', 'apero', 25], ['Planche apéro en ardoise', 'apero', 20], ['Coffret découverte gin ou whisky', 'apero', 40],
  ['Gourde isotherme', 'sport', 25], ['Montre cardio', 'sport', 90], ['Tapis de yoga', 'sport', 30],
  ['Bandes de résistance', 'sport', 15], ['Brassard de running pour téléphone', 'sport', 15], ['Sac de sport', 'sport', 35],
  ['Jeu de société coopératif', 'jeux', 30], ['Puzzle 1000 pièces', 'jeux', 20], ['Jeu d\u2019ambiance pour les soirées', 'jeux', 25],
  ['Jeu de cartes illustré', 'jeux', 12], ['Escape game à faire à la maison', 'jeux', 30], ['Jeu de stratégie pour deux', 'jeux', 25],
  ['Enceinte Bluetooth', 'tech', 50], ['Batterie externe', 'tech', 25], ['Écouteurs sans fil', 'tech', 60],
  ['Cadre photo numérique', 'tech', 70], ['Station de charge multiple', 'tech', 35], ['Traceur d\u2019objets', 'tech', 30],
  ['Plaid en laine', 'deco', 40], ['Bougie parfumée', 'deco', 20], ['Cadre photo en bois', 'deco', 18],
  ['Vase en céramique', 'deco', 30], ['Guirlande lumineuse', 'deco', 15], ['Plante d\u2019intérieur facile', 'deco', 20],
  ['Coffret soin visage', 'beaute', 35], ['Parfum', 'beaute', 60], ['Savons artisanaux', 'beaute', 18],
  ['Brosse à cheveux en bois', 'beaute', 20], ['Huile de soin nourrissante', 'beaute', 22], ['Palette de maquillage', 'beaute', 30],
  ['Bon pour un massage', 'bienetre', 60], ['Diffuseur d\u2019huiles essentielles', 'bienetre', 35], ['Peignoir doux', 'bienetre', 45],
  ['Coussin chauffant', 'bienetre', 25], ['Chaussons fourrés', 'bienetre', 20], ['Séance de sophrologie', 'bienetre', 50],
  ['Kit de semis d\u2019aromatiques', 'jardin', 15], ['Sécateur de qualité', 'jardin', 30], ['Gants de jardinage', 'jardin', 12],
  ['Hôtel à insectes', 'jardin', 20], ['Tablier de jardin', 'jardin', 25], ['Arrosoir design', 'jardin', 28],
  ['Carte du monde à gratter', 'voyage', 20], ['Organiseur de voyage', 'voyage', 25], ['Adaptateur universel', 'voyage', 18],
  ['Coussin de voyage', 'voyage', 20], ['Valise cabine', 'voyage', 80], ['Guide de voyage', 'voyage', 18],
  ['Vinyle d\u2019un artiste préféré', 'musique', 25], ['Casque audio', 'musique', 80], ['Cours d\u2019instrument', 'musique', 60],
  ['Place de concert', 'musique', 55], ['Médiators personnalisés', 'musique', 10], ['Carnet de partitions', 'musique', 15],
  ['Kit de tricot', 'creatif', 30], ['Coffret d\u2019aquarelle', 'creatif', 25], ['Carnet de croquis', 'creatif', 14],
  ['Kit de poterie', 'creatif', 35], ['Appareil photo instantané', 'creatif', 80], ['Kit de broderie', 'creatif', 20],
  ['Écharpe en laine', 'mode', 35], ['Gants en cuir', 'mode', 45], ['Porte-cartes en cuir', 'mode', 30],
  ['Bonnet', 'mode', 20], ['Chaussettes originales', 'mode', 12], ['Ceinture en cuir', 'mode', 40],
  ['Jeu de construction', 'enfants', 30], ['Coffret d\u2019expériences scientifiques', 'enfants', 28], ['Livre illustré à histoires', 'enfants', 14],
  ['Déguisement', 'enfants', 25], ['Puzzle pour enfant', 'enfants', 15], ['Kit de dessin', 'enfants', 18],
  ['Dîner au restaurant', 'experience', 80], ['Place de spectacle', 'experience', 40], ['Week-end surprise', 'experience', 200],
  ['Entrée de musée ou d\u2019exposition', 'experience', 15], ['Atelier poterie ou peinture', 'experience', 55], ['Bon cinéma', 'experience', 20],
  ['Coffret de chocolats', 'gourmand', 20], ['Panier gourmand', 'gourmand', 40], ['Pot de miel de producteur', 'gourmand', 10],
  ['Biscuits artisanaux', 'gourmand', 12], ['Confitures d\u2019exception', 'gourmand', 15], ['Calendrier de l\u2019Avent gourmand', 'gourmand', 25],
].map(([t, tag, p]) => ({ t, tag, p }));

/* Habits : tailles qu'on veut avoir sous la main en magasin. [clé, libellé, aide, exemple] */
const FIT_FIELDS = [
  ['haut', 'Taille haut', 'T-shirt, pull, chemise', 'M'],
  ['bas', 'Taille bas', 'Pantalon, jupe', '40'],
  ['pointure', 'Pointure', 'Chaussures', '38'],
  ['veste', 'Manteau, veste', '', 'L'],
  ['sous', 'Sous-vêtements', '', 'S'],
  ['bague', 'Tour de doigt', 'Pour les bagues', '52'],
  ['gants', 'Gants, bonnet', '', 'M'],
];
const FIT_LABEL = Object.fromEntries(FIT_FIELDS.map(f => [f[0], f[1]]));
/* Sites de recherche pour « Où l'acheter ? » (requête = nom de l'idée). */
const SHOPS = [
  ['Google Shopping', q => 'https://www.google.com/search?tbm=shop&hl=fr&gl=fr&q=' + q],
  ['Amazon', q => 'https://www.amazon.fr/s?k=' + q],
  ['Fnac', q => 'https://www.fnac.com/SearchResult/ResultList.aspx?Search=' + q],
  ['Etsy', q => 'https://www.etsy.com/fr/search?q=' + q],
  ['Vinted', q => 'https://www.vinted.fr/catalog?search_text=' + q],
  ['Idealo', q => 'https://www.idealo.fr/prechcat.html?q=' + q],
];
