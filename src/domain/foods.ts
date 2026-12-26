import type { AllergenId } from './allergens';

/**
 * Petite base locale d'aliments courants, écrite à la main pour le POC (non validée par un professionnel).
 *
 * - `nature`  : aliment brut, un seul ingrédient. On peut dire « a priori, oui ».
 * - `recette` : plat ou produit transformé. La recette varie, donc jamais de « oui » : au mieux « à confirmer ».
 */
export interface Food {
  id: string;
  name: string;
  aliases: string[];
  kind: 'nature' | 'recette';
  /** Familles utiles aux allergies personnalisées (« agrumes », « légumineuses »…). */
  families: string[];
  /** Présent dans la recette habituelle. */
  contains: AllergenId[];
  /** Fréquent selon la recette ou la marque. */
  may: AllergenId[];
  /** Ingrédients habituels, pour affichage et recherche des allergies personnalisées. */
  base: string;
}

const BLE: AllergenId[] = ['ble', 'gluten'];

const slug = (s: string) =>
  s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const nature = (name: string, families: string[], contains: AllergenId[] = [], aliases: string[] = [], may: AllergenId[] = []): Food =>
  ({ id: slug(name), name, aliases, kind: 'nature', families, contains, may, base: '' });

const recette = (name: string, base: string, contains: AllergenId[], may: AllergenId[] = [], aliases: string[] = []): Food =>
  ({ id: slug(name), name, aliases, kind: 'recette', families: [], contains, may, base });

const F = 'fruit', L = 'légume', AG = 'agrume', NOY = 'fruit à noyau', BAIE = 'petit fruit', LEG = 'légumineuse',
  CHOU = 'crucifère', AIL = 'alliacée', SOL = 'solanacée', V = 'viande', VOL = 'volaille', CER = 'céréale',
  GR = 'graine', CH = 'champignon', EP = 'épice', HB = 'herbe', POIS = 'poisson', TROP = 'fruit tropical', CUC = 'cucurbitacée';

