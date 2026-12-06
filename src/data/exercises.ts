// Exercise catalogue. Icons are optional: an SVG at
// src/assets/exercises/<id>.svg is picked up automatically (see lib/icons.ts).
// Style guide for generating new icons: docs/icon-prompt.md

export const EXERCISES = {
  // Chest
  bench_press: { en: 'Barbell bench press', pl: 'Wyciskanie sztangi na ławce płaskiej' },
  incline_bench_press: { en: 'Incline bench press', pl: 'Wyciskanie sztangi na ławce skośnej (dodatniej)' },
  incline_dumbbell_press: { en: 'Incline dumbbell press', pl: 'Wyciskanie hantli na ławce skośnej' },
  push_up: { en: 'Push-up', pl: 'Pompki' },
  dips: { en: 'Dips (chest lean)', pl: 'Pompki na poręczach (dipy)' },
  cable_crossover: { en: 'Cable crossover', pl: 'Rozpiętki na wyciągu (krzyżowanie linek)' },
  low_to_high_cable_fly: { en: 'Low-to-high cable fly', pl: 'Rozpiętki na wyciągu z dołu do góry' },
  dumbbell_pullover: { en: 'Dumbbell pullover', pl: 'Przenoszenie hantla za głowę (pullover)' },
  scapular_push_up: { en: 'Scapular push-up', pl: 'Pompki łopatkowe' },
  landmine_press: { en: 'Landmine press', pl: 'Wyciskanie landmine' },

  // Back
  pull_up: { en: 'Pull-up', pl: 'Podciąganie na drążku nachwytem' },
  chin_up: { en: 'Chin-up', pl: 'Podciąganie na drążku podchwytem' },
  lat_pulldown: { en: 'Lat pulldown', pl: 'Ściąganie drążka wyciągu górnego' },
  straight_arm_pulldown: { en: 'Straight-arm pulldown', pl: 'Ściąganie drążka prostymi ramionami' },
  barbell_row: { en: 'Barbell row', pl: 'Wiosłowanie sztangą w opadzie' },
  seated_cable_row: { en: 'Seated cable row', pl: 'Wiosłowanie na wyciągu dolnym siedząc' },
  chest_supported_row: { en: 'Chest-supported row', pl: 'Wiosłowanie z podparciem klatki' },
  face_pull: { en: 'Face pull', pl: 'Przyciąganie linki do twarzy (face pull)' },
  shrug: { en: 'Shrug', pl: 'Szrugsy (unoszenie barków)' },
  deadlift: { en: 'Deadlift', pl: 'Martwy ciąg' },
  romanian_deadlift: { en: 'Romanian deadlift', pl: 'Martwy ciąg rumuński' },
  sumo_deadlift: { en: 'Sumo deadlift', pl: 'Martwy ciąg sumo' },
  back_extension: { en: 'Back extension', pl: 'Wyprosty tułowia na ławce rzymskiej' },
  good_morning: { en: 'Good morning', pl: 'Skłony ze sztangą (good morning)' },
  prone_y_raise: { en: 'Prone Y-raise', pl: 'Unoszenie ramion w literę Y leżąc przodem' },
  farmers_walk: { en: "Farmer's walk", pl: 'Spacer farmera' },
  suitcase_carry: { en: 'Suitcase carry', pl: 'Spacer z ciężarem w jednej ręce (suitcase carry)' },
  dead_hang: { en: 'Dead hang', pl: 'Zwis na drążku' },

  // Shoulders
  overhead_press: { en: 'Overhead press', pl: 'Wyciskanie żołnierskie (nad głowę)' },
  arnold_press: { en: 'Arnold press', pl: 'Wyciskanie Arnolda' },
  lateral_raise: { en: 'Dumbbell lateral raise', pl: 'Unoszenie hantli bokiem' },
  cable_lateral_raise: { en: 'Cable lateral raise', pl: 'Unoszenie ramienia bokiem na wyciągu' },
  front_raise: { en: 'Front raise', pl: 'Unoszenie hantli przodem' },
  upright_row: { en: 'Upright row', pl: 'Podciąganie sztangi wzdłuż tułowia' },
  rear_delt_fly: { en: 'Rear delt fly', pl: 'Odwrotne rozpiętki w opadzie' },
  reverse_pec_deck: { en: 'Reverse pec deck', pl: 'Odwrotne rozpiętki na maszynie' },
  scaption: { en: 'Scaption raise', pl: 'Unoszenie ramion w płaszczyźnie łopatki (scaption)' },
  external_rotation: { en: 'Cable external rotation', pl: 'Rotacja zewnętrzna ramienia na wyciągu' },
  side_lying_external_rotation: { en: 'Side-lying external rotation', pl: 'Rotacja zewnętrzna z hantlem w leżeniu bokiem' },
  internal_rotation: { en: 'Cable internal rotation', pl: 'Rotacja wewnętrzna ramienia na wyciągu' },

  // Arms
  barbell_curl: { en: 'Barbell curl', pl: 'Uginanie ramion ze sztangą' },
  incline_dumbbell_curl: { en: 'Incline dumbbell curl', pl: 'Uginanie ramion z hantlami na ławce skośnej' },
  preacher_curl: { en: 'Preacher curl', pl: 'Uginanie ramion na modlitewniku' },
  hammer_curl: { en: 'Hammer curl', pl: 'Uginanie ramion chwytem młotkowym' },
  reverse_curl: { en: 'Reverse curl', pl: 'Uginanie ramion nachwytem' },
  triceps_pushdown: { en: 'Triceps pushdown', pl: 'Prostowanie ramion na wyciągu górnym' },
  overhead_triceps_extension: { en: 'Overhead triceps extension', pl: 'Prostowanie ramion nad głową (wyciskanie francuskie stojąc)' },
  skull_crusher: { en: 'Skull crusher', pl: 'Wyciskanie francuskie leżąc' },
  close_grip_bench_press: { en: 'Close-grip bench press', pl: 'Wyciskanie sztangi wąskim chwytem' },
  wrist_curl: { en: 'Wrist curl', pl: 'Uginanie nadgarstków podchwytem' },
  reverse_wrist_curl: { en: 'Reverse wrist curl', pl: 'Uginanie nadgarstków nachwytem' },

  // Core
  crunch: { en: 'Crunch', pl: 'Brzuszki (spięcia brzucha)' },
  cable_crunch: { en: 'Cable crunch', pl: 'Spięcia brzucha na wyciągu (allahy)' },
  hanging_leg_raise: { en: 'Hanging leg raise', pl: 'Unoszenie nóg w zwisie' },
  ab_wheel: { en: 'Ab wheel rollout', pl: 'Rollout na kółku' },
  plank: { en: 'Plank', pl: 'Deska (plank)' },
  side_plank: { en: 'Side plank', pl: 'Deska boczna' },
  dead_bug: { en: 'Dead bug', pl: 'Martwy robak (dead bug)' },
  cable_woodchop: { en: 'Cable woodchop', pl: 'Drwal na wyciągu (woodchop)' },
  russian_twist: { en: 'Russian twist', pl: 'Skręty rosyjskie (russian twist)' },
  pallof_press: { en: 'Pallof press', pl: 'Pallof press (antyrotacja na wyciągu)' },

  // Legs & glutes
  squat: { en: 'Back squat', pl: 'Przysiad ze sztangą' },
  hack_squat: { en: 'Hack squat', pl: 'Przysiad na maszynie hack' },
  sumo_squat: { en: 'Sumo squat', pl: 'Przysiad sumo' },
  leg_press: { en: 'Leg press', pl: 'Wypychanie nogami na suwnicy' },
  lunge: { en: 'Lunge', pl: 'Wykroki' },
  bulgarian_split_squat: { en: 'Bulgarian split squat', pl: 'Przysiad bułgarski' },
  leg_extension: { en: 'Leg extension', pl: 'Prostowanie nóg na maszynie' },
  leg_curl: { en: 'Leg curl', pl: 'Uginanie nóg na maszynie' },
  nordic_curl: { en: 'Nordic hamstring curl', pl: 'Nordic curl (uginanie nordyckie)' },
  hip_thrust: { en: 'Hip thrust', pl: 'Hip thrust (wypychanie bioder)' },
  hip_abduction: { en: 'Hip abduction machine', pl: 'Odwodzenie nóg na maszynie' },
  side_lying_hip_abduction: { en: 'Side-lying hip abduction', pl: 'Odwodzenie nogi w leżeniu bokiem' },
  lateral_band_walk: { en: 'Lateral band walk', pl: 'Chodzenie bokiem z gumą' },
  clamshell: { en: 'Clamshell', pl: 'Muszelka (clamshell)' },
  hip_adduction: { en: 'Hip adduction machine', pl: 'Przywodzenie nóg na maszynie' },
  copenhagen_plank: { en: 'Copenhagen plank', pl: 'Deska kopenhaska' },
  cable_knee_drive: { en: 'Cable knee drive', pl: 'Unoszenie kolana na wyciągu' },

  // Calves & shins
  standing_calf_raise: { en: 'Standing calf raise', pl: 'Wspięcia na palce stojąc' },
  seated_calf_raise: { en: 'Seated calf raise', pl: 'Wspięcia na palce siedząc' },
  leg_press_calf_raise: { en: 'Calf press on leg press', pl: 'Wspięcia na palce na suwnicy' },
  donkey_calf_raise: { en: 'Donkey calf raise', pl: 'Wspięcia na palce w opadzie (ośle wspięcia)' },
  tibialis_raise: { en: 'Tibialis raise', pl: 'Unoszenie stóp (tibialis raise)' },
  single_leg_balance: { en: 'Single-leg balance', pl: 'Stanie na jednej nodze' },

  // Neck
  neck_flexion: { en: 'Neck flexion', pl: 'Zginanie szyi z obciążeniem' },
  neck_extension: { en: 'Neck extension', pl: 'Prostowanie szyi z obciążeniem' },
} as const satisfies Record<string, { en: string; pl: string }>

export type ExerciseId = keyof typeof EXERCISES
