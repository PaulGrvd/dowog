// Static content: body zones, self-assessment tests and the exercise library.

export const ZONES = [
  { id: 'neck', label: 'Cou' },
  { id: 'shoulders', label: 'Épaules' },
  { id: 'thoracic', label: 'Haut du dos' },
  { id: 'wrists', label: 'Poignets' },
  { id: 'lowback', label: 'Bas du dos' },
  { id: 'hips', label: 'Fléchisseurs de hanche' },
  { id: 'glutes', label: 'Fessiers' },
  { id: 'hamstrings', label: 'Ischio-jambiers' },
  { id: 'quads', label: 'Quadriceps' },
  { id: 'adductors', label: 'Adducteurs' },
  { id: 'ankles', label: 'Mollets & chevilles' },
];

// One test per zone. levels[0] = very stiff (score 0) … levels[3] = very mobile (score 3).
export const TESTS = [
  {
    zone: 'neck',
    title: 'Rotation du cou',
    how: 'Assis, dos droit, épaules immobiles. Tourne la tête le plus loin possible d\'un côté, puis de l\'autre. Note le côté le plus raide.',
    levels: [
      'Je tourne à peine (moins de la moitié du chemin vers l\'épaule)',
      'Mon menton arrive à mi-chemin de l\'épaule',
      'Mon menton fait les trois quarts du chemin vers l\'épaule',
      'Mon menton arrive presque au-dessus de l\'épaule, sans effort',
    ],
  },
  {
    zone: 'shoulders',
    title: 'Mains dans le dos',
    how: 'Debout. Passe une main par-dessus l\'épaule, l\'autre par le bas du dos, et essaie de rapprocher les doigts. Teste les deux côtés, note le plus raide.',
    levels: [
      'Mes mains restent très éloignées (plus d\'une main d\'écart)',
      'Il manque quelques centimètres',
      'Mes doigts se touchent',
      'Mes doigts s\'accrochent ou se chevauchent',
    ],
  },
  {
    zone: 'thoracic',
    title: 'Rotation du buste',
    how: 'Assis sur une chaise, genoux serrés, bras croisés sur la poitrine. Tourne le buste sans bouger le bassin.',
    levels: [
      'Je tourne très peu, mes épaules bougent à peine',
      'Mes épaules tournent d\'environ 30° (un tiers du chemin vers le profil)',
      'Mes épaules tournent d\'environ 45° (à mi-chemin du profil)',
      'Mes épaules tournent de 60° ou plus',
    ],
  },
  {
    zone: 'wrists',
    title: 'Appui sur les poignets',
    how: 'À quatre pattes, mains à plat, doigts vers l\'avant, coudes tendus. Avance doucement les épaules au-dessus puis au-delà des poignets.',
    levels: [
      'Poser les paumes à plat est déjà inconfortable',
      'Paumes à plat, mais mes épaules restent en arrière des poignets',
      'Mes épaules arrivent au-dessus des poignets',
      'Mes épaules dépassent nettement les poignets, paumes à plat',
    ],
  },
  {
    zone: 'lowback',
    title: 'Enroulement assis',
    how: 'Assis sur une chaise, pieds écartés à plat. Laisse le buste s\'enrouler vers l\'avant entre les genoux, bras relâchés vers le sol.',
    levels: [
      'Mes mains s\'arrêtent aux genoux ou aux tibias, le dos tire fort',
      'Mes doigts arrivent aux chevilles',
      'Mes doigts touchent le sol',
      'Mes paumes se posent à plat au sol, sans tension',
    ],
  },
  {
    zone: 'hips',
    title: 'Fente basse',
    how: 'Un genou au sol, l\'autre pied devant. Serre la fesse arrière, garde le buste droit et avance le bassin. Note le côté le plus raide.',
    levels: [
      'Ça tire fort devant la hanche avant même d\'avancer le bassin',
      'J\'avance un peu le bassin, la tension est forte',
      'J\'avance bien le bassin, la tension est modérée',
      'Mon bassin descend bas et loin, sans cambrer, facilement',
    ],
  },
  {
    zone: 'glutes',
    title: 'Figure 4 assise',
    how: 'Assis sur une chaise, pose une cheville sur le genou opposé et laisse descendre le genou levé. Note le côté le plus raide.',
    levels: [
      'Mon genou reste haut, proche de la poitrine',
      'Mon tibia est à environ 45° de l\'horizontale',
      'Mon tibia est presque horizontal',
      'Tibia horizontal, et je peux pencher le buste en avant dos droit',
    ],
  },
  {
    zone: 'hamstrings',
    title: 'Flexion avant debout',
    how: 'Debout, pieds joints, jambes tendues. Penche-toi en avant et laisse descendre les mains.',
    levels: [
      'Mes mains s\'arrêtent aux genoux ou en haut des tibias',
      'Mes mains atteignent les chevilles',
      'Mes doigts touchent le sol',
      'Mes paumes sont à plat au sol',
    ],
  },
  {
    zone: 'quads',
    title: 'Talon-fesse',
    how: 'Allongé sur le ventre, attrape une cheville et amène le talon vers la fesse, bassin plaqué au sol. Note le côté le plus raide.',
    levels: [
      'Je n\'attrape pas ma cheville, ou le talon reste très loin',
      'Il reste une main d\'écart entre le talon et la fesse',
      'Le talon touche la fesse, avec une forte tension',
      'Le talon touche la fesse facilement, bassin au sol',
    ],
  },
  {
    zone: 'adductors',
    title: 'Papillon',
    how: 'Assis, dos droit, plantes de pieds jointes près du bassin. Laisse tomber les genoux sur les côtés sans appuyer.',
    levels: [
      'Mes genoux sont plus hauts que mes hanches',
      'Mes genoux sont à mi-hauteur',
      'Mes genoux sont à un poing du sol',
      'Mes genoux touchent presque le sol',
    ],
  },
  {
    zone: 'ankles',
    title: 'Genou au mur',
    how: 'Face à un mur, un pied devant. Fléchis le genou pour toucher le mur sans décoller le talon, puis recule le pied tant que tu y arrives. Note le côté le plus raide.',
    levels: [
      'Orteils à moins de 5 cm du mur (trois doigts)',
      'Orteils à 5–9 cm du mur (jusqu\'à la largeur de la main)',
      'Orteils à 9–12 cm du mur (la main plus deux doigts)',
      'Orteils à plus de 12 cm du mur',
    ],
  },
];

