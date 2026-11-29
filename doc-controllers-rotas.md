# 📋 Documentação de Controllers e Rotas

## Maré Boa — Condições para esportes de mar no litoral do Ceará

*Guia passo a passo para implementar a API (Node.js + Express + PostgreSQL).*

---

## ⚙️ CONVENÇÕES

- Erros sempre no formato `{ erro: mensagem }` com o status HTTP correto
- Rotas protegidas exigem o header `Authorization: Bearer <token>`
- Datas e horas ficam em UTC no banco; a exibição é em America/Fortaleza (UTC-3)
- Unidades: vento em nós, ondas em metros, período em segundos, direções em graus
- Valores fixos: esportes `kitesurf` | `surf` | `sup`; níveis `iniciante` | `intermediario` | `avancado`; vereditos `otimo` | `bom` | `regular` | `fraco` | `nao_recomendado`
- Nível padrão quando não informado: `intermediario`
- Toda resposta de previsão inclui `atualizado_em` e `desatualizado`, separados por fonte (`clima` e `mar`). Desatualizado = último dado com mais de 3 horas
- A maré é sempre devolvida com `mare_estimada: true` até existir a tábua oficial
- Direção relativa do vento (`direcao_relativa`): `onshore` | `side-onshore` | `side-shore` | `side-offshore` | `offshore`, calculada com `orientacao_costa_graus` da praia

---

## 🧱 MIDDLEWARES

---

### middlewareAutenticar

- Ler o header `Authorization` e extrair o token
- Validar o JWT com `JWT_SECRET`
- Retornar 401 se o token estiver ausente, inválido ou expirado
- Anexar `req.usuario` com `id`, `nome` e `tipo`

---

### middlewareAdmin

- Executar depois do `middlewareAutenticar`
- Verificar se `req.usuario.tipo` é `admin`
- Retornar 403 caso contrário

---

### middlewareSegredoJob

- Ler o header `x-job-secret`
- Comparar com `JOB_SECRET` usando comparação em tempo constante (`crypto.timingSafeEqual`)
- Retornar 401 se não bater

---

### middlewareLimiteTentativas

- Limitar por IP as rotas de login, códigos e redefinição de senha (ex.: 10 requisições a cada 15 minutos)
- Retornar 429 ao exceder

---

## 🔐 AUTH

---

### controllerLogin (POST /login)

- Body: `email`, `senha`
- Validar campos obrigatórios
- Verificar se o email existe na tabela `usuarios`
- Se `senha_hash` for nulo (conta criada só com Google), retornar 400 orientando a entrar com Google ou definir uma senha
- Comparar senha com bcrypt
- Se `email_verificado` for falso, retornar 403 pedindo a verificação do email
- Gerar token JWT com: `id`, `nome`, `tipo` (`usuario` | `admin`)
- Retornar 200 + token + dados do usuário (sem senha)

---

### controllerRegistrarUsuario (POST /usuarios/registro)

- Body: `nome`, `email`, `senha`
- Validar campos obrigatórios
- Validar formato de email
- Validar senha com no mínimo 8 caracteres
- Verificar se o email já está cadastrado
- Hashear senha com bcrypt
- Inserir na tabela `usuarios` com tipo `usuario` e `email_verificado` falso
- Gerar código de 6 dígitos, salvar o hash em `codigos_verificacao` (finalidade `verificar_email`, expira em 10 minutos) e enviar por email
- Retornar 201 + dados do usuário criado (sem senha)

---

### controllerVerificarEmail (POST /auth/verificar-email)

- Body: `email`, `codigo`
- Validar campos obrigatórios
- Buscar o código mais recente não usado do usuário com finalidade `verificar_email`
- Verificar se não expirou e se `tentativas` é menor que 5; a cada erro, incrementar `tentativas`
- Comparar o hash do código recebido com `codigo_hash`
- Marcar o código como usado (`usado_em`) e `email_verificado` como verdadeiro
- Gerar token JWT e retornar 200 + token + dados do usuário

