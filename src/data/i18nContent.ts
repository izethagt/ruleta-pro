import type { AppLanguage, TriviaQuestion, WordDropEntry } from "../types";

const ES_TRIVIA: Array<[string, string, [string, string, string, string], number, string]> = [
  ["Antiguo Testamento", "¿Cuántos días y noches llovió sobre la tierra durante el diluvio?", ["7 días", "40 días", "12 días", "100 días"], 1, "Génesis 7:12"],
  ["Antiguo Testamento", "¿Con qué arma derrotó David al gigante Goliat?", ["Una espada", "Una lanza", "Una honda y una piedra", "Un arco"], 2, "1 Samuel 17:49-50"],
  ["Antiguo Testamento", "¿Qué pidió el rey Salomón a Dios cuando Él le dijo que pidiera lo que quisiera?", ["Larga vida", "Riquezas", "Un corazón entendido (sabiduría)", "Victoria en la guerra"], 2, "1 Reyes 3:9"],
  ["Antiguo Testamento", "¿Cuántos días estuvo Jonás en el vientre del gran pez?", ["1 día", "3 días y 3 noches", "7 días", "40 días"], 1, "Jonás 1:17"],
  ["Antiguo Testamento", "¿En qué monte recibió Moisés las tablas de los Diez Mandamientos?", ["Monte Carmelo", "Monte Sinaí", "Monte de los Olivos", "Monte Ararat"], 1, "Éxodo 19:20; 31:18"],
  ["Antiguo Testamento", "¿Qué señal puso Dios en las nubes como pacto de no volver a destruir la tierra con diluvio?", ["Una estrella", "Un arcoíris", "Una columna de fuego", "Una paloma"], 1, "Génesis 9:13"],
  ["Antiguo Testamento", "¿Quién fue echado al foso de los leones por orar a Dios?", ["José", "Daniel", "Elías", "Jeremías"], 1, "Daniel 6:16"],
  ["Antiguo Testamento", "¿Qué reina intercedió con valentía ante el rey Asuero para salvar al pueblo judío?", ["Rut", "Ester", "Débora", "Sara"], 1, "Ester 7:3"],
  ["Nuevo Testamento", "¿En qué ciudad nació Jesús?", ["Nazaret", "Jerusalén", "Belén", "Capernaúm"], 2, "Mateo 2:1; Lucas 2:4-7"],
  ["Nuevo Testamento", "¿Cuál fue la primera señal (milagro) que hizo Jesús en Caná de Galilea?", ["Multiplicar panes", "Convertir el agua en vino", "Caminar sobre el mar", "Sanar a un ciego"], 1, "Juan 2:1-11"],
  ["Nuevo Testamento", "¿Con cuántos panes y peces alimentó Jesús a más de cinco mil personas?", ["2 panes y 5 peces", "5 panes y 2 peces", "7 panes y 3 peces", "12 panes y 2 peces"], 1, "Mateo 14:17-21"],
  ["Nuevo Testamento", "¿Quién subió a un árbol sicómoro para poder ver a Jesús?", ["Bartimeo", "Zaqueo", "Nicodemo", "Lázaro"], 1, "Lucas 19:4"],
  ["Nuevo Testamento", "¿A quién resucitó Jesús después de llevar cuatro días en el sepulcro?", ["Esteban", "Lázaro", "Jairo", "Pedro"], 1, "Juan 11:39-44"],
  ["Nuevo Testamento", "¿Qué discípulo caminó brevemente sobre el agua hacia Jesús?", ["Juan", "Andrés", "Pedro", "Tomás"], 2, "Mateo 14:29"],
  ["Nuevo Testamento", "¿En qué río fue bautizado Jesús por Juan el Bautista?", ["Río Éufrates", "Río Nilo", "Río Jordán", "Río Tigris"], 2, "Mateo 3:13"],
  ["Nuevo Testamento", "¿Qué apóstol escribió la carta a los Filipenses donde dice 'Todo lo puedo en Cristo que me fortalece'?", ["Pedro", "Pablo", "Santiago", "Juan"], 1, "Filipenses 4:13"],
  ["Parábolas", "En la parábola de la oveja perdida, ¿cuántas ovejas dejó el pastor en el desierto para buscar la perdida?", ["50", "99", "12", "70"], 1, "Lucas 15:4"],
  ["Parábolas", "¿Sobre qué edificó su casa el hombre prudente según la enseñanza de Jesús?", ["Sobre la arena", "Sobre la roca", "Sobre el monte", "Sobre madera"], 1, "Mateo 7:24"],
  ["Biblia General", "¿Cuál es el libro más largo de la Biblia en cantidad de capítulos (150)?", ["Génesis", "Isaías", "Salmos", "Proverbios"], 2, "Salmos 1-150"],
  ["Biblia General", "¿Cuál es el mandamiento más grande según Jesús?", ["No hurtarás", "Amarás al Señor tu Dios con todo tu corazón", "Honrarás a tu padre y a tu madre", "Guardarás el día de reposo"], 1, "Mateo 22:37-38"],
];

