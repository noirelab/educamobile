# Roteiro da demonstração

Fluxo completo do transporte escolar seguro, do cadastro até a criança entregue na escola. Tudo roda contra a API real, sem dados simulados no frontend.

## Antes de começar

1. Suba o projeto: `docker compose up -d --build`.
2. Crie o administrador (uma vez por banco):

   ```sh
   docker compose exec api .venv/bin/python -m app.criar_admin admin@exemplo.com Administrador
   ```

3. Abra http://localhost:5173 e entre como administrador.

O e-mail precisa de domínio válido (`exemplo.com` serve; `.test` é recusado pela API).

## Preparação (gestor ou admin, no computador)

1. **Escolas**: cadastre a escola com a localização no mapa. Deixe ligado "Escola confirma o recebimento das crianças".
2. **Paradas**: marque as paradas no mapa. Na rota de ida, a última parada precisa ficar na escola (dentro do raio da cerca).
3. **Veículos**: cadastre o ônibus com placa e vistoria.
4. **Usuários**: crie o motorista (perfil Motorista) e a equipe da escola (perfil Equipe da escola, com a escola).
5. **Motoristas**: complete a habilitação do motorista (CNH categoria D ou E e curso de transporte escolar válidos).
6. **Estudantes**: cadastre a criança com escola, turno e parada. Em Responsáveis, use "Convidar responsável" e anote o código.
7. **Rotas**: crie a rota de ida, monte a sequência de paradas, escolha veículo e motorista padrão e inscreva a criança.
8. **Viagens**: "Gerar viagens do dia".

## Apresentação (abas lado a lado)

| Aba | Quem | O que mostrar |
| --- | --- | --- |
| 1 | Responsável (celular, 390px) | Em "Recebi um código de convite", cria o acesso com o código. Entra, aceita o termo e abre a criança. |
| 2 | Motorista (celular) | "Minhas viagens" → Abrir → Iniciar viagem → Embarcou. |
| 1 | Responsável | A situação muda para "Embarcou". O ônibus aparece no mapa quando chegam posições. |
| 3 | Gestor (computador) | Painel da frota com a viagem em andamento e os alertas. |
| 2 | Motorista | Desceu. |
| 4 | Escola (celular) | Chegadas de hoje → marca a criança → Confirmar recebimento. |
| 2 | Motorista | Concluir viagem → "Conferi: ônibus vazio" → Concluir. Se alguém ficou a bordo, a API recusa e lista quem é. |
| 3 | Gestor | Viagem concluída; eventos e relatórios CSV. |

## Ônibus andando no mapa

O navegador não envia GPS. Para o ônibus andar no mapa, rode o simulador do backend com o motorista da viagem:

```sh
docker compose exec api .venv/bin/python -m tools.simulador --email motorista@exemplo.com --senha 'senha' --velocidade 20
```

Opções para provocar alertas: `--sem-sinal`, `--desvio`, `--crianca-a-bordo`. O simulador também registra embarques e conclui a viagem; para a demonstração manual, rode-o numa viagem separada.

## Teste automático do fluxo

```sh
cd frontend
E2E_ADMIN_EMAIL=admin@exemplo.com E2E_ADMIN_PASSWORD='senha' npx playwright test transport
```

O teste cria todos os dados pela API e percorre convite, termo, embarque, desembarque, recebimento pela escola, conclusão e painel da frota.
