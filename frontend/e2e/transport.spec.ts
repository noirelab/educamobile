import { expect, test, type APIRequestContext, type Browser, type Page } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ADMIN_EMAIL, ADMIN_PASSWORD, API_URL, SCENARIO_PASSWORD, apiToken, loginAs, randomInep } from './fixtures'

const SCREENS = path.join(path.dirname(fileURLToPath(import.meta.url)), '__screens__')

type Id = { id: number }

async function call<T>(request: APIRequestContext, token: string, method: 'POST' | 'PUT', path: string, data: unknown): Promise<T> {
  const response = await request.fetch(`${API_URL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}` },
    data,
  })
  expect(response.ok(), `${method} ${path}: ${await response.text()}`).toBeTruthy()
  return (await response.json().catch(() => ({}))) as T
}

type Demo = {
  student: string
  driver: { email: string }
  guardian: { email: string }
  school: { email: string }
  gestor: { email: string }
}

async function seed(request: APIRequestContext): Promise<Demo> {
  const admin = await apiToken(request, ADMIN_EMAIL, ADMIN_PASSWORD)
  const stamp = Date.now()
  const center = { latitude: -23.31, longitude: -51.16 }

  const escola = await call<Id>(request, admin, 'POST', '/escolas', {
    nome: `E2E ${stamp} escola`,
    codigo_inep: randomInep(),
    localizacao: center,
    confirma_recebimento: true,
  })
  const paradas: Id[] = []
  for (const offset of [0.02, 0.01, 0]) {
    paradas.push(
      await call<Id>(request, admin, 'POST', '/paradas', {
        nome: `E2E ${stamp} parada ${offset}`,
        localizacao: { latitude: center.latitude + offset, longitude: center.longitude + offset },
      }),
    )
  }
  const veiculo = await call<Id>(request, admin, 'POST', '/veiculos', {
    placa: `TST${String(stamp).slice(-3, -2)}A${String(stamp).slice(-2)}`,
    capacidade: 30,
    modelo: 'Micro',
    ano: 2022,
    vistoria_valida_ate: '2030-01-01',
  })

  const users = {
    gestor: { email: `e2e-${stamp}-gestor@exemplo.com` },
    driver: { email: `e2e-${stamp}-motorista@exemplo.com` },
    school: { email: `e2e-${stamp}-escola@exemplo.com` },
    guardian: { email: `e2e-${stamp}-mae@exemplo.com` },
  }
  await call(request, admin, 'POST', '/usuarios', { nome: 'Gestora E2E', email: users.gestor.email, senha: SCENARIO_PASSWORD, perfil: 'gestor' })
  const motorista = await call<Id>(request, admin, 'POST', '/usuarios', {
    nome: 'Motorista E2E',
    email: users.driver.email,
    senha: SCENARIO_PASSWORD,
    perfil: 'motorista',
  })
  await call(request, admin, 'POST', '/usuarios', {
    nome: 'Escola E2E',
    email: users.school.email,
    senha: SCENARIO_PASSWORD,
    perfil: 'escola',
    escola_id: escola.id,
  })
  await call(request, admin, 'POST', '/motoristas', {
    usuario_id: motorista.id,
    cnh: String(stamp).slice(-11).padStart(11, '1'),
    categoria_cnh: 'D',
    cnh_valida_ate: '2030-01-01',
    curso_transporte_escolar_ate: '2030-01-01',
  })

  const student = `Aluno ${stamp}`
  const estudante = await call<Id>(request, admin, 'POST', '/estudantes', {
    nome: student,
    data_nascimento: '2016-05-10',
    escola_id: escola.id,
    turno: 'manha',
    parada_id: paradas[0].id,
  })
  const rota = await call<Id>(request, admin, 'POST', '/rotas', {
    nome: `E2E ${stamp} rota`,
    escola_id: escola.id,
    turno: 'manha',
    sentido: 'ida',
    veiculo_id: veiculo.id,
    motorista_id: motorista.id,
  })
  await call(request, admin, 'PUT', `/rotas/${rota.id}/paradas`, { parada_ids: paradas.map((parada) => parada.id) })
  const today = new Date().toLocaleDateString('sv-SE')
  await call(request, admin, 'PUT', `/rotas/${rota.id}/inscricoes`, {
    inscricoes: [{ estudante_id: estudante.id, parada_id: paradas[0].id, dias_semana: [0, 1, 2, 3, 4, 5, 6], vigencia_inicio: today }],
  })
  const convite = await call<{ codigo: string }>(request, admin, 'POST', '/convites', {
    nome: 'Mãe E2E',
    email: users.guardian.email,
    estudante_id: estudante.id,
    parentesco: 'Mãe',
  })
  await call(request, admin, 'POST', '/viagens/gerar', { data: today, rota_id: rota.id })

  return { student, ...users, guardianCode: convite.codigo } as Demo & { guardianCode: string }
}

