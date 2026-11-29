# Documentação da API - Marmix

## Base URL

```
Desenvolvimento: http://localhost:3000/api
Produção: https://seu-dominio.com/api
```

## Autenticação

### Rotas Públicas
- `POST /api/auth/login` - Login com email/senha
- `POST /api/auth/register` - Registro de novo admin
- `POST /api/auth/forgot-password` - Solicitar reset de senha
- `POST /api/auth/reset-password` - Reset de senha com token
- `GET /api/auth/callback` - Callback OAuth (Google)
- `POST /api/auth/logout` - Logout

### Rotas Protegidas (Requerem Sessão)
Todas as rotas sob `/api/` exceto as públicas acima requerem autenticação via Supabase Auth (cookies HttpOnly).

### Rotas Admin (Requerem role=admin)
- `GET/POST /api/products` - CRUD de produtos
- `GET/POST /api/products/categories` - CRUD de categorias
- `GET/POST /api/settings/business-hours` - Horários de atendimento
- `GET/POST /api/settings/company` - Perfil da empresa
- `GET/POST /api/integrations/whatsapp` - Gerenciar conexão WhatsApp

### Rotas Internas (Servidor-a-Servidor)
- `POST /api/agente/atendimento` - Endpoint do agente IA (autenticação via header compartilhado)

---

## Endpoints Principais

### Autenticação

#### POST /api/auth/login
```json
// Request
{
  "email": "admin@marmitex.com",
  "password": "senha123"
}

// Response 200
{
  "user": { "id": "uuid", "email": "admin@marmitex.com", "role": "admin" },
  "session": { "access_token": "...", "refresh_token": "..." }
}
```

#### POST /api/auth/register
```json
// Request
{
  "email": "admin@marmitex.com",
  "password": "senha123",
  "name": "João Silva",
  "phone": "+5511999999999"
}

// Response 201
{
  "user": { "id": "uuid", "email": "admin@marmitex.com", "role": "admin" }
}
```

---

### Produtos

#### GET /api/products
Lista produtos com paginação e filtros.

**Query Parameters:**
- `page` (number, default: 1)
- `limit` (number, default: 20, max: 100)
- `category_id` (uuid, opcional)
- `status` (available|unavailable|archived, opcional)
- `search` (string, busca por nome/sku)

