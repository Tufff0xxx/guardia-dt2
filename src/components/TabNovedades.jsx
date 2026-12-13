function TabNovedades({ personal, novedades, onChange, companiaFiltro, onCompaniaChange }) {

  function companiaDeNovedad(persona) {
    try { return JSON.parse(persona)?.guardia } catch { return null }
  }

  function dniDe(persona) {
    try { return JSON.parse(persona)?.dni } catch { return null }
  }

  // personal ya viene sin los asignados a móviles/guardia/infantes ni los del rol de la mañana
  const personalFiltrado = companiaFiltro
    ? personal.filter(p => p.guardia === companiaFiltro)
    : personal

  // Para cada novedad: los sobrantes que no tienen otra novedad, más el que ya está elegido
  function opcionesPara(novedad) {
    const conOtraNovedad = new Set(novedades.filter(n => n !== novedad).map(n => dniDe(n.persona)).filter(Boolean))
    const opciones = personalFiltrado
      .filter(p => !conOtraNovedad.has(p.dni))
      .map(p => ({ value: JSON.stringify(p), label: p.efectivo, dni: p.dni }))
    const elegido = dniDe(novedad.persona)
    if (elegido && !opciones.some(o => o.dni === elegido)) {
      const p = JSON.parse(novedad.persona)
      opciones.unshift({ value: novedad.persona, label: p.efectivo || `${p.jerarquia} ${p.nombre}`, dni: elegido })
    }
    return opciones
  }

  const novedadesFiltradas = companiaFiltro
  ? novedades.filter(n => companiaDeNovedad(n.persona) === companiaFiltro || !n.persona)
  : novedades

  function agregar() {
    onChange([...novedades, { persona: '', detalle: '', automatico: false }])
  }

  function actualizar(novedadOriginal, campo, valor) {
    onChange(novedades.map(n => n === novedadOriginal ? { ...n, [campo]: valor } : n))
  }

  function eliminar(novedadOriginal) {
    onChange(novedades.filter(n => n !== novedadOriginal))
  }

  return (
    <div>
      {/* Filtro de compañía */}
      <div className="card">
        <p className="card-title">Filtrar por compañía</p>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['', '1º', '2º', '3º'].map(c => (
            <button
              key={c}
              onClick={() => onCompaniaChange(c)}
              className="chip-btn"
              style={{
                background: companiaFiltro === c ? '#185fa5' : '#f5f5f3',
                color: companiaFiltro === c ? '#fff' : '#1a1a18',
                fontWeight: companiaFiltro === c ? '600' : 'normal'
              }}
            >
              {c === '' ? 'Todos' : `Compañía ${c}`}
            </button>
          ))}
        </div>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '0.5rem' }}>
          {companiaFiltro
            ? `Mostrando ${novedadesFiltradas.length} novedades de compañía ${companiaFiltro}`
            : `Mostrando todas las novedades (${novedades.length})`}
        </p>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '0.25rem' }}>
          Para elegir aparecen {personalFiltrado.filter(p => !novedades.some(n => dniDe(n.persona) === p.dni)).length} efectivos sin asignar y sin novedad (no están en móviles, guardia, infantes ni en el rol de la mañana).
        </p>
      </div>

      {novedadesFiltradas.map((n, i) => (
        <div key={i} className="card">
          <div className="card-row">
            <span style={{ fontWeight: '600' }}>
              Novedad #{i + 1}
              {n.automatico && (
                <span style={{ fontSize: '11px', color: '#3b6d11', background: '#eaf3de', padding: '2px 8px', borderRadius: '4px', marginLeft: '8px' }}>
                  Automático
                </span>
              )}
            </span>
            <button onClick={() => eliminar(n)} className="btn-icon-delete">✕</button>
          </div>
          <div className="grid-1-2">
            <div className="field">
              <label className="field-label">Efectivo</label>
              <select className="field-select" value={n.persona} onChange={e => actualizar(n, 'persona', e.target.value)}>
                <option value="">-- seleccionar --</option>
                {opcionesPara(n).map(o => (
                  <option key={o.dni} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field-label">Detalle</label>
              <input
                className="field-input"
                placeholder="Ej: ART 55 INC D 29/01 AL 28/07"
                value={n.detalle}
                onChange={e => actualizar(n, 'detalle', e.target.value)}
              />
            </div>
          </div>
        </div>
      ))}

      <button onClick={agregar} className="btn-add">+ Agregar novedad</button>
    </div>
  )
}

export default TabNovedades
