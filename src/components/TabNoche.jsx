import { useState } from 'react'
import { leerRol } from '../rolManana'

const palabras = texto => texto
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toUpperCase()
  .split(/[^A-Z]+/)
  .filter(p => p.length > 2)

// Para un renglón que no se reconoció ("Sgto Ayte Germir"), los de la nómina cuyo
// primer apellido aparece en el renglón, primero los que más palabras comparten.
function sugerencias(linea, nomina) {
  const enLinea = new Set(palabras(linea))
  return nomina
    .map(p => {
      const delNombre = palabras(p.nombre || '')
      return { p, apellido: delNombre[0], puntos: delNombre.filter(w => enLinea.has(w)).length }
    })
    .filter(x => x.apellido && enLinea.has(x.apellido))
    .sort((a, b) => b.puntos - a.puntos)
    .map(x => x.p)
}

function TabNoche({ noche, onChange, personal, administrativos }) {
  const [texto, setTexto] = useState(noche.texto || '')

  const porDni = new Map()
  administrativos.forEach(p => porDni.set(p.dni, p))
  personal.forEach(p => porDni.set(p.dni, p))

  const reconocidos = noche.dnis.filter(d => porDni.has(d))
  const excluidos = reconocidos.filter(d => !noche.noExcluir.includes(d))
  const porNombre = new Map(noche.porNombre.map(x => [x.dni, x.enRol]))
  const sinReconocer = noche.sinReconocer

  function procesar() {
    const resultado = leerRol(texto, [...porDni.values()])
    if (!resultado.dnis.length && !resultado.sinReconocer.length) {
      alert('No encontré efectivos en el texto. Cada uno tiene que estar en un renglón con ▪️ o con su DNI.')
      return
    }
    onChange({ texto, noExcluir: [], ...resultado })
  }

  function limpiar() {
    if (!confirm('¿Borrar el rol de la mañana? Vuelve a aparecer toda la compañía.')) return
    setTexto('')
    onChange({ texto: '', dnis: [], noExcluir: [], porNombre: [], sinReconocer: [] })
  }

  // El usuario elige a mano quién es un renglón no reconocido: pasa a la lista de excluidos
  function asignar(indice, dni) {
    if (!dni) return
    onChange({
      ...noche,
      dnis: noche.dnis.includes(dni) ? noche.dnis : [...noche.dnis, dni],
      sinReconocer: sinReconocer.filter((_, i) => i !== indice)
    })
  }

  // El renglón no era un efectivo: se quita del aviso
  function descartar(indice) {
    onChange({ ...noche, sinReconocer: sinReconocer.filter((_, i) => i !== indice) })
  }

  function alternar(dni) {
    const noExcluir = noche.noExcluir.includes(dni)
      ? noche.noExcluir.filter(d => d !== dni)
      : [...noche.noExcluir, dni]
    onChange({ ...noche, noExcluir })
  }

  return (
    <div>
      <div className="card">
        <p className="card-title">Rol de la mañana</p>
        <p style={{ fontSize: '13px', color: '#666', margin: '0 0 0.5rem' }}>
          Pegá el rol de la mañana tal como lo mandaron. Los efectivos que aparezcan ahí
          no se van a mostrar en Guardia, Móviles e Infantes.
        </p>
        <textarea
          className="field-input"
          value={texto}
          onChange={e => setTexto(e.target.value)}
          placeholder={'💠💠💠💠💠💠💠💠\n*DIVISION TERRITORIAL 2*\n...\n▪️OF. PEREZ JUAN DNI 30123456'}
          rows={10}
          style={{ width: '100%', fontFamily: 'monospace', fontSize: '13px', resize: 'vertical' }}
        />
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '0.5rem' }}>
          <button
            onClick={procesar}
            style={{ flex: '1 1 160px', padding: '0.6rem 1rem', minHeight: '44px', borderRadius: '8px', border: '1.5px solid #333', background: '#fff', cursor: 'pointer', fontSize: '14px', fontWeight: '600' }}
          >⚡ Procesar</button>
          <button
            onClick={limpiar}
            disabled={!noche.dnis.length && !texto}
            style={{ flex: '1 1 160px', padding: '0.6rem 1rem', minHeight: '44px', borderRadius: '8px', border: '1px solid #ccc', background: '#fff', cursor: 'pointer', fontSize: '14px' }}
          >🧹 Limpiar</button>
        </div>
      </div>

      {noche.dnis.length > 0 && (
        <div className="card-highlight">
          <p className="card-title-highlight">
            🌙 {excluidos.length} {excluidos.length === 1 ? 'efectivo excluido' : 'efectivos excluidos'} del turno noche
          </p>
          <p style={{ fontSize: '13px', color: '#666', margin: '0 0 0.5rem' }}>
            Sacale la tilde a quien dobla turno para que vuelva a estar disponible.
          </p>
          {reconocidos.map(dni => {
            const p = porDni.get(dni)
            const tildado = !noche.noExcluir.includes(dni)
            return (
              <label
                key={dni}
                style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 10px', padding: '0.5rem', minHeight: '44px', borderRadius: '8px', background: tildado ? '#f5f5f3' : '#fff', marginBottom: '4px', cursor: 'pointer', fontSize: '14px' }}
              >
                <input type="checkbox" checked={tildado} onChange={() => alternar(dni)} style={{ width: '18px', height: '18px' }} />
                <span style={{ flex: '1 1 200px', textDecoration: tildado ? 'none' : 'line-through', color: tildado ? '#1a1a18' : '#999' }}>
                  {p.efectivo || `${p.jerarquia} ${p.nombre}`}
                </span>
                <span style={{ fontSize: '12px', color: '#666' }}>
                  {p.guardia ? `Cía. ${p.guardia} · ` : ''}DNI {dni}
                </span>
                {porNombre.has(dni) && (
                  <span style={{ flexBasis: '100%', fontSize: '12px', color: '#8a6d0b' }}>
                    ⚠️ Reconocido por el nombre: {porNombre.get(dni)
                      ? `en el rol figura DNI ${porNombre.get(dni)}`
                      : 'en el rol no figura el DNI'}
                  </span>
                )}
              </label>
            )
          })}
        </div>
      )}

      {sinReconocer.length > 0 && (
        <div className="card" style={{ borderColor: '#d4a017', background: '#fdf6e3' }}>
          <p className="card-title" style={{ color: '#8a6d0b' }}>⚠️ No los encontré en la nómina</p>
          <p style={{ fontSize: '13px', color: '#666', margin: '0 0 0.5rem' }}>
            Estos renglones parecen efectivos, pero no coinciden ni por DNI ni por nombre.
            Elegí quién es cada uno y pasa a la lista de excluidos. Si no es un efectivo, quitalo con ✕.
          </p>
          {sinReconocer.map((linea, i) => {
            const disponibles = [...porDni.values()].filter(p => !noche.dnis.includes(p.dni))
            const sugeridos = sugerencias(linea, disponibles)
            const resto = disponibles.filter(p => !sugeridos.includes(p))
            const etiqueta = p => `${p.efectivo || `${p.jerarquia} ${p.nombre}`}${p.guardia ? ` · Cía. ${p.guardia}` : ''}`
            return (
              <div key={`${i}-${linea}`} style={{ background: '#fff', borderRadius: '8px', padding: '0.5rem', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ flex: 1, fontSize: '14px' }}>▪️{linea}</span>
                  <button onClick={() => descartar(i)} className="btn-icon-delete" title="No es un efectivo">✕</button>
                </div>
                <select className="field-select" value="" onChange={e => asignar(i, e.target.value)}>
                  <option value="">-- elegir quién es --</option>
                  {sugeridos.length > 0 && (
                    <optgroup label="Sugeridos por el apellido">
                      {sugeridos.map(p => <option key={p.dni} value={p.dni}>{etiqueta(p)}</option>)}
                    </optgroup>
                  )}
                  <optgroup label="Toda la nómina">
                    {resto.map(p => <option key={p.dni} value={p.dni}>{etiqueta(p)}</option>)}
                  </optgroup>
                </select>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default TabNoche
