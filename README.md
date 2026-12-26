# Ruleta Pro (`v0.1.4`)

> *«¡Den tan gratuitamente como han recibido! Trabajen de buena gana en todo lo que hagan, como si fuera para el Señor y no para la gente.»*  
> — **Mateo 10:8; Colosenses 3:23 (NTV)**

**Ruleta Pro** es una suite **100% gratuita y sin fines de lucro** creada por **JVillatoro** para iglesias, ministerios juveniles, escuelas dominicales, células y equipos cristianos. Funciona tanto en **computadora de escritorio (Windows, macOS y Linux)**, **teléfonos Android (`.apk`)** como **directamente en el navegador web (instalable como PWA en iPhone y Android)**.

- **Usar en el navegador / instalar PWA (sin tienda):** https://izethagt.github.io/ruleta-pro/
- **Descargar instaladores oficiales (Windows, macOS, Linux, Android `.apk`):** https://github.com/izethagt/ruleta-pro/releases
- **Comentarios, sugerencias o testimonios:** `juenvigu@gmail.com` · [GitHub Issues](https://github.com/izethagt/ruleta-pro/issues)

---

## ✨ Funciones principales

### 🖥️ Modo Presentador + Proyector
- Controla todo desde tu laptop mientras el televisor o proyector muestra únicamente las animaciones, resultados y el **Modo Cortina** (`B`).
- En la **App de escritorio** (Tauri), detecta automáticamente tu segunda pantalla y abre el proyector en pantalla completa.
- En la **Versión Web**, abre una ventana emergente sincronizada al instante con `BroadcastChannel`.

### 🎡 Ruleta LED y 🎱 Tómbola 3D
- **Ruleta clásica mejorada:** Aro metálico cromado/dorado, 24 luces LED perimetrales que persiguen el giro, brillo radial de escenario, logotipos personalizados, sonidos independientes y confeti.
- **Tómbola 3D estilo lotería:** Jaula de cristal con doble reflejo curvo, 24 LEDs dorados animados, bolas 3D con iniciales y tubo frontal iluminado que revela el nombre completo del ganador.

### 🎟️ Rifa por Números
- Define rango mínimo/máximo, qué turno gana en cada ronda (1.º, 2.º, 3.º, 5.º o personalizado), si los descartados regresan o se eliminan del sorteo y si se excluyen ganadores previos.

### 🎱 Bingo (75 y 90 bolas)
- Voz automática (TTS) adaptada al idioma, figuras configurables (`Línea`, `4 Esquinas`, `Letra X`, `Cartón Llena`), generación de cartones numerados listos para imprimir y verificador automático.

### 🃏 Lotería Tradicional y Lotería Bíblica (54 cartas)
- 54 cartas ilustradas en ambos mazos, versos bíblicos y frases tradicionales/chapinas, voz automática (TTS), cartones 4×4 imprimibles con tu logo y verificador integrado.

### ❓ Trivia Bíblica (250 preguntas por defecto)
- **5 categorías listas para usar (50 preguntas cada una):**
  - Antiguo Testamento (50)
  - Nuevo Testamento (50)
  - Parábolas y Milagros (50)
  - Profetas y Reyes (50)
  - Cartas Paulinas y Apocalipsis (50)
- **Filtro por tema o Mixto (Todas).**
- **Selección de respuesta (`A`, `B`, `C`, `D`)** sincronizada con el proyector.
- **Reloj con bloqueo automático:** al llegar a `0 s`, se bloquean las opciones y se revela la respuesta correcta automáticamente.
- **Importación/Exportación por lotes en Excel (`.xls`)**, `.xlsx`, `.csv`, `.tsv` y `.txt`, más **prompt listo para IA**.
- Marcador de equipos en vivo.

### 🎂 ¡Aguas! / Pastelazo (299 palabras y frases por defecto)
- Alternativa sana y divertida al ahorcado con videos 3D animados (espera, globo de agua, globo de harina, ¡pastelazo! y victoria).
- **Cuerdas trenzadas reales cortándose** con tijera animada `✂`, sonido metálico de tijera, vibración de suspenso y explosión de partículas al perder.
- **299 entradas incluidas:** **150 Frases Bíblicas** y **149 Palabras Bíblicas** (con filtro **`Mixto`**, **`Frases Bíblicas`** o **`Palabras Bíblicas`**).
- Botón **`Pista visible` / `Pista oculta`** para controlar la dificultad.
- Importación/Exportación por lotes en **`.xls`**, `.xlsx`, `.csv` y soporte completo de la letra **`Ñ`**.

### 🏆 Equipos y Torneo
- Genera equipos aleatorios equilibrados y llaves de eliminación directa proyectadas en pantalla grande.

### 🌐 3 Idiomas integrados (`ES | EN | PT`)
- Interfaz completa traducida en **Español**, **Inglés** y **Portugués**.
- Voz automática TTS (`es-GT`, `en-US`, `pt-BR`), plantillas Excel y prompts de IA adaptados al idioma activo.
- Sincronización automática de bancos incluidos al cambiar de idioma.

### 🧹 Botones de Vaciar y Restaurar
- Botones individuales **`Vaciar`** (deja el banco en 0 para cargar tus propios datos) y **`Restaurar`** (vuelve al contenido incluido) en Trivia, ¡Aguas!/Pastelazo y Participantes.
- Controles generales **`Vaciar toda la app (a 0)`** y **`Restaurar todo de fábrica`** en **`Reglas y Audio`**.

---

## 🛠️ Desarrollo local

```bash
npm install
npm run dev          # Modo web en http://localhost:1420
npm run tauri dev    # App de escritorio Tauri en desarrollo
npm run build        # Compilación frontend TypeScript + Vite
cargo test --manifest-path src-tauri/Cargo.toml   # Pruebas unitarias Rust
npm run tauri build  # Instaladores nativos para el SO actual
```

---

## 📖 Guía para tutoriales (NotebookLM)
Se incluye el documento [docs/GUIA_NOTEBOOKLM_RULETA_PRO.md](docs/GUIA_NOTEBOOKLM_RULETA_PRO.md), listo para subir directamente a **Google NotebookLM** y generar podcasts explicativos, guías paso a paso y preguntas frecuentes para voluntarios y líderes.