// pos: debout | genoux | assis | sol — used to order a session with few position changes.
// sec: hold time (per side when sides is true). level: 1 easy … 3 demanding.
// also: secondary zones. video: optional pinned URL (defaults to a YouTube search).
const E = (id, name, zone, pos, sides, sec, level, cues, also = []) => ({
  id, name, zone, pos, sides, sec, level, cues, also,
});

export const EXERCISES = [
  // Cou
  E('neck-tilt', 'Inclinaison latérale du cou', 'neck', 'assis', true, 45, 1, 'Oreille vers l\'épaule, la main pose son poids sur la tête sans tirer. L\'épaule opposée descend vers le sol.'),
  E('neck-rot', 'Rotation du cou assistée', 'neck', 'assis', true, 45, 1, 'Tourne la tête jusqu\'à la première tension, puis accompagne du bout des doigts sur le menton, sans forcer. Épaules basses.'),
  E('neck-levator', 'Nez vers l\'aisselle', 'neck', 'assis', true, 45, 1, 'Tourne la tête de 45°, puis plonge le nez vers l\'aisselle. La main guide doucement l\'arrière du crâne.'),
  E('neck-flex', 'Flexion du cou, mains derrière la tête', 'neck', 'assis', false, 60, 1, 'Menton vers la poitrine, pose les mains sans tirer : leur seul poids suffit. Arrête en cas de vertige ou de fourmillements.'),
  E('neck-scalene', 'Étirement des scalènes', 'neck', 'assis', true, 45, 2, 'Main à plat sous la clavicule pour fixer la peau. Incline la tête à l\'opposé puis lève à peine le menton. Arrête en cas de vertige ou de fourmillements.'),

  // Épaules
  E('sh-cross', 'Bras croisé devant la poitrine', 'shoulders', 'debout', true, 45, 1, 'Amène le bras tendu devant toi et tire-le vers la poitrine avec l\'autre avant-bras. L\'épaule reste basse.'),
  E('sh-pec-wall', 'Pectoraux au mur', 'shoulders', 'debout', true, 60, 1, 'Avant-bras contre un mur ou un montant de porte, coude à hauteur d\'épaule. Tourne le buste à l\'opposé.'),
  E('sh-triceps', 'Triceps au-dessus de la tête', 'shoulders', 'debout', true, 45, 1, 'Main entre les omoplates, l\'autre main pousse le coude vers l\'arrière. Côtes rentrées, ne cambre pas.'),
  E('sh-puppy', 'Posture du chiot', 'shoulders', 'genoux', false, 90, 1, 'À quatre pattes, hanches au-dessus des genoux, avance les mains et laisse fondre la poitrine vers le sol.', ['thoracic']),
  E('sh-chair-prayer', 'Prière sur chaise', 'shoulders', 'genoux', false, 90, 2, 'À genoux, coudes posés sur une chaise, mains jointes derrière la nuque. Laisse descendre la poitrine entre les bras.', ['thoracic']),
  E('sh-clasp-fold', 'Mains jointes dans le dos, penché', 'shoulders', 'debout', false, 60, 2, 'Entrelace les doigts dans le dos, penche-toi en avant genoux souples et laisse les bras basculer vers l\'avant.'),
  E('sh-sleeper', 'Sleeper stretch', 'shoulders', 'sol', true, 60, 2, 'Allongé sur le côté, bras du dessous à 90°. L\'autre main abaisse doucement l\'avant-bras vers le sol. Arrête si ça pince devant l\'épaule.'),
  E('sh-ext-seated', 'Extension d\'épaules assis', 'shoulders', 'assis', false, 60, 3, 'Assis au sol, mains à plat derrière toi, doigts vers l\'arrière. Glisse le bassin vers l\'avant, poitrine ouverte.'),

  // Haut du dos
  E('th-openbook', 'Livre ouvert', 'thoracic', 'sol', true, 60, 1, 'Allongé sur le côté, genoux pliés. Ouvre le bras du dessus vers l\'arrière en suivant la main du regard.'),
  E('th-thread', 'Enfiler l\'aiguille', 'thoracic', 'genoux', true, 60, 1, 'À quatre pattes, glisse un bras sous l\'autre jusqu\'à poser l\'épaule et la tempe au sol.', ['shoulders']),
  E('th-catcow', 'Chat-vache lent', 'thoracic', 'genoux', false, 90, 1, 'À quatre pattes, alterne dos rond et dos creux très lentement, vertèbre par vertèbre, au rythme du souffle.', ['lowback']),
  E('th-twist-seated', 'Torsion assise', 'thoracic', 'assis', true, 60, 1, 'Assis, une jambe croisée par-dessus l\'autre. Grandis-toi à l\'inspiration, tourne à l\'expiration.', ['lowback']),
  E('th-ext-chair', 'Extension sur dossier', 'thoracic', 'assis', false, 90, 2, 'Sur une chaise stable, haut du dos contre le dossier, mains derrière la nuque. Enroule le haut du dos en arrière, côtes rentrées.'),
  E('th-quad-rot', 'Rotation à quatre pattes', 'thoracic', 'genoux', true, 60, 2, 'À quatre pattes, une main à la nuque. Ouvre le coude vers le plafond et reste en fin de course.'),

  // Poignets
  E('wr-flexors', 'Fléchisseurs du poignet', 'wrists', 'debout', true, 45, 1, 'Bras tendu devant toi, paume vers l\'avant et doigts vers le haut, comme pour dire stop. L\'autre main ramène les doigts vers toi.'),
  E('wr-extensors', 'Extenseurs du poignet', 'wrists', 'debout', true, 45, 1, 'Bras tendu, paume vers le sol, poing fermé. L\'autre main fléchit le poignet vers toi.'),
  E('wr-prayer', 'Prière', 'wrists', 'debout', false, 60, 1, 'Paumes jointes devant la poitrine, descends les mains en gardant les paumes collées, coudes écartés.'),
  E('wr-quad-rev', 'Poignets à quatre pattes, doigts vers soi', 'wrists', 'genoux', false, 60, 2, 'À quatre pattes, paumes à plat, doigts tournés vers les genoux. Recule les fesses vers les talons.'),
  E('wr-quad-back', 'Dos des mains au sol', 'wrists', 'genoux', false, 45, 3, 'À quatre pattes, dos des mains au sol, doigts vers les genoux. Mets du poids très progressivement.'),

  // Bas du dos
  E('lb-child', 'Posture de l\'enfant', 'lowback', 'genoux', false, 90, 1, 'Fesses vers les talons, bras allongés devant, front au sol. Respire dans le bas du dos.'),
  E('lb-knees-chest', 'Genoux à la poitrine', 'lowback', 'sol', false, 60, 1, 'Sur le dos, attrape les deux genoux et ramène-les vers la poitrine. Le sacrum reste lourd au sol.'),
  E('lb-twist', 'Torsion allongée', 'lowback', 'sol', true, 60, 1, 'Sur le dos, un genou traverse le corps vers le sol. Les deux épaules restent posées, regard à l\'opposé.', ['glutes']),
  E('lb-sphinx', 'Sphinx', 'lowback', 'sol', false, 60, 1, 'Sur le ventre, en appui sur les avant-bras, coudes sous les épaules. Fessiers relâchés, nuque longue.'),
  E('lb-ql', 'Enfant latéral', 'lowback', 'genoux', true, 45, 2, 'En posture de l\'enfant, marche les deux mains d\'un côté et allonge tout le flanc opposé.'),
  E('lb-cobra', 'Cobra', 'lowback', 'sol', false, 45, 2, 'Sur le ventre, pousse dans les mains pour décoller la poitrine. Bassin au sol, épaules loin des oreilles.'),
  E('lb-ragdoll', 'Enroulement debout relâché', 'lowback', 'debout', false, 60, 2, 'Debout, genoux fléchis, laisse le buste pendre sur les cuisses, mains aux coudes opposés. Tête lourde.', ['hamstrings']),

  // Fléchisseurs de hanche
  E('hip-lunge', 'Fente basse, genou au sol', 'hips', 'genoux', true, 60, 1, 'Genou arrière au sol, serre la fesse arrière et rentre le bassin avant d\'avancer. Buste droit.'),
  E('hip-standing', 'Fente debout, bassin rentré', 'hips', 'debout', true, 45, 1, 'Petite fente debout, talon arrière levé. Serre la fesse arrière et bascule le bassin sous toi.'),
  E('hip-thomas', 'Psoas au bord du lit', 'hips', 'sol', true, 60, 1, 'Allongé au bord d\'un lit ou d\'un banc, un genou tenu contre la poitrine, l\'autre jambe pend dans le vide.'),
  E('hip-lunge-reach', 'Fente basse, bras levé incliné', 'hips', 'genoux', true, 60, 2, 'En fente basse, lève le bras du côté du genou posé et incline le buste à l\'opposé.'),
  E('hip-lizard', 'Lézard', 'hips', 'genoux', true, 60, 2, 'Grande fente, les deux mains à l\'intérieur du pied avant. Descends sur les avant-bras si possible.', ['adductors']),
  E('hip-couch', 'Couch stretch', 'hips', 'genoux', true, 90, 3, 'Genou au pied d\'un mur ou d\'un canapé, tibia à la verticale. Redresse le buste, fesse serrée.', ['quads']),

  // Fessiers
  E('gl-fig4', 'Figure 4 allongée', 'glutes', 'sol', true, 60, 1, 'Sur le dos, cheville sur le genou opposé. Attrape la cuisse du dessous et ramène le tout vers toi.'),
  E('gl-fig4-chair', 'Figure 4 sur chaise', 'glutes', 'assis', true, 60, 1, 'Assis, cheville sur le genou opposé. Dos droit, penche le buste vers l\'avant depuis les hanches.'),
  E('gl-knee-cross', 'Genou vers l\'épaule opposée', 'glutes', 'sol', true, 45, 1, 'Sur le dos, tire un genou en diagonale vers l\'épaule opposée. L\'autre jambe reste allongée.'),
  E('gl-pigeon', 'Pigeon', 'glutes', 'sol', true, 90, 3, 'Jambe avant pliée, talon près du bassin, jambe arrière allongée. Descends le buste. Aucune douleur au genou : sinon reviens à la figure 4.'),
  E('gl-9090', '90/90 penché en avant', 'glutes', 'assis', true, 60, 2, 'Assis, jambe avant et jambe arrière pliées à 90°. Dos droit, avance le nombril au-dessus du tibia avant.'),
  E('gl-shoelace', 'Lacet, genoux empilés', 'glutes', 'assis', true, 60, 3, 'Assis, croise les jambes jusqu\'à empiler les genoux, pieds de chaque côté. Penche-toi en avant.'),

  // Ischio-jambiers
  E('hs-supine', 'Jambe levée allongé', 'hamstrings', 'sol', true, 60, 1, 'Sur le dos, attrape une jambe (ou passe une serviette sous le pied) et tends le genou vers le plafond.'),
  E('hs-fold-soft', 'Flexion avant, genoux souples', 'hamstrings', 'debout', false, 60, 1, 'Debout, plie les genoux pour poser le ventre sur les cuisses, puis tends-les peu à peu sans décoller le ventre.'),
  E('hs-janu', 'Pince sur une jambe', 'hamstrings', 'assis', true, 60, 1, 'Assis, une jambe tendue, l\'autre pied contre la cuisse. Penche-toi dos long vers le pied tendu.'),
  E('hs-half-split', 'Demi-grand écart', 'hamstrings', 'genoux', true, 60, 2, 'À genoux, tends une jambe devant, talon au sol. Recule les hanches, dos plat, buste vers la cuisse.'),
  E('hs-seated-fold', 'Pince assise', 'hamstrings', 'assis', false, 90, 2, 'Assis jambes tendues, bascule le bassin vers l\'avant et allonge le buste vers les pieds.'),
  E('hs-pyramid', 'Pyramide', 'hamstrings', 'debout', true, 45, 2, 'Un pied devant l\'autre, jambes tendues, hanches de face. Penche le buste sur la jambe avant.'),
  E('hs-wide-fold', 'Flexion avant jambes écartées', 'hamstrings', 'debout', false, 60, 2, 'Pieds très écartés et parallèles, penche-toi dos long et pose les mains au sol.', ['adductors']),
  E('hs-front-split', 'Préparation au grand écart', 'hamstrings', 'genoux', true, 60, 3, 'Depuis le demi-grand écart, laisse glisser le talon avant. Mains sur des supports, hanches de face.', ['hips']),

  // Quadriceps
  E('qd-standing', 'Talon-fesse debout', 'quads', 'debout', true, 45, 1, 'Debout, attrape une cheville et amène le talon à la fesse. Genoux serrés, bassin rentré.'),
  E('qd-side', 'Quadriceps allongé sur le côté', 'quads', 'sol', true, 60, 1, 'Sur le côté, attrape la cheville du dessus et tire le genou vers l\'arrière sans cambrer.'),
  E('qd-prone', 'Talon-fesse sur le ventre', 'quads', 'sol', true, 60, 1, 'Sur le ventre, attrape une cheville et rapproche le talon de la fesse. Le bassin reste plaqué.'),
  E('qd-lunge-grab', 'Fente basse, pied arrière attrapé', 'quads', 'genoux', true, 45, 2, 'En fente basse, plie la jambe arrière et attrape le pied. Buste droit, bassin en avant.', ['hips']),
  E('qd-hero', 'Posture du héros', 'quads', 'genoux', false, 60, 3, 'À genoux, assieds-toi entre les talons (ou sur un coussin). Dos droit, genoux serrés. Arrête si un genou tire.', ['ankles']),
  E('qd-hero-reclined', 'Héros incliné', 'quads', 'genoux', false, 60, 3, 'Depuis le héros, descends en arrière sur les mains, puis les coudes. Les genoux restent au sol. Arrête si un genou ou le bas du dos tire.', ['hips']),

  // Adducteurs
  E('ad-butterfly', 'Papillon', 'adductors', 'assis', false, 90, 1, 'Assis, plantes de pieds jointes. Dos droit, laisse le poids des jambes ouvrir les hanches.'),
  E('ad-kneeling', 'Adducteur à genoux, jambe sur le côté', 'adductors', 'genoux', true, 60, 1, 'À quatre pattes, tends une jambe sur le côté, pied à plat. Recule les fesses vers l\'arrière.'),
  E('ad-wall', 'Jambes écartées au mur', 'adductors', 'sol', false, 120, 1, 'Sur le dos, fesses contre un mur, jambes tendues en l\'air. Laisse-les s\'ouvrir sous leur propre poids.'),
  E('ad-frog', 'Grenouille', 'adductors', 'genoux', false, 90, 2, 'Sur les avant-bras, genoux très écartés, pieds dans l\'axe des genoux. Recule doucement le bassin.'),
  E('ad-cossack', 'Fente latérale tenue', 'adductors', 'debout', true, 45, 2, 'Pieds très écartés, descends sur une jambe, l\'autre reste tendue, orteils vers le haut.'),
  E('ad-straddle', 'Écart assis, penché en avant', 'adductors', 'assis', false, 90, 2, 'Assis jambes écartées, mains devant. Avance le buste dos long, rotules vers le plafond.', ['hamstrings']),
  E('ad-happy-baby', 'Bébé heureux', 'adductors', 'sol', false, 60, 1, 'Sur le dos, attrape l\'extérieur des pieds, genoux vers les aisselles, tibias à la verticale. Le bas du dos reste au sol.', ['glutes', 'lowback']),
  E('ad-supine-butterfly', 'Papillon allongé', 'adductors', 'sol', false, 90, 1, 'Sur le dos, plantes de pieds jointes, laisse les genoux tomber de chaque côté. Un coussin sous chaque genou si ça tire trop.', ['hips']),
  E('ad-half-frog', 'Demi-grenouille à plat ventre', 'adductors', 'sol', true, 60, 1, 'À plat ventre, remonte un genou sur le côté à hauteur de hanche, plié à 90°. Laisse le bassin s\'alourdir vers le sol.', ['glutes']),
  E('ad-deep-squat', 'Squat profond, genoux écartés', 'adductors', 'debout', false, 60, 2, 'Accroupi, talons au sol (cale-les si besoin). Paumes jointes, les coudes repoussent les genoux vers l\'extérieur, dos long.', ['hips', 'ankles']),
  E('ad-straddle-side', 'Écart assis, vers une jambe', 'adductors', 'assis', true, 60, 3, 'Assis jambes écartées, tourne le buste vers une jambe et allonge-toi dessus.', ['hamstrings']),

  // Mollets & chevilles
  E('an-calf-wall', 'Mollet au mur, jambe tendue', 'ankles', 'debout', true, 45, 1, 'Mains au mur, une jambe loin derrière, genou tendu, talon ancré au sol. Avance le bassin.'),
  E('an-soleus', 'Soléaire, genou fléchi', 'ankles', 'debout', true, 45, 1, 'Même position que le mollet au mur, mais plie le genou arrière en gardant le talon au sol.'),
  E('an-step', 'Talon dans le vide', 'ankles', 'debout', true, 45, 1, 'Avant du pied sur une marche, laisse le talon descendre dans le vide. Tiens-toi à un appui.'),
  E('an-knee-wall', 'Genou vers le mur', 'ankles', 'genoux', true, 60, 1, 'En fente basse, pousse le genou avant loin devant les orteils, talon collé au sol.'),
  E('an-squat', 'Squat profond tenu', 'ankles', 'debout', false, 90, 2, 'Accroupi, talons au sol (tiens un appui si besoin). Les coudes écartent les genoux, dos long.', ['hips']),
  E('an-downdog', 'Chien tête en bas', 'ankles', 'genoux', false, 60, 2, 'Mains et pieds au sol, hanches hautes. Pédale lentement pour enfoncer un talon après l\'autre.', ['hamstrings']),
  E('an-toes', 'Assis sur les talons, orteils retournés', 'ankles', 'genoux', false, 45, 2, 'À genoux, orteils retournés au sol, assieds-toi sur les talons. Dose avec les mains au sol.'),
];

