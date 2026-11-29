const API = process.env.SEED_API ?? 'http://localhost:8000'
const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@exemplo.com'
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD
const PASSWORD = process.env.SEED_PASSWORD ?? 'Senha-teste-2026'
const EXTRA_USERS = Number(process.env.SEED_EXTRA_USERS ?? 6)

if (!ADMIN_PASSWORD) {
  console.error('Defina SEED_ADMIN_PASSWORD com a senha do administrador.')
  process.exit(1)
}

const FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gabriela', 'Heitor', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Paula', 'Rafael', 'Sofia', 'Tiago']
const LAST = ['Almeida', 'Barbosa', 'Costa', 'Duarte', 'Ferreira', 'Gomes', 'Lima', 'Martins', 'Nogueira', 'Oliveira', 'Pereira', 'Rocha', 'Santos', 'Souza']

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const randomName = () => `${pick(FIRST)} ${pick(LAST)}`
const today = new Date().toLocaleDateString('sv-SE')

async function request(method, path, { token, json, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  let body
  if (json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(json)
  }
  if (form) body = new URLSearchParams(form)
  const response = await fetch(`${API}${path}`, { method, headers, body })
  const text = await response.text()
  if (!response.ok) throw new Error(`${method} ${path} → ${response.status}: ${text}`)
  return text ? JSON.parse(text) : null
}

async function login(email, password) {
  const tokens = await request('POST', '/auth/login', { form: { username: email, password } })
  return tokens.access_token
}

async function alreadySeeded() {
  try {
    await login('gestor@exemplo.com', PASSWORD)
    return true
  } catch {
    return false
  }
}

async function main() {
  if (await alreadySeeded()) {
    console.log('A seed já foi aplicada neste banco (gestor@exemplo.com existe). Para recomeçar: docker compose down -v.')
    return
  }
  const admin = await login(ADMIN_EMAIL, ADMIN_PASSWORD)
  const post = (path, json) => request('POST', path, { token: admin, json })
  const put = (path, json) => request('PUT', path, { token: admin, json })

  const center = { latitude: -25.4284, longitude: -49.2733 }
  const escola = await post('/escolas', {
    nome: 'EMEF Jardim das Flores',
    codigo_inep: '41000001',
    endereco: 'Rua das Flores, 100',
    localizacao: center,
    confirma_recebimento: true,
  })
  await post('/escolas', {
    nome: 'EMEF Vila Verde',
    codigo_inep: '41000002',
    endereco: 'Av. Verde, 500',
    localizacao: { latitude: -25.4501, longitude: -49.2405 },
  })

  const stopSpecs = [
    ['Praça Central', 0.018, -0.012],
    ['Rua XV, 820', 0.012, -0.006],
    ['Terminal Norte', 0.006, 0.004],
    ['Portão da escola', 0, 0],
  ]
  const stops = []
  for (const [nome, dLat, dLon] of stopSpecs) {
    stops.push(
      await post('/paradas', { nome, localizacao: { latitude: center.latitude + dLat, longitude: center.longitude + dLon } }),
    )
  }

  const onibus = await post('/veiculos', { placa: 'EDU1A23', capacidade: 30, modelo: 'Micro-ônibus', ano: 2022, vistoria_valida_ate: '2027-12-31' })
  await post('/veiculos', { placa: 'EDU2B34', capacidade: 44, modelo: 'Ônibus', ano: 2020, vistoria_valida_ate: '2027-12-31' })

  const user = (nome, email, perfil, extra = {}) => post('/usuarios', { nome, email, senha: PASSWORD, perfil, ...extra })
  await user('Gestora de Transporte', 'gestor@exemplo.com', 'gestor')
  const motorista = await user('Carlos Motorista', 'motorista@exemplo.com', 'motorista')
  await user('Equipe Jardim das Flores', 'escola@exemplo.com', 'escola', { escola_id: escola.id })
  await user('Marta Monitora', 'monitor@exemplo.com', 'monitor')
  await post('/motoristas', {
    usuario_id: motorista.id,
    cnh: '12345678901',
    categoria_cnh: 'D',
    cnh_valida_ate: '2029-06-30',
    curso_transporte_escolar_ate: '2028-06-30',
  })

  const extras = []
  const extraProfiles = ['motorista', 'monitor', 'gestor', 'escola']
  for (let index = 0; index < EXTRA_USERS; index += 1) {
    const perfil = extraProfiles[index % extraProfiles.length]
    const nome = randomName()
    const email = `${perfil}.${index + 1}.${Date.now().toString(36)}@exemplo.com`
    await user(nome, email, perfil, perfil === 'escola' ? { escola_id: escola.id } : {})
    extras.push({ nome, email, perfil })
  }

  const alunos = []
  const studentNames = ['Lucas Ferreira', 'Maria Souza', ...Array.from({ length: 4 }, randomName)]
  for (const [index, nome] of studentNames.entries()) {
    alunos.push(
      await post('/estudantes', {
        nome,
        data_nascimento: `201${5 + (index % 4)}-0${1 + index}-1${index}`,
        escola_id: escola.id,
        turno: 'manha',
        parada_id: stops[index % 3].id,
        ...(index === 0
          ? { contato_emergencia_nome: 'Rosa Ferreira', contato_emergencia_telefone: '41999990000', contato_emergencia_parentesco: 'Avó' }
          : {}),
      }),
    )
  }

  const convite = await post('/convites', {
    nome: 'Paula Ferreira',
    email: 'responsavel@exemplo.com',
    estudante_id: alunos[0].id,
    parentesco: 'Mãe',
    principal: true,
  })
  await request('POST', '/auth/convites/aceitar', { json: { codigo: convite.codigo, senha: PASSWORD } })
  const guardian = await login('responsavel@exemplo.com', PASSWORD)
  const guardianId = (await request('GET', '/auth/me', { token: guardian })).id
  await post(`/estudantes/${alunos[1].id}/responsaveis`, { responsavel_id: guardianId, parentesco: 'Mãe' })
  for (const aluno of alunos.slice(0, 2)) {
    await request('POST', `/responsavel/filhos/${aluno.id}/consentimento`, { token: guardian, json: { versao_termo: '2026-11' } })
  }
  const pendingInvite = await post('/convites', {
    nome: 'Responsável convidado',
    email: 'convidado@exemplo.com',
    estudante_id: alunos[2].id,
    parentesco: 'Pai',
  })

  const inscricoes = alunos.map((aluno, index) => ({
    estudante_id: aluno.id,
    parada_id: stops[index % 3].id,
    dias_semana: [0, 1, 2, 3, 4, 5, 6],
    vigencia_inicio: today,
  }))
  for (const [sentido, ordem] of [
    ['ida', stops.map((stop) => stop.id)],
    ['volta', [...stops].reverse().map((stop) => stop.id)],
  ]) {
    const rota = await post('/rotas', {
      nome: `Jardim das Flores · ${sentido === 'ida' ? 'Ida' : 'Volta'} manhã`,
      escola_id: escola.id,
      turno: 'manha',
      sentido,
      veiculo_id: onibus.id,
      motorista_id: motorista.id,
    })
    await put(`/rotas/${rota.id}/paradas`, { parada_ids: ordem })
    await put(`/rotas/${rota.id}/inscricoes`, { inscricoes })
  }
  const viagens = await post('/viagens/gerar', { data: today })

  console.log(`\nSeed aplicada. Senha de todos: ${PASSWORD}\n`)
  console.table([
    { perfil: 'admin', email: ADMIN_EMAIL, senha: '(a do criar_admin)' },
    { perfil: 'gestor', email: 'gestor@exemplo.com' },
    { perfil: 'motorista', email: 'motorista@exemplo.com' },
    { perfil: 'responsavel', email: 'responsavel@exemplo.com' },
    { perfil: 'escola', email: 'escola@exemplo.com' },
    { perfil: 'monitor', email: 'monitor@exemplo.com' },
    ...extras.map(({ perfil, email }) => ({ perfil, email })),
  ])
  console.log(`Convite pendente para testar o cadastro do responsável: código ${pendingInvite.codigo}`)
  console.log(`${alunos.length} estudantes, ${stops.length} paradas, 2 rotas, ${viagens.length} viagens geradas para ${today}.`)
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
