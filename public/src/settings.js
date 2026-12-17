'use strict'

function mountSettings(desk, showValues, onPreference, onReset) {
  const toggle = desk.querySelector('#settings')
  const panel = desk.querySelector('#panel')
  const close = panel.querySelector('.close')
  const percentages = panel.querySelector('#percentages')
  percentages.checked = showValues
  desk.classList.toggle('show-values', showValues)

  function setOpen(open, restoreFocus = true) {
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open) close.focus({preventScroll: true})
    else if (restoreFocus) toggle.focus({preventScroll: true})
  }

  toggle.addEventListener('click', () => setOpen(panel.hidden))
  close.addEventListener('click', () => setOpen(false))
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setOpen(false)
  })
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) {
      setOpen(false, false)
    }
  })
  document.addEventListener('focusin', event => {
    if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) {
      setOpen(false, false)
    }
  })
  percentages.addEventListener('change', () => {
    desk.classList.toggle('show-values', percentages.checked)
    onPreference(percentages.checked)
  })
  panel.querySelector('.reset').addEventListener('click', () => {
    onReset()
    setOpen(false)
  })
}