// Sports for activation sessions: how much each zone matters before that sport.
// zones: what the sport asks of each zone (3 = a lot). info: why, in a few lines.
export const SPORTS = [
  {
    id: 'crossfit', label: 'CrossFit',
    zones: { ankles: 3, hips: 3, shoulders: 3, thoracic: 3, wrists: 2, adductors: 2, glutes: 2, hamstrings: 2, quads: 1, lowback: 1 },
    info: [
      'Haltérophilie, gymnastique et cardio dans la même séance : il faut de l\'amplitude partout à la fois.',
      'Squat profond et réception d\'épaulé : chevilles, hanches et adducteurs. Barre au-dessus de la tête : épaules et haut du dos. Position de rack : poignets.',
      'Quand une zone manque d\'amplitude, une autre compense, le plus souvent le bas du dos.',
    ],
  },
  {
    id: 'running', label: 'Course',
    zones: { ankles: 3, hips: 3, hamstrings: 3, glutes: 3, quads: 2, adductors: 1, lowback: 1, thoracic: 1 },
    info: [
      'Le même geste répété des milliers de fois, dans une amplitude modeste.',
      'Des fléchisseurs de hanche souples laissent la jambe partir vers l\'arrière ; la cheville amortit l\'appui puis restitue l\'élan.',
      'Ischio-jambiers et fessiers travaillent à chaque foulée : c\'est là que les raideurs s\'installent avec le volume.',
    ],
  },
  {
    id: 'golf', label: 'Golf',
    zones: { thoracic: 3, glutes: 3, shoulders: 3, hips: 2, wrists: 2, lowback: 2, hamstrings: 2, neck: 1 },
    info: [
      'Une rotation rapide, toujours du même côté.',
      'Elle doit venir du haut du dos et des hanches (rotation interne et externe). Si elles sont limitées, le bas du dos tourne à leur place.',
      'En haut du backswing, l\'épaule arrière part en rotation externe et le bras avant croise la poitrine.',
    ],
  },
  {
    id: 'cycling', label: 'Vélo',
    zones: { hips: 3, quads: 3, glutes: 2, hamstrings: 2, ankles: 2, lowback: 2, thoracic: 2, neck: 1, shoulders: 1 },
    info: [
      'Une position fléchie tenue longtemps : hanches fermées, dos arrondi, nuque relevée.',
      'Fléchisseurs de hanche et quadriceps travaillent raccourcis ; ischio-jambiers et fessiers décident de la bascule du bassin sur la selle.',
      'Haut du dos et cou encaissent la position : les mobiliser soulage les longues sorties.',
    ],
  },
  {
    id: 'hyrox', label: 'Hyrox',
    zones: { ankles: 3, hips: 3, glutes: 2, hamstrings: 2, quads: 2, shoulders: 2, thoracic: 2, adductors: 1, lowback: 1 },
    info: [
      '8 km de course coupés par 8 ateliers : des gestes simples, répétés sous fatigue.',
      'Fentes et wall balls demandent hanches, adducteurs et chevilles ; la course, des fléchisseurs de hanche et des mollets souples.',
      'Traîneau, rameur et wall balls sollicitent épaules et haut du dos.',
    ],
  },
];