const EN_TRIVIA: Array<[string, string, [string, string, string, string], number, string]> = [
  ["Old Testament", "How many days and nights did it rain during the great flood?", ["7 days", "40 days", "12 days", "100 days"], 1, "Genesis 7:12"],
  ["Old Testament", "What weapon did David use to defeat Goliath?", ["A sword", "A spear", "A sling and a stone", "A bow"], 2, "1 Samuel 17:49-50"],
  ["Old Testament", "What did King Solomon ask God for when offered anything?", ["Long life", "Riches", "Wisdom and understanding", "Victory in war"], 2, "1 Kings 3:9"],
  ["Old Testament", "How long was Jonah inside the belly of the great fish?", ["1 day", "3 days and 3 nights", "7 days", "40 days"], 1, "Jonah 1:17"],
  ["Old Testament", "On which mountain did Moses receive the Ten Commandments?", ["Mount Carmel", "Mount Sinai", "Mount of Olives", "Mount Ararat"], 1, "Exodus 19:20; 31:18"],
  ["Old Testament", "What sign did God put in the clouds as a covenant after the flood?", ["A star", "A rainbow", "A pillar of fire", "A dove"], 1, "Genesis 9:13"],
  ["Old Testament", "Who was thrown into the lions' den for praying to God?", ["Joseph", "Daniel", "Elijah", "Jeremiah"], 1, "Daniel 6:16"],
  ["Old Testament", "Which queen bravely interceded before King Xerxes to save her people?", ["Ruth", "Esther", "Deborah", "Sarah"], 1, "Esther 7:3"],
  ["New Testament", "In what town was Jesus born?", ["Nazareth", "Jerusalem", "Bethlehem", "Capernaum"], 2, "Matthew 2:1; Luke 2:4-7"],
  ["New Testament", "What was Jesus' first miracle in Cana of Galilee?", ["Multiplying loaves", "Turning water into wine", "Walking on water", "Healing a blind man"], 1, "John 2:1-11"],
  ["New Testament", "How many loaves and fish fed over five thousand people?", ["2 loaves and 5 fish", "5 loaves and 2 fish", "7 loaves and 3 fish", "12 loaves and 2 fish"], 1, "Matthew 14:17-21"],
  ["New Testament", "Who climbed a sycamore tree to see Jesus?", ["Bartimaeus", "Zacchaeus", "Nicodemus", "Lazarus"], 1, "Luke 19:4"],
  ["New Testament", "Whom did Jesus raise from the dead after four days in the tomb?", ["Stephen", "Lazarus", "Jairus", "Peter"], 1, "John 11:39-44"],
  ["New Testament", "Which disciple briefly walked on water toward Jesus?", ["John", "Andrew", "Peter", "Thomas"], 2, "Matthew 14:29"],
  ["New Testament", "In which river was Jesus baptized by John the Baptist?", ["Euphrates River", "Nile River", "Jordan River", "Tigris River"], 2, "Matthew 3:13"],
  ["New Testament", "Which apostle wrote Philippians, saying 'I can do all things through Christ'?", ["Peter", "Paul", "James", "John"], 1, "Philippians 4:13"],
  ["Parables", "In the parable of the lost sheep, how many sheep did the shepherd leave to find the lost one?", ["50", "99", "12", "70"], 1, "Luke 15:4"],
  ["Parables", "What did the wise builder build his house upon according to Jesus?", ["Sand", "Rock", "A hill", "Wood"], 1, "Matthew 7:24"],
  ["General Bible", "Which book of the Bible has the most chapters (150)?", ["Genesis", "Isaiah", "Psalms", "Proverbs"], 2, "Psalms 1-150"],
  ["General Bible", "What is the greatest commandment according to Jesus?", ["Do not steal", "Love the Lord your God with all your heart", "Honor your father and mother", "Keep the Sabbath"], 1, "Matthew 22:37-38"],
];