---

### controllerReenviarCodigo (POST /auth/reenviar-codigo)

- Body: `email`, `finalidade` (`verificar_email` | `login_google` | `redefinir_senha`)
- Validar campos obrigatórios e a finalidade
- Permitir apenas 1 reenvio por minuto por usuário
- Invalidar códigos anteriores não usados da mesma finalidade
- Gerar novo código, salvar o hash e enviar por email
- Retornar sempre 200 com mensagem genérica (não revelar se o email existe)

---

### controllerLoginGoogle (POST /auth/google)

- Body: `id_token` (token recebido do Google Identity Services no frontend)
- Validar `id_token` com `google-auth-library` (`verifyIdToken`, audience = `GOOGLE_CLIENT_ID`)
- Verificar se `email_verified` do Google é verdadeiro
- Buscar usuário por `google_id`; se não achar, buscar por email e vincular o `google_id` à conta existente
- Se não existir, criar em `usuarios` com `google_id`, `senha_hash` nulo, tipo `usuario`
- Gerar código de 6 dígitos (finalidade `login_google`), salvar o hash e enviar por email
- Retornar 200 + `{ mensagem, email }` (o token só sai depois da confirmação do código)

---

### controllerConfirmarCodigoGoogle (POST /auth/google/confirmar)

- Body: `email`, `codigo`
- Validar campos obrigatórios
- Buscar o código mais recente não usado com finalidade `login_google`
- Verificar expiração, limite de 5 tentativas e comparar o hash
- Marcar o código como usado e `email_verificado` como verdadeiro
- Gerar token JWT com: `id`, `nome`, `tipo`
- Retornar 200 + token + dados do usuário

---

### controllerEsqueciSenha (POST /auth/esqueci-senha)

- Body: `email`
- Validar formato de email
- Se o usuário existir, gerar código (finalidade `redefinir_senha`) e enviar por email
- Retornar sempre 200 com mensagem genérica

---

### controllerRedefinirSenha (POST /auth/redefinir-senha)

- Body: `email`, `codigo`, `nova_senha`
- Validar campos obrigatórios e senha com no mínimo 8 caracteres
- Validar o código (finalidade `redefinir_senha`, expiração, tentativas, hash)
- Hashear a nova senha com bcrypt e atualizar `usuarios` (`senha_hash`, `atualizado_em`)
- Marcar o código como usado
- Retornar 200 + mensagem de sucesso

---

## 👤 USUÁRIO

---

### controllerObterMeusDados (GET /usuarios/me)

- Requer autenticação
- Buscar usuário pelo `req.usuario.id`
- Retornar 200 + `id`, `nome`, `email`, `tipo`, `email_verificado`, `tem_senha` (booleano), `tem_google` (booleano)

---

### controllerAtualizarMeusDados (PUT /usuarios/me)

- Requer autenticação
- Body: `nome`
- Validar campo obrigatório
- Atualizar `nome` e `atualizado_em`
- Retornar 200 + dados atualizados

---

### controllerDefinirSenha (PUT /usuarios/me/senha)

- Requer autenticação
- Body: `senha_atual` (obrigatória só se o usuário já tem senha), `nova_senha`
- Validar nova senha com no mínimo 8 caracteres
- Se já existe `senha_hash`, comparar `senha_atual` com bcrypt
- Hashear a nova senha e atualizar `usuarios`
- Retornar 200 + mensagem de sucesso

---

### controllerExcluirConta (DELETE /usuarios/me)

- Requer autenticação
- Body: `senha` (se tiver senha)
- Confirmar a senha com bcrypt
- Excluir o usuário (alertas e códigos saem em cascata)
- Retornar 204

---

## 🏄 ESPORTES

---

### controllerListarEsportes (GET /esportes)

- Público
- Buscar todos os esportes da tabela `esportes`
- Retornar 200 + lista com `id`, `slug`, `nome`

