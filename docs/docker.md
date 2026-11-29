# Documentação Docker - Trin Agent

> **Versão:** 1.0  
> **Última atualização:** 2026-11-26  
> **Projeto:** Trin Agent - Plataforma SaaS para Marmitarias com WhatsApp

---

## 📋 Sumário

1. [Visão Geral](#visão-geral)
2. [Tecnologias Utilizadas](#tecnologias-utilizadas)
3. [Pré-requisitos](#pré-requisitos)
4. [Instalação do Docker no Windows](#instalação-do-docker-no-windows)
5. [Arquivo docker-compose.yml](#arquivo-docker-composeyml)
6. [Containers Criados](#containers-criados)
7. [Variáveis de Ambiente](#variáveis-de-ambiente)
8. [Comandos Úteis](#comandos-úteis)
9. [Troubleshooting](#troubleshooting)
10. [Boas Práticas](#boas-práticas)

---

## 🎯 Visão Geral

O Trin Agent utiliza **Docker Compose** para orquestrar a infraestrutura necessária para a integração WhatsApp via **Evolution API** e automações via **n8n**. A aplicação Next.js roda **fora dos containers** (em desenvolvimento: `npm run dev`), consumindo os serviços expostos pelos containers.

### Arquitetura de Containers

```
┌─────────────────────────────────────────────────────────────────┐
│                        HOST (Windows)                           │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│  │  Next.js App │    │   Navegador  │    │   Terminal   │      │
│  │  (localhost:3000)                │    │              │      │
│  └──────┬───────┘    └──────────────┘    └──────────────┘      │
│         │                                                    │
│         ▼                                                    │
│  ┌─────────────────────────────────────────────────────────┐  │
│  │                    DOCKER NETWORK                        │  │
│  │  ┌──────────┐  ┌──────────────┐  ┌──────────┐           │  │
│  │  │   n8n    │  │ Evolution    │  │ PostgreSQL │           │  │
│  │  │ :5678    │◄─┤ API :8080    │◄─┤ :5432      │           │  │
│  │  └──────────┘  └──────┬───────┘  └──────────┘           │  │
│  │                       │                                   │  │
│  │              ┌────────┴────────┐                          │  │
│  │              │     Redis       │                          │  │
│  │              │     :6379       │                          │  │
│  │              └─────────────────┘                          │  │
│  └─────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🛠 Tecnologias Utilizadas

| Tecnologia | Versão | Finalidade |
|------------|--------|------------|
| **Docker Engine** | 24.0+ | Runtime de containers |
| **Docker Compose** | v2.20+ | Orquestração multi-container |
| **n8n** | latest | Automação de workflows (webhooks Evolution) |
| **Evolution API** | latest (v2.3.7 fixado no README) | API WhatsApp Business |
| **PostgreSQL** | 16-alpine | Banco de dados da Evolution API |
| **Redis** | 7-alpine | Cache e sessões da Evolution API |

> ⚠️ **Importante:** O README recomenda fixar a Evolution API na versão `2.3.7` para evitar breaking changes do `latest`. O `docker-compose.yml` atual usa `latest` - considere alterar para `evoapicloud/evolution-api:v2.3.7` em produção.

---

## 💻 Pré-requisitos

### Sistema Operacional
- **Windows 10/11** (64-bit) - Pro, Enterprise ou Education
- **WSL 2** (Windows Subsystem for Linux) - Obrigatório para Docker Desktop

### Hardware Mínimo
- **RAM:** 8 GB (recomendado 16 GB)
- **CPU:** 4 cores (virtualização habilitada na BIOS)
- **Disco:** 20 GB livres (SSD recomendado)

### Software
- **Docker Desktop** 4.25+
- **Git** (para clonar o repositório)
- **Node.js** 20+ (para a aplicação Next.js)
- **npm** 10+ ou **pnpm** 9+

---

## 🪟 Instalação do Docker no Windows

### Opção 1: Docker Desktop (Recomendado)

#### 1. Baixar o Instalador
```powershell
# Via winget (PowerShell como Administrador)
winget install Docker.DockerDesktop

# Ou baixar manualmente:
# https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe
```

#### 2. Habilitar WSL 2 (se não estiver habilitado)
```powershell
# PowerShell como Administrador
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart

# Reiniciar o computador
Restart-Computer
```

#### 3. Instalar Kernel WSL 2
```powershell
# Após reiniciar, PowerShell como Administrador
wsl --install
# Ou para versão específica:
wsl --install -d Ubuntu
```

#### 4. Configurar Docker Desktop
1. Abra o **Docker Desktop**
2. Vá em **Settings** (⚙️) → **General**
   - ✅ **Use the WSL 2 based engine**
   - ✅ **Start Docker Desktop when you log in**
3. Vá em **Settings** → **Resources** → **Advanced**
   - **CPUs:** 4 (ou metade dos seus cores)
   - **Memory:** 6-8 GB
   - **Swap:** 2 GB
   - **Disk image size:** 64 GB
4. Vá em **Settings** → **Resources** → **WSL Integration**
   - ✅ **Enable integration with my default WSL distro**
   - ✅ Selecione sua distro (Ubuntu, etc.)
5. Clique em **Apply & Restart**

#### 5. Verificar Instalação
```powershell
docker --version
# Docker version 24.0.x, build xxx

docker compose version
# Docker Compose version v2.20.x

docker run --rm hello-world
# Deve mostrar "Hello from Docker!"
```

---

### Opção 2: Docker Engine via WSL 2 (Sem Docker Desktop)

> Para usuários avançados que preferem não usar o Docker Desktop.

```bash
# Dentro do WSL (Ubuntu)
# 1. Atualizar pacotes
sudo apt update && sudo apt upgrade -y

# 2. Instalar dependências
sudo apt install -y ca-certificates curl gnupg lsb-release

# 3. Adicionar chave GPG do Docker
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg

# 4. Adicionar repositório
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 5. Instalar Docker Engine + Compose Plugin
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# 6. Adicionar usuário ao grupo docker
sudo usermod -aG docker $USER
# Reiniciar WSL: wsl --shutdown no PowerShell e reabrir terminal

# 7. Verificar
docker --version
docker compose version
```

---

### Abrir Painel do Docker Desktop no Windows

#### Método 1: Bandeja do Sistema (Mais Rápido)
1. Procure o ícone **🐳** na bandeja do sistema (canto inferior direito)
2. Clique com **botão direito** → **Open Dashboard**
3. Ou clique **esquerdo** para menu rápido

#### Método 2: Menu Iniciar
1. Pressione **Win** → Digite **"Docker Desktop"**
2. Pressione **Enter**

#### Método 3: Atalho de Teclado
- **Ctrl + Alt + D** (se configurado nas preferências)

#### Método 4: Linha de Comando
```powershell
# Abre o Dashboard
start "Docker Desktop" "C:\Program Files\Docker\Docker\Docker Desktop.exe"

# Ou via WSL
wsl -d docker-desktop
```

---

## 📄 Arquivo docker-compose.yml

### Localização
```
C:\Users\FERNANDO\Desktop\trin-agent\docker-compose.yml
```

### Estrutura Completa

```yaml
services:
  # ─────────────────────────────────────────────
  # n8n - Automação de Workflows
  # ─────────────────────────────────────────────
  n8n:
    image: n8nio/n8n:latest
    container_name: trin_n8n
    restart: unless-stopped
    env_file:
      - .env.local
    ports:
      - "5678:5678"
    environment:
      - N8N_HOST=${N8N_HOST}
      - N8N_PORT=5678
      - N8N_PROTOCOL=${N8N_PROTOCOL}
      - WEBHOOK_URL=${N8N_WEBHOOK_URL}
      - GENERIC_TIMEZONE=America/Sao_Paulo
      - N8N_ENCRYPTION_KEY=${N8N_ENCRYPTION_KEY}
      - N8N_BASIC_AUTH_ACTIVE=true
      - N8N_BASIC_AUTH_USER=${N8N_USER}
      - N8N_BASIC_AUTH_PASSWORD=${N8N_PASSWORD}
    extra_hosts:
      - "host.docker.internal:host-gateway"
    volumes:
      - n8n_data:/home/node/.n8n

  # ─────────────────────────────────────────────
  # PostgreSQL - Banco da Evolution API
  # ─────────────────────────────────────────────
  evolution_postgres:
    image: postgres:16-alpine
    container_name: trin_evolution_postgres
    restart: unless-stopped
    env_file:
      - .env.local
    environment:
      - POSTGRES_USER=${POSTGRES_USER}
      - POSTGRES_PASSWORD=${POSTGRES_PASSWORD}
      - POSTGRES_DB=${POSTGRES_DB}
      - TZ=America/Sao_Paulo
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \"$POSTGRES_USER\" -d \"$POSTGRES_DB\""]
      interval: 5s
      timeout: 5s
      retries: 10
      start_period: 10s
    volumes:
      - evolution_postgres_data:/var/lib/postgresql/data

  # ─────────────────────────────────────────────
  # Redis - Cache da Evolution API
  # ─────────────────────────────────────────────
  evolution_redis:
    image: redis:7-alpine
    container_name: trin_evolution_redis
    restart: unless-stopped
    env_file:
      - .env.local
    command:
      - sh
      - -c
      - exec redis-server --requirepass "$$EVOLUTION_REDIS_PASSWORD" --appendonly yes
    healthcheck:
      test: ["CMD-SHELL", "REDISCLI_AUTH=\"$$EVOLUTION_REDIS_PASSWORD\" redis-cli ping | grep -q PONG"]
      interval: 5s
      timeout: 5s
      retries: 10
    volumes:
      - evolution_redis_data:/data

  # ─────────────────────────────────────────────
  # Evolution API - WhatsApp Business API
  # ─────────────────────────────────────────────
  evolution_api:
    image: evoapicloud/evolution-api:latest
    container_name: trin_evolution
    restart: unless-stopped
    env_file:
      - .env.local
    ports:
      - "8080:8080"
    depends_on:
      evolution_postgres:
        condition: service_healthy
      evolution_redis:
        condition: service_healthy
    environment:
      - SERVER_URL=${EVOLUTION_SERVER_URL}
      - AUTHENTICATION_API_KEY=${EVOLUTION_API_KEY}
      - DATABASE_ENABLED=true
      - DATABASE_PROVIDER=postgresql
      - DATABASE_CONNECTION_URI=${EVOLUTION_DATABASE_URI}
      - DATABASE_SAVE_DATA_INSTANCE=true
      - DATABASE_SAVE_DATA_NEW_MESSAGE=true
      - DATABASE_SAVE_MESSAGE_UPDATE=false
      - DATABASE_SAVE_DATA_CONTACTS=false
      - DATABASE_SAVE_DATA_CHATS=false
      - CACHE_REDIS_ENABLED=true
      - CACHE_REDIS_URI=redis://:${EVOLUTION_REDIS_PASSWORD}@evolution_redis:6379/0
      - CACHE_REDIS_PREFIX_KEY=evolution
      - CACHE_LOCAL_ENABLED=false
    extra_hosts:
      - "host.docker.internal:host-gateway"
    volumes:
      - evolution_instances:/evolution/instances

volumes:
  n8n_data:
  evolution_postgres_data:
  evolution_redis_data:
  evolution_instances:
```

---

## 🐳 Containers Criados

### 1. `trin_n8n` (n8n)

| Aspecto | Detalhes |
|---------|----------|
| **Imagem** | `n8nio/n8n:latest` |
| **Porta** | `5678` (HTTP) |
| **Volume** | `n8n_data` → `/home/node/.n8n` |
| **Função** | Orquestrador de workflows; recebe webhooks da Evolution API, normaliza eventos, chama endpoint Next.js (`/api/agente/atendimento`), decide resposta |
| **Autenticação** | Basic Auth (`N8N_USER` / `N8N_PASSWORD`) |
| **Criptografia** | `N8N_ENCRYPTION_KEY` (obrigatório para credenciais salvas) |
| **Timezone** | `America/Sao_Paulo` |
| **Webhook URL** | `N8N_WEBHOOK_URL` (ex: `https://seu-dominio.com/webhook/`) |

**Workflow Principal:** "Gerar instancia evolution" (já existe no n8n)
- Cria/reconecta instâncias WhatsApp via Evolution API
- Usa credenciais Evolution API configuradas no n8n
- Endpoint: `POST /webhook/gerar-instancia`

---

### 2. `trin_evolution_postgres` (PostgreSQL 16)

| Aspecto | Detalhes |
|---------|----------|
| **Imagem** | `postgres:16-alpine` |
| **Porta** | `5432` (interna, não exposta no host) |
| **Volume** | `evolution_postgres_data` → `/var/lib/postgresql/data` |
| **Função** | Armazena dados da Evolution API: instâncias, mensagens, contatos, chats, configurações |
| **Healthcheck** | `pg_isready` a cada 5s (máx 10 tentativas) |
| **Timezone** | `America/Sao_Paulo` |
| **Usuário/DB** | Definidos por `POSTGRES_USER`, `POSTGRES_DB` |

**Tabelas Principais (gerenciadas pela Evolution):**
- `instances` - Instâncias WhatsApp
- `messages` - Mensagens recebidas/enviadas
- `contacts` - Contatos
- `chats` - Conversas
- `settings` - Configurações por instância

---

### 3. `trin_evolution_redis` (Redis 7)

| Aspecto | Detalhes |
|---------|----------|
| **Imagem** | `redis:7-alpine` |
| **Porta** | `6379` (interna, não exposta no host) |
| **Volume** | `evolution_redis_data` → `/data` |
| **Função** | Cache da Evolution API (sessões, filas, rate limiting interno) |
| **Senha** | `EVOLUTION_REDIS_PASSWORD` (obrigatória) |
| **Persistência** | AOF (appendonly yes) |
| **Healthcheck** | `redis-cli ping` com auth a cada 5s |

**Configuração Evolution:**
```env
CACHE_REDIS_ENABLED=true
CACHE_REDIS_URI=redis://:${EVOLUTION_REDIS_PASSWORD}@evolution_redis:6379/0
CACHE_REDIS_PREFIX_KEY=evolution
CACHE_LOCAL_ENABLED=false
```

---

### 4. `trin_evolution` (Evolution API)

| Aspecto | Detalhes |
|---------|----------|
| **Imagem** | `evoapicloud/evolution-api:latest` *(recomendado: `v2.3.7`)* |
| **Porta** | `8080` (HTTP) |
| **Volume** | `evolution_instances` → `/evolution/instances` |
| **Função** | API WhatsApp Business - gerencia instâncias, QR Codes, envio/recebimento de mensagens, webhooks |
| **Depende de** | `evolution_postgres` (healthy), `evolution_redis` (healthy) |
| **Autenticação** | `AUTHENTICATION_API_KEY` (header `apikey`) |
| **Server URL** | `EVOLUTION_SERVER_URL` (ex: `http://localhost:8080`) |

**Endpoints Principais Usados:**
| Endpoint | Método | Função |
|----------|--------|--------|
| `/instance/create` | POST | Criar nova instância |
| `/instance/connectionState/{name}` | GET | Status da conexão |
| `/instance/connect/{name}` | GET | Gerar QR Code |
| `/message/sendText/{name}` | POST | Enviar mensagem texto |
| `/webhook/set/{name}` | POST | Configurar webhook n8n |

---

## 🔐 Variáveis de Ambiente

### Arquivo `.env.local` (Raiz do Projeto)

Crie o arquivo `C:\Users\FERNANDO\Desktop\trin-agent\.env.local` baseado no exemplo abaixo:

```env
# ═══════════════════════════════════════════════════════════════
# N8N - Automação
# ═══════════════════════════════════════════════════════════════
N8N_HOST=localhost
N8N_PROTOCOL=http
N8N_WEBHOOK_URL=http://localhost:5678/webhook
N8N_USER=admin
N8N_PASSWORD=sua_senha_forte_aqui
N8N_ENCRYPTION_KEY=chave_32_chars_aleatoria_aqui_123456789012

# ═══════════════════════════════════════════════════════════════
# EVOLUTION API - WhatsApp
# ═══════════════════════════════════════════════════════════════
EVOLUTION_SERVER_URL=http://localhost:8080
EVOLUTION_API_KEY=sua_chave_api_evolution_forte_aqui
EVOLUTION_DATABASE_URI=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@evolution_postgres:5432/${POSTGRES_DB}
EVOLUTION_REDIS_PASSWORD=senha_redis_forte_aqui

# ═══════════════════════════════════════════════════════════════
# POSTGRESQL - Banco Evolution
# ═══════════════════════════════════════════════════════════════
POSTGRES_USER=evolution
POSTGRES_PASSWORD=senha_postgres_forte_aqui
POSTGRES_DB=evolution

# ═══════════════════════════════════════════════════════════════
# SUPABASE - Aplicação Principal (Next.js)
# ═══════════════════════════════════════════════════════════════
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_anon_key_supabase
SUPABASE_SERVICE_ROLE_KEY=sua_service_role_key_supabase

# ═══════════════════════════════════════════════════════════════
# N8N WEBHOOK SECRETS (para comunicação servidor-a-servidor)
# ═══════════════════════════════════════════════════════════════
N8N_EVOLUTION_WEBHOOK_URL=http://localhost:5678/webhook/gerar-instancia
N8N_EVOLUTION_WEBHOOK_SECRET=segredo_webhook_n8n_aqui
WEBHOOK_SECRET=segredo_webhook_n8n_aqui

# ═══════════════════════════════════════════════════════════════
# UPSTASH REDIS - Rate Limiting (Aplicação)
# ═══════════════════════════════════════════════════════════════
UPSTASH_REDIS_REST_URL=https://seu-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=seu_token_upstash

# ═══════════════════════════════════════════════════════════════
# GOOGLE GENAI - IA (Gemini)
# ═══════════════════════════════════════════════════════════════
GOOGLE_GENAI_API_KEY=sua_chave_gemini_aqui

# ═══════════════════════════════════════════════════════════════
# NEXT.JS
# ═══════════════════════════════════════════════════════════════
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NODE_ENV=development
```

### Geração de Segredos Seguros

```powershell
# PowerShell - Gerar chaves aleatórias seguras

# N8N_ENCRYPTION_KEY (32 chars)
[System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

# EVOLUTION_API_KEY (64 chars)
[System.Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Maximum 256 }))

# Senhas (32 chars)
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | ForEach-Object { [char]$_ })
```

---

## ⚡ Comandos Úteis

### Gerenciamento Básico

```powershell
# Subir todos os containers (em background)
docker compose up -d

# Subir com logs visíveis
docker compose up

# Subir serviço específico
docker compose up -d n8n
docker compose up -d evolution_api

# Parar todos
docker compose down

# Parar e remover volumes (CUIDADO: apaga dados!)
docker compose down -v

# Reiniciar serviço específico
docker compose restart evolution_api

# Ver status
docker compose ps
```

### Logs

```powershell
# Logs de todos (seguindo)
docker compose logs -f

# Logs de serviço específico
docker compose logs -f n8n
docker compose logs -f evolution_api
docker compose logs -f evolution_postgres
docker compose logs -f evolution_redis

# Últimas 100 linhas
docker compose logs --tail=100 evolution_api
```

### Acesso ao Container

```powershell
# Shell no n8n
docker compose exec n8n sh

# Shell no PostgreSQL
docker compose exec evolution_postgres psql -U evolution -d evolution

# Shell no Redis
docker compose exec evolution_redis redis-cli -a "$EVOLUTION_REDIS_PASSWORD"

# Shell na Evolution API
docker compose exec evolution_api sh
```

### Backup e Restore

```powershell
# Backup PostgreSQL
docker compose exec evolution_postgres pg_dump -U evolution evolution > backup_evolution_$(date +%Y%m%d_%H%M%S).sql

# Backup volumes (tar)
docker run --rm -v trin-agent_n8n_data:/data -v ${PWD}:/backup alpine tar czf /backup/n8n_data_$(date +%Y%m%d).tar.gz -C /data .
docker run --rm -v trin-agent_evolution_instances:/data -v ${PWD}:/backup alpine tar czf /backup/evolution_instances_$(date +%Y%m%d).tar.gz -C /data .

# Restore PostgreSQL
docker compose exec -T evolution_postgres psql -U evolution -d evolution < backup_evolution_20261126.sql
```

### Limpeza

```powershell
# Remover containers parados
docker container prune -f

# Remover imagens não usadas
docker image prune -a -f

# Remover volumes não usados (CUIDADO!)
docker volume prune -f

# Limpeza completa (CUIDADO: apaga tudo não usado)
docker system prune -a -f --volumes
```

---

## 🔧 Troubleshooting

### Problema: Container não sobe - "port already allocated"

```powershell
# Verificar o que está usando a porta
netstat -ano | findstr :5678
netstat -ano | findstr :8080

# Matar processo (substitua PID)
taskkill /PID <PID> /F

# Ou mudar porta no docker-compose.yml
ports:
  - "5679:5678"  # Host:Container
```

### Problema: Evolution API não conecta no PostgreSQL

```powershell
# Verificar healthcheck do Postgres
docker compose logs evolution_postgres

# Testar conexão manual
docker compose exec evolution_api pg_isready -h evolution_postgres -U evolution -d evolution

# Verificar variável DATABASE_CONNECTION_URI
docker compose exec evolution_api printenv | grep DATABASE
```

### Problema: n8n não acessa Evolution API

```powershell
# Testar conectividade interna (host.docker.internal)
docker compose exec n8n wget -qO- http://host.docker.internal:8080/manager/health

# Ou via IP do gateway Docker
docker compose exec n8n wget -qO- http://172.17.0.1:8080/manager/health
```

### Problema: QR Code não aparece / Instância não conecta

1. Verifique logs da Evolution API:
   ```powershell
   docker compose logs -f evolution_api | findstr -i "qr\|connect\|instance"
   ```

2. Verifique se o webhook n8n está configurado corretamente na Evolution:
   ```powershell
   # No n8n, workflow "Gerar instancia evolution" deve estar ativo
   # Credenciais Evolution API no n8n devem ter:
   #   - Base URL: http://evolution_api:8080 (interno) ou http://host.docker.internal:8080
   #   - API Key: EVOLUTION_API_KEY
   ```

3. Teste manual via curl:
   ```powershell
   curl -X POST http://localhost:8080/instance/create \
     -H "apikey: SUA_EVOLUTION_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{"instanceName":"teste","qrcode":true}'
   ```

### Problema: Permissão negada no volume (Windows)

```powershell
# No PowerShell como Admin, na pasta do projeto
icacls .\docs /grant "Everyone:(OI)(CI)F" /T
# Ou para WSL
wsl -d docker-desktop chown -R 1000:1000 /home/node/.n8n
```

### Problema: WSL 2 não inicia / Docker Desktop travado

```powershell
# Reiniciar WSL completamente
wsl --shutdown
# Aguardar 10s
# Reabrir Docker Desktop

# Reset completo (perde dados dos containers!)
wsl --unregister docker-desktop
wsl --unregister docker-desktop-data
# Reabrir Docker Desktop (recria automaticamente)
```

---

## ✅ Boas Práticas

### 1. Versionamento de Imagens
```yaml
# Em produção, SEMPRE fixe versões:
evolution_api:
  image: evoapicloud/evolution-api:v2.3.7  # NÃO use :latest

n8n:
  image: n8nio/n8n:1.50.0  # Fixe versão testada
```

### 2. Secrets em Produção
```yaml
# Use Docker Secrets ou variáveis de ambiente do sistema
# NUNCA commite .env.local no Git
# .gitignore deve conter:
# .env.local
# .env.*.local
```

### 3. Healthchecks Obrigatórios
```yaml
# Todos os serviços de infraestrutura devem ter healthcheck
# Evolution API depende de postgres:healthy e redis:healthy
depends_on:
  evolution_postgres:
    condition: service_healthy
  evolution_redis:
    condition: service_healthy
```

### 4. Volumes Nomeados
```yaml
# Use volumes nomeados (não bind mounts) para dados persistentes
volumes:
  n8n_data:
  evolution_postgres_data:
  evolution_redis_data:
  evolution_instances:
```

### 5. Network Isolada (Opcional)
```yaml
# Para maior segurança, crie network dedicada
networks:
  trin-network:
    driver: bridge
    internal: false  # true para isolar completamente

services:
  n8n:
    networks: [trin-network]
  evolution_api:
    networks: [trin-network]
  # ...
```

### 6. Resource Limits (Produção)
```yaml
services:
  evolution_api:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
```

### 7. Logging Driver
```yaml
services:
  evolution_api:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

---

## 📚 Referências

- [Docker Compose Specification](https://docs.docker.com/compose/compose-file/)
- [Evolution API Docs](https://doc.evolution-api.com/)
- [n8n Documentation](https://docs.n8n.io/)
- [PostgreSQL Docker Hub](https://hub.docker.com/_/postgres)
- [Redis Docker Hub](https://hub.docker.com/_/redis)
- [WSL 2 Installation](https://learn.microsoft.com/windows/wsl/install)

---

## 📝 Changelog

| Versão | Data | Autor | Alterações |
|--------|------|-------|------------|
| 1.0 | 2026-11-26 | - | Documentação inicial completa |

---

> **Nota:** Esta documentação deve ser mantida atualizada conforme mudanças no `docker-compose.yml` ou na infraestrutura. Para dúvidas, consulte o arquivo `instrucoes/plano-implementacao-agente-ia-whatsapp.md` para o roadmap do projeto.