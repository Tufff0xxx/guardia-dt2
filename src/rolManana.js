// Lee un rol pegado (el de la mañana) y devuelve qué efectivos de la nómina salen en él.
//
// - Solo mira los renglones de personas: los que tienen ▪️ o la palabra DNI.
// - Corta en la sección NOVEDADES: los que están ahí no trabajaron a la mañana.
// - Toma cualquier número de 7 u 8 cifras del renglón, diga "DNI" o no
//   (acepta 30123456, 30.123.456 y 5.123.456). Los teléfonos de 10 cifras no entran.
// - Si el número no está en la nómina (DNI mal escrito o sin DNI), busca por apellido y nombre.

const NUMERO = /(?<![\d.,])\d{1,3}(?:[.,]?\d{3}){2}(?![.,]?\d)/g

function palabras(texto) {
  return texto
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(p => p.length > 2)
}

// "TORRES, Nery Daniel" coincide con "CABO TORRES NERY": el primer apellido
// y alguno de los nombres tienen que estar en el renglón. Si coinciden dos personas, no elige.
function buscarPorNombre(linea, nomina) {
  const enLinea = new Set(palabras(linea))
  const candidatos = nomina.filter(p => {
    const [apellidos = '', nombres = ''] = (p.nombre || '').split(',')
    const apellido = palabras(apellidos)[0]
    return p.dni && apellido && enLinea.has(apellido) && palabras(nombres).some(n => enLinea.has(n))
  })
  const unicos = [...new Map(candidatos.map(p => [p.dni, p])).values()]
  return unicos.length === 1 ? unicos[0] : null
}

export function leerRol(texto, nomina) {
  const dnisNomina = new Set(nomina.map(p => p.dni).filter(Boolean))
  const dnis = []
  const porNombre = []
  const sinReconocer = []
  const agregar = dni => { if (!dnis.includes(dni)) dnis.push(dni) }

  for (const linea of texto.split(/\r?\n/)) {
    if (/^[^A-Za-z0-9]*NOVEDADES[\s*_~:]*$/i.test(linea)) break
    if (!linea.includes('▪') && !/\bDNI\b/i.test(linea)) continue

    const numeros = [...linea.matchAll(NUMERO)].map(m => m[0].replace(/\D/g, ''))
    const enNomina = numeros.filter(n => dnisNomina.has(n))
    if (enNomina.length) {
      enNomina.forEach(agregar)
      continue
    }

    const p = buscarPorNombre(linea, nomina)
    if (p) {
      agregar(p.dni)
      if (!porNombre.some(x => x.dni === p.dni)) porNombre.push({ dni: p.dni, enRol: numeros[0] || '' })
      continue
    }

    const limpia = linea.replace(/▪️?/g, '').replace(/\s+/g, ' ').trim()
    if (limpia) sinReconocer.push(limpia)
  }

  return { dnis, porNombre, sinReconocer }
}