---

## 🏖️ PRAIAS (consulta pública)

---

### controllerListarPraias (GET /praias)

- Query: `esporte` (obrigatório), `nivel` (opcional)
- Validar esporte e nível
- Buscar praias ativas vinculadas ao esporte em `praia_esportes`
- Para cada praia, buscar a nota da hora atual (hora cheia em America/Fortaleza) na tabela `notas`
- Buscar a data da última atualização de clima e de mar em `previsoes_horarias`
- Ordenar por nota decrescente; praias bloqueadas ou sem dados vão para o fim
- Retornar 200 + lista com `slug`, `nome`, `latitude`, `longitude`, `nota`, `veredito`, `bloqueada`, `alertas_seguranca`, `atualizado_em`, `desatualizado`

---

### controllerObterPraia (GET /praias/:slug)

- Query: `esporte` (opcional), `nivel` (opcional)
- Buscar praia ativa pelo `slug`; retornar 404 se não existir
- Buscar os esportes vinculados
- Se `esporte` vier, incluir a nota atual, o veredito e a melhor janela de hoje
- Retornar 200 + dados da praia, esportes e nota atual

---

### controllerPrevisaoPraia (GET /praias/:slug/previsao)

- Query: `esporte` (obrigatório), `nivel` (opcional), `dias` (padrão 7, máximo 7)
- Validar parâmetros e buscar a praia (404 se não existir)
- Buscar em `previsoes_horarias` as horas do intervalo pedido, junto com `notas`
- Calcular `direcao_relativa` do vento para cada hora
- Retornar 200 + horas com: vento, rajada, direção do vento, direção relativa, ondas (altura, período, direção), swell, nível do mar (`mare_estimada: true`), chuva, temperatura, UV, nota, veredito, `subnotas`, `alertas_seguranca`
- Incluir `atualizado_em` e `desatualizado` por fonte

---

### controllerMelhorJanela (GET /praias/:slug/janela)

- Query: `esporte` (obrigatório), `nivel` (opcional), `data` (padrão hoje, formato AAAA-MM-DD)
- Considerar só as horas de luz (05h às 18h no MVP)
- Procurar sequências contínuas de 2 a 4 horas sem nenhuma hora bloqueada e com todas as notas ≥ 50
- Escolher a sequência de maior média; estender enquanto a próxima hora ficar a até 10 pontos da média
- Se não houver nenhuma, retornar `janela: null` com uma mensagem
- Retornar 200 + `inicio`, `fim`, `nota_media`, `veredito`

---

### controllerPrevisaoSemana (GET /praias/:slug/semana)

- Query: `esporte` (obrigatório), `nivel` (opcional)
- Para cada um dos próximos 7 dias, calcular a melhor janela (mesma regra do controllerMelhorJanela)
- A nota do dia é a média da melhor janela, não a média do dia
- Dias sem janela recebem nota máxima do dia e veredito `nao_recomendado` ou `fraco`, conforme os bloqueios
- Retornar 200 + lista de dias com `data`, `nota_dia`, `veredito`, `janela`, `alertas_seguranca`
- Esse retorno alimenta a linha do tempo colorida

---

### controllerCompararPraias (GET /comparar)

- Query: `praias` (de 2 a 4 slugs separados por vírgula), `esporte` (obrigatório), `nivel` (opcional), `data_hora` (padrão hora atual)
- Validar quantidade de praias e que todas existem
- Buscar previsão e nota de cada praia na mesma hora
- Retornar 200 + por praia: `nota`, `veredito`, vento, rajada, `direcao_relativa`, altura e período da onda, chuva, `desatualizado`
- Incluir `melhor` com o slug da praia de maior nota (ignorando as bloqueadas)

---

## 🛠️ PRAIAS (administração)

---

### controllerCriarPraia (POST /admin/praias)

