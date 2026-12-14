import { goal, levels } from './game.js'

const $ = (id) => document.getElementById(id)

export function presentation() {
  $('mission').textContent = `Catch ${goal} flies in each of the ${levels.length} levels`
  $('goal').textContent = '/' + goal
  const steps = levels.map((_, i) => {
    const star = document.createElement('span')
    star.textContent = '★'
    star.style.animationDelay = 0.3 + i * 0.13 + 's'
    $('stars').append(star)
    const step = document.createElement('i')
    $('steps').append(step)
    return step
  })

  let phase
  return (game) => {
    if (phase === game.phase) return
    phase = game.phase
    const n = game.level + 1
    document.body.dataset.phase = phase
    const stage = levels[phase === 'between' ? n : game.level]
    document.body.style.setProperty('--hue', stage.hue + 'deg')

    if (phase === 'playing') {
      $('count').textContent = game.progress
      $('level').textContent = `Level ${n}/${levels.length}`
      $('level').title = stage.name
      steps.forEach((step, i) => step.classList.toggle('lit', i < n))
    } else if (phase === 'between') {
      $('cleared').textContent = `Level ${n} complete!`
      $('next').textContent = stage.name
      $('objective').textContent = `Level ${n + 1} · Catch ${goal} flies`
    } else if (phase === 'won') {
      const accuracy = Math.round((100 * game.score) / game.attempts)
      $('result').textContent = `${game.score} flies · ${accuracy}% accuracy`
    }
  }
}
