function generarNombreBacteria() {

  const visuales = [
    "Lumi",
    "Fulgo",
    "Chromo",
    "Aurora",
    "Halo",
    "Nebula",
    "Prisma",
    "Spectra",
    "Irides",
    "Corona",
    "Flamma",
    "Pyra",
    "Electra",
    "Vitra",
    "Nexa",
    "Nova",
    "Solar",
    "Luna",
    "Astra",
    "Cosma"
  ];

  const formas = [
    "Orbi",
    "Radi",
    "Spira",
    "Unda",
    "Fila",
    "Denti",
    "Acule",
    "Tricho",
    "Ramo",
    "Stella",
    "Symetra",
    "Corona",
    "Loba",
    "Macro",
    "Micro",
    "Multi",
    "Hexa",
    "Octa",
    "Delta",
    "Arcu"
  ];

  const movimiento = [
    "Velo",
    "Flux",
    "Moti",
    "Oscilla",
    "Vibra",
    "Drifta",
    "Gyra",
    "Pulsi",
    "Rota",
    "Flucta",
    "Tremula",
    "Nuta",
    "Cycla",
    "Swaya"
  ];

  const organicos = [
    "Bio",
    "Phyto",
    "Zoo",
    "Cyto",
    "Plasma",
    "Proto",
    "Muta",
    "Myco",
    "Cella",
    "Micro",
    "Organo",
    "Geno",
    "Morpho",
    "Vivo"
  ];

  const generos = [
    "bacter",
    "coccus",
    "myces",
    "phora",
    "monas",
    "plasma",
    "cella",
    "spira",
    "phyta",
    "cyta",
    "droma",
    "tricha",
    "vora",
    "nema",
    "zoon"
  ];

  const especies = [
    "radiata",
    "spiralis",
    "orbicularis",
    "aurea",
    "viridis",
    "rubra",
    "caerulea",
    "fulgens",
    "lumina",
    "multiformis",
    "gracilis",
    "gigantea",
    "minima",
    "undulata",
    "dentata",
    "filamentosa",
    "stellata",
    "oscillans",
    "vibrans",
    "pulsans",
    "sinuosa",
    "fractalis",
    "iridescens",
    "symmetrica",
    "radiosa",
    "fluctuans"
  ];

  const partes = [];

  if (random() < 0.75)
    partes.push(randomChoice(visuales));

  if (random() < 0.95)
    partes.push(randomChoice(formas));

  if (random() < 0.50)
    partes.push(randomChoice(movimiento));

  if (random() < 0.30)
    partes.push(randomChoice(organicos));

  // Garantizar al menos una raíz
  if (partes.length === 0)
    partes.push(randomChoice(formas));

  shuffleArray(partes);

  let genero = partes.join("") +
               randomChoice(generos);

  let especie =
      randomChoice(especies);

  return genero + " " + especie;
}

//----------------------------------------

function randomChoice(arr) {
  return arr[floor(random(arr.length))];
}

//----------------------------------------

function shuffleArray(arr) {

  for (let i = arr.length - 1; i > 0; i--) {

    const j = floor(random(i + 1));

    [arr[i], arr[j]] =
    [arr[j], arr[i]];
  }

  return arr;
}