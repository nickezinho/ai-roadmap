// Aplica tema e movimento antes da primeira pintura. As chaves são as de src/lib/theme.ts.
;(function () {
  var root = document.documentElement
  try {
    var theme = localStorage.getItem('aiforge.theme')
    if (theme === 'system') theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    root.dataset.theme = theme === 'light' ? 'light' : 'dark'
    if (localStorage.getItem('aiforge.motion') === 'reduced') root.dataset.motion = 'reduced'
  } catch {
    root.dataset.theme = 'dark'
  }
})()
