-- =====================================================
MARÉ BOA — Dump do banco de dados (PostgreSQL)
-- =====================================================

CREATE DATABASE mareboa;

-- USUARIOS
-- Login com senha própria e/ou Google (senha_hash fica nulo
-- quando a conta foi criada só com Google)

CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255),
    google_id VARCHAR(100) UNIQUE,
    versao_token INTEGER NOT NULL DEFAULT 0;
    email_verificado BOOLEAN NOT NULL DEFAULT FALSE,
    tipo VARCHAR(10) NOT NULL DEFAULT 'usuario' CHECK (tipo IN ('usuario', 'admin')),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- CODIGOS_VERIFICACAO
-- Códigos de 6 dígitos enviados por email (guarda só o hash)

CREATE TABLE codigos_verificacao (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    finalidade VARCHAR(20) NOT NULL CHECK (finalidade IN ('verificar_email', 'login_google', 'redefinir_senha')),
    codigo_hash VARCHAR(255) NOT NULL,
    expira_em TIMESTAMPTZ NOT NULL,
    usado_em TIMESTAMPTZ,
    tentativas SMALLINT NOT NULL DEFAULT 0,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_codigos_usuario_finalidade ON codigos_verificacao (usuario_id, finalidade, criado_em DESC);

-- ESPORTES

CREATE TABLE esportes (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(30) NOT NULL UNIQUE,
    nome VARCHAR(50) NOT NULL
);

-- PRAIAS
-- orientacao_costa_graus: direção para onde a praia "olha"
-- (da terra para o mar), em graus de 0 a 359

CREATE TABLE praias (
    id SERIAL PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    nome VARCHAR(100) NOT NULL,
    cidade VARCHAR(100) NOT NULL,
    latitude NUMERIC(8,5) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude NUMERIC(8,5) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    orientacao_costa_graus SMALLINT NOT NULL CHECK (orientacao_costa_graus BETWEEN 0 AND 359),
    janela_swell_inicio_graus SMALLINT CHECK (janela_swell_inicio_graus BETWEEN 0 AND 359),
    janela_swell_fim_graus SMALLINT CHECK (janela_swell_fim_graus BETWEEN 0 AND 359),
    sensivel_a_mare BOOLEAN NOT NULL DEFAULT FALSE,
    rajada_base_nos
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRAIA_ESPORTES
-- Esportes adequados para cada praia

CREATE TABLE praia_esportes (
    praia_id INTEGER NOT NULL REFERENCES praias(id) ON DELETE CASCADE,
    esporte_id INTEGER NOT NULL REFERENCES esportes(id) ON DELETE CASCADE,
    observacoes TEXT,
    PRIMARY KEY (praia_id, esporte_id)
);

-- EXECUCOES_COLETA
-- Registro de cada coleta nas APIs externas (base do "atualizado há X horas")

CREATE TABLE execucoes_coleta (
    id BIGSERIAL PRIMARY KEY,
    fonte VARCHAR(30) NOT NULL CHECK (fonte IN ('open-meteo-clima', 'open-meteo-mar')),
    iniciada_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finalizada_em TIMESTAMPTZ,
    status VARCHAR(10) NOT NULL CHECK (status IN ('ok', 'parcial', 'falhou')),
    tentativas SMALLINT NOT NULL DEFAULT 1,
    erro TEXT
);

CREATE INDEX idx_execucoes_fonte_data ON execucoes_coleta (fonte, iniciada_em DESC);

-- PREVISOES_HORARIAS
-- Modelo único normalizado (nós, metros, segundos, graus).
-- Guarda só a última versão de cada hora; horas passadas ficam
-- congeladas e servem de histórico para estatísticas.

CREATE TABLE previsoes_horarias (
    praia_id INTEGER NOT NULL REFERENCES praias(id) ON DELETE CASCADE,
    data_hora TIMESTAMPTZ NOT NULL,
    vento_nos REAL,
    rajada_nos REAL,
    direcao_vento_graus REAL,
    temperatura_c REAL,
    chuva_mm REAL,
    probabilidade_chuva REAL,
    indice_uv REAL,
    codigo_clima SMALLINT,
    altura_onda_m REAL,
    periodo_onda_s REAL,
    direcao_onda_graus REAL,
    altura_swell_m REAL,
    periodo_swell_s REAL,
    direcao_swell_graus REAL,
    nivel_mar_m REAL,
    clima_atualizado_em TIMESTAMPTZ,
    mar_atualizado_em TIMESTAMPTZ,
    PRIMARY KEY (praia_id, data_hora)
);

CREATE INDEX idx_previsoes_data_hora ON previsoes_horarias (data_hora);

-- NOTAS
-- Nota pré-calculada por praia, esporte, nível e hora

CREATE TABLE notas (
    praia_id INTEGER NOT NULL REFERENCES praias(id) ON DELETE CASCADE,
    esporte_id INTEGER NOT NULL REFERENCES esportes(id) ON DELETE CASCADE,
    nivel VARCHAR(15) NOT NULL DEFAULT 'intermediario' CHECK (nivel IN ('iniciante', 'intermediario', 'avancado')),
    data_hora TIMESTAMPTZ NOT NULL,
    nota SMALLINT CHECK (nota BETWEEN 0 AND 100),
    veredito VARCHAR(20) NOT NULL CHECK (veredito IN ('otimo', 'bom', 'regular', 'fraco', 'nao_recomendado', 'sem_dados')),
    bloqueada BOOLEAN NOT NULL DEFAULT FALSE,
    alertas_seguranca TEXT[] NOT NULL DEFAULT '{}',
    subnotas JSONB,
    versao_calculo SMALLINT NOT NULL,
    PRIMARY KEY (praia_id, esporte_id, nivel, data_hora)
);

CREATE INDEX idx_notas_esporte_data ON notas (esporte_id, nivel, data_hora);

-- ALERTAS
-- token_descadastro permite cancelar pelo link do email, sem login

CREATE TABLE alertas (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    praia_id INTEGER NOT NULL REFERENCES praias(id) ON DELETE CASCADE,
    esporte_id INTEGER NOT NULL REFERENCES esportes(id) ON DELETE CASCADE,
    nivel VARCHAR(15) NOT NULL DEFAULT 'intermediario' CHECK (nivel IN ('iniciante', 'intermediario', 'avancado')),
    nota_minima SMALLINT NOT NULL DEFAULT 70 CHECK (nota_minima BETWEEN 0 AND 100),
    hora_inicio SMALLINT NOT NULL DEFAULT 5 CHECK (hora_inicio BETWEEN 0 AND 23),
    hora_fim SMALLINT NOT NULL DEFAULT 18 CHECK (hora_fim BETWEEN 0 AND 23),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    token_descadastro UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (hora_fim > hora_inicio),
    UNIQUE (usuario_id, praia_id, esporte_id)
);

CREATE INDEX idx_alertas_ativos ON alertas (ativo) WHERE ativo = TRUE;

-- ENVIOS_ALERTA
-- Evita enviar o mesmo alerta mais de uma vez para o mesmo dia

CREATE TABLE envios_alerta (
    id SERIAL PRIMARY KEY,
    alerta_id INTEGER NOT NULL REFERENCES alertas(id) ON DELETE CASCADE,
    data_referencia DATE NOT NULL,
    nota_media SMALLINT NOT NULL,
    janela_inicio TIMESTAMPTZ NOT NULL,
    janela_fim TIMESTAMPTZ NOT NULL,
    enviado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (alerta_id, data_referencia)
);

-- DADOS INICIAIS

INSERT INTO esportes (slug, nome) VALUES
    ('kitesurf', 'Kitesurf'),
    ('surf', 'Surf'),
    ('sup', 'Stand-up paddle (SUP)');

-- Para criar o primeiro admin, depois de se cadastrar:
-- UPDATE usuarios SET tipo = 'admin' WHERE email = 'seu@email.com';