const BASE: Food[] = [
  // Fruits
  nature('Pomme', [F]), nature('Poire', [F]), nature('Banane', [F, TROP]), nature('Kiwi', [F, TROP]),
  nature('Mangue', [F, TROP]), nature('Ananas', [F, TROP]), nature('Papaye', [F, TROP]), nature('Avocat', [F, TROP]),
  nature('Fraise', [F, BAIE]), nature('Framboise', [F, BAIE]), nature('Bleuet', [F, BAIE], [], ['myrtille']),
  nature('Mûre', [F, BAIE]), nature('Canneberge', [F, BAIE], [], ['cranberry']),
  nature('Raisin', [F], [], ['raisin frais'], ['sulfites']),
  nature('Pêche', [F, NOY]), nature('Nectarine', [F, NOY]), nature('Abricot', [F, NOY]), nature('Cerise', [F, NOY]), nature('Prune', [F, NOY]),
  nature('Orange', [F, AG]), nature('Citron', [F, AG]), nature('Lime', [F, AG], [], ['citron vert']),
  nature('Pamplemousse', [F, AG]), nature('Clémentine', [F, AG], [], ['mandarine']),
  nature('Melon', [F, CUC], [], ['cantaloup', 'melon miel']), nature("Melon d'eau", [F, CUC], [], ['pastèque']),
  nature('Figue fraîche', [F], [], ['figue']), nature('Grenade', [F]), nature('Litchi', [F, TROP]),
  nature('Noix de coco', [F, TROP], [], ['coco', 'coconut']),
  recette('Fruits séchés', 'abricots, raisins, figues, dattes ou canneberges séchés', ['sulfites'], ['noix', 'arachide'], ['raisins secs', 'abricots secs', 'dattes']),

  // Légumes, herbes, champignons
  nature('Tomate', [L, SOL]), nature('Pomme de terre', [L, SOL], [], ['patate']), nature('Aubergine', [L, SOL]),
  nature('Poivron', [L, SOL], [], ['piment doux']), nature('Piment fort', [L, SOL], [], ['chili']),
  nature('Carotte', [L]), nature('Céleri', [L]), nature('Concombre', [L, CUC]), nature('Courgette', [L, CUC], [], ['zucchini']),
  nature('Courge', [L, CUC], [], ['citrouille', 'butternut']), nature('Brocoli', [L, CHOU]), nature('Chou-fleur', [L, CHOU]),
  nature('Chou', [L, CHOU], [], ['chou vert', 'chou rouge']), nature('Chou kale', [L, CHOU], [], ['kale', 'chou frisé']),
  nature('Laitue', [L], [], ['salade verte', 'romaine']), nature('Épinard', [L]), nature('Betterave', [L]), nature('Asperge', [L]),
  nature('Oignon', [L, AIL]), nature('Ail', [L, AIL]), nature('Échalote', [L, AIL]), nature('Poireau', [L, AIL]),
  nature('Patate douce', [L]), nature('Maïs', [L, CER], [], ["blé d'Inde", 'corn']), nature('Champignon', [L, CH], [], ['champignon de Paris', 'shiitake']),
  nature('Persil', [HB]), nature('Basilic', [HB]), nature('Coriandre', [HB]), nature('Menthe', [HB]),
  nature('Gingembre', [EP]), nature('Cannelle', [EP]), nature('Curcuma', [EP]), nature('Poivre', [EP]), nature('Noix de muscade', [EP], [], ['muscade']),

  // Légumineuses et soja
  nature('Pois chiche', [LEG]), nature('Lentille', [LEG], [], [], ['ble', 'gluten']), nature('Haricot rouge', [LEG], [], ['haricot', 'fève rouge']),
  nature('Haricot vert', [L, LEG]), nature('Petit pois', [L, LEG], [], ['pois vert']), nature('Edamame', [LEG], ['soja']),
  nature('Tofu', [LEG], ['soja'], [], ['ble', 'gluten']), nature('Lait de soja', [LEG], ['soja'], ['boisson de soya', 'lait de soya']),

  // Arachide, noix et graines
  nature('Arachide', [LEG], ['arachide'], ['cacahuète', 'peanut'], ['noix']),
  recette("Beurre d'arachide", 'arachides, sucre, huile, sel', ['arachide'], ['noix', 'soja'], ['beurre de peanut', 'beurre de cacahuète']),
  nature('Amande', [GR], ['noix'], [], ['arachide']), nature('Noix de cajou', [GR], ['noix'], ['cajou', 'cashew'], ['arachide']),
  nature('Noisette', [GR], ['noix'], ['aveline'], ['arachide']), nature('Noix de Grenoble', [GR], ['noix'], [], ['arachide']),
  nature('Pacane', [GR], ['noix'], ['noix de pécan'], ['arachide']), nature('Pistache', [GR], ['noix'], [], ['arachide']),
  nature('Noix de macadamia', [GR], ['noix'], ['macadamia'], ['arachide']), nature('Noix du Brésil', [GR], ['noix'], [], ['arachide']),
  nature('Pignon', [GR], ['noix'], ['noix de pin', 'pignon de pin'], ['arachide']),
  nature("Lait d'amande", [], ['noix'], ["boisson d'amande"]),
  nature('Graines de sésame', [GR], ['sesame'], ['sésame']), nature('Tahini', [GR], ['sesame'], ['tahin', 'crème de sésame']),
  nature('Graines de tournesol', [GR], [], ['tournesol'], ['arachide', 'noix']), nature('Graines de citrouille', [GR], [], [], ['arachide', 'noix']),
  nature('Graines de lin', [GR], [], ['lin']), nature('Graines de chia', [GR], [], ['chia']),
  recette('Mélange du randonneur', 'arachides, amandes, cajous, raisins secs, chocolat', ['arachide', 'noix'], ['lait', 'soja', 'sesame', 'sulfites'], ['trail mix', 'noix mélangées']),

  // Produits laitiers et œufs
  nature('Lait', [], ['lait'], ['lait de vache']), nature('Beurre', [], ['lait']), nature('Crème', [], ['lait'], ['crème 35']),
  nature('Fromage', [], ['lait'], ['cheddar', 'mozzarella', 'brie', 'parmesan', 'feta', 'fromage en grains']),
  nature('Yogourt', [], ['lait'], ['yaourt', 'yogourt grec']), nature('Œuf', [], ['oeuf'], ['œuf dur', 'omelette nature']),
  recette('Crème glacée', 'lait, crème, sucre, parfum', ['lait'], ['oeuf', 'noix', 'arachide', 'soja', ...BLE], ['glace', 'cornet']),
  recette('Margarine', 'huiles végétales, eau, sel', [], ['lait', 'soja']),

  // Céréales et féculents
  nature('Riz', [CER]), nature('Quinoa', [CER, GR], [], [], BLE), nature('Sarrasin', [CER], [], ['blé noir'], BLE), nature('Millet', [CER], [], [], BLE),
  nature('Avoine', [CER], ['gluten'], ['gruau', "flocons d'avoine"], ['ble']), nature('Orge', [CER], ['gluten'], [], ['ble']),
  nature('Seigle', [CER], ['gluten'], [], ['ble']), nature('Farine de blé', [CER], BLE, ['farine', 'blé']),
  nature('Épeautre', [CER], BLE), nature('Couscous', [CER], BLE), nature('Boulgour', [CER], BLE), nature('Seitan', [], BLE, [], ['soja']),
  recette('Pâtes', 'semoule de blé dur', BLE, ['oeuf', 'soja', 'moutarde'], ['spaghetti', 'macaroni', 'penne', 'nouilles']),
  recette('Pain', 'farine de blé, eau, levure, sel', BLE, ['lait', 'soja', 'sesame', 'oeuf', 'noix'], ['baguette', 'pain blanc', 'pain de blé entier']),
  recette('Bagel', 'farine de blé, malt, levure, sel', BLE, ['sesame', 'oeuf', 'soja', 'lait']),
  recette('Croissant', 'farine de blé, beurre, lait, levure, œuf', [...BLE, 'lait'], ['oeuf', 'soja', 'noix'], ['viennoiserie']),
  recette('Tortilla', 'farine de blé ou de maïs, huile, sel', [], [...BLE, 'lait', 'soja'], ['wrap']),
  recette('Granola', "flocons d'avoine, miel, noix, huile", ['gluten', 'noix'], ['ble', 'arachide', 'sesame', 'lait', 'soja', 'sulfites'], ['muesli']),
  recette('Barre tendre', "flocons d'avoine, sucre, huile", ['gluten'], ['arachide', 'noix', 'lait', 'soja', 'ble', 'sesame'], ['barre granola']),

  // Viandes
  nature('Poulet', [V, VOL]), nature('Dinde', [V, VOL]), nature('Canard', [V, VOL]), nature('Bœuf', [V], [], ['steak', 'bœuf haché']),
  nature('Porc', [V]), nature('Agneau', [V]), nature('Veau', [V]),
  recette('Jambon', 'porc, eau, sel, sucre', [], [...BLE, 'soja', 'lait', 'moutarde', 'sulfites']),
  recette('Bacon', 'porc, eau, sel, sucre, nitrite', [], ['soja']),
  recette('Saucisse', 'porc ou bœuf, chapelure, épices', BLE, ['lait', 'soja', 'moutarde', 'sulfites', 'oeuf'], ['hot-dog', 'saucisses fumées']),
  recette('Smoked meat', 'bœuf, sel, épices, graines de moutarde', ['moutarde'], [...BLE, 'sulfites', 'soja'], ['viande fumée']),

  // Poissons et fruits de mer
  nature('Saumon', [POIS], ['poisson']), nature('Thon', [POIS], ['poisson'], ['thon en conserve'], ['soja']), nature('Morue', [POIS], ['poisson'], ['cabillaud']),
  nature('Truite', [POIS], ['poisson']), nature('Tilapia', [POIS], ['poisson']), nature('Sardine', [POIS], ['poisson'], [], ['moutarde', 'soja']),
  nature('Anchois', [POIS], ['poisson']), nature('Crevette', [], ['crustaces'], [], ['sulfites']), nature('Crabe', [], ['crustaces'], [], ['sulfites']),
  nature('Homard', [], ['crustaces'], [], ['sulfites']), nature('Moules', [], ['mollusques']), nature('Huître', [], ['mollusques']),
  nature('Pétoncle', [], ['mollusques'], ['coquille Saint-Jacques'], ['sulfites', 'crustaces']), nature('Calmar', [], ['mollusques'], ['calamar']),
  recette('Goberge à saveur de crabe', 'poisson, amidon de blé, blanc d’œuf, arôme de crabe', ['poisson', 'oeuf', 'crustaces', ...BLE], ['soja', 'mollusques'], ['surimi', 'bâtonnets de crabe']),
  recette('Fish and chips', 'morue, farine de blé, bière, pommes de terre, huile', ['poisson', ...BLE], ['lait', 'oeuf', 'moutarde', 'crustaces', 'sulfites'], ['poisson frit']),

  // Sauces et condiments
  recette('Houmous', 'pois chiches, tahini, citron, ail, huile', ['sesame'], ['soja', 'sulfites'], ['hummus']),
  recette('Mayonnaise', 'huile, œuf, vinaigre, moutarde', ['oeuf', 'moutarde'], ['soja', 'sulfites'], ['mayo', 'aïoli']),
  recette('Moutarde', 'graines de moutarde, vinaigre, eau, sel', ['moutarde'], ['sulfites', ...BLE], ['moutarde de Dijon']),
  recette('Ketchup', 'tomates, sucre, vinaigre, sel, épices', [], ['sulfites'], []),
  recette('Sauce soja', 'soja, blé, eau, sel', ['soja', ...BLE], ['sulfites'], ['sauce soya', 'soy sauce']),
  recette('Tamari', 'soja, eau, sel', ['soja'], BLE),
  recette('Sauce de poisson', 'anchois, sel, eau', ['poisson'], ['crustaces', ...BLE], ['nuoc-mâm', 'nam pla']),
  recette('Sauce Worcestershire', 'vinaigre, mélasse, anchois, oignon, ail', ['poisson'], ['soja', ...BLE, 'sulfites']),
  recette('Pesto', 'basilic, pignons, parmesan, huile d’olive, ail', ['noix', 'lait'], ['arachide', 'oeuf', 'soja']),
  recette('Vinaigrette', 'huile, vinaigre, moutarde', ['moutarde'], ['oeuf', 'sulfites', 'soja', 'lait', 'poisson', 'sesame']),
  recette('Vinaigre balsamique', 'moût de raisin, vinaigre de vin', ['sulfites'], []),
  recette('Sauce BBQ', 'tomate, sucre, vinaigre, épices', [], ['moutarde', 'soja', ...BLE, 'poisson', 'sulfites'], ['sauce barbecue']),
  recette('Bouillon', 'eau, légumes ou viande, sel', [], [...BLE, 'soja', 'lait', 'poisson'], ['bouillon de poulet', 'cube de bouillon']),
  recette('Sauce tomate', 'tomates, huile, ail, oignon, herbes', [], ['lait', 'soja', 'sulfites', ...BLE], ['sauce marinara']),
  nature("Huile d'olive", [], [], []), nature('Huile de canola', [], [], ['huile de colza']), nature("Huile d'arachide", [], ['arachide']), nature('Huile de sésame', [], ['sesame']),
  nature('Miel', []), nature("Sirop d'érable", [], [], ['érable']), nature('Sucre', []), nature('Sel', []),

  // Plats
  recette('Poutine', 'pommes de terre, fromage en grains, sauce brune à base de farine de blé, huile', ['lait', ...BLE], ['soja', 'moutarde', 'poisson', 'crustaces', 'sulfites']),
  recette('Pâté chinois', 'bœuf haché, maïs, pommes de terre, lait, beurre', ['lait'], [...BLE, 'soja', 'sulfites']),
  recette('Tourtière', 'porc, farine de blé, saindoux, oignon, épices', BLE, ['lait', 'oeuf', 'soja', 'moutarde'], ['pâté à la viande']),
  recette('Pizza', 'farine de blé, sauce tomate, mozzarella', [...BLE, 'lait'], ['soja', 'poisson', 'oeuf', 'sesame', 'sulfites']),
  recette('Lasagne', 'pâtes de blé, sauce tomate, bœuf, mozzarella, ricotta', [...BLE, 'lait'], ['oeuf', 'soja', 'sulfites']),
  recette('Hamburger', 'bœuf, pain de blé, laitue, tomate, sauce', BLE, ['sesame', 'lait', 'oeuf', 'soja', 'moutarde', 'sulfites'], ['burger', 'cheeseburger']),
  recette('Frites', 'pommes de terre, huile, sel', [], [...BLE, 'soja', 'lait', 'poisson', 'crustaces', 'sulfites'], ['patates frites']),
  recette('Salade César', 'laitue romaine, œuf, anchois, parmesan, moutarde, croûtons de blé', ['oeuf', 'poisson', 'lait', 'moutarde', ...BLE], ['soja', 'sulfites']),
  recette('Pad thaï', 'nouilles de riz, œuf, crevettes, arachides, sauce de poisson, tofu', ['arachide', 'oeuf', 'crustaces', 'poisson', 'soja'], [...BLE, 'noix', 'mollusques', 'sesame', 'sulfites']),
  recette('Sushi', 'riz, poisson, algue, sauce soja', ['poisson', 'soja'], [...BLE, 'crustaces', 'mollusques', 'sesame', 'oeuf', 'lait', 'moutarde', 'sulfites'], ['maki', 'sashimi']),
  recette('Ramen', 'nouilles de blé, bouillon, sauce soja, œuf', [...BLE, 'soja', 'oeuf'], ['sesame', 'poisson', 'crustaces', 'mollusques', 'arachide', 'lait']),
  recette('Riz frit', 'riz, œuf, sauce soja, petits pois, oignon', ['oeuf', 'soja', ...BLE], ['sesame', 'crustaces', 'arachide', 'mollusques', 'poisson']),
  recette('Rouleau impérial', 'galette de blé, porc, chou, vermicelles', BLE, ['oeuf', 'soja', 'crustaces', 'arachide', 'sesame', 'mollusques', 'poisson'], ['egg roll']),
  recette('Rouleau de printemps', 'feuille de riz, crevettes, vermicelles de riz, laitue, sauce aux arachides', ['crustaces', 'arachide'], ['soja', 'poisson', 'sesame', ...BLE]),
  recette('Falafel', 'pois chiches, oignon, ail, persil, épices', [], [...BLE, 'sesame', 'oeuf', 'soja']),
  recette('Shawarma', 'poulet ou bœuf, pain pita de blé, sauce à l’ail, tahini', [...BLE, 'sesame'], ['lait', 'oeuf', 'soja', 'moutarde', 'sulfites'], ['shish taouk', 'kebab']),
  recette('Tacos', 'tortilla, bœuf ou poulet, fromage, salsa', ['lait'], [...BLE, 'soja', 'sulfites', 'poisson', 'crustaces']),
  recette('Poulet au beurre', 'poulet, beurre, crème, tomate, épices', ['lait'], ['noix', 'arachide', 'moutarde', ...BLE], ['butter chicken']),
  recette('Quiche', 'farine de blé, beurre, œufs, crème, fromage', [...BLE, 'lait', 'oeuf'], ['soja', 'moutarde', 'sulfites']),
  recette('Soupe aux pois', 'pois jaunes, jambon, oignon, carotte', [], [...BLE, 'soja', 'lait', 'moutarde', 'sulfites']),
  recette('Fèves au lard', 'haricots blancs, lard, mélasse ou sirop d’érable', [], ['moutarde', 'sulfites', ...BLE, 'soja'], ['beans']),
  recette('Chili', 'bœuf haché, haricots rouges, tomates, épices', [], [...BLE, 'soja', 'lait', 'arachide', 'sulfites'], ['chili con carne']),

  // Desserts, collations, boissons
  recette('Crêpe', 'farine de blé, lait, œuf, beurre', [...BLE, 'lait', 'oeuf'], ['soja'], ['pancake', 'gaufre']),
  recette('Muffin', 'farine de blé, œuf, lait, sucre, huile', [...BLE, 'oeuf', 'lait'], ['noix', 'soja', 'arachide']),
  recette('Biscuit', 'farine de blé, beurre, sucre, œuf', [...BLE, 'lait', 'oeuf'], ['noix', 'arachide', 'soja', 'sesame', 'sulfites'], ['cookie']),
  recette('Gâteau', 'farine de blé, œuf, lait, beurre, sucre', [...BLE, 'oeuf', 'lait'], ['noix', 'soja', 'arachide'], ['gâteau au chocolat', 'gâteau de fête']),
  recette('Beigne', 'farine de blé, lait, œuf, sucre, huile', [...BLE, 'lait', 'oeuf'], ['soja', 'arachide', 'noix'], ['beignet', 'donut']),
  recette('Pouding chômeur', 'farine de blé, beurre, lait, sirop d’érable, sucre', [...BLE, 'lait'], ['oeuf', 'soja']),
  recette('Tarte au sucre', 'farine de blé, beurre, crème, cassonade', [...BLE, 'lait'], ['oeuf', 'noix', 'soja']),
  recette('Chocolat au lait', 'sucre, beurre de cacao, lait, pâte de cacao, lécithine de soja', ['lait', 'soja'], ['noix', 'arachide', ...BLE, 'sesame']),
  recette('Chocolat noir', 'pâte de cacao, sucre, beurre de cacao, lécithine de soja', ['soja'], ['lait', 'noix', 'arachide', ...BLE, 'sesame'], ['chocolat']),
  recette('Tartinade aux noisettes', 'sucre, huile, noisettes, cacao, lait, lécithine de soja', ['noix', 'lait', 'soja'], ['arachide', 'gluten']),
  recette('Nougat', 'miel, amandes, blanc d’œuf, sucre', ['noix', 'oeuf'], ['lait', 'arachide', 'soja', ...BLE]),
  recette('Halva', 'tahini, sucre', ['sesame'], ['noix', 'arachide', 'lait']),
  recette('Baklava', 'pâte phyllo de blé, noix, beurre, miel', [...BLE, 'noix', 'lait'], ['arachide', 'sesame', 'soja']),
  recette('Croustilles', 'pommes de terre, huile, sel', [], ['lait', ...BLE, 'soja', 'moutarde'], ['chips']),
  recette('Popcorn', 'maïs, huile, sel', [], ['lait', 'soja'], ['maïs soufflé']),
  recette('Vin', 'raisin', ['sulfites'], ['oeuf', 'lait', 'poisson'], ['vin rouge', 'vin blanc']),
  recette('Bière', 'eau, malt d’orge, houblon, levure', ['gluten'], ['ble', 'sulfites', 'lait']),
  recette('Jus d’orange', 'oranges', [], [], []), nature('Café', []), nature('Thé', []), nature('Eau', []),
];