- Requer autenticação + admin
- Body: `nome`, `slug` (opcional, gerar a partir do nome), `cidade`, `latitude`, `longitude`, `orientacao_costa_graus`, `janela_swell_inicio_graus`, `janela_swell_fim_graus`, `sensivel_a_mare`, `esportes` (lista de ids)
- Validar campos obrigatórios
- Validar latitude (-90 a 90), longitude (-180 a 180) e orientação (0 a 359)
- Verificar se o `slug` já existe
- Inserir em `praias` e em `praia_esportes` dentro de uma transação
- Retornar 201 + dados da praia criada

---

### controllerAtualizarPraia (PUT /admin/praias/:id)

- Requer autenticação + admin
- Body: mesmos campos do controllerCriarPraia (todos opcionais)
- Verificar se a praia existe (404)
- Validar os campos recebidos e a unicidade do `slug`
- Atualizar `praias` e `atualizado_em`
- Se a orientação ou a janela de swell mudou, marcar para recalcular as notas
- Retornar 200 + dados atualizados

---

### controllerDesativarPraia (PATCH /admin/praias/:id/ativa)

- Requer autenticação + admin
- Body: `ativa` (booleano)
- Verificar se a praia existe (404)
- Atualizar `ativa` e `atualizado_em` (praias inativas somem das listagens públicas)
- Retornar 200 + dados atualizados

---

### controllerVincularEsporte (POST /admin/praias/:id/esportes)

- Requer autenticação + admin
- Body: `esporte_id`, `observacoes`
- Verificar se a praia e o esporte existem
- Verificar se o vínculo já existe
- Inserir em `praia_esportes`
- Retornar 201 + vínculo criado

---

### controllerDesvincularEsporte (DELETE /admin/praias/:id/esportes/:esporteId)

- Requer autenticação + admin
- Verificar se o vínculo existe (404)
- Remover de `praia_esportes`
- Retornar 204

---

## 🔔 ALERTAS

---

### controllerCriarAlerta (POST /alertas)

- Requer autenticação
- Body: `praia_id`, `esporte_id`, `nivel`, `nota_minima`, `hora_inicio`, `hora_fim`
- Validar campos obrigatórios
- Validar `nota_minima` (0 a 100), horas (0 a 23) e `hora_fim` maior que `hora_inicio`
- Verificar se a praia está ativa e se o esporte está vinculado a ela
- Verificar se o email do usuário está verificado
- Verificar se já existe alerta igual do usuário (mesma praia e esporte)
- Limitar a 10 alertas por usuário
- Inserir em `alertas` (o `token_descadastro` é gerado pelo banco)
- Retornar 201 + alerta criado

---

### controllerListarAlertas (GET /alertas)

- Requer autenticação
- Buscar alertas do `req.usuario.id`, com nome da praia e do esporte
- Retornar 200 + lista de alertas

---

### controllerAtualizarAlerta (PUT /alertas/:id)

- Requer autenticação
- Body: `nivel`, `nota_minima`, `hora_inicio`, `hora_fim`
- Verificar se o alerta existe e pertence ao usuário (404 caso contrário)
- Validar os campos recebidos (mesmas regras da criação)
- Atualizar `alertas` e `atualizado_em`
- Retornar 200 + alerta atualizado

---

### controllerAlternarAlerta (PATCH /alertas/:id/ativo)

- Requer autenticação
- Body: `ativo` (booleano)
- Verificar se o alerta existe e pertence ao usuário
- Atualizar `ativo` e `atualizado_em`
- Retornar 200 + alerta atualizado

---

### controllerExcluirAlerta (DELETE /alertas/:id)

- Requer autenticação
- Verificar se o alerta existe e pertence ao usuário
- Excluir o alerta (os envios saem em cascata)
- Retornar 204

---

### controllerDescadastrarAlerta (GET /alertas/descadastrar/:token)