const PT_TRIVIA: Array<[string, string, [string, string, string, string], number, string]> = [
  ["Antigo Testamento", "Quantos dias e noites choveu durante o dilúvio?", ["7 dias", "40 dias", "12 dias", "100 dias"], 1, "Gênesis 7:12"],
  ["Antigo Testamento", "Com que arma Davi derrotou o gigante Golias?", ["Uma espada", "Uma lança", "Uma funda e uma pedra", "Um arco"], 2, "1 Samuel 17:49-50"],
  ["Antigo Testamento", "O que o rei Salomão pediu a Deus quando Ele disse para pedir o que quisesse?", ["Longa vida", "Riquezas", "Sabedoria e entendimento", "Vitória na guerra"], 2, "1 Reis 3:9"],
  ["Antigo Testamento", "Quantos dias Jonas ficou no ventre do grande peixe?", ["1 dia", "3 dias e 3 noites", "7 dias", "40 dias"], 1, "Jonas 1:17"],
  ["Antigo Testamento", "Em qual monte Moisés recebeu os Dez Mandamentos?", ["Monte Carmelo", "Monte Sinai", "Monte das Oliveiras", "Monte Ararate"], 1, "Êxodo 19:20; 31:18"],
  ["Antigo Testamento", "Qual sinal Deus colocou nas nuvens como aliança após o dilúvio?", ["Uma estrela", "Um arco-íris", "Uma coluna de fogo", "Uma pomba"], 1, "Gênesis 9:13"],
  ["Antigo Testamento", "Quem foi lançado na cova dos leões por orar a Deus?", ["José", "Daniel", "Elias", "Jeremias"], 1, "Daniel 6:16"],
  ["Antigo Testamento", "Qual rainha intercedeu com coragem diante do rei para salvar seu povo?", ["Rute", "Ester", "Débora", "Sara"], 1, "Ester 7:3"],
  ["Novo Testamento", "Em que cidade nasceu Jesus?", ["Nazaré", "Jerusalém", "Belém", "Cafarnaum"], 2, "Mateus 2:1; Lucas 2:4-7"],
  ["Novo Testamento", "Qual foi o primeiro milagre de Jesus em Caná da Galileia?", ["Multiplicar pães", "Transformar água em vinho", "Andar sobre as águas", "Curar um cego"], 1, "João 2:1-11"],
  ["Novo Testamento", "Com quantos pães e peixes Jesus alimentou mais de cinco mil pessoas?", ["2 pães e 5 peixes", "5 pães e 2 peixes", "7 pães e 3 peixes", "12 pães e 2 peixes"], 1, "Mateus 14:17-21"],
  ["Novo Testamento", "Quem subiu em uma árvore sicômoro para ver Jesus?", ["Bartimeu", "Zaqueu", "Nicodemos", "Lázaro"], 1, "Lucas 19:4"],
  ["Novo Testamento", "Quem Jesus ressuscitou após quatro dias no sepulcro?", ["Estêvão", "Lázaro", "Jairo", "Pedro"], 1, "João 11:39-44"],
  ["Novo Testamento", "Qual discípulo caminhou brevemente sobre as águas até Jesus?", ["João", "André", "Pedro", "Tomé"], 2, "Mateus 14:29"],
  ["Novo Testamento", "Em qual rio Jesus foi batizado por João Batista?", ["Rio Eufrates", "Rio Nilo", "Rio Jordão", "Rio Tigre"], 2, "Mateus 3:13"],
  ["Novo Testamento", "Qual apóstolo escreveu Filipenses, onde diz 'Tudo posso naquele que me fortalece'?", ["Pedro", "Paulo", "Tiago", "João"], 1, "Filipenses 4:13"],
  ["Parábolas", "Na parábola da ovelha perdida, quantas ovelhas o pastor deixou para buscar a perdida?", ["50", "99", "12", "70"], 1, "Lucas 15:4"],
  ["Parábolas", "Sobre o que o homem prudente edificou sua casa segundo Jesus?", ["Sobre a areia", "Sobre a rocha", "Sobre o monte", "Sobre madeira"], 1, "Mateus 7:24"],
  ["Bíblia Geral", "Qual é o livro da Bíblia com mais capítulos (150)?", ["Gênesis", "Isaías", "Salmos", "Provérbios"], 2, "Salmos 1-150"],
  ["Bíblia Geral", "Qual é o maior mandamento segundo Jesus?", ["Não furtarás", "Amarás o Senhor teu Deus de todo o teu coração", "Honra teu pai e tua mãe", "Guardarás o sábado"], 1, "Mateus 22:37-38"],
];