**Response 200:**
```json
{
  "data": [
    {
      "id": "uuid",
      "name": "Marmitex Tradicional",
      "description": "Arroz, feijão, carne, salada e batata frita",
      "price": 25.00,
      "unit_of_measure": "un",
      "measure_value": 1,
      "status": "available",
      "track_stock": false,
      "stock_quantity": 0,
      "z_index": 0,
      "display_order": 1,
      "category": { "id": "uuid", "name": "Marmitex" },
      "image_path": "products/uuid/image.jpg",
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

#### POST /api/products
Cria novo produto.

**Request:**
```json
{
  "name": "Marmitex Especial",
  "description": "Com ovo e bacon",
  "price": 30.00,
  "unit_of_measure": "un",
  "measure_value": 1,
  "category_id": "uuid-da-categoria",
  "status": "available",
  "track_stock": true,
  "stock_quantity": 50,
  "z_index": 10,
  "display_order": 2
}
```

#### GET /api/products/[id]
Busca produto por ID.

#### PATCH /api/products/[id]
Atualiza produto.

#### DELETE /api/products/[id]
Arquiva produto (soft delete - status = 'archived').

---

#### GET /api/products/categories
Lista categorias.

#### POST /api/products/categories
Cria categoria.

```json
{
  "name": "Bebidas",
  "description": "Refrigerantes, sucos, água",
  "is_active": true
}
```

---

### Configurações da Empresa

#### GET /api/settings/company
Retorna perfil da empresa.

#### POST /api/settings/company
Cria/atualiza perfil da empresa.

```json
{
  "company_name": "Marmix - Marmitex Delivery",
  "legal_name": "Marmix Alimentos LTDA",
  "cnpj": "12345678000199",
  "description": "Entregamos marmitex quentinho na sua casa",
  "email": "contato@marmix.com",
  "phone": "+551133334444",
  "whatsapp_phone": "+5511999999999",
  "website_url": "https://marmix.com",
  "social_links": {
    "instagram": "https://instagram.com/marmix",
    "facebook": "https://facebook.com/marmix"
  },
  "public_info_enabled": true,
  "postal_code": "01234567",
  "street": "Rua das Marmitas",
  "street_number": "123",
  "neighborhood": "Centro",
  "city": "São Paulo",
  "state": "SP"
}
```

---

### Horários de Atendimento

#### GET /api/settings/business-hours
Retorna configurações + janelas semanais.

**Response:**
```json
{
  "settings": {
    "timezone": "America/Sao_Paulo",
    "currency_code": "BRL",
    "out_of_hours_action": "send_message",
    "out_of_hours_message": "Estamos fechados no momento. Funcionamos de Seg a Sex 11h-14h e 18h-23h.",
    "memory_ttl_seconds": 82800,
    "human_handoff_seconds": 3600
  },
  "business_hours": [
    { "weekday": 1, "opens_at": "11:00", "closes_at": "14:00", "is_enabled": true },
    { "weekday": 1, "opens_at": "18:00", "closes_at": "23:00", "is_enabled": true },
    { "weekday": 2, "opens_at": "11:00", "closes_at": "14:00", "is_enabled": true },
    { "weekday": 2, "opens_at": "18:00", "closes_at": "23:00", "is_enabled": true }
    // ... demais dias
  ],
  "exceptions": [
    { "exception_date": "2024-12-25", "is_closed": true, "reason": "Natal" }
  ]
}
```

#### POST /api/settings/business-hours
Substitui todas as janelas semanais e timezone (transação atômica).

```json
{
  "timezone": "America/Sao_Paulo",
  "hours": [
    { "weekday": 1, "opens_at": "11:00", "closes_at": "14:00" },
    { "weekday": 1, "opens_at": "18:00", "closes_at": "23:00" },
    { "weekday": 2, "opens_at": "11:00", "closes_at": "14:00" },
    { "weekday": 2, "opens_at": "18:00", "closes_at": "23:00" }
    // 0=domingo ... 6=sábado
  ]
}
```

---

### Prompts do Agente

#### GET /api/settings/prompts
Lista templates de prompt ativos.

#### POST /api/settings/prompts
Cria/atualiza template.

```json
{
  "scope": "products",
  "category_id": "uuid-opcional",
  "product_id": "uuid-opcional",
  "content": "Ao apresentar marmitex, sempre informe: acompanhamentos, opção de bebida e tempo médio de entrega.",
  "is_active": true
}
```

**Escopos válidos:** `general`, `products`, `orders`, `delivery`, `company_info`

---

### Integração WhatsApp (Evolution API)

#### GET /api/integrations/whatsapp
Status da conexão WhatsApp.

**Response:**
```json
{
  "instance_name": "marmix_01",
  "phone_number": "+5511999999999",
  "status": "connected",
  "connected_at": "2024-01-15T10:30:00Z",
  "qrcode": null
}
```

#### POST /api/integrations/whatsapp
Cria ou reconecta instância.

```json
{
  "phone_number": "+5511999999999"
}
```

#### DELETE /api/integrations/whatsapp
Desconecta instância.

---

### Agente IA (Endpoint Interno)

#### POST /api/agente/atendimento
**Autenticação:** Header `x-internal-secret` com segredo compartilhado n8n ↔ Next.js

**Request (do n8n):**
```json
{
  "instance_name": "marmix_01",
  "message_id": "msg_uuid_123",
  "conversation_id": "conv_uuid_456",
  "from_me": false,
  "phone_e164": "+5511888887777",
  "push_name": "Cliente Teste",
  "message_type": "text",
  "text": "Quero um marmitex tradicional",
  "timestamp": 1705324800
}
```

**Response:**
```json
{
  "decision": "reply",
  "reply_text": "Olá! Temos o Marmitex Tradicional por R$ 25,00 (arroz, feijão, carne, salada e batata frita). Gostaria de pedir um?",
  "transfer_to_human": false,
  "metadata": {
    "products_mentioned": ["uuid-do-produto"],
    "intent": "order_inquiry"
  }
}
```

**Decisões possíveis:**
- `reply` - Responder automaticamente (n8n envia via Evolution)
- `no_reply` - Não responder (fora de horário, pausa humana, etc.)
- `transfer` - Transferir para atendente humano (pausa 1h)

---

### Webhooks Evolution (Recebidos pelo n8n)

O n8n recebe eventos da Evolution API e normaliza antes de chamar `/api/agente/atendimento`.

**Eventos suportados:**
- `messages.upsert` - Nova mensagem recebida/enviada
- `connection.update` - Mudança de status da conexão

**Payload normalizado enviado ao Next.js:**
```json
{
  "instance_name": "marmix_01",
  "message_id": "msg_abc123",
  "conversation_id": "conv_def456",
  "from_me": false,
  "phone_e164": "+5511888887777",
  "push_name": "Nome do Contato",
  "message_type": "text",
  "text": "Conteúdo da mensagem",
  "media_url": null,
  "timestamp": 1705324800
}
```

---

## Códigos de Erro

| Código | HTTP | Descrição |
|--------|------|-----------|
| `UNAUTHORIZED` | 401 | Sessão inválida ou expirada |
| `FORBIDDEN` | 403 | Sem permissão (não é admin do tenant) |
| `NOT_FOUND` | 404 | Recurso não encontrado |
| `VALIDATION_ERROR` | 400 | Payload inválido (detalhes no campo `issues`) |
| `CONFLICT` | 409 | Conflito (ex: telefone já cadastrado) |
| `RATE_LIMITED` | 429 | Muitas requisições |
| `INTERNAL_ERROR` | 500 | Erro interno do servidor |
| `SERVICE_UNAVAILABLE` | 503 | Dependência indisponível (Supabase, Evolution, Gemini) |

**Formato padrão de erro:**
```json
{
  "error": "VALIDATION_ERROR",
  "message": "Dados de entrada inválidos",
  "issues": [
    { "path": ["price"], "message": "Preço deve ser maior que zero" }
  ]
}
```

---

## Rate Limiting

- Rotas públicas (auth): 10 req/min por IP
- Rotas protegidas: 60 req/min por usuário
- Endpoint interno agente: 100 req/min por instância
- Implementado com Upstash Redis (`@upstash/ratelimit`)

---

## Versionamento

API versionada via URL path no futuro: `/api/v1/...`
Atualmente: versão implícita (v1)

---

## Changelog

- **v1.0** - API inicial com auth, produtos, configurações, WhatsApp, agente