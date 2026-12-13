import { useState, useEffect } from 'react'
import Header from './components/Header'
import TabBar from './components/TabBar'
import TabGuardia from './components/TabGuardia'
import TabMoviles from './components/TabMoviles'
import TabFuera from './components/TabFuera'
import TabBase from './components/TabBase'
import TabNovedades from './components/TabNovedades'
import TabInfantes from './components/TabInfantes'
import { guardarBorrador, cargarBorrador } from './firebase'
import TabMensaje from './components/TabMensaje'
import TabNoche from './components/TabNoche'
import './App.css'

const NOCHE_VACIA = { texto: '', dnis: [], noExcluir: [], porNombre: [], sinReconocer: [] }

// Firebase no guarda listas vacías: al cargar pueden faltar los campos.
const normalizarNoche = n => ({
  texto: n?.texto || '',
  dnis: n?.dnis || [],
  noExcluir: n?.noExcluir || [],
  porNombre: n?.porNombre || [],
  sinReconocer: n?.sinReconocer || []
})

const SHEET_ID = '1fIZCewChVYl1oXmYsTLSeINtYj0Sr5--K3r11YBdwzM'
const API_KEY = 'AIzaSyCVLH6YMTyytuVDkICayvjxtTow8t0l3cY'

const hoy = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
}