// Measures a user can bring from elsewhere, in % of the full range. zone: the Dowog zone each one informs.
export const MEASURES = [
  { id: 'shoulders', label: 'Épaules', parts: [
    { id: 'sh-int', label: 'Rotation interne', sides: true, zone: 'shoulders' },
    { id: 'sh-ext', label: 'Rotation externe', sides: true, zone: 'shoulders' },
  ] },
  { id: 'overhead', label: 'Bras levés', parts: [
    { id: 'oh-flex', label: 'Flexion', sides: true, zone: 'shoulders' },
    { id: 'oh-squat', label: 'Squat bras levés', sides: false, zone: 'thoracic' },
  ] },
  { id: 'thorax', label: 'Thorax', parts: [{ id: 'th-rot', label: 'Rotation', sides: true, zone: 'thoracic' }] },
  { id: 'hips', label: 'Hanches', parts: [
    { id: 'hp-ext', label: 'Rotation externe', sides: true, zone: 'glutes' },
    { id: 'hp-flex', label: 'Flexion', sides: true, zone: 'glutes' },
    { id: 'hp-abd', label: 'Abduction', sides: false, zone: 'adductors' },
  ] },
  { id: 'posterior', label: 'Chaîne postérieure', parts: [{ id: 'post', label: 'Souplesse', sides: true, zone: 'hamstrings' }] },
  { id: 'ankles', label: 'Chevilles', parts: [{ id: 'an-flex', label: 'Flexion', sides: true, zone: 'ankles' }] },
];