type Fodmap = 'fructose' | 'lactose' | 'fructanes' | 'gos' | 'sorbitol' | 'mannitol';
type Other = 'histamine' | 'cafeine' | 'glutamate';

/**
 * FODMAP par aliment, d'après les seuils publiés par l'Université Monash (non validé par un professionnel).
 * [riche à une portion habituelle, selon la portion]. Un aliment absent est faible en FODMAP.
 * Ne pas y mettre d'aliment absent de la base : `tests/verdict.test.ts` le refuse.
 */
export const FODMAP: Record<string, [Fodmap[], Fodmap[]]> = {
  // Fruits
  Pomme: [['fructose', 'sorbitol'], []], Poire: [['fructose', 'sorbitol'], []], Banane: [[], ['fructanes']],
  Mangue: [['fructose'], []], Avocat: [[], ['sorbitol']], Mûre: [['sorbitol'], []],
  Pêche: [['sorbitol'], ['mannitol']], Nectarine: [['sorbitol'], []], Abricot: [['sorbitol'], []],
  Cerise: [['fructose', 'sorbitol'], []], Prune: [['sorbitol'], []], Pamplemousse: [[], ['fructanes']],
  Melon: [[], ['fructanes']], "Melon d'eau": [['fructose', 'mannitol', 'fructanes'], []],
  'Figue fraîche': [['fructanes'], ['fructose']], Grenade: [[], ['fructanes']], Litchi: [['sorbitol'], []],
  'Noix de coco': [[], ['sorbitol']], 'Fruits séchés': [['fructanes', 'sorbitol'], ['fructose']],

  // Légumes
  Céleri: [['mannitol'], []], Courgette: [[], ['fructanes']], Courge: [[], ['mannitol']], Brocoli: [[], ['fructose']],
  'Chou-fleur': [['mannitol'], []], Betterave: [[], ['gos', 'fructanes']], Asperge: [['fructose', 'fructanes'], []],
  Oignon: [['fructanes'], []], Ail: [['fructanes'], []], Échalote: [['fructanes'], []], Poireau: [['fructanes'], []],
  'Patate douce': [[], ['mannitol']], Maïs: [[], ['sorbitol']], Champignon: [['mannitol'], []],

  // Légumineuses, noix
  'Pois chiche': [['gos'], []], Lentille: [['gos'], []], 'Haricot rouge': [['gos', 'fructanes'], []],
  'Petit pois': [['gos'], ['fructanes']], Tofu: [[], ['gos']], 'Lait de soja': [['gos'], []],
  Amande: [[], ['gos']], 'Noix de cajou': [['gos', 'fructanes'], []], Noisette: [[], ['gos']], Pistache: [['gos', 'fructanes'], []],
  'Mélange du randonneur': [['gos', 'fructanes'], ['fructose']],

  // Produits laitiers
  Lait: [['lactose'], []], Beurre: [[], ['lactose']], Crème: [[], ['lactose']], Fromage: [[], ['lactose']],
  Yogourt: [['lactose'], []], 'Crème glacée': [['lactose'], []],

  // Céréales
  Avoine: [[], ['fructanes', 'gos']], Orge: [['fructanes'], []], Seigle: [['fructanes'], []], 'Farine de blé': [['fructanes'], []],
  Épeautre: [['fructanes'], []], Couscous: [['fructanes'], []], Boulgour: [['fructanes'], []], Seitan: [[], ['fructanes']],
  Pâtes: [['fructanes'], []], Pain: [['fructanes'], ['lactose']], Bagel: [['fructanes'], []], Croissant: [['fructanes'], ['lactose']],
  Tortilla: [[], ['fructanes']], Granola: [['fructose'], ['fructanes', 'gos']], 'Barre tendre': [[], ['fructose', 'fructanes', 'sorbitol']],

  // Viandes, poissons
  Jambon: [[], ['fructanes']], Saucisse: [['fructanes'], []], 'Smoked meat': [[], ['fructanes']],
  'Goberge à saveur de crabe': [[], ['fructanes', 'sorbitol']], 'Fish and chips': [['fructanes'], []],

  // Sauces, sucres
  Houmous: [['gos', 'fructanes'], []], Mayonnaise: [[], ['fructanes']], Ketchup: [[], ['fructose', 'fructanes']],
  'Sauce soja': [[], ['fructanes', 'gos']], Tamari: [[], ['gos']], 'Sauce Worcestershire': [[], ['fructanes']],
  Pesto: [[], ['fructanes', 'lactose']], Vinaigrette: [[], ['fructanes', 'fructose']], 'Vinaigre balsamique': [[], ['fructose']],
  'Sauce BBQ': [[], ['fructose', 'fructanes']], Bouillon: [['fructanes'], []], 'Sauce tomate': [['fructanes'], []],
  Miel: [['fructose'], []],

  // Plats
  Poutine: [['fructanes'], ['lactose']], 'Pâté chinois': [['lactose'], ['fructanes', 'sorbitol']], Tourtière: [['fructanes'], []],
  Pizza: [['fructanes'], ['lactose']], Lasagne: [['fructanes', 'lactose'], []], Hamburger: [['fructanes'], ['lactose']],
  'Salade César': [['fructanes'], ['lactose']], 'Pad thaï': [[], ['fructanes', 'gos']], Ramen: [['fructanes'], []],
  'Riz frit': [['fructanes'], ['gos']], 'Rouleau impérial': [['fructanes'], []], 'Rouleau de printemps': [[], ['fructanes']],
  Falafel: [['gos', 'fructanes'], []], Shawarma: [['fructanes'], ['lactose']], Tacos: [[], ['fructanes', 'lactose']],
  'Poulet au beurre': [['lactose', 'fructanes'], []], Quiche: [['fructanes', 'lactose'], []],
  'Soupe aux pois': [['gos', 'fructanes'], []], 'Fèves au lard': [['gos'], ['fructanes']], Chili: [['gos', 'fructanes'], []],

  // Desserts, boissons
  Crêpe: [['fructanes', 'lactose'], []], Muffin: [['fructanes', 'lactose'], []], Biscuit: [['fructanes'], ['lactose']],
  Gâteau: [['fructanes', 'lactose'], []], Beigne: [['fructanes', 'lactose'], []], 'Pouding chômeur': [['fructanes', 'lactose'], []],
  'Tarte au sucre': [['fructanes', 'lactose'], []], 'Chocolat au lait': [['lactose'], []], 'Chocolat noir': [[], ['lactose']],
  'Tartinade aux noisettes': [[], ['lactose', 'gos']], Nougat: [['fructose'], ['gos']], Baklava: [['fructanes', 'fructose'], ['lactose']],
  Croustilles: [[], ['fructanes']], Bière: [[], ['fructanes']], 'Jus d’orange': [[], ['fructose']],
};

