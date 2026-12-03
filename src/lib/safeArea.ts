// iOS reports the bottom safe area (home indicator) inconsistently: it can be 0
// right after launch and change later, or change while Safari's toolbar hides.
// The bottom bar then jumps. We keep the largest value seen, remember it on the
// device, and expose it as --safe-bottom, so the bar has one stable height.

const KEY = 'bakudex:safe-bottom'

function read(): number {
  try {
    return Number(localStorage.getItem(KEY)) || 0
  } catch {
    return 0
  }
}

function save(px: number): void {
  try {
    localStorage.setItem(KEY, String(px))
  } catch {
    // ignore: the value still applies until reload
  }
}

/** Largest of the two (pure, for clarity): the inset only ever grows. */
export const stableInset = (stored: number, measured: number) => Math.max(stored, measured)

export function installStableSafeArea(): void {
  const root = document.documentElement
  let current = read()
  const apply = () => root.style.setProperty('--safe-bottom', `${current}px`)
  if (current > 0) apply()

  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:fixed;left:0;bottom:0;width:0;height:env(safe-area-inset-bottom,0px);visibility:hidden;pointer-events:none'
  document.body.appendChild(probe)

  const measure = () => {
    const next = stableInset(current, probe.getBoundingClientRect().height)
    if (next !== current) {
      current = next
      save(current)
    }
    apply()
  }
  measure()
  window.addEventListener('resize', measure)
  window.addEventListener('orientationchange', measure)
  // Insets can settle a moment after launch in a home-screen app.
  setTimeout(measure, 500)
  setTimeout(measure, 2000)
}
