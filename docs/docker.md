# Docker - Marmix

![Docker Banner](https://www.docker.com/wp-content/uploads/2022/03/vertical-logo-monochromatic.png)

---

## Sobre o Docker

O **Docker** é uma plataforma de containerização que permite empacotar aplicações e suas dependências em unidades padronizadas chamadas **containers**. Ele garante que a aplicação rode de forma idêntica em qualquer ambiente (desenvolvimento, staging, produção), eliminando o clássico "funciona na minha máquina".

**Principais benefícios:**
- **Isolamento**: Cada container roda isolado do sistema host e de outros containers
- **Portabilidade**: Mesma imagem roda em qualquer lugar que tenha Docker
- **Eficiência**: Containers compartilham o kernel do SO, sendo mais leves que VMs
- **Reprodutibilidade**: Imagens versionadas garantem builds consistentes

---

## Comandos Principais

### Subir os containers (iniciar)
```bash
docker-compose up -d
```
- `-d` (detached): roda em background
- Cria redes, volumes e inicia todos os serviços definidos no `docker-compose.yml`
- Baixa imagens se não existirem localmente

### Subir com rebuild (atualizar imagens)
```bash
docker-compose up -d --build
```
- `--build`: força a reconstrução das imagens antes de iniciar
- Útil após alterações no `Dockerfile` ou dependências

### Parar containers (manter estado)
```bash
docker-compose stop
```
- Para os containers mas **mantém** redes, volumes e estado dos containers
- Pode ser retomado com `docker-compose start`

### Parar e remover containers (limpeza completa)
```bash
docker-compose down
```
- Para e remove containers, redes criadas pelo compose
- **Não remove volumes** (dados persistem)

### Parar e remover tudo (incluindo volumes)
```bash
docker-compose down -v
```
- Remove containers, redes **e volumes** (⚠️ perde dados do banco, Redis, etc.)

### Ver logs em tempo real
```bash
docker-compose logs -f
```
- `-f` (follow): acompanha logs em tempo real
- Adicione nome do serviço para filtrar: `docker-compose logs -f n8n`

### Ver status dos containers
```bash
docker-compose ps
```
- Lista todos os serviços com status, portas e estado de saúde

### Reiniciar um serviço específico
```bash
docker-compose restart n8n
```
- Reinicia apenas o serviço `n8n` sem afetar os outros

### Entrar no shell de um container
```bash
docker-compose exec n8n sh
```
- Abre shell interativo dentro do container `n8n`
- Útil para debug, inspeção de arquivos, execução de comandos

### Ver uso de recursos
```bash
docker stats
```
- Mostra CPU, memória, rede e I/O de cada container em tempo real

### Limpar recursos não utilizados
```bash
docker system prune -a
```
- Remove imagens não usadas, containers parados, redes órfãs, cache de build
- **Use com cuidado** - remove tudo que não está em uso

---

## docker-compose.yml

```yaml
# services:
#   n8n:
#     image: n8nio/n8n:latest
#     container_name: trin_n8n
#     restart: unless-stopped
#     env_file:
#       - .env.local
#     ports:
#       - "5678:5678"
#     environment:
#       - N8N_HOST=${N8N_HOST}
#       - N8N_PORT=5678
#       - N8N_PROTOCOL=${N8N_PROTOCOL}
#       - WEBHOOK_URL=${N8N_WEBHOOK_URL}
#       - GENERIC_TIMEZONE=America/Sao_Paulo
#       - N8N_ENCRYPTION_KEY=${N8N_ENCRYPTION_KEY}
#       - N8N_BASIC_AUTH_ACTIVE=true
#       - N8N_BASIC_AUTH_USER=${N8N_USER}
#       - N8N_BASIC_AUTH_PASSWORD=${N8N_PASSWORD}
#     extra_hosts:
#       - "host.docker.internal:host-gateway"
#     volumes:
#       - n8n_data:/home/node/.n8n

#   evolution_redis:
#     image: redis:7-alpine
#     container_name: trin_evolution_redis
#     restart: unless-stopped
#     env_file:
#       - .env.local
#     command: ["redis-server", "--requirepass", "${EVOLUTION_REDIS_PASSWORD}", "--appendonly", "yes"]
#     volumes:
#       - evolution_redis_data:/data

#   evolution_api:
#     image: evoapicloud/evolution-api:v2.1.1
#     container_name: trin_evolution
#     restart: unless-stopped
#     env_file:
#       - .env.local
#     ports:
#       - "8080:8080"
#     depends_on:
#       - evolution_redis
#     environment:
#       - SERVER_URL=${EVOLUTION_SERVER_URL}
#       - AUTHENTICATION_API_KEY=${EVOLUTION_API_KEY}
#       - DATABASE_ENABLED=true
#       - DATABASE_PROVIDER=postgresql
#       - DATABASE_CONNECTION_URI=${EVOLUTION_DATABASE_URI}
#       - DATABASE_SAVE_DATA_INSTANCE=true
#       - DATABASE_SAVE_DATA_NEW_MESSAGE=true
#       - DATABASE_SAVE_MESSAGE_UPDATE=false
#       - DATABASE_SAVE_DATA_CONTACTS=false
#       - DATABASE_SAVE_DATA_CHATS=false
#       - CACHE_REDIS_ENABLED=true
#       - CACHE_REDIS_URI=redis://:${EVOLUTION_REDIS_PASSWORD}@evolution_redis:6379/0
#       - CACHE_REDIS_PREFIX_KEY=evolution
#       - CACHE_LOCAL_ENABLED=false
#     extra_hosts:
#       - "host.docker.internal:host-gateway"
#     volumes:
#       - evolution_instances:/evolution/instances

# volumes:
#   n8n_data:
#   evolution_redis_data:
#   evolution_instances:
  
 
services:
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
#       - N8N_BASIC_AUTH_USER=${N8N_USER}
#       - N8N_BASIC_AUTH_PASSWORD=${N8N_PASSWORD}
    extra_hosts:
      - "host.docker.internal:host-gateway"
    volumes:
      - n8n_data:/home/node/.n8n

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

## O que é Docker Compose?

O **Docker Compose** é uma ferramenta para definir e executar aplicações multi-container. Com um único arquivo YAML (`docker-compose.yml`), você configura todos os serviços, redes, volumes e variáveis de ambiente necessários para sua stack.

**Para que serve:**
- **Orquestração local**: Sobe toda a infraestrutura com um comando (`docker-compose up`)
- **Definição declarativa**: Descreve *o que* deve rodar, não *como* subir cada container
- **Gerenciamento de dependências**: `depends_on` garante ordem de inicialização (ex: banco sobe antes da API)
- **Health checks**: Verifica se serviços estão prontos antes de liberar dependentes
- **Variáveis de ambiente**: Carrega `.env.local` automaticamente para todos os serviços
- **Persistência**: Volumes nomeados sobrevivem a `down` e recriações
- **Redes isoladas**: Cria rede privada entre containers (comunicação por nome de serviço)

**Fluxo típico:**
1. `docker-compose up -d` → sobe tudo em background
2. `docker-compose logs -f` → acompanha logs
3. Desenvolve/testa a aplicação
4. `docker-compose down` → para tudo (dados persistem nos volumes)
5. `docker-compose down -v` → limpeza total (apenas quando necessário)

---

## Tecnologias / Serviços Orquestrados

O `docker-compose.yml` deste projeto sobe os seguintes containers:

| Serviço | Imagem | Porta | Descrição |
|---------|--------|-------|-----------|
| **n8n** | `n8nio/n8n:latest` | 5678 | Automação de workflows (webhooks, IA, integrações) |
| **evolution_postgres** | `postgres:16-alpine` | 5432 (interno) | Banco de dados PostgreSQL para Evolution API |
| **evolution_redis** | `redis:7-alpine` | 6379 (interno) | Cache e filas para Evolution API |
| **evolution_api** | `evoapicloud/evolution-api:latest` | 8080 | API WhatsApp (Evolution API) para envio/recebimento de mensagens |

### Volumes Persistentes
| Volume | Serviço | Conteúdo |
|--------|---------|----------|
| `n8n_data` | n8n | Workflows, credenciais, execuções, configurações |
| `evolution_postgres_data` | evolution_postgres | Dados do PostgreSQL (instâncias, mensagens, contatos) |
| `evolution_redis_data` | evolution_redis | Cache Redis, filas de mensagens |
| `evolution_instances` | evolution_api | Arquivos de mídia, sessões WhatsApp das instâncias |

### Rede
Todos os containers compartilham uma rede Docker privada criada automaticamente pelo Compose, permitindo comunicação via **nome do serviço** (ex: `evolution_api` acessa `evolution_postgres:5432` e `evolution_redis:6379`).

### Health Checks
- **PostgreSQL**: `pg_isready` a cada 5s (10 tentativas, 10s start_period)
- **Redis**: `redis-cli ping` com autenticação a cada 5s (10 tentativas)
- **Evolution API**: Aguarda `service_healthy` de ambos antes de iniciar

---

> **Nota**: Todas as variáveis sensíveis (senhas, chaves, URLs) são carregadas do arquivo `.env.local` na raiz do projeto. Nunca commite este arquivo no Git.