/**
 * Autres intolérances, même format. Histamine : forte teneur ou aliment qui en libère ;
 * elle augmente avec la maturation et le temps (poisson pas frais, restes).
 * Aucun aliment de la base ne contient d'autres polyols (xylitol, maltitol…) : ils viennent des produits.
 */
export const OTHER_INTOLERANCES: Record<string, [Other[], Other[]]> = {
  // Fruits et légumes
  Tomate: [[], ['histamine']], Épinard: [[], ['histamine']], Aubergine: [[], ['histamine']], Avocat: [[], ['histamine']],
  Fraise: [[], ['histamine']], Banane: [[], ['histamine']], Ananas: [[], ['histamine']], Papaye: [[], ['histamine']], Kiwi: [[], ['histamine']],
  Orange: [[], ['histamine']], Citron: [[], ['histamine']], Lime: [[], ['histamine']], Pamplemousse: [[], ['histamine']], Clémentine: [[], ['histamine']],
  'Jus d’orange': [[], ['histamine']],

  // Noix
  Arachide: [[], ['histamine']], 'Noix de cajou': [[], ['histamine']], 'Noix de Grenoble': [[], ['histamine']],
  'Mélange du randonneur': [[], ['histamine', 'cafeine']],

  // Laitiers
  Fromage: [['histamine'], ['glutamate']], Yogourt: [[], ['histamine']],

  // Viandes, poissons, fruits de mer
  Jambon: [[], ['histamine']], Bacon: [[], ['histamine']], Saucisse: [['histamine'], []], 'Smoked meat': [['histamine'], []],
  Thon: [['histamine'], []], Sardine: [['histamine'], []], Anchois: [['histamine'], []],
  Saumon: [[], ['histamine']], Morue: [[], ['histamine']], Truite: [[], ['histamine']], Tilapia: [[], ['histamine']],
  Crevette: [[], ['histamine']], Crabe: [[], ['histamine']], Homard: [[], ['histamine']], Moules: [[], ['histamine']],
  Huître: [[], ['histamine']], Pétoncle: [[], ['histamine']], Calmar: [[], ['histamine']],
  'Goberge à saveur de crabe': [[], ['histamine']], 'Fish and chips': [[], ['histamine']],

  // Sauces
  Houmous: [[], ['histamine']], Mayonnaise: [[], ['histamine']], Moutarde: [[], ['histamine']], Ketchup: [[], ['histamine']],
  Vinaigrette: [[], ['histamine']], 'Sauce BBQ': [[], ['histamine']], 'Sauce tomate': [[], ['histamine']],
  'Sauce soja': [['histamine'], ['glutamate']], Tamari: [['histamine'], ['glutamate']], 'Sauce de poisson': [['histamine'], ['glutamate']],
  'Sauce Worcestershire': [['histamine'], []], Pesto: [[], ['histamine', 'glutamate']], 'Vinaigre balsamique': [['histamine'], []],
  Bouillon: [[], ['glutamate', 'histamine']],

  // Plats
  Poutine: [[], ['histamine', 'glutamate']], Pizza: [[], ['histamine']], Lasagne: [[], ['histamine']], Hamburger: [[], ['histamine']],
  'Salade César': [['histamine'], ['glutamate']], 'Pad thaï': [[], ['histamine', 'glutamate']], Sushi: [[], ['histamine', 'glutamate']],
  Ramen: [[], ['histamine', 'glutamate']], 'Riz frit': [[], ['histamine', 'glutamate']], 'Rouleau impérial': [[], ['glutamate']],
  'Rouleau de printemps': [[], ['histamine']], Shawarma: [[], ['histamine']], Tacos: [[], ['histamine']],
  'Poulet au beurre': [[], ['histamine']], Chili: [[], ['histamine']], Quiche: [[], ['histamine']],

  // Desserts, collations, boissons
  'Chocolat au lait': [[], ['histamine', 'cafeine']], 'Chocolat noir': [[], ['histamine', 'cafeine']],
  'Tartinade aux noisettes': [[], ['histamine', 'cafeine']], Gâteau: [[], ['histamine', 'cafeine']], Croustilles: [[], ['glutamate']],
  Vin: [['histamine'], []], Bière: [['histamine'], []], Café: [['cafeine'], []], Thé: [['cafeine'], []],
};

export const FOODS: readonly Food[] = BASE.map((f) => {
  const [high, portion] = FODMAP[f.name] ?? [[], []];
  const [otherHigh, otherPortion] = OTHER_INTOLERANCES[f.name] ?? [[], []];
  return { ...f, contains: [...f.contains, ...high, ...otherHigh], may: [...f.may, ...portion, ...otherPortion] };
});

export const FOOD_BY_ID: ReadonlyMap<string, Food> = new Map(FOODS.map((f) => [f.id, f]));
