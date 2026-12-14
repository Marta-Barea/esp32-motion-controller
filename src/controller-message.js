// Existing boards and running bridges can still send the original Spanish messages.
const legacyMessages = new Map([
  [
    'Calibrando. Mantén el mando quieto durante 1 segundo.',
    'Calibrating. Hold the controller still for one second.',
  ],
  ['Listo. Envía c para recalibrar.', 'Ready. Press C to recenter.'],
  [
    'No se detecta MPU-6050 en 0x68. Revisa 3V3, GND, SDA 21 y SCL 22.',
    'MPU-6050 not found at 0x68. Check 3V3, GND, SDA 21 and SCL 22.',
  ],
  ['GY-521 detectado en 0x68', 'GY-521 detected at 0x68'],
  ['Lectura I2C fallida. Reconectando.', 'I2C read failed. Reconnecting.'],
  [
    'USB conectado sin mediciones. Comprueba el firmware y pulsa EN.',
    'USB connected but no sensor data. Check the firmware and press EN.',
  ],
  [
    'Puerto serie no disponible. Revisa el USB y cierra el monitor serie.',
    'Serial port unavailable. Check USB and close Serial Monitor.',
  ],
  ['Ready. Send c to recalibrate.', 'Ready. Press C to recenter.'],
])

export function controllerMessage(message) {
  if (typeof message !== 'string') return
  return (
    legacyMessages.get(message) ??
    message
      .replace(/^Calibrando (\d+)\/100\. Aceleración /, 'Calibrating $1/100. Acceleration ')
      .replace('Giro [°/s]', 'Rotation [°/s]')
      .replace(/^Neutro /, 'Neutral ')
  )
}
