/* Звук гри: короткі звуки дій і тиха музика на фоні.

   Музика не лежить файлом, а збирається з кількох синусоїд просто в
   браузері — чотири акорди, що повільно перетікають один в одний. Так
   гра звучить, не тягнучи мегабайтів і нічиїх ліцензій. Щойно з'явиться
   справжній трек, його шлях вписується в MUSIC_FILE — і грає він.

   Браузери не дають вмикати звук, доки гравець нічого не натиснув, тому
   все прокидається на першому ж кліку по сторінці. */

/** Шлях до музичного файлу. Порожньо — грає згенерована мелодія. */
const MUSIC_FILE = ''

/** Вибір гравця живе в браузері, а не в збереженні: це налаштування пристрою. */
const SOUND_KEY = 'kazikSound'

/** Акорди фонової мелодії, по три ноти (Гц). Ля-мінор, спокійний хід. */
const CHORDS: readonly (readonly number[])[] = [
  [220.00, 261.63, 329.63],
  [196.00, 246.94, 293.66],
  [174.61, 220.00, 261.63],
  [196.00, 246.94, 329.63],
]
const CHORD_SEC = 4.2
const MUSIC_GAIN = 0.05
const SFX_GAIN = 0.07

export interface Sound {
  isOn(): boolean
  /** Перемкнути звук. Повертає новий стан. */
  toggle(): boolean
  /** Клік по поні. */
  click(crit: boolean): void
  /** Крутка банера. */
  pull(): void
}

/** Один звук на всю сторінку: і перемикач, і кнопки кличуть той самий. */
let shared: Sound | null = null
export function sound(): Sound {
  shared ??= createSound()
  return shared
}

function createSound(): Sound {
  let on = localStorage.getItem(SOUND_KEY) !== 'off'
  let audio: AudioContext | null = null
  let music: HTMLAudioElement | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  /** Звукова система прокидається з першої дії гравця — раніше не можна. */
  function wake(): void {
    if (!on) return
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!audio && Ctor) audio = new Ctor()
    void audio?.resume()
    startMusic()
  }
  document.addEventListener('pointerdown', wake, { once: false, passive: true })

  function startMusic(): void {
    if (!on) return
    if (MUSIC_FILE) {
      if (!music) {
        music = new Audio(MUSIC_FILE)
        music.loop = true
        music.volume = 0.3
      }
      void music.play().catch(() => {
        console.warn('Музику ' + MUSIC_FILE + ' увімкнути не вдалося — браузер або шлях.')
      })
      return
    }
    if (timer === null && audio) playChord(0)
  }

  function stopMusic(): void {
    music?.pause()
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  /** Один акорд: повільно наростає, повільно згасає — і кличе наступний. */
  function playChord(index: number): void {
    if (!on || !audio) {
      timer = null
      return
    }
    const now = audio.currentTime
    const gain = audio.createGain()
    gain.gain.setValueAtTime(0, now)
    gain.gain.linearRampToValueAtTime(MUSIC_GAIN, now + CHORD_SEC * 0.35)
    gain.gain.linearRampToValueAtTime(0, now + CHORD_SEC)
    gain.connect(audio.destination)

    for (const note of CHORDS[index % CHORDS.length]!) {
      const osc = audio.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = note
      osc.connect(gain)
      osc.start(now)
      osc.stop(now + CHORD_SEC)
    }
    timer = setTimeout(() => playChord(index + 1), CHORD_SEC * 900)
  }

  /** Коротка нота: саме з них зроблені всі звуки дій. */
  function blip(freq: number, seconds: number, type: OscillatorType = 'triangle'): void {
    if (!on || !audio) return
    const now = audio.currentTime
    const gain = audio.createGain()
    gain.gain.setValueAtTime(SFX_GAIN, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
    gain.connect(audio.destination)

    const osc = audio.createOscillator()
    osc.type = type
    osc.frequency.value = freq
    osc.connect(gain)
    osc.start(now)
    osc.stop(now + seconds)
  }

  return {
    isOn: () => on,
    toggle() {
      on = !on
      localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
      if (on) wake()
      else stopMusic()
      return on
    },
    click(crit) {
      blip(crit ? 880 : 523.25, crit ? 0.22 : 0.09)
      if (crit) blip(1318.51, 0.3, 'sine')
    },
    pull() {
      blip(392, 0.18, 'sine')
      setTimeout(() => blip(587.33, 0.35, 'sine'), 110)
    },
  }
}