- Público (link enviado no email, sem login)
- Buscar o alerta por `token_descadastro`; retornar 404 se não existir
- Desativar o alerta (`ativo` falso)
- Retornar 200 + mensagem de confirmação

---

## ⚙️ JOBS (uso interno)

---

### controllerAtualizarPrevisoes (POST /jobs/atualizar)

- Protegido por `middlewareSegredoJob` (chamado pelo GitHub Actions a cada hora)
- Buscar todas as praias ativas
- Criar um registro em `execucoes_coleta` para cada fonte (`open-meteo-clima` e `open-meteo-mar`)
- Chamar a API de previsão do Open-Meteo com todas as coordenadas em uma única requisição (vento em nós, fuso UTC), com timeout, retry e backoff
- Chamar a API Marine do Open-Meteo da mesma forma
- Validar as respostas com Zod; se uma fonte falhar, registrar o erro e seguir com a outra
- Normalizar para o modelo único e fazer upsert em `previsoes_horarias` (atualizando `clima_atualizado_em` ou `mar_atualizado_em` só da fonte que funcionou)
- Finalizar `execucoes_coleta` com status `ok`, `parcial` ou `falhou`
- Executar o cálculo de notas e o processamento de alertas
- Retornar 200 com resumo por fonte; retornar 500 se as duas falharem (para o GitHub Actions marcar a execução como falha)

---

### controllerRecalcularNotas (POST /admin/notas/recalcular)

- Requer autenticação + admin
- Body: `praia_id` (opcional), `esporte_id` (opcional)
- Para cada combinação de praia, esporte e nível, calcular a nota de cada hora com as funções do pacote `scoring`
- Aplicar tetos e regras de segurança; dados ausentes geram nota nula e veredito sem dados
- Fazer upsert em `notas`, salvando `subnotas` e `versao_calculo`
- Retornar 200 + quantidade de notas recalculadas

---

### controllerProcessarAlertas (POST /jobs/alertas)

- Protegido por `middlewareSegredoJob`
- Buscar alertas ativos de usuários com email verificado
- Para cada alerta, olhar hoje (se ainda não passou de `hora_fim`) e amanhã
- Procurar a melhor janela dentro de `hora_inicio` e `hora_fim`, sem horas bloqueadas
- Se a média da janela for maior ou igual a `nota_minima`, verificar em `envios_alerta` se já foi enviado para essa data
- Enviar o email com praia, esporte, nota, janela, link da praia, aviso de que é informativo e link de descadastro
- Só registrar em `envios_alerta` se o email foi enviado com sucesso
- Retornar 200 + resumo (verificados, enviados, ignorados, falhas)

---

### controllerStatusSistema (GET /status)

- Público
- Buscar a última execução de cada fonte em `execucoes_coleta`
- Calcular a idade do último sucesso em horas
- Considerar `saudavel` falso se alguma fonte está há mais de 3 horas sem sucesso
- Retornar 200 + status por fonte, idade em horas e `saudavel`
- Usado pela interface (aviso de dado antigo) e pelo monitoramento

---

## 🧭 ORDEM DE IMPLEMENTAÇÃO

1. Middlewares + `controllerStatusSistema`
2. `controllerListarEsportes` + controllers de administração de praias (cadastrar as praias)
3. `controllerAtualizarPrevisoes` (coleta, normalização e fallback)
4. `controllerRecalcularNotas` (motor de nota com testes)
5. Consultas: `controllerListarPraias`, `controllerObterPraia`, `controllerPrevisaoPraia`, `controllerMelhorJanela`, `controllerPrevisaoSemana`
6. `controllerCompararPraias`
7. Auth: registro, verificação de email, login, login Google, redefinição de senha
8. Usuário: dados, senha e exclusão de conta
9. Alertas: CRUD, descadastro e `controllerProcessarAlertas`
10. Agendamento no GitHub Actions + deploy

*Para criar o primeiro admin, altere o campo `tipo` do usuário direto no banco.*