export function getTriviaSampleBank(lang: AppLanguage): TriviaQuestion[] {
  const source = lang === "en" ? EN_TRIVIA : lang === "pt" ? PT_TRIVIA : ES_TRIVIA;
  return source.map(([category, question, options, correctIndex, reference], i) => ({
    id: `triv-${lang}-${i + 1}`,
    category,
    question,
    options,
    correctIndex,
    reference,
  }));
}

const ES_WORDS: WordDropEntry[] = [
  { word: "ARCA DE NOE", hint: "Embarcación construida por fe (Génesis 6)", category: "Antiguo Testamento" },
  { word: "ZARZA ARDIENTE", hint: "Donde Dios llamó a Moisés (Éxodo 3)", category: "Antiguo Testamento" },
  { word: "BUEN SAMARITANO", hint: "Parábola sobre amar al prójimo (Lucas 10)", category: "Parábolas" },
  { word: "ESTRELLA DE BELEN", hint: "Guió a los sabios de oriente (Mateo 2)", category: "Nuevo Testamento" },
  { word: "HIJO PRODIGO", hint: "Regresó a los brazos de su padre (Lucas 15)", category: "Parábolas" },
  { word: "REINA ESTER", hint: "Intercedió con valentía por su pueblo", category: "Antiguo Testamento" },
  { word: "DAVID Y GOLIAT", hint: "La fe venció al gigante (1 Samuel 17)", category: "Antiguo Testamento" },
  { word: "PANES Y PECES", hint: "Milagro con cinco panes y dos peces", category: "Nuevo Testamento" },
  { word: "MONTE SINAI", hint: "Donde Moisés recibió la ley de Dios", category: "Antiguo Testamento" },
  { word: "SEMILLA DE MOSTAZA", hint: "Pequeña semilla comparada con la fe", category: "Parábolas" },
  { word: "OVEJA PERDIDA", hint: "El pastor la buscó con gozo (Lucas 15)", category: "Parábolas" },
  { word: "CASA SOBRE LA ROCA", hint: "Cimiento firme ante la tormenta", category: "Parábolas" },
  { word: "DANIEL EN EL FOSO", hint: "Dios cerró la boca de los leones", category: "Antiguo Testamento" },
  { word: "CORONA DE GLORIA", hint: "Promesa para los que perseveran fieles", category: "Biblia General" },
  { word: "ARPA DE DAVID", hint: "Instrumento de alabanza en Israel", category: "Antiguo Testamento" },
  { word: "MAR ROJO", hint: "Dios abrió camino en seco para Israel", category: "Antiguo Testamento" },
  { word: "PERLA PRECIOSA", hint: "Vale más que todo lo que tenemos", category: "Parábolas" },
  { word: "AGUAS VIVAS", hint: "Lo que Jesús ofreció junto al pozo", category: "Nuevo Testamento" },
  { word: "LAMPARA DE ACEITE", hint: "Vírgenes prudentes listas para el Señor", category: "Parábolas" },
  { word: "GRAN COMISION", hint: "Id y haced discípulos a todas las naciones", category: "Nuevo Testamento" },
];

const EN_WORDS: WordDropEntry[] = [
  { word: "NOAHS ARK", hint: "Vessel built by faith (Genesis 6)", category: "Old Testament" },
  { word: "BURNING BUSH", hint: "Where God called Moses (Exodus 3)", category: "Old Testament" },
  { word: "GOOD SAMARITAN", hint: "Parable about loving your neighbor (Luke 10)", category: "Parables" },
  { word: "STAR OF BETHLEHEM", hint: "Guided the wise men from the east (Matthew 2)", category: "New Testament" },
  { word: "PRODIGAL SON", hint: "Returned to his father's arms (Luke 15)", category: "Parables" },
  { word: "QUEEN ESTHER", hint: "Bravely interceded for her people", category: "Old Testament" },
  { word: "DAVID AND GOLIATH", hint: "Faith overcame the giant (1 Samuel 17)", category: "Old Testament" },
  { word: "LOAVES AND FISH", hint: "Miracle feeding over five thousand", category: "New Testament" },
  { word: "MOUNT SINAI", hint: "Where Moses received God's law", category: "Old Testament" },
  { word: "MUSTARD SEED", hint: "Tiny seed compared to faith", category: "Parables" },
  { word: "LOST SHEEP", hint: "The shepherd sought it with joy (Luke 15)", category: "Parables" },
  { word: "HOUSE ON THE ROCK", hint: "Firm foundation against the storm", category: "Parables" },
  { word: "LIONS DEN", hint: "Where God protected Daniel", category: "Old Testament" },
  { word: "CROWN OF GLORY", hint: "Promise to those who stay faithful", category: "General Bible" },
  { word: "HARP OF DAVID", hint: "Instrument of praise in Israel", category: "Old Testament" },
  { word: "RED SEA", hint: "God parted it for Israel to walk through", category: "Old Testament" },
  { word: "PRECIOUS PEARL", hint: "Worth more than everything we own", category: "Parables" },
  { word: "LIVING WATER", hint: "What Jesus offered at the well", category: "New Testament" },
  { word: "OIL LAMP", hint: "Wise bridesmaids ready for the Lord", category: "Parables" },
  { word: "GREAT COMMISSION", hint: "Go and make disciples of all nations", category: "New Testament" },
];

