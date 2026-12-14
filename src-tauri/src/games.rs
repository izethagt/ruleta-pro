use rand::seq::SliceRandom;
use rand::Rng;
use serde::{Deserialize, Serialize};

// ======================== BINGO ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BingoBoard {
    pub id: u32,
    pub variant: String, // "75" or "90"
    pub grid: Vec<u32>,  // 25 cells for 75 (5x5, center=0=FREE), or 27 cells for 90 (3x9, 0=blank)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BingoState {
    pub variant: String, // "75" or "90"
    pub pattern: String,
    pub called_numbers: Vec<u32>,
    pub current_ball: Option<u32>,
    pub voice_enabled: bool,
    #[serde(default)]
    pub generated_boards: Vec<BingoBoard>,
}

impl Default for BingoState {
    fn default() -> Self {
        Self {
            variant: "75".to_string(),
            pattern: "Línea".to_string(),
            called_numbers: Vec::new(),
            current_ball: None,
            voice_enabled: true,
            generated_boards: Vec::new(),
        }
    }
}

impl BingoState {
    pub fn max_number(&self) -> u32 {
        if self.variant == "90" { 90 } else { 75 }
    }

    pub fn draw_next(&mut self, rng: &mut impl Rng) -> Result<u32, String> {
        let max_n = self.max_number();
        let remaining: Vec<u32> = (1..=max_n)
            .filter(|n| !self.called_numbers.contains(n))
            .collect();
        if remaining.is_empty() {
            return Err("Ya salieron todas las bolas del Bingo.".to_string());
        }
        let idx = rng.gen_range(0..remaining.len());
        let picked = remaining[idx];
        self.called_numbers.push(picked);
        self.current_ball = Some(picked);
        Ok(picked)
    }

    pub fn generate_boards(&mut self, count: u32, rng: &mut impl Rng) {
        let total = count.clamp(1, 200);
        let mut boards = Vec::with_capacity(total as usize);

        for id in 1..=total {
            if self.variant == "90" {
                // 3 rows x 9 cols = 27 cells, 5 numbers per row
                let mut grid = vec![0u32; 27];
                let mut cols: Vec<Vec<u32>> = (0..9)
                    .map(|c| {
                        let min = if c == 0 { 1 } else { c * 10 };
                        let max = if c == 8 { 90 } else { c * 10 + 9 };
                        let mut pool: Vec<u32> = (min..=max).collect();
                        pool.shuffle(rng);
                        pool
                    })
                    .collect();

                for r in 0..3 {
                    let mut col_indices: Vec<usize> = (0..9).collect();
                    col_indices.shuffle(rng);
                    for &c in col_indices.iter().take(5) {
                        if let Some(num) = cols[c].pop() {
                            grid[r * 9 + c] = num;
                        }
                    }
                }
                boards.push(BingoBoard {
                    id,
                    variant: "90".to_string(),
                    grid,
                });
            } else {
                // 5x5 grid (row-major: r * 5 + c)
                let mut cols: Vec<Vec<u32>> = (0..5)
                    .map(|c| {
                        let min = (c as u32) * 15 + 1;
                        let max = min + 14;
                        let mut pool: Vec<u32> = (min..=max).collect();
                        pool.shuffle(rng);
                        pool.into_iter().take(5).collect()
                    })
                    .collect();
                let mut grid = vec![0u32; 25];
                for r in 0..5 {
                    for c in 0..5 {
                        if r == 2 && c == 2 {
                            grid[r * 5 + c] = 0; // FREE
                        } else {
                            grid[r * 5 + c] = cols[c][r];
                        }
                    }
                }
                boards.push(BingoBoard {
                    id,
                    variant: "75".to_string(),
                    grid,
                });
            }
        }
        self.generated_boards = boards;
    }

    pub fn reset(&mut self) {
        self.called_numbers.clear();
        self.current_ball = None;
    }
}

pub fn verify_bingo_board(board: &BingoBoard, called: &[u32], pattern: &str) -> bool {
    let hit = |val: u32| -> bool { val == 0 || called.contains(&val) };

    if board.variant == "90" && board.grid.len() == 27 {
        let row_complete = |r: usize| (0..9).all(|c| hit(board.grid[r * 9 + c]));
        let full = (0..3).all(row_complete);
        return match pattern {
            "Cartón Llena" => full,
            "4 Esquinas" => {
                hit(board.grid[0])
                    && hit(board.grid[8])
                    && hit(board.grid[18])
                    && hit(board.grid[26])
            }
            _ => (0..3).any(row_complete),
        };
    }

    if board.grid.len() != 25 {
        return false;
    }
    let cell = |r: usize, c: usize| hit(board.grid[r * 5 + c]);

    match pattern {
        "4 Esquinas" => cell(0, 0) && cell(0, 4) && cell(4, 0) && cell(4, 4),
        "Letra X" => (0..5).all(|i| cell(i, i) && cell(i, 4 - i)),
        "Cartón Llena" => (0..25).all(|idx| hit(board.grid[idx])),
        _ => {
            // Línea: any row, column, or main diagonal
            let any_row = (0..5).any(|r| (0..5).all(|c| cell(r, c)));
            let any_col = (0..5).any(|c| (0..5).all(|r| cell(r, c)));
            let diag1 = (0..5).all(|i| cell(i, i));
            let diag2 = (0..5).all(|i| cell(i, 4 - i));
            any_row || any_col || diag1 || diag2
        }
    }
}

// ======================== LOTERIA ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoteriaCard {
    pub id: String,
    pub number: u32,
    pub name: String,
    pub verse: String,
    #[serde(default)]
    pub comic_verse: String,
    #[serde(default)]
    pub chapin_verse_1: String,
    #[serde(default)]
    pub chapin_verse_2: String,
    pub color: String,
    pub image_data: Option<String>,
}

fn default_verse_style() -> String {
    "classic".to_string()
}

