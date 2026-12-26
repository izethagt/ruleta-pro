mod games;

use games::{
    default_biblical_loteria_deck, default_mexican_loteria_deck,
    generate_secret_santa_assignments, BingoState, BracketState, LoteriaCard, LoteriaState,
    RaffleState, SecretSantaParticipant, SecretSantaState, TriviaQuestion, TriviaState,
    TriviaTeam, WordDropEntry, WordDropMedia, WordDropState,
};
use rand::seq::SliceRandom;
use rand::Rng;
use serde::{Deserialize, Serialize};
use std::f64::consts::PI;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};
#[cfg(desktop)]
use tauri::{PhysicalPosition, WebviewUrl, WebviewWindowBuilder, WindowEvent};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Entry {
    pub id: String,
    pub label: String,
    pub color: String,
    pub weight: f64,
    pub enabled: bool,
    pub image_data: Option<String>,
}

fn default_true() -> bool {
    true
}
fn default_volume() -> f64 {
    0.75
}
fn default_spin_sound_id() -> String {
    "classic-tick".to_string()
}
fn default_winner_sound_id() -> String {
    "fanfare".to_string()
}
fn default_draw_mode() -> String {
    "wheel".to_string()
}
fn default_tombola_style() -> String {
    "drum".to_string()
}
fn default_language() -> String {
    "es".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WheelSettings {
    pub title: String,
    #[serde(default = "default_language")]
    pub language: String,
    #[serde(default = "default_draw_mode")]
    pub draw_mode: String,
    #[serde(default = "default_tombola_style")]
    pub tombola_style: String,
    #[serde(default)]
    pub prize_title: String,
    #[serde(default)]
    pub show_ticket_numbers: bool,
    pub spin_duration_ms: u32,
    pub manual_stop_mode: bool,
    pub remove_winner_after_spin: bool,
    pub hide_winner_after_spin: bool,
    pub show_weights_proportionally: bool,
    pub sound_enabled: bool,
    #[serde(default = "default_true")]
    pub spin_sound_enabled: bool,
    #[serde(default = "default_volume")]
    pub spin_volume: f64,
    #[serde(default = "default_spin_sound_id")]
    pub spin_sound_id: String,
    #[serde(default = "default_true")]
    pub winner_sound_enabled: bool,
    #[serde(default = "default_volume")]
    pub winner_volume: f64,
    #[serde(default = "default_winner_sound_id")]
    pub winner_sound_id: String,
    #[serde(default)]
    pub custom_winner_sound: Option<String>,
    pub sound_in_projector_only: bool,
    pub confetti_enabled: bool,
    pub theme_id: String,
    pub background_style: String,
    pub background_color: String,
    pub background_image: Option<String>,
    pub center_logo: Option<String>,
    pub curtain_title: String,
    pub curtain_subtitle: String,
}

impl Default for WheelSettings {
    fn default() -> Self {
        Self {
            title: "Gran Sorteo".to_string(),
            language: "es".to_string(),
            draw_mode: "wheel".to_string(),
            tombola_style: "drum".to_string(),
            prize_title: String::new(),
            show_ticket_numbers: false,
            spin_duration_ms: 6000,
            manual_stop_mode: false,
            remove_winner_after_spin: false,
            hide_winner_after_spin: false,
            show_weights_proportionally: true,
            sound_enabled: true,
            spin_sound_enabled: true,
            spin_volume: 0.75,
            spin_sound_id: "classic-tick".to_string(),
            winner_sound_enabled: true,
            winner_volume: 0.8,
            winner_sound_id: "fanfare".to_string(),
            custom_winner_sound: None,
            sound_in_projector_only: false,
            confetti_enabled: true,
            theme_id: "vibrant".to_string(),
            background_style: "dark-radial".to_string(),
            background_color: "#0f172a".to_string(),
            background_image: None,
            center_logo: None,
            curtain_title: "Próximo sorteo en breve...".to_string(),
            curtain_subtitle: "Prepárate para participar".to_string(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WinnerRecord {
    pub id: String,
    pub entry_id: String,
    pub label: String,
    pub color: String,
    pub round: u32,
    pub timestamp_ms: u64,
    #[serde(default)]
    pub prize: String,
    #[serde(default)]
    pub ticket_number: Option<u32>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct SpinState {
    pub is_spinning: bool,
    pub is_cruising: bool,
    pub start_angle: f64,
    pub current_angle: f64,
    pub target_angle: f64,
    pub duration_ms: u32,
    pub winner_id: Option<String>,
    pub winner_label: Option<String>,
    pub winner_color: Option<String>,
    #[serde(default)]
    pub winner_ticket_number: Option<u32>,
    pub show_winner_modal: bool,
    pub spin_id: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppState {
    pub entries: Vec<Entry>,
    pub settings: WheelSettings,
    pub history: Vec<WinnerRecord>,
    pub curtain_mode: bool,
    pub projector_open: bool,
    pub spin: SpinState,
    pub round_counter: u32,
    #[serde(default)]
    pub bingo: BingoState,
    #[serde(default)]
    pub loteria: LoteriaState,
    #[serde(default)]
    pub secret_santa: SecretSantaState,
    #[serde(default)]
    pub raffle: RaffleState,
    #[serde(default)]
    pub trivia: TriviaState,
    #[serde(default)]
    pub word_drop: WordDropState,
    #[serde(default)]
    pub bracket: BracketState,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct PersistedData {
    entries: Vec<Entry>,
    settings: WheelSettings,
    history: Vec<WinnerRecord>,
    round_counter: u32,
    #[serde(default)]
    bingo: BingoState,
    #[serde(default)]
    loteria: LoteriaState,
    #[serde(default)]
    secret_santa: SecretSantaState,
    #[serde(default)]
    raffle: RaffleState,
    #[serde(default)]
    trivia: TriviaState,
    #[serde(default)]
    word_drop: WordDropState,
    #[serde(default)]
    bracket: BracketState,
}

impl Default for AppState {
    fn default() -> Self {
        let palette = ["#ef4444", "#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899"];
        let default_names = [
            "Ana García",
            "Carlos López",
            "María Rodríguez",
            "Juan Pérez",
            "Sofía Martínez",
            "Diego Hernández",
            "Lucía Gómez",
            "Andrés Torres",
        ];
        let entries = default_names
            .iter()
            .enumerate()
            .map(|(i, name)| Entry {
                id: format!("entry-{}", i + 1),
                label: (*name).to_string(),
                color: palette[i % palette.len()].to_string(),
                weight: 1.0,
                enabled: true,
                image_data: None,
            })
            .collect();

        Self {
            entries,
            settings: WheelSettings::default(),
            history: Vec::new(),
            curtain_mode: false,
            projector_open: false,
            spin: SpinState::default(),
            round_counter: 0,
            bingo: BingoState::default(),
            loteria: LoteriaState::default(),
            secret_santa: SecretSantaState::default(),
            raffle: RaffleState::default(),
            trivia: TriviaState::default(),
            word_drop: WordDropState::default(),
            bracket: BracketState::default(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfo {
    pub index: usize,
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub x: i32,
    pub y: i32,
    pub scale_factor: f64,
    pub is_primary: bool,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn state_file_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_data_dir()
        .ok()
        .map(|dir| dir.join("ruleta_state.json"))
}

fn save_persisted_state(app: &AppHandle, state: &AppState) {
    if let Some(path) = state_file_path(app) {
        if let Some(parent) = path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        let persisted = PersistedData {
            entries: state.entries.clone(),
            settings: state.settings.clone(),
            history: state.history.clone(),
            round_counter: state.round_counter,
            bingo: state.bingo.clone(),
            loteria: state.loteria.clone(),
            secret_santa: state.secret_santa.clone(),
            raffle: state.raffle.clone(),
            trivia: state.trivia.clone(),
            word_drop: state.word_drop.clone(),
            bracket: state.bracket.clone(),
        };
        if let Ok(json) = serde_json::to_string_pretty(&persisted) {
            let _ = fs::write(path, json);
        }
    }
}

fn load_persisted_state(app: &AppHandle) -> AppState {
    let mut app_state = AppState::default();
    if let Some(path) = state_file_path(app) {
        if let Ok(raw) = fs::read_to_string(path) {
            if let Ok(persisted) = serde_json::from_str::<PersistedData>(&raw) {
                app_state.entries = persisted.entries;
                app_state.settings = persisted.settings;
                app_state.history = persisted.history;
                app_state.round_counter = persisted.round_counter;
                app_state.bingo = persisted.bingo;
                app_state.loteria = persisted.loteria;
                let defaults = if app_state.loteria.deck_theme == "biblical" {
                    default_biblical_loteria_deck()
                } else {
                    default_mexican_loteria_deck()
                };
                for card in &mut app_state.loteria.deck {
                    if let Some(def) = defaults.iter().find(|d| d.id == card.id) {
                        if card.comic_verse.is_empty() {
                            card.comic_verse = def.comic_verse.clone();
                        }
                        if card.chapin_verse_1.is_empty() {
                            card.chapin_verse_1 = def.chapin_verse_1.clone();
                        }
                        if card.chapin_verse_2.is_empty() {
                            card.chapin_verse_2 = def.chapin_verse_2.clone();
                        }
                    }
                }
                app_state.secret_santa = persisted.secret_santa;
                app_state.raffle = persisted.raffle;
                app_state.trivia = persisted.trivia;
                // Auto-upgrade old 20- or 150-question default bank to the new 250-question bank
                if app_state.settings.language == "es"
                    && (app_state.trivia.questions.len() == 20
                        || app_state.trivia.questions.len() == 150)
                    && app_state.trivia.questions.iter().all(|q| q.id.starts_with("triv-"))
                {
                    app_state.trivia.questions = games::default_biblical_trivia_questions();
                    app_state.trivia.current_index = 0;
                    app_state.trivia.reveal_answer = false;
                    app_state.trivia.selected_index = None;
                }
                app_state.word_drop = persisted.word_drop;
                // Auto-upgrade old 20-word default bank to the new 299-entry bank
                if app_state.settings.language == "es" && app_state.word_drop.bank.len() == 20 {
                    app_state.word_drop.bank = games::default_word_drop_bank();
                }
                app_state.bracket = persisted.bracket;
            }
        }
    }
    app_state
}

fn broadcast_state(app: &AppHandle, payload: &AppState) {
    let _ = app.emit("state-synced", payload.clone());
}

pub fn pick_weighted_winner_index(entries: &[Entry], rng: &mut impl Rng) -> Option<usize> {
    let active: Vec<(usize, f64)> = entries
        .iter()
        .enumerate()
        .filter(|(_, e)| e.enabled && e.weight > 0.0)
        .map(|(idx, e)| (idx, e.weight))
        .collect();

    if active.is_empty() {
        return None;
    }

    let total_weight: f64 = active.iter().map(|(_, w)| *w).sum();
    if total_weight <= 0.0 {
        return Some(active[0].0);
    }

    let mut roll = rng.gen_range(0.0..total_weight);
    for (idx, w) in &active {
        if roll < *w {
            return Some(*idx);
        }
        roll -= *w;
    }
    Some(active.last().unwrap().0)
}

pub fn compute_slice_bounds(entries: &[Entry], proportional: bool) -> Vec<(usize, f64, f64)> {
    let active: Vec<(usize, f64)> = entries
        .iter()
        .enumerate()
        .filter(|(_, e)| e.enabled)
        .map(|(idx, e)| (idx, if proportional { e.weight.max(0.01) } else { 1.0 }))
        .collect();

    if active.is_empty() {
        return Vec::new();
    }

    let total: f64 = active.iter().map(|(_, w)| *w).sum();
    let mut cursor = 0.0;
    let mut bounds = Vec::with_capacity(active.len());

    for (idx, w) in active {
        let span = (w / total) * 2.0 * PI;
        bounds.push((idx, cursor, cursor + span));
        cursor += span;
    }

    bounds
}

fn compute_target_angle_for_winner(
    current_angle: f64,
    slice_start: f64,
    slice_end: f64,
    extra_turns: u32,
    rng: &mut impl Rng,
) -> f64 {
    let span = slice_end - slice_start;
    let margin = span * 0.15;
    let safe_start = slice_start + margin;
    let safe_end = slice_end - margin;
    let alpha = if safe_end > safe_start {
        rng.gen_range(safe_start..safe_end)
    } else {
        (slice_start + slice_end) / 2.0
    };

    // Pointer sits at 12 o'clock (1.5 * PI in clockwise canvas coordinates).
    let desired_mod = (1.5 * PI - alpha).rem_euclid(2.0 * PI);
    let current_mod = current_angle.rem_euclid(2.0 * PI);
    let mut delta = desired_mod - current_mod;
    if delta <= 0.0 {
        delta += 2.0 * PI;
    }

    current_angle + delta + (extra_turns as f64) * 2.0 * PI
}

#[tauri::command]
fn get_app_state(state: tauri::State<'_, Mutex<AppState>>) -> Result<AppState, String> {
    let data = state.lock().map_err(|e| e.to_string())?;
    Ok(data.clone())
}

#[tauri::command]
fn update_entries(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    entries: Vec<Entry>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.entries = entries;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn update_settings(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    settings: WheelSettings,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.settings = settings;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn set_curtain_mode(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    enabled: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.curtain_mode = enabled;
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn clear_history(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.history.clear();
        data.round_counter = 0;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn start_spin(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if data.spin.is_spinning {
            return Ok(data.clone());
        }

        let mut rng = rand::thread_rng();
        let winner_idx = pick_weighted_winner_index(&data.entries, &mut rng)
            .ok_or_else(|| "No hay participantes activos para girar la ruleta.".to_string())?;

        let bounds = compute_slice_bounds(&data.entries, data.settings.show_weights_proportionally);
        let (_, slice_start, slice_end) = bounds
            .into_iter()
            .find(|(idx, _, _)| *idx == winner_idx)
            .ok_or_else(|| "No se pudo calcular el segmento ganador.".to_string())?;

        let winner = &data.entries[winner_idx];
        let winner_ticket = if data.settings.show_ticket_numbers {
            Some((winner_idx + 1) as u32)
        } else {
            None
        };
        let extra_turns = rng.gen_range(5..=8);
        let start_angle = data.spin.current_angle;
        let target_angle = compute_target_angle_for_winner(
            start_angle,
            slice_start,
            slice_end,
            extra_turns,
            &mut rng,
        );

        let next_spin_id = data.spin.spin_id + 1;
        data.spin = SpinState {
            is_spinning: true,
            is_cruising: data.settings.manual_stop_mode,
            start_angle,
            current_angle: start_angle,
            target_angle,
            duration_ms: data.settings.spin_duration_ms.max(1500),
            winner_id: Some(winner.id.clone()),
            winner_label: Some(winner.label.clone()),
            winner_color: Some(winner.color.clone()),
            winner_ticket_number: winner_ticket,
            show_winner_modal: false,
            spin_id: next_spin_id,
        };
        data.curtain_mode = false;
        data.clone()
    };

    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn brake_spin(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    current_angle: f64,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if !data.spin.is_spinning || !data.spin.is_cruising {
            return Ok(data.clone());
        }

        let winner_id = data
            .spin
            .winner_id
            .clone()
            .ok_or_else(|| "No hay ganador asignado.".to_string())?;

        let winner_idx = data
            .entries
            .iter()
            .position(|e| e.id == winner_id)
            .ok_or_else(|| "Participante ganador no encontrado.".to_string())?;

        let bounds = compute_slice_bounds(&data.entries, data.settings.show_weights_proportionally);
        let (_, slice_start, slice_end) = bounds
            .into_iter()
            .find(|(idx, _, _)| *idx == winner_idx)
            .ok_or_else(|| "Segmento no encontrado.".to_string())?;

        let mut rng = rand::thread_rng();
        let target_angle =
            compute_target_angle_for_winner(current_angle, slice_start, slice_end, 3, &mut rng);

        data.spin.is_cruising = false;
        data.spin.start_angle = current_angle;
        data.spin.current_angle = current_angle;
        data.spin.target_angle = target_angle;
        data.spin.duration_ms = 3200;
        data.clone()
    };

    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn finish_spin(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    spin_id: u64,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if !data.spin.is_spinning || data.spin.spin_id != spin_id {
            return Ok(data.clone());
        }

        data.spin.is_spinning = false;
        data.spin.is_cruising = false;
        data.spin.current_angle = data.spin.target_angle;
        data.spin.show_winner_modal = true;

        if let (Some(w_id), Some(w_label), Some(w_color)) = (
            data.spin.winner_id.clone(),
            data.spin.winner_label.clone(),
            data.spin.winner_color.clone(),
        ) {
            data.round_counter += 1;
            let round = data.round_counter;
            let prize = data.settings.prize_title.clone();
            let ticket_number = data.spin.winner_ticket_number;
            data.history.insert(
                0,
                WinnerRecord {
                    id: format!("win-{}-{}", round, now_ms()),
                    entry_id: w_id,
                    label: w_label,
                    color: w_color,
                    round,
                    timestamp_ms: now_ms(),
                    prize,
                    ticket_number,
                },
            );
        }

        save_persisted_state(&app, &data);
        data.clone()
    };

    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn dismiss_winner(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    action: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.spin.show_winner_modal = false;

        if let Some(winner_id) = data.spin.winner_id.clone() {
            match action.as_str() {
                "remove" => {
                    data.entries.retain(|e| e.id != winner_id);
                }
                "hide" => {
                    if let Some(entry) = data.entries.iter_mut().find(|e| e.id == winner_id) {
                        entry.enabled = false;
                    }
                }
                _ => {
                    if data.settings.remove_winner_after_spin {
                        data.entries.retain(|e| e.id != winner_id);
                    } else if data.settings.hide_winner_after_spin {
                        if let Some(entry) = data.entries.iter_mut().find(|e| e.id == winner_id) {
                            entry.enabled = false;
                        }
                    }
                }
            }
        }

        save_persisted_state(&app, &data);
        data.clone()
    };

    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
async fn list_monitors(app: AppHandle) -> Result<Vec<MonitorInfo>, String> {
    #[cfg(desktop)]
    {
        let main_win = app
            .get_webview_window("main")
            .ok_or_else(|| "Ventana principal no encontrada.".to_string())?;
        let monitors = main_win.available_monitors().map_err(|e| e.to_string())?;
        let primary = main_win.primary_monitor().map_err(|e| e.to_string())?;

        let primary_pos = primary.as_ref().map(|m| (m.position().x, m.position().y));

        let list = monitors
            .into_iter()
            .enumerate()
            .map(|(index, m)| {
                let pos = m.position();
                let size = m.size();
                let is_primary = primary_pos
                    .map(|(px, py)| px == pos.x && py == pos.y)
                    .unwrap_or(index == 0);
                MonitorInfo {
                    index,
                    name: m
                        .name()
                        .cloned()
                        .unwrap_or_else(|| format!("Pantalla {}", index + 1)),
                    width: size.width,
                    height: size.height,
                    x: pos.x,
                    y: pos.y,
                    scale_factor: m.scale_factor(),
                    is_primary,
                }
            })
            .collect();

        Ok(list)
    }
    #[cfg(not(desktop))]
    {
        let _ = app;
        Ok(Vec::new())
    }
}

#[tauri::command]
async fn open_projector(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    monitor_index: Option<usize>,
    fullscreen: bool,
) -> Result<AppState, String> {
    #[cfg(desktop)]
    {
        let main_win = app
            .get_webview_window("main")
            .ok_or_else(|| "Ventana principal no encontrada.".to_string())?;
        let monitors = main_win.available_monitors().map_err(|e| e.to_string())?;

        let target_monitor = monitor_index
            .and_then(|idx| monitors.get(idx))
            .or_else(|| {
                if monitors.len() > 1 {
                    monitors.get(1)
                } else {
                    monitors.first()
                }
            });

        if let Some(existing) = app.get_webview_window("projector") {
            if let Some(m) = target_monitor {
                let pos = m.position();
                if fullscreen {
                    let _ = existing.set_fullscreen(false);
                    let _ = existing.set_position(PhysicalPosition::new(pos.x, pos.y));
                    let _ = existing.set_fullscreen(true);
                } else {
                    let _ = existing.set_fullscreen(false);
                    let _ = existing.set_position(PhysicalPosition::new(pos.x + 60, pos.y + 60));
                }
            }
            let _ = existing.set_focus();
        } else {
            let mut builder = WebviewWindowBuilder::new(
                &app,
                "projector",
                WebviewUrl::App("index.html?view=projector".into()),
            )
            .title("Ruleta Pro — Proyector")
            .inner_size(960.0, 720.0)
            .resizable(true);

            if let Some(m) = target_monitor {
                let pos = m.position();
                let scale = m.scale_factor();
                let lx = (pos.x as f64) / scale;
                let ly = (pos.y as f64) / scale;
                if fullscreen {
                    builder = builder.position(lx, ly);
                } else {
                    builder = builder.position(lx + 40.0, ly + 40.0);
                }
            }

            let projector_win = builder.build().map_err(|e| e.to_string())?;
            if fullscreen {
                if let Some(m) = target_monitor {
                    let pos = m.position();
                    let _ = projector_win.set_position(PhysicalPosition::new(pos.x, pos.y));
                    let _ = projector_win.set_fullscreen(true);
                } else {
                    let _ = projector_win.set_fullscreen(true);
                }
            }

            let app_handle = app.clone();
            projector_win.on_window_event(move |event| {
                if let WindowEvent::Destroyed = event {
                    let snapshot = {
                        let st = app_handle.state::<Mutex<AppState>>();
                        let result = match st.lock() {
                            Ok(mut data) => {
                                data.projector_open = false;
                                Some(data.clone())
                            }
                            Err(_) => None,
                        };
                        result
                    };
                    if let Some(snap) = snapshot {
                        broadcast_state(&app_handle, &snap);
                    }
                }
            });
        }

        let snapshot = {
            let mut data = state.lock().map_err(|e| e.to_string())?;
            data.projector_open = true;
            data.clone()
        };
        broadcast_state(&app, &snapshot);
        Ok(snapshot)
    }
    #[cfg(not(desktop))]
    {
        let _ = (app, state, monitor_index, fullscreen);
        Err("El proyector externo solo está disponible en escritorio.".to_string())
    }
}

#[tauri::command]
async fn close_projector(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    #[cfg(desktop)]
    if let Some(win) = app.get_webview_window("projector") {
        let _ = win.close();
    }
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.projector_open = false;
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
async fn toggle_projector_fullscreen(
    app: AppHandle,
    fullscreen: bool,
) -> Result<(), String> {
    #[cfg(desktop)]
    if let Some(win) = app.get_webview_window("projector") {
        win.set_fullscreen(fullscreen).map_err(|e| e.to_string())?;
    }
    #[cfg(not(desktop))]
    let _ = (app, fullscreen);
    Ok(())
}

// ======================== BINGO COMMANDS ========================

#[tauri::command]
fn bingo_init(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    variant: String,
    pattern: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.bingo.variant = if variant == "90" { "90".to_string() } else { "75".to_string() };
        data.bingo.pattern = pattern;
        data.bingo.reset();
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn bingo_set_options(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    pattern: String,
    voice_enabled: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.bingo.pattern = pattern;
        data.bingo.voice_enabled = voice_enabled;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn bingo_draw_next(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let mut rng = rand::thread_rng();
        data.bingo.draw_next(&mut rng)?;
        data.curtain_mode = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn bingo_generate_boards(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    count: u32,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let mut rng = rand::thread_rng();
        data.bingo.generate_boards(count, &mut rng);
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

// ======================== LOTERIA COMMANDS ========================

#[tauri::command]
fn loteria_set_variant(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    variant: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.loteria.variant = if variant == "numbers" {
            "numbers".to_string()
        } else {
            "cards".to_string()
        };
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_configure_numbers(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    digit_count: u32,
    min_num: u32,
    max_num: u32,
    allow_repeats: bool,
    voice_enabled: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.loteria.digit_count = digit_count.clamp(1, 12);
        data.loteria.min_num = min_num;
        data.loteria.max_num = max_num;
        data.loteria.allow_repeats = allow_repeats;
        data.loteria.voice_enabled = voice_enabled;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_update_deck(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    deck: Vec<LoteriaCard>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.loteria.deck = deck;
        data.loteria.reset();
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_draw_next(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let mut rng = rand::thread_rng();
        data.loteria.draw_next(&mut rng)?;
        data.curtain_mode = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_set_deck_theme(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    deck_theme: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if deck_theme == "biblical" {
            data.loteria.deck_theme = "biblical".to_string();
            data.loteria.deck = default_biblical_loteria_deck();
        } else {
            data.loteria.deck_theme = "traditional".to_string();
            data.loteria.deck = default_mexican_loteria_deck();
        }
        data.loteria.reset();
        data.loteria.generated_boards.clear();
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_set_verse_style(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    verse_style: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.loteria.verse_style = match verse_style.as_str() {
            "comic" => "comic".to_string(),
            "chapin1" => "chapin1".to_string(),
            "chapin2" => "chapin2".to_string(),
            "both" => "both".to_string(),
            _ => "classic".to_string(),
        };
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_reset(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.loteria.reset();
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn loteria_generate_boards(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    count: u32,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let mut rng = rand::thread_rng();
        data.loteria.generate_boards(count, &mut rng);
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

// ======================== AMIGO SECRETO COMMANDS ========================

#[tauri::command]
fn santa_update_config(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    participants: Vec<SecretSantaParticipant>,
    event_budget: String,
    event_date: String,
    hide_from_organizer: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.secret_santa.participants = participants;
        data.secret_santa.event_budget = event_budget;
        data.secret_santa.event_date = event_date;
        data.secret_santa.hide_from_organizer = hide_from_organizer;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn santa_generate_draw(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let mut rng = rand::thread_rng();
        let assignments = generate_secret_santa_assignments(&data.secret_santa.participants, &mut rng)?;
        data.secret_santa.assignments = assignments;
        data.secret_santa.current_turn_index = 0;
        data.secret_santa.is_turn_revealed = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn santa_set_turn(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    index: usize,
    revealed: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if !data.secret_santa.assignments.is_empty() {
            let safe_idx = index.min(data.secret_santa.assignments.len() - 1);
            data.secret_santa.current_turn_index = safe_idx;
            data.secret_santa.is_turn_revealed = revealed;
            if revealed {
                data.secret_santa.assignments[safe_idx].revealed = true;
            }
        }
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn santa_reset(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.secret_santa.assignments.clear();
        data.secret_santa.current_turn_index = 0;
        data.secret_santa.is_turn_revealed = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

// ======================== RIFA POR NUMEROS COMMANDS ========================

#[tauri::command]
fn raffle_configure(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    min_number: u32,
    max_number: u32,
    winning_position: u32,
    requeue_discarded: bool,
    exclude_previous_winners: bool,
    animation_duration_ms: u32,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.raffle.min_number = min_number;
        data.raffle.max_number = max_number.max(min_number);
        data.raffle.winning_position = winning_position.max(1);
        data.raffle.requeue_discarded = requeue_discarded;
        data.raffle.exclude_previous_winners = exclude_previous_winners;
        data.raffle.animation_duration_ms = animation_duration_ms.clamp(500, 10000);
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn raffle_start_draw(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let mut rng = rand::thread_rng();
        data.raffle.start_draw(&mut rng)?;
        data.curtain_mode = false;
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn raffle_finish_draw(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    draw_id: u64,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let prize = data.settings.prize_title.clone();
        let changed = data.raffle.finish_draw(draw_id, prize, now_ms());
        if !changed {
            return Ok(data.clone());
        }
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn raffle_reset(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.raffle.reset();
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

// ======================== TRIVIA COMMANDS ========================

#[tauri::command]
fn trivia_set_question(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    index: usize,
    reveal_answer: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if !data.trivia.questions.is_empty() {
            let next_idx = index.min(data.trivia.questions.len() - 1);
            if next_idx != data.trivia.current_index {
                data.trivia.selected_index = None;
            }
            data.trivia.current_index = next_idx;
        }
        data.trivia.reveal_answer = reveal_answer;
        data.trivia.timer_running = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn trivia_select_answer(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    selected_index: Option<usize>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.trivia.selected_index = selected_index.filter(|&i| i < 4);
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn trivia_toggle_timer(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    running: bool,
    timer_seconds: u32,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.trivia.timer_seconds = timer_seconds.clamp(5, 120);
        data.trivia.timer_running = running;
        data.trivia.timer_started_ms = if running { now_ms() } else { 0 };
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn trivia_update_teams(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    teams: Vec<TriviaTeam>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.trivia.teams = teams;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn trivia_add_question(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    question: TriviaQuestion,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.trivia.questions.push(question);
        data.trivia.current_index = data.trivia.questions.len() - 1;
        data.trivia.reveal_answer = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn trivia_import_questions(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    questions: Vec<TriviaQuestion>,
    replace: bool,
) -> Result<AppState, String> {
    if questions.is_empty() {
        return Err("No hay preguntas válidas para importar.".to_string());
    }
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if replace {
            data.trivia.questions = questions;
            data.trivia.current_index = 0;
        } else {
            data.trivia.questions.extend(questions);
        }
        data.trivia.reveal_answer = false;
        data.trivia.timer_running = false;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

// ======================== WORD DROP (¡AGUAS! / PASTELAZO) COMMANDS ========================

#[tauri::command]
fn word_drop_setup(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    style: String,
    word: String,
    hint: String,
    max_errors: u32,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.word_drop.style = match style.as_str() {
            "flour" => "flour".to_string(),
            "pie" => "pie".to_string(),
            _ => "water".to_string(),
        };
        data.word_drop.word = word.trim().to_uppercase();
        data.word_drop.hint = hint.trim().to_string();
        data.word_drop.max_errors = max_errors.clamp(3, 10);
        data.word_drop.guessed_letters.clear();
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn word_drop_random(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if let Some(entry) = data.word_drop.bank.choose(&mut rand::thread_rng()).cloned() {
            data.word_drop.word = entry.word;
            data.word_drop.hint = entry.hint;
            data.word_drop.guessed_letters.clear();
        }
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn word_drop_guess(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    letter: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let upper = letter.trim().to_uppercase();
        if !upper.is_empty()
            && !data.word_drop.guessed_letters.contains(&upper)
            && !data.word_drop.is_won()
            && !data.word_drop.is_lost()
        {
            data.word_drop.guessed_letters.push(upper);
            save_persisted_state(&app, &data);
        }
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn word_drop_set_media(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    media: WordDropMedia,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.word_drop.media = media;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn word_drop_set_show_hint(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    show_hint: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.word_drop.show_hint = show_hint;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn word_drop_import_bank(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    entries: Vec<WordDropEntry>,
    replace: bool,
) -> Result<AppState, String> {
    let cleaned: Vec<WordDropEntry> = entries
        .into_iter()
        .filter_map(|e| {
            let w = e.word.trim().to_uppercase();
            if w.is_empty() {
                None
            } else {
                Some(WordDropEntry {
                    word: w,
                    hint: e.hint.trim().to_string(),
                    category: e.category,
                })
            }
        })
        .collect();
    if cleaned.is_empty() {
        return Err("No hay palabras válidas para importar.".to_string());
    }
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        if replace {
            data.word_drop.bank = cleaned;
            if let Some(first) = data.word_drop.bank.first().cloned() {
                data.word_drop.word = first.word;
                data.word_drop.hint = first.hint;
                data.word_drop.guessed_letters.clear();
            }
        } else {
            for item in cleaned {
                let exists = data
                    .word_drop
                    .bank
                    .iter()
                    .any(|b| b.word.eq_ignore_ascii_case(&item.word));
                if !exists {
                    data.word_drop.bank.push(item);
                }
            }
        }
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

// ======================== BRACKET & TEAMS COMMANDS ========================

#[tauri::command]
fn bracket_generate_teams(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    team_count: u32,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let names: Vec<String> = data
            .entries
            .iter()
            .filter(|e| e.enabled)
            .map(|e| e.label.clone())
            .collect();
        let mut rng = rand::thread_rng();
        data.bracket.team_count = team_count;
        data.bracket.generate_teams(&names, team_count, &mut rng)?;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn bracket_generate_tournament(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    use_teams: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let names: Vec<String> = if use_teams && !data.bracket.teams.is_empty() {
            data.bracket.teams.iter().map(|t| t.name.clone()).collect()
        } else {
            data.entries
                .iter()
                .filter(|e| e.enabled)
                .map(|e| e.label.clone())
                .collect()
        };
        let mut rng = rand::thread_rng();
        data.bracket.generate_bracket(&names, &mut rng)?;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn bracket_advance_winner(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    round_index: usize,
    match_index: usize,
    winner: String,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        data.bracket.set_match_winner(round_index, match_index, winner);
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn reset_game_data(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    game: String,
    clear_empty: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let def = AppState::default();
        match game.as_str() {
            "entries" => {
                if clear_empty {
                    data.entries.clear();
                    data.history.clear();
                    data.round_counter = 0;
                } else {
                    data.entries = def.entries;
                    data.history.clear();
                    data.round_counter = 0;
                }
            }
            "trivia" => {
                data.trivia = def.trivia;
                if clear_empty {
                    data.trivia.questions.clear();
                }
            }
            "word_drop" => {
                data.word_drop = def.word_drop;
                if clear_empty {
                    data.word_drop.bank.clear();
                    data.word_drop.word.clear();
                    data.word_drop.hint.clear();
                }
            }
            "raffle" => {
                data.raffle = def.raffle;
            }
            "bingo" => {
                data.bingo = def.bingo;
            }
            "loteria" => {
                data.loteria = def.loteria;
                if clear_empty {
                    data.loteria.deck.clear();
                }
            }
            "bracket" => {
                data.bracket = def.bracket;
            }
            _ => return Err("Juego no válido.".to_string()),
        }
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[tauri::command]
fn reset_all_data(
    app: AppHandle,
    state: tauri::State<'_, Mutex<AppState>>,
    clear_empty: bool,
) -> Result<AppState, String> {
    let snapshot = {
        let mut data = state.lock().map_err(|e| e.to_string())?;
        let keep_lang = data.settings.language.clone();
        let mut next = AppState::default();
        next.settings.language = keep_lang;
        if clear_empty {
            next.entries.clear();
            next.history.clear();
            next.round_counter = 0;
            next.trivia.questions.clear();
            next.word_drop.bank.clear();
            next.word_drop.word.clear();
            next.word_drop.hint.clear();
            next.loteria.deck.clear();
        }
        *data = next;
        save_persisted_state(&app, &data);
        data.clone()
    };
    broadcast_state(&app, &snapshot);
    Ok(snapshot)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let loaded = load_persisted_state(app.handle());
            app.manage(Mutex::new(loaded));

            #[cfg(desktop)]
            if let Some(main_win) = app.get_webview_window("main") {
                let app_handle = app.handle().clone();
                main_win.on_window_event(move |event| {
                    if let WindowEvent::Destroyed = event {
                        if let Some(proj) = app_handle.get_webview_window("projector") {
                            let _ = proj.close();
                        }
                        app_handle.exit(0);
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_app_state,
            update_entries,
            update_settings,
            set_curtain_mode,
            clear_history,
            start_spin,
            brake_spin,
            finish_spin,
            dismiss_winner,
            list_monitors,
            open_projector,
            close_projector,
            toggle_projector_fullscreen,
            bingo_init,
            bingo_set_options,
            bingo_draw_next,
            bingo_generate_boards,
            loteria_set_variant,
            loteria_configure_numbers,
            loteria_update_deck,
            loteria_draw_next,
            loteria_set_deck_theme,
            loteria_set_verse_style,
            loteria_reset,
            loteria_generate_boards,
            santa_update_config,
            santa_generate_draw,
            santa_set_turn,
            santa_reset,
            raffle_configure,
            raffle_start_draw,
            raffle_finish_draw,
            raffle_reset,
            trivia_set_question,
            trivia_select_answer,
            trivia_toggle_timer,
            trivia_update_teams,
            trivia_add_question,
            trivia_import_questions,
            word_drop_setup,
            word_drop_random,
            word_drop_guess,
            word_drop_set_media,
            word_drop_set_show_hint,
            word_drop_import_bank,
            bracket_generate_teams,
            bracket_generate_tournament,
            bracket_advance_winner,
            reset_game_data,
            reset_all_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod tests {
    use super::*;
    use rand::SeedableRng;

    #[test]
    fn weighted_winner_skips_disabled_entries() {
        let entries = vec![
            Entry {
                id: "1".into(),
                label: "Disabled".into(),
                color: "#000".into(),
                weight: 100.0,
                enabled: false,
                image_data: None,
            },
            Entry {
                id: "2".into(),
                label: "Active".into(),
                color: "#fff".into(),
                weight: 1.0,
                enabled: true,
                image_data: None,
            },
        ];
        let mut rng = rand::rngs::StdRng::seed_from_u64(42);
        for _ in 0..20 {
            assert_eq!(pick_weighted_winner_index(&entries, &mut rng), Some(1));
        }
    }

    #[test]
    fn target_angle_lands_inside_winner_slice_under_top_pointer() {
        let mut rng = rand::rngs::StdRng::seed_from_u64(7);
        let slice_start = 0.0;
        let slice_end = PI / 2.0; // First quadrant [0, 90deg]
        let target = compute_target_angle_for_winner(0.0, slice_start, slice_end, 5, &mut rng);

        assert!(target > 5.0 * 2.0 * PI);
        // Point under top pointer (1.5 * PI) in wheel-local coordinates:
        let local_angle = (1.5 * PI - target).rem_euclid(2.0 * PI);
        assert!(local_angle >= slice_start && local_angle <= slice_end);
    }
}