const PT_WORDS: WordDropEntry[] = [
  { word: "ARCA DE NOE", hint: "Embarcação construída pela fé (Gênesis 6)", category: "Antigo Testamento" },
  { word: "SARCA ARDENTE", hint: "Onde Deus chamou Moisés (Êxodo 3)", category: "Antigo Testamento" },
  { word: "BOM SAMARITANO", hint: "Parábola sobre amar ao próximo (Lucas 10)", category: "Parábolas" },
  { word: "ESTRELA DE BELEM", hint: "Guiou os sábios do oriente (Mateus 2)", category: "Novo Testamento" },
  { word: "FILHO PRODIGO", hint: "Voltou aos braços do pai (Lucas 15)", category: "Parábolas" },
  { word: "RAINHA ESTER", hint: "Intercedeu com coragem pelo seu povo", category: "Antigo Testamento" },
  { word: "DAVI E GOLIAS", hint: "A fé venceu o gigante (1 Samuel 17)", category: "Antigo Testamento" },
  { word: "PAES E PEIXES", hint: "Milagre com cinco pães e dois peixes", category: "Novo Testamento" },
  { word: "MONTE SINAI", hint: "Onde Moisés recebeu a lei de Deus", category: "Antigo Testamento" },
  { word: "GRAO DE MOSTARDA", hint: "Pequena semente comparada à fé", category: "Parábolas" },
  { word: "OVELHA PERDIDA", hint: "O pastor a buscou com alegria (Lucas 15)", category: "Parábolas" },
  { word: "CASA NA ROCHA", hint: "Fundamento firme contra a tempestade", category: "Parábolas" },
  { word: "COVA DOS LEOES", hint: "Onde Deus livrou Daniel", category: "Antigo Testamento" },
  { word: "COROA DE GLORIA", hint: "Promessa aos que perseveram fiéis", category: "Bíblia Geral" },
  { word: "HARPA DE DAVI", hint: "Instrumento de louvor em Israel", category: "Antigo Testamento" },
  { word: "MAR VERMELHO", hint: "Deus abriu caminho em seco para Israel", category: "Antigo Testamento" },
  { word: "PEROLA PRECIOSA", hint: "Vale mais do que tudo que temos", category: "Parábolas" },
  { word: "AGUA VIVA", hint: "O que Jesus ofereceu junto ao poço", category: "Novo Testamento" },
  { word: "LAMPARINA DE OLEO", hint: "Virgens prudentes prontas para o Senhor", category: "Parábolas" },
  { word: "GRANDE COMISSAO", hint: "Ide e fazei discípulos de todas as nações", category: "Novo Testamento" },
];

export function getWordDropSampleBank(lang: AppLanguage): WordDropEntry[] {
  if (lang === "en") return EN_WORDS;
  if (lang === "pt") return PT_WORDS;
  return ES_WORDS;
}

export function isBuiltInTriviaBank(questions: TriviaQuestion[]): boolean {
  if (questions.length === 0) return true;
  return questions.every((q) => q.id.startsWith("triv-"));
}

const ALL_BUILTIN_WORDS = new Set(
  [...ES_WORDS, ...EN_WORDS, ...PT_WORDS].map((w) => w.word.toUpperCase()),
);

export function isBuiltInWordDropBank(bank: WordDropEntry[]): boolean {
  if (bank.length === 0) return true;
  return bank.every((b) => ALL_BUILTIN_WORDS.has(b.word.trim().toUpperCase()));
}
