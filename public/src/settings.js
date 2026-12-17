'use strict'

function mountSettings(desk, scene, showValues, onPreference, onReset) {
  const toggle = desk.querySelector('#settings')
  const panel = desk.querySelector('#panel')
  const visibility = desk.querySelector('#visibility')
  const close = panel.querySelector('.close')
  const percentages = panel.querySelector('#percentages')
  percentages.checked = showValues
  desk.classList.toggle('show-values', showValues)

  const options = panel.querySelector('.scene-options')
  const choices = scene.registry.map(entry => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = entry.name
    button.addEventListener('click', () => {
      setOpen(false)
      scene.select(entry)
    })
    const thumbnail = document.createElement('canvas')
    thumbnail.setAttribute('aria-hidden', 'true')
    thumbnail.width = 256
    thumbnail.height = 144
    button.prepend(thumbnail)
    options.append(button)
    return {entry, button, thumbnail}
  })

  scene.onChange = id => {
    for (const {entry, button} of choices) {
      button.setAttribute('aria-pressed', String(entry.id === id))
    }
  }
  scene.onChange(scene.id)

  function showPreviews() {
    for (const {entry, thumbnail} of choices) {
      scene.prepare(entry).then(({canvas, renderer}) => {
        const source = canvas.dataset.ready ? canvas : renderer.thumbnail || canvas
        const ctx = thumbnail.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(source, 0, 0, thumbnail.width, thumbnail.height)
      }).catch(() => { /* Keep the named choice available for a retry. */ })
    }
  }

  function setOpen(open, restoreFocus = true) {
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (open) {
      showPreviews()
      close.focus({preventScroll: true})
    }
    else if (restoreFocus) toggle.focus({preventScroll: true})
  }

  toggle.addEventListener('click', () => setOpen(panel.hidden))
  function showControls(show) {
    desk.classList.toggle('ui-hidden', !show)
    visibility.title = show ? 'Hide UI' : 'Show UI'
    visibility.setAttribute('aria-label', visibility.title)
  }
  visibility.addEventListener('click', () => showControls(desk.classList.contains('ui-hidden')))
  desk.addEventListener('click', event => {
    if (desk.classList.contains('ui-hidden') && !event.target.closest('button')) showControls(true)
  })
  close.addEventListener('click', () => setOpen(false))
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    if (!panel.hidden) setOpen(false)
    else if (desk.classList.contains('ui-hidden')) {
      showControls(true)
      visibility.focus({preventScroll: true})
    }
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
