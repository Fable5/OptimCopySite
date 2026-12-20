const dialog = document.querySelector('dialog')
const body = document.querySelector('#body')
const menu = document.querySelector('nav')
const stage = document.querySelector('.stage')
const canvas = stage.querySelector('canvas')
const mark = document.querySelector('.brand img')

function openPanel(id) {
  const panel = document.getElementById(id)
  document.querySelector('#heading').textContent = panel?.dataset.title || 'Меню'
  body.replaceChildren(...(panel ? [panel.content.cloneNode(true)] : [...menu.children].map(element => element.cloneNode(true))))
  if (id === 'menu') {
    const order = document.querySelector('.outline').cloneNode(true)
    order.removeAttribute('class')
    body.append(order)
  }
  body.querySelectorAll('a[href^="https"]').forEach(link => {
    link.target = '_blank'
    link.rel = 'noopener'
  })
  if (!dialog.open) dialog.showModal()
  dialog.querySelector('.close').focus()
}
document.addEventListener('click', event => {
  const button = event.target.closest('[data-panel]')
  if (button) openPanel(button.dataset.panel)
  if (event.target.closest('.close')) dialog.close()
  if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  }
})
function fallback() {
  canvas.hidden = true
  canvas.removeAttribute('data-ready')
  stage.classList.add('still')
}
canvas.addEventListener('webglcontextlost', fallback)
if (!canvas.getContext('webgl2', {alpha:false, antialias:true})) fallback()
else {
  Promise.all([import('./scene.js'), mark.decode(), document.fonts.load('740 64px Onest','OptimCopy Типография')])
    .then(([{ start }]) => start(canvas,mark))
    .catch(error => {console.error(error); fallback()})
}
