import { t } from '../i18n';

/**
 * Priority allergens in Canada (Health Canada) + gluten sources and sulphites,
 * the FODMAP groups (Monash University classification, plus polyols added to products),
 * then other common intolerances (histamine, caffeine, glutamate).
 * `label`, `hint`  : French names, also used for matching. Shown through `allergenName`/`allergenHint`.
 * `offTags`      : matching Open Food Facts tags.
 * `keywords`     : words searched for in ingredient lists (French + English).
 * `ignore`       : phrases removed before searching ("lait de coco" is not milk).
 * `weakTags`     : Open Food Facts tags that make the item likely without proving it ("attention").
 * `weakKeywords` : ingredients with little of it, or whose effect depends heavily on quantity ("attention").
 * `hidden`       : words the item may hide behind ("épices" for garlic): "à confirmer" rather than "yes".
 *
 * FODMAP and intolerances are not allergies. Quantity matters; "may contain" warnings don't count.
 */
export const ALLERGEN_IDS = [
  'arachide', 'noix', 'sesame', 'lait', 'oeuf', 'poisson', 'crustaces',
  'mollusques', 'soja', 'ble', 'gluten', 'moutarde', 'sulfites',
  'fructose', 'lactose', 'fructanes', 'gos', 'sorbitol', 'mannitol', 'polyols',
  'histamine', 'cafeine', 'glutamate',
] as const;

export type AllergenId = (typeof ALLERGEN_IDS)[number];

export interface Allergen {
  id: AllergenId;
  group: 'allergie' | 'fodmap' | 'intolerance';
  label: string;
  hint?: string;
  synonyms: string[];
  offTags: string[];
  keywords: string[];
  ignore: string[];
  /** `detail`: translation key under `verdict.weakTags`. */
  weakTags?: { tags: string[]; detail: string };
  weakKeywords?: string[];
  hidden?: string[];
}

const BLE_KEYWORDS = [
  'blé', 'froment', 'wheat', 'épeautre', 'spelt', 'kamut', 'semoule', 'semolina', 'boulgour',
  'bulgur', 'couscous', 'seitan', 'triticale', 'durum', 'farro', 'chapelure', 'breadcrumbs',
];
const BLE_IGNORE = [
  'blé noir', 'blé sarrasin', 'blé d inde', 'sans blé', 'wheat free',
  'semoule de maïs', 'semoule de riz', 'corn semolina',
];

const LAIT_IGNORE = [
  'lait de coco', 'lait d amande', 'lait de soja', 'lait de soya', 'lait de riz', 'lait d avoine',
  'coconut milk', 'almond milk', 'soy milk', 'soya milk', 'oat milk', 'rice milk',
  'crème de coco', 'coconut cream', 'crème de sésame', 'crème de tartre', 'cream of tartar',
  'beurre de cacao', 'cocoa butter', 'beurre d arachide', 'peanut butter', 'beurre de cacahuète', 'beurre de peanut',
  'beurre d amande', 'almond butter', 'beurre de karité', 'shea butter', 'butter bean', 'dairy free',
];

/** Fruits high in sorbitol; apple, pear and cherry are also high in fructose. */
const SORBITOL_FRUITS = [
  'pomme', 'apple', 'poire', 'pear', 'cerise', 'cherry', 'pêche', 'peach', 'nectarine', 'abricot', 'apricot',
  'prune', 'plum', 'pruneau', 'mûre', 'blackberry', 'litchi', 'lychee',
];
const FRUIT_IGNORE = ['pomme de terre', 'potato', 'tomate cerise', 'cherry tomato', 'apple cider vinegar', 'vinaigre de cidre de pomme'];
const FRUIT_JUICE = ['jus de fruit', 'concentré de fruit', 'purée de fruit', 'sirop de fruit', 'fruit juice', 'fruit concentrate', 'fruit puree'];
const POLYOL_HIDDEN = ['édulcorant', 'sweetener', 'polyol'];
const FODMAP = ['fodmap'];