fn default_deck_theme() -> String {
    "traditional".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoteriaBoard {
    pub id: u32,
    pub cards: Vec<u32>, // 16 card numbers (4x4)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LoteriaState {
    pub variant: String, // "cards" or "numbers"
    #[serde(default = "default_deck_theme")]
    pub deck_theme: String, // "traditional" or "biblical"
    pub deck: Vec<LoteriaCard>,
    pub drawn_indices: Vec<usize>,
    pub current_card_index: Option<usize>,
    pub digit_count: u32,
    pub min_num: u32,
    pub max_num: u32,
    pub allow_repeats: bool,
    pub drawn_numbers: Vec<u32>,
    pub voice_enabled: bool,
    #[serde(default = "default_verse_style")]
    pub verse_style: String,
    #[serde(default)]
    pub generated_boards: Vec<LoteriaBoard>,
}

pub fn default_mexican_loteria_deck() -> Vec<LoteriaCard> {
    let items: [(&str, &str, &str, &str, &str, &str); 54] = [
        ("El Gallo", "El que le cantó a San Pedro", "¡Kikirikí! El que despierta al barrio entero aunque nadie se quiera levantar", "¡Aguas patojos! Ya cantó el gallo y ni el café han puesto en la estufa", "El mero mero del gallinero, ¡despiértese pues que ya empezó la feria!", "#ef4444"),
        ("El Diablito", "Pórtate bien cuatito", "¡Pórtate bien cuatito, porque si no te lleva en patineta al infiernito!", "¡Púchica muchá! Pórtense bien o este colocho se los lleva sin chumpa", "El que anda haciendo bochinche en la mesa para que pierdan la línea", "#dc2626"),
        ("La Dama", "Puliendo el paso, por toda la calle real", "¡Ahí viene la Dama, taconeando fuerte y robando miradas en toda la cuadra!", "Bien arregladita como para ir a la Sexta Avenida un domingo por la tarde", "¡Qué elegante la seño! Paseando con estilo por todo el convivio", "#ec4899"),
        ("El Catrín", "Don Ferruco en la alameda", "¡Elegante hasta para ir por las tortillas, Don Catrín con su bastón y sombrero!", "Puro caquero con traje prestado, ¡pero bien que le entra a los shucos!", "Muy catrín y de corbata, pero ni un quetzal carga en la bolsa", "#6366f1"),
        ("El Paraguas", "Para el sol y para el agua", "¡Para cuando llueve fuerte o para taparse del chisme del vecino!", "Cabal para los aguaceros de mayo en la capital cuando se va la luz", "¡Abran el paraguas muchá que ya viene el chipi-chipi!", "#3b82f6"),
        ("La Sirena", "Con los cantos de sirena", "¡Mitad mujer, mitad pescado, cantando bonito para que caigas enamorado!", "La que canta más bonito que la marimba en plena fiesta patronal", "¡Cuidado patojos! No se vayan a embobar con esa cantaleta", "#06b6d4"),
        ("La Escalera", "Súbeme paso a pasito", "¡Súbeme paso a pasito, no te vayas a resbalar por andar viendo el celular!", "Paso a pasito como subiendo al cerrito del Carmen sin perder el aire", "¡Agárrense bien pues, que el que se resbale paga la ronda!", "#f59e0b"),
        ("La Botella", "La herramienta del borracho", "¡La que nunca falta en la fiesta y siempre termina diciendo puras verdades!", "¡Salud muchá! La que alegra el convivio pero al otro día da goma", "Cabal la que saca los mejores chismes a medianoche", "#10b981"),
        ("El Barril", "Tanto bebió el albañil", "¡Tanto bebió el albañil que ya hasta parece barril de feria!", "Más lleno que tonel de feria, ¡y todavía pide otro fresco!", "Donde cabe de todo menos la dieta de enero", "#b45309"),
        ("El Árbol", "El que a buen árbol se arrima", "¡El que a buen árbol se arrima, buena sombra le cobija... y hasta mangos le caen!", "Frondoso como la ceiba del parque, ¡buena sombra para echar la siesta!", "El que a buen árbol se arrima, ¡cabal que le cae premio!", "#16a34a"),
        ("El Melón", "Me lo das o me lo quitas", "¡Me lo das o me lo quitas, pero no me dejes con el antojo!", "Bien jugoso del mercado, ¡partilo pues antes de que se caliente!", "Dulcito como melón de Zacapa en mero verano", "#f97316"),
        ("El Valiente", "Por qué le corres cobarde", "¡Muy machito con machete en mano, pero le corre cuando ve una cucaracha!", "Puro bravuconcito de esquina, ¡pero le tiene miedo a los chuchos!", "¡Aguas con el valiente! Dice que no tiembla pero ya va corriendo", "#e11d48"),
        ("El Gorrito", "Ponle su gorrito al nene", "¡Ponle su gorrito al nene porque hace frío y luego no se quiere dormir!", "Ponele su gorrita al patojo porque ya empezó el aire frío de Xela", "¡Bien abrigadito el nene para que no le dé catarro en la posada!", "#8b5cf6"),
        ("La Muerte", "La muerte tilica y flaca", "¡La tilica y flaca que no perdona ni al que debe la tanda!", "Más flaca que un hilo pero baila mejor que todos en el convivio", "¡Hagan campo muchá! Ahí viene la flaca buscando quién se durmió", "#475569"),
        ("La Pera", "El que espera desespera", "¡El que espera desespera, y el que no... pues se come una pera!", "El que espera desespera, ¡y el que no pone frijolito pierde la línea!", "Verdecita y lista, ¡no se duerman esperando la buena!", "#84cc16"),
        ("La Bandera", "Verde, blanco y colorado", "¡Verde, blanco y colorado, orgullo de México bien plantado!", "Con orgullo en el pecho y sonando la marimba a todo volumen", "¡Arriba la bandera! Que se sienta el ambiente de fiesta", "#15803d"),
        ("El Bandolón", "Tocando su bandolón", "¡Tocando su bandolón en la serenata aunque le avienten la cubeta de agua!", "Punteando las cuerdas como en serenata de madrugada con frío", "¡Que suene la música muchá que la noche es joven!", "#d97706"),
        ("El Violoncello", "Creciendo se fue hasta el cielo", "¡Tan grandote el instrumento que parece que va a tocar las nubes!", "Más grande que el patojo que lo carga, ¡pero qué chilero suena!", "El primo grandote de la guitarra poniendo el ritmo en la sala", "#9333ea"),
        ("La Garza", "Al otro lado del río", "¡Parada en una sola pata esperando a ver qué pececito cae!", "Patilarga como esperando camioneta en la parada bajo el sol", "¡Miren qué pose! Parada en una pata viendo quién ya casi llena", "#0ea5e9"),
        ("El Pájaro", "Tú me traes a puros brincos", "¡Puro brinco y cantadera desde las seis de la mañana en la ventana!", "Puro pajarito madrugador cantando en el patio desde temprano", "¡Ya cantó el pajarito! Pongan ojo al cartón pues", "#14b8a6"),
        ("La Mano", "La mano de un criminal", "¡Cuidado con esa mano larga que se quiere llevar el premio antes de tiempo!", "¡Quieta esa mano shuca! No vayan a mover los frijoles de la tabla", "¡Manos arriba muchá, que nadie haga trampa en esta ronda!", "#f43f5e"),
        ("La Bota", "Una bota igual que la otra", "¡Una bota igual que la otra, pero siempre se pierde la del pie derecho!", "Cabal para el lodo cuando llueve en el camino de terracería", "¡Pónganse las botas muchá que esta partida va con todo!", "#78350f"),
        ("La Luna", "El farol de los enamorados", "¡El farol de los enamorados que ilumina hasta los besos escondidos!", "Alumbrando las noches claras de Antigua mientras pasan las serenatas", "¡Qué chula la luna llena alumbrando la mesa de lotería!", "#64748b"),
        ("El Cotorro", "Cotorro da acá la pata", "¡Habla más que la tía en Navidad, cotorro da acá la pata!", "¡Cállate lorito! Habla más que el vecino chismoso de la cuadra", "El que repite todo lo que cantan, ¡dame acá la pata pues!", "#22c55e"),
        ("El Borracho", "Al borracho mi compadre", "¡Ya se abrazó del poste pensando que era su compadre!", "¡Aguas con el compadre! Ya lleva tres octavos y quiere seguir bailando", "El que canta más fuerte que el animador cuando ya está alegre", "#be123c"),
        ("El Negrito", "El que se comió el azúcar", "¡Con su sombrero elegante bailando al ritmo del son!", "Con sonrisa de oreja a oreja y listo para el baile del convivio", "¡Qué elegancia! Poniendo sabor y alegría en la partida", "#334155"),
        ("El Corazón", "No me extrañes corazón", "¡Latiendo a mil por hora porque ya casi llenas tu tabla!", "¡Pum, pum, pum! Así late el pecho cuando solo te falta una carta", "¡Puro amor muchá! Aunque en la lotería no se perdona ni al novio", "#ef4444"),
        ("La Sandía", "La barriga que Juan tenía", "¡Fresca, roja y jugosa, como la barriga de Juan después de la cena!", "Bien fría y roja para quitar el calor de mediodía en la costa", "¡Partan la sandía pues, que aquí todos tenemos hambre!", "#10b981"),
        ("El Tambor", "No te arrugues cuero viejo", "¡No te arrugues cuero viejo que te quiero pa' tambor en la pachanga!", "¡Tun, tun, tun! Sonando fuerte como en desfile de independencia", "¡Que retumbe el tambor muchá que ya vamos a terminar!", "#ea580c"),
        ("El Camarón", "Camarón que se duerme", "¡Camarón que se duerme se lo lleva la corriente... y se queda sin premio!", "Camarón que se duerme ¡se lo comen en ceviche con bastante limón!", "¡Despiértense patojos! Que el camarón dormido pierde la ronda", "#fb7185"),
        ("Las Jaras", "Las jaras del indio Adán", "¡Puntería fina, no vayas a flechar al que está cantando!", "Directo al blanco como flechazo de feria, ¡aguas no te den!", "¡Puntería cabal! A ver quién acierta esta en su cartón", "#a16207"),
        ("El Músico", "El músico trompa de hule", "¡Soplando la trompeta con todo el pulmón hasta que se pone rojo!", "El que toca en la banda del pueblo aunque nadie le entienda la partitura", "¡Échele ganas maestro! Que suene chilera esa trompeta", "#4f46e5"),
        ("La Araña", "Atarántamela a palos", "¡Que no te dé miedo, atarántamela a palos antes de que se esconda!", "¡Púchica, qué susto! Bajen esa araña del techo con la escoba", "¡Aguas con la telaraña! No se queden pegados en una sola esquina", "#1e293b"),
        ("El Soldado", "Uno, dos y tres, el soldado p'al cuartel", "¡Derechito y marchando firme, uno, dos y tres p'al cuartel!", "Firme y derechito como haciendo fila para el tamal de sábado", "¡Atención firmes! Marquen el paso y marquen su tabla", "#047857"),
        ("La Estrella", "La guía de los marineros", "¡Brillando en lo alto para que no te pierdas en tu cartón!", "Brillando más que las luces del árbol en plena Navidad", "¡Pidan un deseo muchá, que esta estrella trae premio!", "#eab308"),
        ("El Cazo", "El caso que te hago es poco", "¡El caso que te hago es poco, pero el cazo está listo pa' las carnitas!", "Listo para freír los chicharrones del domingo con bastante chirmol", "¡El caso que te hago es poco! Pero bien que todos quieren chicharrón", "#71717a"),
        ("El Mundo", "Este mundo es una bola", "¡Este mundo es una bola que da muchas vueltas... ¡como la ruleta!", "Dando vueltas sin parar, hoy abajo y mañana con el premio mayor", "¡Este mundo es una bola! Así que no te confíes aunque vayas ganando", "#2563eb"),
        ("El Apache", "Ah Chihuahua, cuánto apache", "¡Ah Chihuahua, cuánto apache buscando quién ya gritó lotería!", "Con plumas y grito de guerra buscando quién se lleva la canasta", "¡Uuuuh! Ya vienen con todo a reclamar el premio", "#dc2626"),
        ("El Nopal", "Al nopal lo van a ver", "¡Al nopal solo lo van a ver cuando tiene tunas... o cuando hay premios!", "Lleno de espinas pero sabroso en ensalada, ¡no te vayas a espinar!", "¡Cabal! Al nopal solo lo buscan cuando hay interés", "#16a34a"),
        ("El Alacrán", "El que con la cola pica", "¡Cuidado con el alacrán que si te descuidas te da el picotazo!", "¡Aguas con los zapatos! Sacúdanlos bien antes de ponérselos", "Chiquito pero picoso, ¡como chile chiltepe en el caldo!", "#b91c1c"),
        ("La Rosa", "Rosita, Rosaura, ven que te quiero ahora", "¡Rosita, Rosaura, no te hagas del rogar y ven por tu premio ahora!", "Chula y perfumada como ramo recién cortado del mercado", "¡Para la más guapa de la mesa! Aunque tenga sus espinitas", "#ec4899"),
        ("La Calavera", "Al pasar por el panteón", "¡Sonriendo de oreja a oreja aunque ya esté en el panteón!", "Pelando los dientes pero lista para comerse su fiambre el Día de Muertos", "¡Puro hueso pero qué alegre! No se asusten muchá", "#6b7280"),
        ("La Campana", "Tú con la campana y yo con tu hermana", "¡Din don dan! ¡Suena la campana porque ya casi hay ganador!", "¡Tilín tilán! Suena como campana de iglesia llamando a misa", "¡Suenen las campanas que esto ya se puso bueno!", "#ca8a04"),
        ("El Cantarito", "Todo cabe en un jarrito", "¡Tanto va el cántaro al agua hasta que se llena de horchata!", "De barro bien fresquito para echar el fresco de rosa de jamaica", "¡Todo cabe en un jarrito sabiéndolo acomodar!", "#c2410c"),
        ("El Venado", "Saltando va buscando", "¡Brincando por el monte que no lo alcance el cazador!", "Corriendo rápido por el bosque antes de que lo alcancen", "¡Qué brinco pegó el venado! Casi se sale del cartón", "#a16207"),
        ("El Sol", "La cobija de los pobres", "¡Saliendo con todo su brillo pa' calentar la mañana!", "Calentando sabroso después de una mañana con bastante neblina", "¡Qué solazo muchá! Hasta dan ganas de una granizada", "#f59e0b"),
        ("La Corona", "El sombrero de los reyes", "¡Para el rey o la reina que gane la partida de hoy!", "La mera corona para el rey o reina que grite ¡Lotería! primero", "¡Pónganse la corona pues, que hoy todos compiten por el trono!", "#eab308"),
        ("La Chalupa", "Rema que rema Lupita", "¡Rema que rema Lupita por Xochimilco con flores en la canoa!", "Remando con ganas como cruzando el lago de Atitlán en lancha", "¡Rema que rema muchá que ya vamos llegando a la orilla!", "#0891b2"),
        ("El Pino", "Fresco y oloroso en todo tiempo", "¡Verde todo el año y listo pa' colgarle las esferas!", "Con olor a Navidad chapina, ¡solo falta la manzanilla en el piso!", "¡Qué olor a pino fresco! Ya se siente el convivio de fin de año", "#15803d"),
        ("El Pescado", "El que por la boca muere", "¡El que por la boca muere... y el que grita antes de tiempo también!", "¡Cuidado con la boca! Que por hablar de más se pierde el premio", "Listo para el caldo de mariscos con su buen limón y cilantro", "#0284c7"),
        ("La Palma", "Palmero sube a la palma", "¡Palmero sube a la palma y bájame un coco bien frío!", "Moviéndose con el viento de la playa mientras toman agua de coco", "¡Sube a la palma patojo y bájate un par de cocos!", "#65a30d"),
        ("La Maceta", "El que nace pa' maceta", "¡El que nace pa' maceta del corredor no pasa!", "Bien plantada en el corredor de la abuela llena de geranios", "¡El que nace pa' maceta del corredor no pasa, pero qué bonita se ve!", "#ea580c"),
        ("El Arpa", "Arpa vieja de mi suegra", "¡Sonando bonito las cuerdas aunque sea el arpa vieja de mi suegra!", "Con notas suaves y elegantes para alegrar la tarde", "¡Cuiden las cuerdas muchá que esta arpa es reliquia de la familia!", "#7c3aed"),
        ("La Rana", "Al ver a la verde rana", "¡Croac, croac! Brincando en el charco ¡y se acabó la baraja!", "¡Croac, croac! Saltando en los charcos cuando cae el aguacero", "¡Brinco va y brinco viene la ranita verde buscando su cartón!", "#22c55e"),
    ];

    items
        .iter()
        .enumerate()
        .map(|(i, (name, verse, comic_verse, chapin1, chapin2, color))| LoteriaCard {
            id: format!("lot-{}", i + 1),
            number: (i + 1) as u32,
            name: (*name).to_string(),
            verse: (*verse).to_string(),
            comic_verse: (*comic_verse).to_string(),
            chapin_verse_1: (*chapin1).to_string(),
            chapin_verse_2: (*chapin2).to_string(),
            color: (*color).to_string(),
            image_data: None,
        })
        .collect()
}

pub fn default_biblical_loteria_deck() -> Vec<LoteriaCard> {
    let items: [(&str, &str, &str, &str); 54] = [
        ("Adán y Eva", "Creados a imagen de Dios en el Edén (Génesis 1:27)", "Dios creó al hombre y a la mujer a Su imagen y semejanza, y los colocó en el huerto del Edén para que lo labraran y lo guardaran (Génesis 1:27; 2:15).", "#16a34a"),
        ("El Arca de Noé", "Salvación en medio del diluvio (Génesis 6:14)", "Por la fe, Noé construyó el arca obedeciendo el mandato de Dios y salvó a su familia y a los animales de las aguas del diluvio (Génesis 6:14-22; Hebreos 11:7).", "#b45309"),
        ("La Paloma", "Mensajera de paz y del Espíritu (Génesis 8:11; Mateo 3:16)", "Volvió a Noé con una hoja de olivo anunciando el fin del diluvio, y descendió como paloma sobre Jesús en el bautismo en el Jordán (Génesis 8:11; Mateo 3:16).", "#0ea5e9"),
        ("El Arcoíris", "Señal del pacto eterno de Dios (Génesis 9:13)", "Dios puso Su arco en las nubes como señal perpetua de Su pacto de misericordia con toda la tierra y con todo ser viviente (Génesis 9:13-16).", "#8b5cf6"),
        ("Abraham", "Padre de la fe y de muchas naciones (Génesis 12:1-4)", "Creyó a Dios cuando le prometió una descendencia tan numerosa como las estrellas del cielo, y le fue contado por justicia (Génesis 15:5-6; Romanos 4:3).", "#d97706"),
        ("José el Soñador", "Dios tornó el mal en bien (Génesis 50:20)", "Vendido por sus hermanos y puesto en prisión, Dios lo exaltó como gobernador de Egipto para preservar la vida de muchas familias (Génesis 37:5-11; 41:41).", "#6366f1"),
        ("Moisés", "Libertador del pueblo de Israel (Éxodo 14:21)", "Llamado por Dios para sacar a Israel de la esclavitud de Egipto, extendió su mano sobre el Mar Rojo y el Señor abrió camino en seco (Éxodo 3:10; 14:21).", "#2563eb"),
        ("La Zarza Ardiente", "Tierra santa ante la presencia de Dios (Éxodo 3:2-5)", "El ángel del Señor se apareció a Moisés en una llama de fuego en medio de una zarza que ardía sin consumirse, revelando el nombre de Dios (Éxodo 3:2-14).", "#ea580c"),
        ("Las Tablas de la Ley", "Los Diez Mandamientos escritos por Dios (Éxodo 20:1-17)", "Entregadas a Moisés en el monte Sinaí, muestran la voluntad santa de Dios para amarle sobre todas las cosas y amar al prójimo (Éxodo 31:18; Mateo 22:37-39).", "#475569"),
        ("Sansón", "Fuerza dada por el Espíritu de Dios (Jueces 16:28)", "Consagrado como nazareo desde su nacimiento, cuando clamó al Señor en su angustia recibió fuerzas renovadas para vencer a sus enemigos (Jueces 13:24; 16:28-30).", "#dc2626"),
        ("Rut", "Fidelidad y amor incondicional (Rut 1:16)", "Dijo a Noemí: A dondequiera que tú fueres, iré yo; tu pueblo será mi pueblo, y tu Dios será mi Dios, hallando redención en Booz (Rut 1:16; 4:13).", "#ec4899"),
        ("El Rey David", "Un hombre conforme al corazón de Dios (1 Samuel 13:14)", "Pastor de ovejas ungido por Samuel, fue el dulce cantor de Israel y rey cuyo trono Dios prometió afirmar para siempre (1 Samuel 16:13; 2 Samuel 23:1).", "#ca8a04"),
        ("Goliat", "Derribado en el nombre del Señor (1 Samuel 17:45)", "El gigante filisteo desafió a los ejércitos de Israel, pero David salió a su encuentro con una honda, una piedra y la fe en el Dios viviente (1 Samuel 17:45-50).", "#71717a"),
        ("El Rey Salomón", "Sabiduría pedida a Dios (1 Reyes 3:9-12)", "Pidió al Señor un corazón entendido para juzgar con justicia al pueblo, y Dios le concedió sabiduría y riquezas sin igual (1 Reyes 3:9-12; 4:29).", "#eab308"),
        ("Jonás", "Llamado a predicar en Nínive (Jonás 3:1-5)", "Huyó de la presencia del Señor rumbo a Tarsis, pero tras orar desde las profundidades obedeció y Nínive se arrepintió de su mal camino (Jonás 1:3; 3:5-10).", "#0891b2"),
        ("La Ballena", "El gran pez preparado por Dios (Jonás 1:17)", "El Señor dispuso un gran pez que tragó a Jonás durante tres días y tres noches, y luego lo vomitó en tierra firme tras su oración (Jonás 1:17; 2:10).", "#0284c7"),
        ("Daniel", "Fiel en oración en el foso de los leones (Daniel 6:10-22)", "Aunque prohibieron orar a Dios, Daniel siguió doblando sus rodillas tres veces al día, y Dios envió Su ángel para cerrar la boca de los leones (Daniel 6:10, 22).", "#b91c1c"),
        ("La Reina Ester", "Puesta por Dios para esta hora (Ester 4:14)", "Con valentía y ayuno intercedió delante del rey Asuero arriesgando su propia vida para librar al pueblo judío de la destrucción (Ester 4:14-16; 7:3).", "#db2777"),
        ("El Niño Jesús", "El Salvador nacido en Belén (Lucas 2:11)", "Envuelto en pañales y acostado en un pesebre porque no había lugar en el mesón; Él es Emanuel, Dios con nosotros (Lucas 2:7-12; Mateo 1:23).", "#f59e0b"),
        ("María Madre de Jesús", "Hágase conmigo conforme a Tu palabra (Lucas 1:38)", "Halló gracia delante de Dios para ser la madre del Mesías, glorificando al Señor con humildad y guardando todas estas cosas en su corazón (Lucas 1:30-46; 2:19).", "#3b82f6"),
        ("José de Nazaret", "Varón justo y obediente a Dios (Mateo 1:19-24)", "Recibió en sueños la revelación del ángel del Señor, tomó consigo a María y protegió al niño Jesús cuidándolo como padre terrenal (Mateo 1:20-24; 2:13-14).", "#78350f"),
        ("El Ángel Gabriel", "Mensajero de las buenas nuevas (Lucas 1:19, 26)", "Enviado por Dios para anunciar a Zacarías el nacimiento de Juan y a María que concebiría por obra del Espíritu Santo al Hijo del Altísimo (Lucas 1:19, 26-35).", "#a855f7"),
        ("La Estrella de Belén", "Luz que guió hacia el Rey (Mateo 2:9-10)", "Resplandeció en el oriente y caminó delante de los sabios hasta detenerse sobre el lugar donde estaba el niño Jesús, llenándolos de gran gozo (Mateo 2:2, 9-10).", "#eab308"),
        ("Los Reyes Magos", "Vinieron de oriente a adorarle (Mateo 2:1-11)", "Guiados por la estrella llegaron hasta la casa, se postraron ante el niño Jesús y le ofrecieron tesoros de oro, incienso y mirra (Mateo 2:1-11).", "#9333ea"),
        ("Los Pastores", "Primeros testigos del nacimiento (Lucas 2:8-17)", "Velaban en el campo cuando los ángeles anunciaron gran gozo; fueron deprisa a Belén y glorificaron a Dios por lo que vieron y oyeron (Lucas 2:8-20).", "#15803d"),
        ("Juan el Bautista", "Voz que clama en el desierto (Mateo 3:3; Juan 1:29)", "Preparó el camino del Señor predicando el arrepentimiento y bautizando en el Jordán; al ver a Jesús proclamó: He aquí el Cordero de Dios (Juan 1:29).", "#047857"),
        ("Jesús el Buen Pastor", "Da Su vida por las ovejas (Juan 10:11)", "Conoce a cada una de Sus ovejas por su nombre, las guía a pastos delicados y nadie las arrebatará jamás de Su mano (Juan 10:11-14, 27-28).", "#10b981"),
        ("El Apóstol Pedro", "Sobre esta roca edificaré Mi iglesia (Mateo 16:18)", "Pescador de Galilea llamado a ser pescador de hombres; confesó que Jesús es el Cristo y predicó con valentía en Pentecostés (Mateo 4:19; 16:16; Hechos 2:14).", "#2563eb"),
        ("El Apóstol Pablo", "Todo lo puedo en Cristo que me fortalece (Filipenses 4:13)", "Transformado camino a Damasco, llevó el evangelio por naciones enteras enseñando que la salvación es por gracia mediante la fe (Hechos 9:15; Efesios 2:8).", "#4f46e5"),
        ("Zaqueo", "Hoy ha venido la salvación a esta casa (Lucas 19:9)", "Subió a un árbol sicómoro para ver a Jesús, quien lo llamó por su nombre para posar en su casa y transformó su corazón generosamente (Lucas 19:1-10).", "#65a30d"),
        ("El Buen Samaritano", "Ama a tu prójimo como a ti mismo (Lucas 10:33-37)", "Movido a misericordia vendó las heridas del hombre caído entre ladrones, enseñándonos quién es nuestro prójimo y cómo debemos servir (Lucas 10:30-37).", "#e11d48"),
        ("Marta y María", "María escogió la buena parte (Lucas 10:42)", "Mientras Marta se afanaba con muchos quehaceres, María se sentó a los pies de Jesús para escuchar Su palabra, lo único necesario (Lucas 10:38-42).", "#ec4899"),
        ("Lázaro", "Yo soy la resurrección y la vida (Juan 11:25, 43)", "Tras cuatro días en el sepulcro, Jesús clamó a gran voz: ¡Lázaro, ven fuera!, mostrando Su poder sobre la muerte para gloria de Dios (Juan 11:40-44).", "#64748b"),
        ("La Samaritana", "Adoradores en espíritu y en verdad (Juan 4:23-24)", "Junto al pozo de Jacob escuchó de Jesús acerca del agua viva que salta para vida eterna, y corrió a anunciar al Mesías a su pueblo (Juan 4:7-29).", "#06b6d4"),
        ("El Hijo Pródigo", "Abrazado por el amor del Padre (Lucas 15:20)", "Cuando aún estaba lejos, su padre lo vio, corrió, se echó sobre su cuello y le besó, celebrando que el hijo perdido había sido hallado (Lucas 15:11-24).", "#f97316"),
        ("Los Niños con Jesús", "De los tales es el reino de los cielos (Mateo 19:14)", "Jesús dijo: Dejad a los niños venir a mí y no se lo impidáis, poniéndolos en Sus brazos y bendiciéndolos con ternura (Mateo 19:14; Marcos 10:14-16).", "#fb7185"),
        ("La Oveja Perdida", "Gozo en el cielo por quien vuelve a Dios (Lucas 15:4-7)", "El buen pastor deja las noventa y nueve en el desierto para ir tras la que se perdió, y al hallarla la pone sobre sus hombros gozoso (Lucas 15:4-7).", "#14b8a6"),
        ("Los Panes y los Peces", "Cinco panes y dos peces multiplicados (Juan 6:9-13)", "Jesús dio gracias, repartió el pequeño alimento de un muchacho y sació a más de cinco mil personas, sobrando doce cestas llenas (Mateo 14:17-21; Juan 6:9-13).", "#0284c7"),
        ("La Semilla de Mostaza", "Fe pequeña que crece grande (Mateo 13:31-32)", "Aunque es la más pequeña de todas las semillas, cuando crece se vuelve un árbol frondoso; así obra la fe verdadera puesta en Dios (Mateo 13:31-32; 17:20).", "#84cc16"),
        ("La Vid y los Sarmientos", "Separados de Mí nada podéis hacer (Juan 15:5)", "Jesús es la vid verdadera y nosotros los pámpanos; el que permanece en Él y Su palabra lleva mucho fruto para gloria del Padre (Juan 15:1-8).", "#15803d"),
        ("El Lirio del Campo", "Dios cuida de Su creación (Mateo 6:28-30)", "Ni aun Salomón con toda su gloria se vistió como uno de ellos; buscad primeramente el reino de Dios y Su justicia (Mateo 6:28-33).", "#f43f5e"),
        ("La Lámpara de Aceite", "Lámpara es a mis pies Tu palabra (Salmos 119:105)", "Como las vírgenes prudentes que mantuvieron sus lámparas encendidas con aceite, velad y estad preparados para la venida del Señor (Mateo 25:1-13).", "#f59e0b"),
        ("La Perla Preciosa", "El reino de los cielos vale más que todo (Mateo 13:45-46)", "Semejante a un mercader que busca buenas perlas y, al hallar una de gran precio, vende todo lo que tiene y la compra con gozo (Mateo 13:45-46).", "#0ea5e9"),
        ("El Tesoro Escondido", "Donde esté tu tesoro estará tu corazón (Mateo 6:21; 13:44)", "El reino de los cielos es como un tesoro escondido en un campo, el cual un hombre halla y, lleno de gozo, vende todo para poseerlo (Mateo 13:44).", "#d97706"),
        ("La Casa sobre la Roca", "Firme ante la lluvia y los vientos (Mateo 7:24-25)", "Cualquiera que oye las palabras de Jesús y las hace, es como el hombre prudente que edificó su casa sobre la roca y no cayó (Mateo 7:24-25).", "#334155"),
        ("El Pozo de Agua", "Fuente de agua que salta para vida eterna (Juan 4:14)", "Cualquiera que bebiere de esta agua volverá a tener sed; mas el que bebiere del agua que Jesús da, no tendrá sed jamás (Juan 4:13-14).", "#0891b2"),
        ("El Pan y el Vino", "Haced esto en memoria de Mí (1 Corintios 11:24-26)", "En la Última Cena Jesús tomó el pan y la copa del nuevo pacto en Su sangre, recordándonos Su sacrificio hasta que Él venga (Mateo 26:26-28).", "#be123c"),
        ("La Cruz", "De tal manera amó Dios al mundo (Juan 3:16; 19:17)", "En la cruz del Calvario Cristo llevó nuestros pecados y venció la muerte, reconciliándonos con Dios por medio de Su sangre (Colosenses 1:20; Gálatas 2:20).", "#b91c1c"),
        ("La Corona de Gloria", "Sé fiel hasta la muerte (Apocalipsis 2:10; 1 Pedro 5:4)", "Prometida a los que aman la venida del Señor y perseveran con fe; recibirán la corona incorruptible de gloria del Príncipe de los pastores (2 Timoteo 4:8; 1 Pedro 5:4).", "#eab308"),
        ("El Arpa de David", "Alabad al Señor con arpa y salterio (Salmos 33:2)", "Cuando David tomaba el arpa y tocaba, el rey Saúl hallaba alivio; la alabanza sincera alegra el espíritu y honra a Dios (1 Samuel 16:23; Salmos 33:2).", "#7c3aed"),
        ("La Trompeta", "Sonará la trompeta de Dios (Josué 6:20; 1 Tesalonicenses 4:16)", "Sonó cuando cayeron los muros de Jericó por la fe, y sonará con voz de arcángel el día glorioso en que Cristo venga por Su iglesia (1 Tesalonicenses 4:16).", "#ca8a04"),
        ("La Biblia", "Toda la Escritura es inspirada por Dios (2 Timoteo 3:16)", "Es útil para enseñar, redargüir, corregir e instruir en justicia; lámpara a nuestros pies y lumbrera en nuestro camino (2 Timoteo 3:16-17; Salmos 119:105).", "#1e293b"),
        ("El Corazón", "Sobre toda cosa guardada, guarda tu corazón (Proverbios 4:23)", "Porque de él mana la vida; amarás al Señor tu Dios con todo tu corazón, con toda tu alma y con toda tu mente (Proverbios 4:23; Mateo 22:37).", "#ef4444"),
        ("La Iglesia", "Edificada sobre el fundamento de Cristo (Efesios 2:20)", "Un solo cuerpo unido por el Espíritu, llamado a amar a Dios, servir al prójimo y anunciar las buenas nuevas hasta lo último de la tierra (Mateo 16:18; Hechos 1:8).", "#16a34a"),
    ];

    items
        .iter()
        .enumerate()
        .map(|(i, (name, verse, comic_verse, color))| LoteriaCard {
            id: format!("bib-{}", i + 1),
            number: (i + 1) as u32,
            name: (*name).to_string(),
            verse: (*verse).to_string(),
            comic_verse: (*comic_verse).to_string(),
            chapin_verse_1: (*comic_verse).to_string(),
            chapin_verse_2: (*verse).to_string(),
            color: (*color).to_string(),
            image_data: None,
        })
        .collect()
}

impl Default for LoteriaState {
    fn default() -> Self {
        Self {
            variant: "cards".to_string(),
            deck_theme: "traditional".to_string(),
            deck: default_mexican_loteria_deck(),
            drawn_indices: Vec::new(),
            current_card_index: None,
            digit_count: 6,
            min_num: 1,
            max_num: 56,
            allow_repeats: false,
            drawn_numbers: Vec::new(),
            voice_enabled: true,
            verse_style: "classic".to_string(),
            generated_boards: Vec::new(),
        }
    }
}

impl LoteriaState {
    pub fn generate_boards(&mut self, count: u32, rng: &mut impl Rng) {
        let total = count.clamp(1, 200);
        let card_nums: Vec<u32> = self.deck.iter().map(|c| c.number).collect();
        if card_nums.len() < 16 {
            self.generated_boards.clear();
            return;
        }
        let mut boards = Vec::with_capacity(total as usize);
        for id in 1..=total {
            let mut pool = card_nums.clone();
            pool.shuffle(rng);
            boards.push(LoteriaBoard {
                id,
                cards: pool.into_iter().take(16).collect(),
            });
        }
        self.generated_boards = boards;
    }
    pub fn draw_next(&mut self, rng: &mut impl Rng) -> Result<(), String> {
        if self.variant == "numbers" {
            let max_c = self.digit_count.max(1) as usize;
            if self.drawn_numbers.len() >= max_c {
                return Err("Ya se sortearon todas las cifras configuradas.".to_string());
            }
            if self.max_num < self.min_num {
                return Err("El número máximo debe ser mayor o igual al mínimo.".to_string());
            }
            if self.allow_repeats {
                let n = rng.gen_range(self.min_num..=self.max_num);
                self.drawn_numbers.push(n);
            } else {
                let pool: Vec<u32> = (self.min_num..=self.max_num)
                    .filter(|n| !self.drawn_numbers.contains(n))
                    .collect();
                if pool.is_empty() {
                    return Err("No quedan números disponibles en el rango.".to_string());
                }
                let n = pool[rng.gen_range(0..pool.len())];
                self.drawn_numbers.push(n);
            }
            Ok(())
        } else {
            let remaining: Vec<usize> = (0..self.deck.len())
                .filter(|idx| !self.drawn_indices.contains(idx))
                .collect();
            if remaining.is_empty() {
                return Err("Se terminó el mazo de cartas.".to_string());
            }
            let picked = remaining[rng.gen_range(0..remaining.len())];
            self.drawn_indices.push(picked);
            self.current_card_index = Some(picked);
            Ok(())
        }
    }

    pub fn reset(&mut self) {
        self.drawn_indices.clear();
        self.current_card_index = None;
        self.drawn_numbers.clear();
    }
}

pub fn verify_loteria_board(board: &LoteriaBoard, drawn_card_numbers: &[u32], pattern: &str) -> bool {
    if board.cards.len() != 16 {
        return false;
    }
    let hit = |r: usize, c: usize| drawn_card_numbers.contains(&board.cards[r * 4 + c]);

    match pattern {
        "4 Esquinas" => hit(0, 0) && hit(0, 3) && hit(3, 0) && hit(3, 3),
        "Cuadro Chico" => hit(1, 1) && hit(1, 2) && hit(2, 1) && hit(2, 2),
        "Línea" => {
            let any_row = (0..4).any(|r| (0..4).all(|c| hit(r, c)));
            let any_col = (0..4).any(|c| (0..4).all(|r| hit(r, c)));
            let diag1 = (0..4).all(|i| hit(i, i));
            let diag2 = (0..4).all(|i| hit(i, 3 - i));
            any_row || any_col || diag1 || diag2
        }
        _ => (0..4).all(|r| (0..4).all(|c| hit(r, c))), // Tabla Llena (16)
    }
}

// ======================== AMIGO SECRETO ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SecretSantaParticipant {
    pub id: String,
    pub name: String,
    pub exclusions: Vec<String>, // IDs of people they cannot draw
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SecretSantaAssignment {
    pub giver_id: String,
    pub giver_name: String,
    pub receiver_id: String,
    pub receiver_name: String,
    pub revealed: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SecretSantaState {
    pub participants: Vec<SecretSantaParticipant>,
    pub assignments: Vec<SecretSantaAssignment>,
    pub current_turn_index: usize,
    pub is_turn_revealed: bool,
    pub hide_from_organizer: bool,
    pub event_budget: String,
    pub event_date: String,
}

impl Default for SecretSantaState {
    fn default() -> Self {
        let names = ["Ana García", "Carlos López", "María Rodríguez", "Juan Pérez"];
        let participants = names
            .iter()
            .enumerate()
            .map(|(i, n)| SecretSantaParticipant {
                id: format!("santa-{}", i + 1),
                name: (*n).to_string(),
                exclusions: Vec::new(),
            })
            .collect();
        Self {
            participants,
            assignments: Vec::new(),
            current_turn_index: 0,
            is_turn_revealed: false,
            hide_from_organizer: true,
            event_budget: "$300 MXN".to_string(),
            event_date: "24 de Diciembre".to_string(),
        }
    }
}

fn solve_secret_santa(
    idx: usize,
    participants: &[SecretSantaParticipant],
    used: &mut [bool],
    chosen: &mut Vec<usize>,
    candidates_per_giver: &[Vec<usize>],
) -> bool {
    if idx == participants.len() {
        return true;
    }
    for &rec_idx in &candidates_per_giver[idx] {
        if !used[rec_idx] {
            used[rec_idx] = true;
            chosen.push(rec_idx);
            if solve_secret_santa(idx + 1, participants, used, chosen, candidates_per_giver) {
                return true;
            }
            chosen.pop();
            used[rec_idx] = false;
        }
    }
    false
}

pub fn generate_secret_santa_assignments(
    participants: &[SecretSantaParticipant],
    rng: &mut impl Rng,
) -> Result<Vec<SecretSantaAssignment>, String> {
    if participants.len() < 2 {
        return Err("Se necesitan al menos 2 participantes para el Amigo Secreto.".to_string());
    }

    let mut candidates_per_giver: Vec<Vec<usize>> = Vec::with_capacity(participants.len());
    for (i, giver) in participants.iter().enumerate() {
        let mut opts: Vec<usize> = (0..participants.len())
            .filter(|&j| j != i && !giver.exclusions.contains(&participants[j].id))
            .collect();
        if opts.is_empty() {
            return Err(format!(
                "{} no tiene ninguna persona válida disponible por las exclusiones.",
                giver.name
            ));
        }
        opts.shuffle(rng);
        candidates_per_giver.push(opts);
    }

    let mut used = vec![false; participants.len()];
    let mut chosen = Vec::with_capacity(participants.len());

    if !solve_secret_santa(0, participants, &mut used, &mut chosen, &candidates_per_giver) {
        return Err("No existe una combinación válida con las exclusiones actuales. Quita alguna restricción e intenta de nuevo.".to_string());
    }

    let assignments = participants
        .iter()
        .enumerate()
        .map(|(i, giver)| {
            let receiver = &participants[chosen[i]];
            SecretSantaAssignment {
                giver_id: giver.id.clone(),
                giver_name: giver.name.clone(),
                receiver_id: receiver.id.clone(),
                receiver_name: receiver.name.clone(),
                revealed: false,
            }
        })
        .collect();

    Ok(assignments)
}

// ======================== RIFA POR NUMEROS ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RaffleWinnerRecord {
    pub id: String,
    pub number: u32,
    pub attempt_in_round: u32,
    pub winning_position: u32,
    pub prize: String,
    pub round: u32,
    pub timestamp_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RaffleState {
    pub min_number: u32,
    pub max_number: u32,
    pub winning_position: u32,
    pub requeue_discarded: bool,
    pub exclude_previous_winners: bool,
    pub animation_duration_ms: u32,
    pub current_attempt: u32,
    pub current_number: Option<u32>,
    pub current_is_winner: bool,
    pub is_drawing: bool,
    pub draw_id: u64,
    pub round_counter: u32,
    pub discarded_in_round: Vec<u32>,
    pub eliminated_numbers: Vec<u32>,
    pub winners: Vec<RaffleWinnerRecord>,
}

impl Default for RaffleState {
    fn default() -> Self {
        Self {
            min_number: 1,
            max_number: 100,
            winning_position: 1,
            requeue_discarded: false,
            exclude_previous_winners: true,
            animation_duration_ms: 2400,
            current_attempt: 0,
            current_number: None,
            current_is_winner: false,
            is_drawing: false,
            draw_id: 0,
            round_counter: 0,
            discarded_in_round: Vec::new(),
            eliminated_numbers: Vec::new(),
            winners: Vec::new(),
        }
    }
}

impl RaffleState {
    pub fn available_pool(&self) -> Vec<u32> {
        if self.max_number < self.min_number {
            return Vec::new();
        }
        (self.min_number..=self.max_number)
            .filter(|n| !self.eliminated_numbers.contains(n))
            .collect()
    }

    pub fn start_draw(&mut self, rng: &mut impl Rng) -> Result<u32, String> {
        if self.is_drawing {
            return self
                .current_number
                .ok_or_else(|| "Ya hay un sorteo en curso.".to_string());
        }
        if self.max_number < self.min_number {
            return Err("El número máximo debe ser mayor o igual al mínimo.".to_string());
        }

        if self.current_is_winner {
            self.current_attempt = 0;
            self.discarded_in_round.clear();
            self.current_is_winner = false;
        }

        let pool = self.available_pool();
        if pool.is_empty() {
            return Err("No quedan números disponibles en la rifa. Reinicia la rifa para volver a empezar.".to_string());
        }

        let picked = pool[rng.gen_range(0..pool.len())];
        self.current_attempt += 1;
        let target_pos = self.winning_position.max(1);
        self.current_number = Some(picked);
        self.current_is_winner = self.current_attempt >= target_pos;
        self.is_drawing = true;
        self.draw_id += 1;
        Ok(picked)
    }

    pub fn finish_draw(&mut self, draw_id: u64, prize: String, timestamp_ms: u64) -> bool {
        if !self.is_drawing || self.draw_id != draw_id {
            return false;
        }
        self.is_drawing = false;

        if let Some(num) = self.current_number {
            if self.current_is_winner {
                self.round_counter += 1;
                let round = self.round_counter;
                self.winners.insert(
                    0,
                    RaffleWinnerRecord {
                        id: format!("raf-{}-{}", round, timestamp_ms),
                        number: num,
                        attempt_in_round: self.current_attempt,
                        winning_position: self.winning_position.max(1),
                        prize,
                        round,
                        timestamp_ms,
                    },
                );
                if self.exclude_previous_winners && !self.eliminated_numbers.contains(&num) {
                    self.eliminated_numbers.push(num);
                }
            } else {
                self.discarded_in_round.push(num);
                if !self.requeue_discarded && !self.eliminated_numbers.contains(&num) {
                    self.eliminated_numbers.push(num);
                }
            }
        }
        true
    }

    pub fn reset(&mut self) {
        self.current_attempt = 0;
        self.current_number = None;
        self.current_is_winner = false;
        self.is_drawing = false;
        self.round_counter = 0;
        self.discarded_in_round.clear();
        self.eliminated_numbers.clear();
        self.winners.clear();
    }
}

// ======================== TRIVIA ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TriviaQuestion {
    pub id: String,
    pub category: String,
    pub question: String,
    pub options: [String; 4],
    pub correct_index: usize,
    pub reference: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TriviaTeam {
    pub id: String,
    pub name: String,
    pub color: String,
    pub score: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TriviaState {
    pub questions: Vec<TriviaQuestion>,
    pub current_index: usize,
    pub reveal_answer: bool,
    pub timer_seconds: u32,
    pub timer_running: bool,
    pub timer_started_ms: u64,
    pub teams: Vec<TriviaTeam>,
}

pub fn default_biblical_trivia_questions() -> Vec<TriviaQuestion> {
    let items: [(&str, &str, [&str; 4], usize, &str); 20] = [
        ("Antiguo Testamento", "¿Cuántos días y noches llovió sobre la tierra durante el diluvio?", ["7 días", "40 días", "12 días", "100 días"], 1, "Génesis 7:12"),
        ("Antiguo Testamento", "¿Con qué arma derrotó David al gigante Goliat?", ["Una espada", "Una lanza", "Una honda y una piedra", "Un arco"], 2, "1 Samuel 17:49-50"),
        ("Antiguo Testamento", "¿Qué pidió el rey Salomón a Dios cuando Él le dijo que pidiera lo que quisiera?", ["Larga vida", "Riquezas", "Un corazón entendido (sabiduría)", "Victoria en la guerra"], 2, "1 Reyes 3:9"),
        ("Antiguo Testamento", "¿Cuántos días estuvo Jonás en el vientre del gran pez?", ["1 día", "3 días y 3 noches", "7 días", "40 días"], 1, "Jonás 1:17"),
        ("Antiguo Testamento", "¿En qué monte recibió Moisés las tablas de los Diez Mandamientos?", ["Monte Carmelo", "Monte Sinaí", "Monte de los Olivos", "Monte Ararat"], 1, "Éxodo 19:20; 31:18"),
        ("Antiguo Testamento", "¿Qué señal puso Dios en las nubes como pacto de no volver a destruir la tierra con diluvio?", ["Una estrella", "Un arcoíris", "Una columna de fuego", "Una paloma"], 1, "Génesis 9:13"),
        ("Antiguo Testamento", "¿Quién fue echado al foso de los leones por orar a Dios?", ["José", "Daniel", "Elías", "Jeremías"], 1, "Daniel 6:16"),
        ("Antiguo Testamento", "¿Qué reina intercedió con valentía ante el rey Asuero para salvar al pueblo judío?", ["Rut", "Ester", "Débora", "Sara"], 1, "Ester 7:3"),
        ("Nuevo Testamento", "¿En qué ciudad nació Jesús?", ["Nazaret", "Jerusalén", "Belén", "Capernaúm"], 2, "Mateo 2:1; Lucas 2:4-7"),
        ("Nuevo Testamento", "¿Cuál fue la primera señal (milagro) que hizo Jesús en Caná de Galilea?", ["Multiplicar panes", "Convertir el agua en vino", "Caminar sobre el mar", "Sanar a un ciego"], 1, "Juan 2:1-11"),
        ("Nuevo Testamento", "¿Con cuántos panes y peces alimentó Jesús a más de cinco mil personas?", ["2 panes y 5 peces", "5 panes y 2 peces", "7 panes y 3 peces", "12 panes y 2 peces"], 1, "Mateo 14:17-21"),
        ("Nuevo Testamento", "¿Quién subió a un árbol sicómoro para poder ver a Jesús?", ["Bartimeo", "Zaqueo", "Nicodemo", "Lázaro"], 1, "Lucas 19:4"),
        ("Nuevo Testamento", "¿A quién resucitó Jesús después de llevar cuatro días en el sepulcro?", ["Esteban", "Lázaro", "Jairo", "Pedro"], 1, "Juan 11:39-44"),
        ("Nuevo Testamento", "¿Qué discípulo caminó brevemente sobre el agua hacia Jesús?", ["Juan", "Andrés", "Pedro", "Tomás"], 2, "Mateo 14:29"),
        ("Nuevo Testamento", "¿En qué río fue bautizado Jesús por Juan el Bautista?", ["Río Éufrates", "Río Nilo", "Río Jordán", "Río Tigris"], 2, "Mateo 3:13"),
        ("Nuevo Testamento", "¿Qué apóstol escribió la carta a los Filipenses donde dice 'Todo lo puedo en Cristo que me fortalece'?", ["Pedro", "Pablo", "Santiago", "Juan"], 1, "Filipenses 4:13"),
        ("Parábolas", "En la parábola de la oveja perdida, ¿cuántas ovejas dejó el pastor en el desierto para buscar la perdida?", ["50", "99", "12", "70"], 1, "Lucas 15:4"),
        ("Parábolas", "¿Sobre qué edificó su casa el hombre prudente según la enseñanza de Jesús?", ["Sobre la arena", "Sobre la roca", "Sobre el monte", "Sobre madera"], 1, "Mateo 7:24"),
        ("Biblia General", "¿Cuál es el libro más largo de la Biblia en cantidad de capítulos (150)?", ["Génesis", "Isaías", "Salmos", "Proverbios"], 2, "Salmos 1-150"),
        ("Biblia General", "¿Cuál es el mandamiento más grande según Jesús?", ["No hurtarás", "Amarás al Señor tu Dios con todo tu corazón", "Honrarás a tu padre y a tu madre", "Guardarás el día de reposo"], 1, "Mateo 22:37-38"),
    ];

    items
        .iter()
        .enumerate()
        .map(|(i, (cat, q, opts, corr, reference))| TriviaQuestion {
            id: format!("triv-{}", i + 1),
            category: (*cat).to_string(),
            question: (*q).to_string(),
            options: [
                opts[0].to_string(),
                opts[1].to_string(),
                opts[2].to_string(),
                opts[3].to_string(),
            ],
            correct_index: *corr,
            reference: (*reference).to_string(),
        })
        .collect()
}

impl Default for TriviaState {
    fn default() -> Self {
        Self {
            questions: default_biblical_trivia_questions(),
            current_index: 0,
            reveal_answer: false,
            timer_seconds: 25,
            timer_running: false,
            timer_started_ms: 0,
            teams: vec![
                TriviaTeam { id: "t1".into(), name: "Equipo Rojo".into(), color: "#ef4444".into(), score: 0 },
                TriviaTeam { id: "t2".into(), name: "Equipo Azul".into(), color: "#3b82f6".into(), score: 0 },
                TriviaTeam { id: "t3".into(), name: "Equipo Verde".into(), color: "#10b981".into(), score: 0 },
            ],
        }
    }
}

// ======================== ¡AGUAS! / PASTELAZO (PALABRA OCULTA) ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordDropEntry {
    pub word: String,
    pub hint: String,
    #[serde(default)]
    pub category: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct WordDropMedia {
    pub waiting: Option<String>,
    pub water: Option<String>,
    pub flour: Option<String>,
    pub pie: Option<String>,
    pub victory: Option<String>,
}

fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WordDropState {
    pub style: String, // "water" | "flour" | "pie"
    pub word: String,
    pub hint: String,
    #[serde(default = "default_true")]
    pub show_hint: bool,
    pub max_errors: u32,
    pub guessed_letters: Vec<String>,
    pub bank: Vec<WordDropEntry>,
    #[serde(default)]
    pub media: WordDropMedia,
}

pub fn default_word_drop_bank() -> Vec<WordDropEntry> {
    let items: [(&str, &str); 20] = [
        ("ARCA DE NOE", "Embarcación construida por fe (Génesis 6)"),
        ("ZARZA ARDIENTE", "Donde Dios llamó a Moisés (Éxodo 3)"),
        ("BUEN SAMARITANO", "Parábola sobre amar al prójimo (Lucas 10)"),
        ("ESTRELLA DE BELEN", "Guió a los sabios de oriente (Mateo 2)"),
        ("HIJO PRODIGO", "Regresó a los brazos de su padre (Lucas 15)"),
        ("REINA ESTER", "Intercedió con valentía por su pueblo"),
        ("DAVID Y GOLIAT", "La fe venció al gigante (1 Samuel 17)"),
        ("PANES Y PECES", "Milagro con cinco panes y dos peces"),
        ("MONTE SINAI", "Donde Moisés recibió la ley de Dios"),
        ("SEMILLA DE MOSTAZA", "Pequeña semilla comparada con la fe"),
        ("OVEJA PERDIDA", "El pastor la buscó con gozo (Lucas 15)"),
        ("CASA SOBRE LA ROCA", "Cimiento firme ante la tormenta"),
        ("DANIEL EN EL FOSO", "Dios cerró la boca de los leones"),
        ("CORONA DE GLORIA", "Promesa para los que perseveran fieles"),
        ("ARPA DE DAVID", "Instrumento de alabanza en Israel"),
        ("MAR ROJO", "Dios abrió camino en seco para Israel"),
        ("PERLA PRECIOSA", "Vale más que todo lo que tenemos"),
        ("AGUAS VIVAS", "Lo que Jesús ofreció junto al pozo"),
        ("LAMPARA DE ACEITE", "Vírgenes prudentes listas para el Señor"),
        ("GRAN COMISION", "Id y haced discípulos a todas las naciones"),
    ];
    items
        .iter()
        .map(|(w, h)| WordDropEntry {
            word: (*w).to_string(),
            hint: (*h).to_string(),
            category: None,
        })
        .collect()
}

impl Default for WordDropState {
    fn default() -> Self {
        Self {
            style: "water".to_string(),
            word: "ARCA DE NOE".to_string(),
            hint: "Embarcación construida por fe (Génesis 6)".to_string(),
            show_hint: true,
            max_errors: 6,
            guessed_letters: Vec::new(),
            bank: default_word_drop_bank(),
            media: WordDropMedia::default(),
        }
    }
}

pub fn normalize_spanish_char(ch: char) -> char {
    match ch.to_ascii_uppercase() {
        'Á' | 'À' | 'Ä' => 'A',
        'É' | 'È' | 'Ë' => 'E',
        'Í' | 'Ì' | 'Ï' => 'I',
        'Ó' | 'Ò' | 'Ö' => 'O',
        'Ú' | 'Ù' | 'Ü' => 'U',
        other => other.to_uppercase().next().unwrap_or(other),
    }
}

impl WordDropState {
    pub fn wrong_guesses_count(&self) -> u32 {
        let word_chars: Vec<char> = self.word.chars().map(normalize_spanish_char).collect();
        self.guessed_letters
            .iter()
            .filter(|l| {
                let c = l.chars().next().map(normalize_spanish_char).unwrap_or(' ');
                c.is_alphabetic() && !word_chars.contains(&c)
            })
            .count() as u32
    }

    pub fn is_won(&self) -> bool {
        let guessed: Vec<char> = self
            .guessed_letters
            .iter()
            .filter_map(|l| l.chars().next())
            .map(normalize_spanish_char)
            .collect();
        let letters: Vec<char> = self
            .word
            .chars()
            .map(normalize_spanish_char)
            .filter(|c| c.is_alphabetic())
            .collect();
        !letters.is_empty() && letters.iter().all(|c| guessed.contains(c))
    }

    pub fn is_lost(&self) -> bool {
        self.wrong_guesses_count() >= self.max_errors.max(1)
    }
}

// ======================== EQUIPOS Y TORNEO (BRACKETS) ========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BracketTeam {
    pub id: String,
    pub name: String,
    pub color: String,
    pub members: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BracketMatch {
    pub id: String,
    pub round_index: usize,
    pub match_index: usize,
    pub team_a: Option<String>,
    pub team_b: Option<String>,
    pub winner: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BracketState {
    pub view_mode: String, // "teams" | "tournament"
    pub team_count: u32,
    pub teams: Vec<BracketTeam>,
    pub matches: Vec<BracketMatch>,
    pub total_rounds: usize,
    pub champion: Option<String>,
}

impl Default for BracketState {
    fn default() -> Self {
        Self {
            view_mode: "teams".to_string(),
            team_count: 2,
            teams: Vec::new(),
            matches: Vec::new(),
            total_rounds: 0,
            champion: None,
        }
    }
}

impl BracketState {
    pub fn generate_teams(&mut self, names: &[String], team_count: u32, rng: &mut impl Rng) -> Result<(), String> {
        if names.len() < 2 {
            return Err("Se necesitan al menos 2 participantes activos para armar equipos.".to_string());
        }
        let count = team_count.clamp(2, 12) as usize;
        let palette = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#f97316"];
        let mut shuffled = names.to_vec();
        shuffled.shuffle(rng);

        let mut teams: Vec<BracketTeam> = (0..count)
            .map(|i| BracketTeam {
                id: format!("team-{}", i + 1),
                name: format!("Equipo {}", i + 1),
                color: palette[i % palette.len()].to_string(),
                members: Vec::new(),
            })
            .collect();

        for (idx, member) in shuffled.into_iter().enumerate() {
            teams[idx % count].members.push(member);
        }

        self.teams = teams;
        self.view_mode = "teams".to_string();
        Ok(())
    }

    pub fn generate_bracket(&mut self, names: &[String], rng: &mut impl Rng) -> Result<(), String> {
        if names.len() < 2 {
            return Err("Se necesitan al menos 2 participantes o equipos para generar el torneo.".to_string());
        }
        let mut pool = names.to_vec();
        pool.shuffle(rng);

        let mut size = 2usize;
        while size < pool.len() && size < 32 {
            size *= 2;
        }
        let total_rounds = (size as f64).log2() as usize;

        let mut matches = Vec::new();
        let first_round_matches = size / 2;

        // Seed round 0
        for m in 0..first_round_matches {
            let a = pool.get(m * 2).cloned();
            let b = pool.get(m * 2 + 1).cloned();
            let winner = match (&a, &b) {
                (Some(x), None) => Some(x.clone()),
                (None, Some(y)) => Some(y.clone()),
                _ => None,
            };
            matches.push(BracketMatch {
                id: format!("r0-m{}", m),
                round_index: 0,
                match_index: m,
                team_a: a,
                team_b: b,
                winner,
            });
        }

        // Subsequent empty rounds
        for r in 1..total_rounds {
            let count = size >> (r + 1);
            for m in 0..count {
                matches.push(BracketMatch {
                    id: format!("r{}-m{}", r, m),
                    round_index: r,
                    match_index: m,
                    team_a: None,
                    team_b: None,
                    winner: None,
                });
            }
        }

        self.matches = matches;
        self.total_rounds = total_rounds;
        self.champion = None;
        self.view_mode = "tournament".to_string();

        // Auto-propagate BYE winners from round 0
        for m in 0..first_round_matches {
            if let Some(w) = self.matches[m].winner.clone() {
                self.propagate_winner(0, m, &w);
            }
        }

        Ok(())
    }

    fn propagate_winner(&mut self, round_index: usize, match_index: usize, winner: &str) {
        if round_index + 1 >= self.total_rounds {
            self.champion = Some(winner.to_string());
            return;
        }
        let next_round = round_index + 1;
        let next_match_idx = match_index / 2;
        let is_slot_a = match_index % 2 == 0;

        if let Some(next_m) = self
            .matches
            .iter_mut()
            .find(|m| m.round_index == next_round && m.match_index == next_match_idx)
        {
            if is_slot_a {
                next_m.team_a = Some(winner.to_string());
            } else {
                next_m.team_b = Some(winner.to_string());
            }
        }
    }

    pub fn set_match_winner(&mut self, round_index: usize, match_index: usize, winner: String) {
        if let Some(m) = self
            .matches
            .iter_mut()
            .find(|m| m.round_index == round_index && m.match_index == match_index)
        {
            m.winner = Some(winner.clone());
        }
        self.propagate_winner(round_index, match_index, &winner);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use rand::SeedableRng;

    #[test]
    fn bingo_draws_unique_numbers_without_repeats() {
        let mut bingo = BingoState::default();
        let mut rng = rand::rngs::StdRng::seed_from_u64(123);
        for _ in 0..75 {
            assert!(bingo.draw_next(&mut rng).is_ok());
        }
        assert_eq!(bingo.called_numbers.len(), 75);
        assert!(bingo.draw_next(&mut rng).is_err());
    }

    #[test]
    fn loteria_cards_draw_without_repeats() {
        let mut lot = LoteriaState::default();
        let mut rng = rand::rngs::StdRng::seed_from_u64(456);
        for _ in 0..54 {
            assert!(lot.draw_next(&mut rng).is_ok());
        }
        assert_eq!(lot.drawn_indices.len(), 54);
        assert!(lot.draw_next(&mut rng).is_err());
    }

    #[test]
    fn secret_santa_respects_exclusions_and_no_self_match() {
        let participants = vec![
            SecretSantaParticipant {
                id: "1".into(),
                name: "Ana".into(),
                exclusions: vec!["2".into()],
            },
            SecretSantaParticipant {
                id: "2".into(),
                name: "Carlos".into(),
                exclusions: vec!["1".into()],
            },
            SecretSantaParticipant {
                id: "3".into(),
                name: "María".into(),
                exclusions: vec![],
            },
            SecretSantaParticipant {
                id: "4".into(),
                name: "Juan".into(),
                exclusions: vec![],
            },
        ];
        let mut rng = rand::rngs::StdRng::seed_from_u64(789);
        let res = generate_secret_santa_assignments(&participants, &mut rng).unwrap();
        assert_eq!(res.len(), 4);
        for a in &res {
            assert_ne!(a.giver_id, a.receiver_id);
        }
        let ana = res.iter().find(|a| a.giver_id == "1").unwrap();
        assert_ne!(ana.receiver_id, "2");
        let carlos = res.iter().find(|a| a.giver_id == "2").unwrap();
        assert_ne!(carlos.receiver_id, "1");
    }

    #[test]
    fn raffle_winning_position_discards_until_target_and_respects_requeue() {
        let mut rng = rand::rngs::StdRng::seed_from_u64(99);
        let mut raffle = RaffleState {
            min_number: 1,
            max_number: 5,
            winning_position: 3,
            requeue_discarded: false,
            exclude_previous_winners: true,
            ..Default::default()
        };

        // Attempt 1 (discarded)
        let n1 = raffle.start_draw(&mut rng).unwrap();
        assert!(!raffle.current_is_winner);
        assert!(raffle.finish_draw(raffle.draw_id, "Premio 1".into(), 100));
        assert_eq!(raffle.discarded_in_round, vec![n1]);
        assert!(raffle.eliminated_numbers.contains(&n1));

        // Attempt 2 (discarded)
        let n2 = raffle.start_draw(&mut rng).unwrap();
        assert_ne!(n2, n1);
        assert!(!raffle.current_is_winner);
        assert!(raffle.finish_draw(raffle.draw_id, "Premio 1".into(), 200));

        // Attempt 3 (winner!)
        let n3 = raffle.start_draw(&mut rng).unwrap();
        assert!(raffle.current_is_winner);
        assert!(raffle.finish_draw(raffle.draw_id, "Premio 1".into(), 300));
        assert_eq!(raffle.winners.len(), 1);
        assert_eq!(raffle.winners[0].number, n3);
        assert_eq!(raffle.eliminated_numbers.len(), 3);

        // Now test requeue_discarded = true
        raffle.reset();
        raffle.requeue_discarded = true;
        let d1 = raffle.start_draw(&mut rng).unwrap();
        assert!(raffle.finish_draw(raffle.draw_id, "Premio 2".into(), 400));
        assert_eq!(raffle.discarded_in_round, vec![d1]);
        assert!(raffle.eliminated_numbers.is_empty());
    }

    #[test]
    fn bingo_and_loteria_board_verification_works() {
        let mut rng = rand::rngs::StdRng::seed_from_u64(55);
        let mut bingo = BingoState::default();
        bingo.generate_boards(3, &mut rng);
        assert_eq!(bingo.generated_boards.len(), 3);
        let b1 = &bingo.generated_boards[0];
        let first_row: Vec<u32> = b1.grid[0..5].to_vec();
        assert!(verify_bingo_board(b1, &first_row, "Línea"));
        assert!(!verify_bingo_board(b1, &first_row, "Cartón Llena"));

        let mut lot = LoteriaState::default();
        lot.generate_boards(3, &mut rng);
        assert_eq!(lot.generated_boards.len(), 3);
        let l1 = &lot.generated_boards[0];
        let corners = vec![l1.cards[0], l1.cards[3], l1.cards[12], l1.cards[15]];
        assert!(verify_loteria_board(l1, &corners, "4 Esquinas"));
        assert!(!verify_loteria_board(l1, &corners, "Tabla Llena"));

        let bib = default_biblical_loteria_deck();
        assert_eq!(bib.len(), 54);
        assert!(bib.iter().all(|c| !c.verse.is_empty() && !c.comic_verse.is_empty()));
    }

    #[test]
    fn word_drop_handles_accents_win_and_loss() {
        let mut wd = WordDropState {
            word: "ÁRBOl".to_string(),
            max_errors: 2,
            ..Default::default()
        };
        wd.guessed_letters = vec!["A".into(), "R".into(), "B".into(), "O".into(), "L".into()];
        assert!(wd.is_won());
        assert_eq!(wd.wrong_guesses_count(), 0);

        wd.guessed_letters = vec!["X".into(), "Z".into()];
        assert!(wd.is_lost());
    }

    #[test]
    fn bracket_advances_winner_to_champion() {
        let mut rng = rand::rngs::StdRng::seed_from_u64(11);
        let mut br = BracketState::default();
        let names = vec!["Ana".into(), "Luis".into(), "Sofía".into(), "Mateo".into()];
        br.generate_bracket(&names, &mut rng).unwrap();
        assert_eq!(br.total_rounds, 2);

        let w0 = br.matches[0].team_a.clone().unwrap();
        let w1 = br.matches[1].team_b.clone().unwrap();
        br.set_match_winner(0, 0, w0.clone());
        br.set_match_winner(0, 1, w1.clone());
        br.set_match_winner(1, 0, w0.clone());
        assert_eq!(br.champion, Some(w0));
    }
}
