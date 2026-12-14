import test from 'node:test'
import assert from 'node:assert/strict'
import { controllerMessage } from '../src/controller-message.js'

test('existing controllers show English calibration messages without losing the readings', () => {
  assert.equal(
    controllerMessage('Calibrando 25/100. Aceleración [g] 0.02 0.00 1.03. Giro [°/s] -1.5 0.1 0.2'),
    'Calibrating 25/100. Acceleration [g] 0.02 0.00 1.03. Rotation [°/s] -1.5 0.1 0.2',
  )
  assert.equal(
    controllerMessage('Neutro 1.01 g. Offset [°/s] -1.5 0.1 0.2'),
    'Neutral 1.01 g. Offset [°/s] -1.5 0.1 0.2',
  )
  assert.equal(controllerMessage('Listo. Envía c para recalibrar.'), 'Ready. Press C to recenter.')
  assert.equal(controllerMessage('Ready. Send c to recalibrate.'), 'Ready. Press C to recenter.')
})

test('old bridge and sensor errors are translated and English errors pass through', () => {
  assert.equal(controllerMessage('Lectura I2C fallida. Reconectando.'), 'I2C read failed. Reconnecting.')
  assert.equal(
    controllerMessage('USB conectado sin mediciones. Comprueba el firmware y pulsa EN.'),
    'USB connected but no sensor data. Check the firmware and press EN.',
  )
  assert.equal(controllerMessage('Sensor offline'), 'Sensor offline')
  assert.equal(controllerMessage(undefined), undefined)
})