export const ALLERGENS: readonly Allergen[] = [
  {
    id: 'arachide', group: 'allergie', label: 'Arachide', hint: 'cacahuète, peanut',
    synonyms: ['arachide', 'cacahuète', 'cacahouète', 'peanut'],
    offTags: ['en:peanuts'],
    keywords: ['arachide', 'cacahuète', 'cacahouète', 'peanut', 'groundnut'], ignore: [],
  },
  {
    id: 'noix', group: 'allergie', label: 'Noix', hint: 'amande, cajou, noisette, pacane, pistache…',
    synonyms: ['noix', 'fruits à coque', 'nuts', 'tree nuts'],
    offTags: ['en:nuts'],
    keywords: [
      'noix', 'fruit à coque', 'nut', 'nuts', 'amande', 'almond', 'cajou', 'cashew', 'noisette', 'hazelnut',
      'pacane', 'pécan', 'pecan', 'pistache', 'pistachio', 'macadamia', 'pignon', 'pine nut',
      'walnut', 'brazil nut', 'praliné', 'praline', 'gianduja', 'massepain', 'marzipan', 'frangipane',
    ],
    ignore: ['noix de coco', 'noix de muscade', 'noix muscade', 'noix de jambon', 'noix de veau', 'nut free'],
  },
  {
    id: 'sesame', group: 'allergie', label: 'Sésame', hint: 'tahini, graines et huile',
    synonyms: ['sésame', 'graines de sésame', 'sesame'],
    offTags: ['en:sesame-seeds'],
    keywords: ['sésame', 'sesame', 'tahini', 'tahin', 'tahina', 'gomasio'], ignore: [],
  },
  {
    id: 'lait', group: 'allergie', label: 'Lait', hint: 'beurre, fromage, crème, lactosérum…',
    synonyms: ['lait', 'produits laitiers', 'lait de vache', 'milk'],
    offTags: ['en:milk'],
    keywords: [
      'lait', 'milk', 'laitier', 'laitière', 'dairy', 'lactosérum', 'petit lait', 'whey', 'beurre', 'butter',
      'babeurre', 'buttermilk', 'crème', 'cream', 'fromage', 'cheese', 'yogourt', 'yaourt', 'yogurt',
      'caséine', 'casein', 'caséinate', 'caseinate', 'lactose', 'ghee', 'cheddar', 'mozzarella',
      'parmesan', 'ricotta', 'mascarpone', 'lactalbumine', 'lactoglobuline',
    ],
    ignore: LAIT_IGNORE,
  },
  {
    id: 'oeuf', group: 'allergie', label: 'Œuf', hint: 'blanc, jaune, albumine',
    synonyms: ['œuf', 'egg'],
    offTags: ['en:eggs'],
    keywords: [
      'œuf', 'egg', 'albumine', 'albumin', 'ovalbumine', 'ovalbumin', 'mayonnaise', 'meringue',
      'lysozyme', 'jaune d œuf', 'blanc d œuf',
    ],
    ignore: ['egg free'],
  },
  {
    id: 'poisson', group: 'allergie', label: 'Poisson', hint: 'saumon, thon, anchois…',
    synonyms: ['poisson', 'fish'],
    offTags: ['en:fish'],
    keywords: [
      'poisson', 'fish', 'saumon', 'salmon', 'thon', 'tuna', 'morue', 'cabillaud', 'cod', 'anchois',
      'anchovy', 'anchovies', 'sardine', 'hareng', 'herring', 'maquereau', 'mackerel', 'truite', 'trout',
      'tilapia', 'aiglefin', 'haddock', 'goberge', 'pollock', 'merlu', 'hake', 'surimi',
    ],
    ignore: [],
  },
  {
    id: 'crustaces', group: 'allergie', label: 'Crustacés', hint: 'crevette, crabe, homard',
    synonyms: ['crustacé', 'crustaceans', 'fruits de mer', 'shellfish'],
    offTags: ['en:crustaceans'],
    keywords: [
      'crustacé', 'crustacean', 'shellfish', 'fruit de mer', 'seafood', 'crevette', 'shrimp', 'prawn', 'crabe',
      'crab', 'homard', 'lobster', 'langouste', 'langoustine', 'écrevisse', 'crayfish', 'krill',
    ],
    ignore: [],
  },
  {
    id: 'mollusques', group: 'allergie', label: 'Mollusques', hint: 'moule, huître, pétoncle, calmar',
    synonyms: ['mollusque', 'molluscs', 'mollusks', 'fruits de mer', 'shellfish'],
    offTags: ['en:molluscs'],
    // Singular "moule" is intentionally missing: it collides with "moulé" (moulded).
    keywords: [
      'mollusque', 'mollusc', 'mollusk', 'shellfish', 'fruit de mer', 'seafood', 'mussel', 'huître', 'oyster',
      'palourde', 'clam', 'pétoncle', 'scallop', 'calmar', 'calamar', 'squid', 'poulpe', 'pieuvre', 'octopus',
      'seiche', 'escargot', 'chair de moules', 'moules cuites',
    ],
    ignore: [],
  },
  {
    id: 'soja', group: 'allergie', label: 'Soja', hint: 'tofu, tamari, edamame',
    synonyms: ['soja', 'soya', 'soy'],
    offTags: ['en:soybeans'],
    keywords: ['soja', 'soya', 'soy', 'soybean', 'tofu', 'tempeh', 'edamame', 'miso', 'tamari'], ignore: ['soy free'],
  },
  {
    id: 'ble', group: 'allergie', label: 'Blé', hint: 'farine, semoule, épeautre',
    synonyms: ['blé', 'wheat', 'froment'],
    offTags: [], // OFF only has "gluten"
    keywords: BLE_KEYWORDS, ignore: BLE_IGNORE,
    weakTags: { tags: ['en:gluten'], detail: 'gluten' },
  },
  {
    id: 'gluten', group: 'allergie', label: 'Gluten', hint: 'blé, orge, seigle, avoine',
    synonyms: ['gluten'],
    offTags: ['en:gluten'],
    keywords: [...BLE_KEYWORDS, 'gluten', 'orge', 'barley', 'seigle', 'rye', 'avoine', 'oat', 'malt'],
    ignore: [...BLE_IGNORE, 'sans gluten', 'gluten free'],
  },
  {
    id: 'moutarde', group: 'allergie', label: 'Moutarde',
    synonyms: ['moutarde', 'mustard'],
    offTags: ['en:mustard'],
    keywords: ['moutarde', 'mustard'], ignore: [],
  },
  {
    id: 'sulfites', group: 'allergie', label: 'Sulfites', hint: 'vin, fruits séchés',
    synonyms: ['sulfite', 'sulphite'],
    offTags: ['en:sulphur-dioxide-and-sulphites'],
    keywords: [
      'sulfite', 'sulphite', 'bisulfite', 'métabisulfite', 'metabisulphite', 'anhydride sulfureux',
      'dioxyde de soufre', 'sulphur dioxide', 'sulfur dioxide',
      'e220', 'e221', 'e222', 'e223', 'e224', 'e225', 'e226', 'e227', 'e228',
    ],
    ignore: ['sans sulfite'],
  },

  // --- FODMAP ------------------------------------------------------------------
  {
    id: 'fructose', group: 'fodmap', label: 'Fructose', hint: 'miel, pomme, poire, mangue, agave',
    synonyms: ['fructose', 'excès de fructose', ...FODMAP],
    offTags: [],
    keywords: [
      'fructose', 'high fructose corn syrup', 'miel', 'honey', 'agave', 'mangue', 'mango', 'pomme', 'apple', 'poire', 'pear',
      'cerise', 'cherry', 'figue', 'fig', 'pastèque', 'melon d eau', 'watermelon', 'asperge', 'asparagus',
    ],
    ignore: [...FRUIT_IGNORE, 'melon miel', 'sans fructose', 'fructose free'],
    hidden: FRUIT_JUICE,
  },
  {
    id: 'lactose', group: 'fodmap', label: 'Lactose', hint: 'lait, yogourt, crème, fromage frais',
    synonyms: ['lactose', 'intolérance au lactose', ...FODMAP],
    offTags: [],
    keywords: [
      'lactose', 'lait', 'milk', 'laitier', 'laitière', 'dairy', 'lactosérum', 'petit lait', 'whey', 'babeurre', 'buttermilk',
      'crème', 'cream', 'beurre', 'butter', 'yogourt', 'yaourt', 'yogurt', 'kéfir', 'kefir', 'fromage', 'cheese',
      'ricotta', 'cottage', 'mascarpone',
    ],
    // Order matters: "lait sans lactose" before "sans lactose".
    ignore: [...LAIT_IGNORE, 'lait sans lactose', 'lactose free milk', 'sans lactose', 'lactose free', 'sans produits laitiers'],
    weakTags: { tags: ['en:milk'], detail: 'lactose' },
  },
  {
    id: 'fructanes', group: 'fodmap', label: 'Fructanes', hint: 'blé, seigle, orge, oignon, ail',
    synonyms: ['fructane', 'fructans', ...FODMAP],
    offTags: [],
    keywords: [
      ...BLE_KEYWORDS, 'orge', 'barley', 'seigle', 'rye', 'oignon', 'onion', 'ail', 'garlic', 'aïoli', 'échalote', 'shallot',
      'poireau', 'leek', 'inuline', 'inulin', 'racine de chicorée', 'chicory root', 'fructo oligosaccharide', 'oligofructose',
      'artichaut', 'artichoke', 'topinambour', 'datte',
    ],
    // Garlic-infused oil is low in fructans: they don't dissolve in fat.
    ignore: [...BLE_IGNORE, 'huile infusée à l ail', 'huile à l ail', 'garlic infused oil', 'garlic oil'],
    weakTags: { tags: ['en:gluten'], detail: 'fructanes' },
    hidden: ['épice', 'spice', 'assaisonnement', 'seasoning', 'aromate', 'arôme', 'flavour', 'flavor', 'bouillon', 'broth'],
  },
  {
    id: 'gos', group: 'fodmap', label: 'GOS', hint: 'pois chiches, lentilles, haricots, cajou, pistache',
    synonyms: ['gos', 'galacto oligosaccharides', 'galactooligosaccharides', 'galactanes', ...FODMAP],
    offTags: [],
    keywords: [
      'pois', 'pea', 'chickpea', 'lentille', 'lentil', 'haricot', 'bean', 'fève', 'fava', 'soja', 'soya', 'soy', 'soybean',
      'cajou', 'cashew', 'pistache', 'pistachio', 'houmous', 'hummus', 'falafel',
    ],
    ignore: [
      'haricot vert', 'green bean', 'vanilla bean', 'cocoa bean', 'fève de cacao', 'coffee bean', 'jelly bean', 'fève tonka', 'tonka bean',
      'sauce soja', 'sauce soya', 'soy sauce', 'huile de soja', 'huile de soya', 'soybean oil', 'soy oil',
      'lécithine de soja', 'lécithine de soya', 'soy lecithin', 'soya lecithin', 'germe de soja', 'fève germée', 'bean sprout',
      'protéine de pois', 'pea protein', 'pois mange tout', 'snow pea', 'sugar snap pea',
    ],
  },
  {
    id: 'sorbitol', group: 'fodmap', label: 'Sorbitol', hint: 'pomme, poire, pêche, prune, E420',
    synonyms: ['sorbitol', 'e420', 'polyol', ...FODMAP],
    offTags: [],
    keywords: ['sorbitol', 'e420', ...SORBITOL_FRUITS],
    ignore: FRUIT_IGNORE,
    hidden: [...POLYOL_HIDDEN, ...FRUIT_JUICE],
  },
  {
    id: 'mannitol', group: 'fodmap', label: 'Mannitol', hint: 'champignon, chou-fleur, céleri, E421',
    synonyms: ['mannitol', 'e421', 'polyol', ...FODMAP],
    offTags: [],
    keywords: [
      'mannitol', 'e421', 'champignon', 'mushroom', 'shiitake', 'chou fleur', 'cauliflower', 'céleri', 'celery',
      'pastèque', 'melon d eau', 'watermelon', 'pois mange tout', 'snow pea', 'sugar snap', 'patate douce', 'sweet potato', 'butternut',
    ],
    ignore: [],
    hidden: POLYOL_HIDDEN,
  },
  {
    id: 'polyols', group: 'fodmap', label: 'Autres polyols', hint: 'xylitol, maltitol, isomalt, lactitol : gommes et bonbons sans sucre',
    synonyms: ['polyol', 'xylitol', 'maltitol', 'isomalt', 'lactitol', 'sucre alcool', 'sugar alcohol', ...FODMAP],
    offTags: [],
    keywords: [
      'xylitol', 'e967', 'maltitol', 'sirop de maltitol', 'maltitol syrup', 'e965', 'isomalt', 'e953', 'lactitol', 'e966',
      'polyglycitol', 'sirop de glucose hydrogéné', 'hydrogenated starch hydrolysate', 'e964', 'polyol',
    ],
    ignore: [],
    // Erythritol is usually well tolerated.
    weakKeywords: ['érythritol', 'erythritol', 'e968'],
    hidden: ['édulcorant', 'sweetener', 'sans sucre ajouté', 'sugar free'],
  },

  // --- Other intolerances -----------------------------------------------------
  {
    id: 'histamine', group: 'intolerance', label: 'Histamine', hint: 'fromages affinés, vin, poissons en conserve, charcuteries',
    synonyms: ['histamine', 'intolérance à l histamine', 'amines', 'amines biogènes', 'tyramine'],
    offTags: [],
    keywords: [
      'histamine', 'vin', 'wine', 'bière', 'beer', 'vinaigre', 'vinegar', 'sauce soja', 'sauce soya', 'soy sauce', 'miso', 'tempeh',
      'choucroute', 'sauerkraut', 'kimchi', 'kombucha', 'kéfir', 'kefir', 'anchois', 'anchovy', 'anchovies', 'sardine', 'thon', 'tuna',
      'maquereau', 'mackerel', 'hareng', 'herring', 'saumon fumé', 'smoked salmon', 'sauce de poisson', 'fish sauce',
      'salami', 'pepperoni', 'chorizo', 'saucisson', 'prosciutto', 'jambon cru',
      'parmesan', 'cheddar', 'gouda', 'emmental', 'gruyère', 'roquefort', 'fromage affiné', 'aged cheese',
    ],
    ignore: ['beurre de cacao', 'cocoa butter'],
    // Foods that release histamine or contain a little.
    weakKeywords: [
      'tomate', 'tomato', 'épinard', 'spinach', 'aubergine', 'eggplant', 'avocat', 'avocado', 'fraise', 'strawberry',
      'orange', 'citron', 'lemon', 'lime', 'pamplemousse', 'grapefruit', 'chocolat', 'chocolate', 'cacao', 'cocoa',
    ],
    hidden: ['fermenté', 'fermented', 'affiné', 'fumé', 'smoked', 'extrait de levure', 'yeast extract'],
  },
  {
    id: 'cafeine', group: 'intolerance', label: 'Caféine', hint: 'café, thé, cola, guarana, boissons énergisantes',
    synonyms: ['caféine', 'caffeine', 'excitant'],
    offTags: [],
    keywords: [
      'caféine', 'caffeine', 'café', 'coffee', 'espresso', 'expresso', 'thé noir', 'thé vert', 'black tea', 'green tea',
      'extrait de thé', 'tea extract', 'tea', 'matcha', 'guarana', 'maté', 'yerba mate', 'cola', 'kola', 'boisson énergisante', 'energy drink',
    ],
    // Decaf keeps very little.
    ignore: ['café décaféiné', 'décaféiné', 'decaffeinated coffee', 'decaffeinated', 'decaf', 'sans caféine', 'caffeine free', 'beurre de cacao', 'cocoa butter'],
    weakKeywords: ['chocolat', 'chocolate', 'cacao', 'cocoa'],
  },
  {
    id: 'glutamate', group: 'intolerance', label: 'Glutamate', hint: 'glutamate monosodique (E621), extrait de levure',
    synonyms: ['glutamate', 'msg', 'glutamate monosodique', 'monosodium glutamate', 'e621'],
    offTags: [],
    keywords: [
      'glutamate', 'msg', 'e620', 'e621', 'e622', 'e623', 'e624', 'e625',
      'protéine végétale hydrolysée', 'hydrolyzed vegetable protein', 'protéine hydrolysée', 'hydrolyzed protein',
    ],
    ignore: [],
    // Natural glutamate, in variable amounts.
    weakKeywords: [
      'extrait de levure', 'yeast extract', 'levure autolysée', 'autolyzed yeast', 'sauce soja', 'sauce soya', 'soy sauce',
      'sauce de poisson', 'fish sauce', 'parmesan', 'miso',
    ],
    hidden: ['assaisonnement', 'seasoning', 'bouillon', 'broth'],
  },
];

export const ALLERGEN_BY_ID = Object.fromEntries(ALLERGENS.map((a) => [a.id, a])) as Record<AllergenId, Allergen>;

/** Allergen name in the app language. */
export const allergenName = (id: AllergenId) => t(`allergens.${id}.label`);

/** Examples shown under the allergen name, in the app language. */
export const allergenHint = (id: AllergenId) => (ALLERGEN_BY_ID[id].hint === undefined ? undefined : t(`allergens.${id}.hint`));