function App() {
  const [personal, setPersonal] = useState([])
  const [movilesData, setMovilesData] = useState([])
  const [estado, setEstado] = useState('Cargando datos...')
  const [tabActiva, setTabActiva] = useState('guardia')
  const [ruggers, setRuggers] = useState([])
  const [handys, setHandys] = useState([])
  const [fuera, setFuera] = useState([])
  const [base, setBase] = useState([])
  const [novedades, setNovedades] = useState([])
  const [administrativos, setAdministrativos] = useState([])
  const [companiaFiltro, setCompaniaFiltro] = useState('')
  const [infantes, setInfantes] = useState([])
  const [companiaFiltroInfantes, setCompaniaFiltroInfantes] = useState('')
  const [movilJefatura, setMovilJefatura] = useState({
  movil: '', jefe: '', chofer: '', rugger: '', handy: ''
  })
  const [companiaFiltroNovedades, setCompaniaFiltroNovedades] = useState('')
  const [noche, setNoche] = useState(NOCHE_VACIA)
  const [movilesActivos, setMovilesActivos] = useState([
  { sector: '', movil: '', p1: '', p2: '', rugger: '',p3: '', handy: '', obs: '' }
  
])

  async function handleGuardarBorrador() {
  const datos = {
    guardia,
    movilesActivos,
    movilJefatura,
    fuera,
    base,
    novedades,
    infantes,
    noche
  }
  const ok = await guardarBorrador(datos)
  alert(ok ? '✅ Borrador guardado correctamente' : '❌ Error al guardar')
}

async function handleCargarBorrador() {
  const datos = await cargarBorrador()
  if (!datos) { alert('No hay borrador guardado'); return }
  if (datos.guardia) setGuardia(datos.guardia)
  if (datos.movilesActivos) setMovilesActivos(datos.movilesActivos)
  if (datos.movilJefatura) setMovilJefatura(datos.movilJefatura)
  if (datos.fuera) setFuera(datos.fuera)
  if (datos.base) setBase(datos.base)
  if (datos.novedades) setNovedades(datos.novedades)
  if (datos.infantes) setInfantes(datos.infantes)
  setNoche(normalizarNoche(datos.noche))
  alert('✅ Borrador cargado correctamente')
}

  const [guardia, setGuardia] = useState({
    division: 'DIVISION TERRITORIAL 2',
    fecha: hoy(),
    horario: '',
    roles: [{ rol: 'JEFE DE GUARDIA', persona: '' }],
  })

  useEffect(() => {
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values`
  Promise.all([
    fetch(`${base}/NOMINA?key=${API_KEY}`).then(r => r.json()),
    fetch(`${base}/MOVILES?key=${API_KEY}`).then(r => r.json()),
    fetch(`${base}/RUGGEAR?key=${API_KEY}`).then(r => r.json()),
    fetch(`${base}/HANDY?key=${API_KEY}`).then(r => r.json()),
    fetch(`${base}/ADMINISTRATIVOS?key=${API_KEY}`).then(r => r.json()),
    ]).then(([dp, dm, dr, dh, da]) => {
  
    const listaPersonal = dp.values.slice(1)
    .map(r => ({
    dni: (r[1] || '').toString().replace(/,/g, '').trim(),
    jerarquia: r[2] || '',
    nombre: r[3] || '',
    efectivo: r[0] || '',
    guardia: r[5] || '',
    situacion: r[6] || 'NORMAL',
    detalle: r[7] || '',
    desde: r[8] || '',
    hasta: r[9] || ''
  }))

    const novedadesAuto = listaPersonal
    .filter(p => p.situacion !== 'NORMAL' && p.situacion !== 'TNO')
    .map(p => ({
    persona: JSON.stringify(p),
    detalle: `${p.situacion}${p.detalle ? ' ' + p.detalle : ''}${p.desde ? ' DESDE ' + p.desde : ''}${p.hasta ? ' HASTA ' + p.hasta : ''}`,
    automatico: true
  }))

    const listaAdministrativos = da.values.slice(1)
    .filter(r => r[2] && r[3])
    .map(r => ({
    dni: (r[1] || '').toString().replace(/,/g, '').trim(),
    jerarquia: r[2] || '',
    nombre: r[3] || '',
    efectivo: r[0] || ''
  }))

setAdministrativos(listaAdministrativos)

    const listaMoviles = dm.values.slice(1)
      .filter(r => r[0])
      .map(r => ({
        movil: r[0].toString().trim(),
        dominio: (r[1] || '').trim(),
        estado: r[4] || 'NORMAL',
        motivo: r[5] || '',
        desde: r[6] || ''
      }))
      const listaFuera = listaMoviles
        .filter(m => m.estado !== 'NORMAL')
        .map(m => ({
          movil: m.movil,
          motivo: m.motivo,
          desde: m.desde
  }))
    const listaRugger = dr.values.slice(1)
      .filter(r => r[0])
      .map(r => ({
        interno: r[0].toString().trim(),
        linea: (r[1] || '').toString().trim()
      }))
    const listaHandy = dh.values.slice(1)
      .filter(r => r[0])
      .map(r => ({
        numero: r[0].toString().trim()
      }))

    setPersonal(listaPersonal)
    setMovilesData(listaMoviles)
    setFuera(listaFuera)
    setRuggers(listaRugger)
    setHandys(listaHandy)
    setNovedades(novedadesAuto)
    setEstado(`${listaPersonal.length} efectivos · ${listaMoviles.length} móviles cargados`)
  }).catch(() => setEstado('⚠️ Error al conectar con Google Sheets'))
}, [])
  const dnisConNovedad = new Set(
    novedades
      .map(n => { try { return JSON.parse(n.persona)?.dni } catch { return null } })
      .filter(Boolean)
  )
  // Los que salieron en el rol de la mañana (menos los que doblan turno)
  const dnisTurnoManana = new Set(noche.dnis.filter(d => !noche.noExcluir.includes(d)))
  const cantidadOcultosNoche = [...dnisTurnoManana]
    .filter(d => personal.some(p => p.dni === d) || administrativos.some(p => p.dni === d))
    .length
  const personalDisponibleGuardia = personal.filter(p => !dnisConNovedad.has(p.dni) && !dnisTurnoManana.has(p.dni))
  const administrativosDisponibles = administrativos.filter(p => !dnisTurnoManana.has(p.dni))

  // Los que ya tienen un lugar en el rol: guardia, móvil de jefatura, móviles e infantes
  const dniDe = val => { try { return JSON.parse(val)?.dni } catch { return null } }
  const dnisAsignados = new Set([
    ...guardia.roles.map(r => r.persona),
    movilJefatura.jefe, movilJefatura.chofer,
    ...movilesActivos.flatMap(m => [m.p1, m.p2, m.p3]),
    ...infantes.flatMap(inf => [inf.e1, inf.e2, inf.e3])
  ].map(dniDe).filter(Boolean))
  // Para cargar novedades: los que sobran (ni en el rol de la mañana ni asignados)
  const personalSobrante = personal.filter(p => !dnisTurnoManana.has(p.dni) && !dnisAsignados.has(p.dni))
  return (
    <div className="app-container">
      <Header estado={estado} />
      <div className="toolbar">
  <button
    onClick={handleGuardarBorrador}
    style={{ padding: '0.6rem 1rem', minHeight: '44px', borderRadius: '8px', border: '1px solid #3b6d11', background: '#eaf3de', color: '#3b6d11', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
  >💾 Guardar borrador</button>
  <button
    onClick={handleCargarBorrador}
    style={{ padding: '0.6rem 1rem', minHeight: '44px', borderRadius: '8px', border: '1px solid #185fa5', background: '#e6f1fb', color: '#185fa5', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
  >📂 Cargar borrador</button>
</div>
      <TabBar tabActiva={tabActiva} onChange={setTabActiva} />

      {cantidadOcultosNoche > 0 && tabActiva !== 'noche' && (
        <button
          onClick={() => setTabActiva('noche')}
          style={{ width: '100%', textAlign: 'left', padding: '0.6rem 0.85rem', minHeight: '44px', marginBottom: '0.75rem', borderRadius: '8px', border: '1px solid #3c3489', background: '#eeedfe', color: '#3c3489', cursor: 'pointer', fontSize: '13px', fontWeight: '600' }}
        >🌙 Turno noche: {cantidadOcultosNoche === 1 ? '1 efectivo del rol de la mañana oculto' : `${cantidadOcultosNoche} efectivos del rol de la mañana ocultos`} · ver</button>
      )}

      {tabActiva === 'noche' && (
        <TabNoche
          key={noche.texto}
          noche={noche}
          onChange={setNoche}
          personal={personal}
          administrativos={administrativos}
        />
      )}

      {tabActiva === 'moviles' && (
    <TabMoviles
    personal={personalDisponibleGuardia}
    movilesData={movilesData}
    moviles={movilesActivos}
    onChange={setMovilesActivos}
    ruggers={ruggers}
    handys={handys}
    companiaFiltro={companiaFiltro}
    onCompaniaChange={setCompaniaFiltro}
    movilJefatura={movilJefatura}
    infantes={infantes}
  />
)}

  {tabActiva === 'fuera' && (
  <TabFuera
    movilesData={movilesData}
    fuera={fuera}
    onChange={setFuera}
  />
)}
  {tabActiva === 'base' && (
  <TabBase
    movilesData={movilesData}
    base={base}
    onChange={setBase}
    movilesActivos={movilesActivos}
    movilJefatura={movilJefatura}
  />
)}
  {tabActiva === 'novedades' && (
  <TabNovedades
    personal={personalSobrante}
    novedades={novedades}
    onChange={setNovedades}
    companiaFiltro={companiaFiltroNovedades}
    onCompaniaChange={setCompaniaFiltroNovedades}
  />
)}
  {tabActiva === 'mensaje' && (
  <TabMensaje
    guardia={guardia}
    movilJefatura={movilJefatura}
    movilesActivos={movilesActivos}
    movilesData={movilesData}
    fuera={fuera}
    base={base}
    novedades={novedades}
    infantes={infantes}
    personal={personal}
    companiaFiltroNovedades={companiaFiltroNovedades}
  />
  )}
    {tabActiva === 'guardia' && (
  <TabGuardia
    personal={personalDisponibleGuardia}
    administrativos={administrativosDisponibles}
    datos={guardia}
    onChange={setGuardia}
    movilJefatura={movilJefatura}
    onMovilJefatura={setMovilJefatura}
    movilesData={movilesData}
    ruggers={ruggers}
    handys={handys}
  />
)}

  {tabActiva === 'infantes' && (
  <TabInfantes
    personal={personalDisponibleGuardia}
    ruggers={ruggers}
    handys={handys}
    infantes={infantes}
    onChange={setInfantes}
    movilesActivos={movilesActivos}
    movilJefatura={movilJefatura}
    companiaFiltro={companiaFiltroInfantes}
    onCompaniaChange={setCompaniaFiltroInfantes}
  />
)}
    </div>
  )
}

export default App