// Activation: dynamic moves done continuously for `sec` (per side when sides is true).
const A = (id, name, zone, pos, sides, sec, cues, also = []) => ({
  id, name, zone, pos, sides, sec, level: 1, cues, also, dyn: true,
});

export const ACTIVATIONS = [
  A('act-neck-arcs', 'Demi-cercles de la tête', 'neck', 'debout', false, 30, 'Menton vers la poitrine, dessine lentement un demi-cercle d\'une épaule à l\'autre. Ne passe pas par l\'arrière.'),
  A('act-neck-turns', 'Rotations lentes de la tête', 'neck', 'debout', false, 20, 'Regarde loin par-dessus une épaule, puis l\'autre, sans à-coup. Les épaules restent basses.'),
  A('act-arm-circles', 'Cercles de bras', 'shoulders', 'debout', false, 30, 'Grands cercles bras tendus, vers l\'avant puis vers l\'arrière à mi-temps. Les côtes ne s\'ouvrent pas.'),
  A('act-pass-through', 'Passages d\'épaules au bâton', 'shoulders', 'debout', false, 30, 'Bâton ou serviette tenu large, bras tendus. Passe-le au-dessus de la tête jusque derrière le dos, et reviens.', ['thoracic']),
  A('act-scap-pushup', 'Pompes scapulaires', 'shoulders', 'genoux', false, 30, 'En planche ou à quatre pattes, coudes tendus. Laisse la poitrine descendre entre les omoplates, puis repousse le sol.'),
  A('act-trunk-twist', 'Rotations du buste debout', 'thoracic', 'debout', false, 30, 'Bras croisés ou bâton sur les épaules, bassin de face. Tourne le buste d\'un côté puis de l\'autre, de plus en plus loin.', ['lowback']),
  A('act-quad-rot', 'Rotations à quatre pattes', 'thoracic', 'genoux', true, 20, 'Une main à la nuque. Amène le coude vers le poignet opposé, puis ouvre-le vers le plafond en suivant du regard.'),
  A('act-wrist-circles', 'Cercles de poignets', 'wrists', 'debout', false, 30, 'Doigts entrelacés, dessine des cercles amples dans un sens puis dans l\'autre.'),
  A('act-wrist-rocks', 'Bascules de poignets', 'wrists', 'genoux', false, 30, 'À quatre pattes, paumes à plat. Avance les épaules au-delà des poignets, reviens, puis décris de petits cercles.'),
  A('act-catcow', 'Chat-vache rythmé', 'lowback', 'genoux', false, 30, 'À quatre pattes, enchaîne dos rond et dos creux au rythme du souffle, sans forcer les fins de course.', ['thoracic']),
  A('act-side-bends', 'Inclinaisons latérales', 'lowback', 'debout', false, 30, 'Un bras au-dessus de la tête, incline-toi à l\'opposé, puis change. Reste dans un plan, sans tourner le buste.'),
  A('act-lunge-twist', 'Grande fente avec rotation', 'hips', 'genoux', true, 30, 'Grande fente, main opposée au sol. Coude intérieur vers le sol, puis ouvre le bras vers le plafond. Répète.', ['thoracic', 'hamstrings']),
  A('act-hip-circles', 'Cercles de hanche à quatre pattes', 'hips', 'genoux', true, 20, 'À quatre pattes, décolle un genou et dessine de grands cercles lents avec la hanche. Le dos ne bouge pas.', ['glutes']),
  A('act-hip-gate', 'Ouvertures de hanche debout', 'hips', 'debout', false, 30, 'Monte un genou devant toi, ouvre-le sur le côté, repose. Alterne les jambes, puis fais le chemin inverse à mi-temps. Bassin de face.', ['adductors', 'glutes']),
  A('act-high-knees', 'Montées de genoux en marchant', 'hips', 'debout', false, 30, 'Sur place, monte un genou haut, attrape-le une seconde contre la poitrine, puis l\'autre. Reste grand.', ['glutes']),
  A('act-bridge', 'Pont fessier', 'glutes', 'sol', false, 30, 'Sur le dos, pieds à plat. Monte le bassin en serrant les fessiers, tiens une seconde, redescends.'),
  A('act-fire-hydrant', 'Levés de genou sur le côté', 'glutes', 'genoux', true, 20, 'À quatre pattes, lève un genou plié sur le côté jusqu\'à hauteur de hanche, sans tourner le bassin, puis redescends.', ['hips']),
  A('act-9090-switch', 'Bascules 90/90', 'glutes', 'assis', false, 40, 'Assis, genoux pliés, pieds écartés. Laisse tomber les deux genoux d\'un côté, puis de l\'autre, buste droit.', ['hips']),
  A('act-leg-swing', 'Balancements de jambe avant-arrière', 'hamstrings', 'debout', true, 20, 'En appui sur une jambe (tiens-toi si besoin), balance l\'autre d\'avant en arrière, de plus en plus haut.', ['hips']),
  A('act-inchworm', 'Chenille', 'hamstrings', 'debout', false, 40, 'Mains au sol, marche avec les mains jusqu\'à la planche, puis ramène les pieds vers les mains, jambes presque tendues.', ['shoulders']),
  A('act-good-morning', 'Good morning sans charge', 'hamstrings', 'debout', false, 30, 'Mains à la nuque, genoux souples. Recule les hanches, buste vers l\'horizontale dos plat, puis redresse-toi.', ['lowback']),
  A('act-reverse-lunge', 'Fentes arrière alternées', 'quads', 'debout', false, 40, 'Recule un pied, descends le genou près du sol, bassin rentré, puis reviens et change de jambe.', ['hips', 'glutes']),
  A('act-heel-pull', 'Talon-fesse en marchant', 'quads', 'debout', false, 30, 'Sur place, attrape une cheville et amène le talon à la fesse une seconde, puis l\'autre. Genoux serrés.'),
  A('act-side-swing', 'Balancements de jambe latéraux', 'adductors', 'debout', true, 20, 'Face à un appui, balance une jambe de côté puis devant l\'autre, comme un pendule.', ['glutes']),
  A('act-frog-rocks', 'Grenouille dynamique', 'adductors', 'genoux', false, 30, 'Genoux très écartés, mains au sol. Recule les fesses vers les talons, puis reviens vers l\'avant, en rythme.', ['hips']),
  A('act-squat-open', 'Squat profond, ouvertures de genoux', 'adductors', 'debout', false, 30, 'Accroupi, talons au sol. Avec les coudes, repousse un genou vers l\'extérieur, puis l\'autre, buste haut.', ['hips', 'ankles']),
  A('act-cossack', 'Squats cosaques alternés', 'adductors', 'debout', false, 40, 'Pieds très écartés, descends sur une jambe puis glisse sur l\'autre. Talon de la jambe pliée au sol.', ['hips', 'ankles']),
  A('act-squat-pry', 'Squat profond, bascules', 'ankles', 'debout', false, 40, 'Accroupi, talons au sol. Transfère le poids d\'un pied à l\'autre en poussant le genou loin devant les orteils.', ['hips', 'adductors']),
  A('act-ankle-rocks', 'Bascules de cheville en fente', 'ankles', 'genoux', true, 20, 'Un genou au sol. Pousse le genou avant loin devant les orteils, talon collé, puis reviens. Répète.'),
  A('act-pedal-dog', 'Pédalage en chien tête en bas', 'ankles', 'genoux', false, 30, 'Mains et pieds au sol, hanches hautes. Enfonce un talon puis l\'autre, en rythme.', ['hamstrings']),
  A('act-pogo', 'Petits sauts sur place', 'ankles', 'debout', false, 20, 'Petits rebonds jambes presque tendues, sur l\'avant du pied. Les talons effleurent le sol.'),
];

// Squatting deep with flat heels is out of reach for a very stiff zone.
for (const id of ['act-squat-pry', 'act-squat-open', 'act-cossack']) ACTIVATIONS.find((a) => a.id === id).level = 2;

// What an exercise needs besides the floor.
export const GEAR = {
  'neck-flex': 'chaise', 'th-ext-chair': 'chaise', 'gl-fig4-chair': 'chaise', 'sh-chair-prayer': 'chaise',
  'hip-thomas': 'lit ou banc', 'an-step': 'marche', 'act-pass-through': 'bâton',
  'sh-pec-wall': 'mur', 'hip-couch': 'mur', 'ad-wall': 'mur', 'an-calf-wall': 'mur', 'an-soleus': 'mur', 'an-knee-wall': 'mur',
};

export const ALL_EXERCISES = [...EXERCISES, ...ACTIVATIONS];