async function pageFor(browser: Browser, email: string, mobile = true): Promise<Page> {
  const context = await browser.newContext(mobile ? { viewport: { width: 390, height: 844 } } : {})
  const page = await context.newPage()
  await loginAs(page, email, SCENARIO_PASSWORD)
  return page
}

test('demo: gestor, motorista, responsável e escola', async ({ browser, request, page }) => {
  test.skip(!ADMIN_EMAIL, 'Defina E2E_ADMIN_EMAIL e E2E_ADMIN_PASSWORD')
  test.setTimeout(120_000)
  const demo = (await seed(request)) as Demo & { guardianCode: string }

  await page.goto('/invite')
  await page.getByLabel('Código do convite').fill(demo.guardianCode)
  await page.getByLabel('Crie uma senha').fill(SCENARIO_PASSWORD)
  await page.getByLabel('Repita a senha').fill(SCENARIO_PASSWORD)
  await page.getByRole('button', { name: 'Criar acesso' }).click()
  await expect(page.getByText('Conta criada. Entre com seu e-mail e senha.')).toBeVisible()

  const guardian = await pageFor(browser, demo.guardian.email)
  await guardian.getByRole('button', { name: 'Aceitar termo' }).click()
  await guardian.getByRole('button', { name: 'Li e aceito' }).click()
  await guardian.getByRole('link', { name: new RegExp(demo.student) }).click()
  await expect(guardian.getByText('Aguardando')).toBeVisible()

  const driver = await pageFor(browser, demo.driver.email)
  await driver.getByRole('link', { name: /Abrir/ }).first().click()
  await driver.getByRole('button', { name: 'Iniciar viagem' }).click()
  await driver.getByRole('button', { name: `Embarcou: ${demo.student}`, exact: true }).click()
  await expect(driver.getByText('1 a bordo')).toBeVisible()
  await driver.screenshot({ path: path.join(SCREENS, 'mobile_driver_run.png'), fullPage: true })

  await guardian.reload()
  await expect(guardian.getByText('Embarcou')).toBeVisible()
  await guardian.screenshot({ path: path.join(SCREENS, 'mobile_guardian_child.png'), fullPage: true })

  await driver.getByRole('button', { name: `Desceu: ${demo.student}` }).click()
  await expect(driver.getByText('0 a bordo')).toBeVisible()

  const school = await pageFor(browser, demo.school.email)
  await school.screenshot({ path: path.join(SCREENS, 'mobile_school_arrivals.png'), fullPage: true })
  await school.getByRole('checkbox', { name: demo.student }).check()
  await school.getByRole('button', { name: 'Confirmar recebimento (1)' }).click()
  await expect(school.getByText('Recebido')).toBeVisible()

  await driver.getByRole('button', { name: 'Concluir viagem' }).click()
  await driver.getByLabel('Conferi: ônibus vazio').check()
  await driver.getByRole('button', { name: 'Concluir', exact: true }).click()
  await expect(driver).toHaveURL(/\/driver$/)

  const gestor = await pageFor(browser, demo.gestor.email, false)
  await expect(gestor).toHaveURL(/\/fleet$/)
  await expect(gestor.getByRole('heading', { name: 'Painel da frota' })).toBeVisible()
  await expect(gestor.getByLabel(/^Concluídas: [1-9]\d*$/)).toBeVisible()
})
