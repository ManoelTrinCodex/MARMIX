# n8n - Marmix

![n8n Banner](https://cdn.n8n.io/n8n-logo.png)

---

## Sobre o n8n

O **n8n** (nodemation) é uma plataforma de automação de workflows **fair-code** que permite conectar aplicações, APIs e serviços através de uma interface visual baseada em nós. Diferente de ferramentas no-code tradicionais, o n8n pode ser **auto-hospedado**, oferece **controle total dos dados** e permite **extensibilidade via código** (JavaScript/Python) dentro dos próprios nós.

**Principais características:**
- **Visual + Código**: Interface drag-and-drop com suporte a código customizado
- **Auto-hospedado**: Roda na sua infraestrutura (Docker, Kubernetes, VPS)
- **400+ integrações nativas**: HTTP, Webhooks, Databases, AI, WhatsApp, etc.
- **Execução assíncrona**: Processa workflows complexos com retry, error handling, branching
- **Webhooks nativos**: Recebe eventos em tempo real de serviços externos
- **Credenciais seguras**: Gerenciamento criptografado de secrets e tokens

**No Marmix**, o n8n atua como **orquestrador central** entre:
- **Evolution API** (WhatsApp) → Recebe mensagens, envia respostas
- **API do Agente IA** (`/api/agente/atendimento`) → Processa linguagem natural
- **Supabase** → Consulta cardápio, horários, dados da empresa
- **Sistemas externos** → ERPs, pagamentos, delivery, etc.

---

## Fluxo Principal: Trin Agent (Atendimento IA)

![Fluxo Trin Agent](../public/n8n-fluxo-trin-agent.png)

### O que faz
Este é o **workflow principal de atendimento automatizado**. Ele recebe mensagens do WhatsApp via webhook da Evolution API, processa com o agente IA (Gemini + fallback NVIDIA Nemotron) e envia a resposta de volta ao cliente.

### Etapas do fluxo
1. **Webhook Evolution API** - Recebe evento `messages.upsert` (nova mensagem)
2. **Filtro de mensagem** - Ignora mensagens do próprio bot, grupos, status, etc.
3. **Extração de dados** - Obtém `tenantId`, `sessionId`, `remoteJid`, `messageText`
4. **Chamada API Agente** - POST `/api/agente/atendimento` com contexto completo
5. **Tratamento de resposta** - Processa resposta estruturada do agente (texto, ações, handoff)
6. **Envio WhatsApp** - Evolution API `sendText` para o `remoteJid` do cliente
7. **Log/Monitoramento** - Registra métricas, erros, tempo de resposta

### Variáveis de ambiente necessárias
```env
N8N_AGENT_WEBHOOK_SECRET=seu_secret_compartilhado
EVOLUTION_API_KEY=chave_da_evolution
EVOLUTION_SERVER_URL=http://evolution_api:8080
AGENT_API_URL=http://host.docker.internal:3000/api/agente/atendimento
```

---

### JSON do Workflow: Trin Agent

```json
{
  "nodes": [
    {
      "parameters": {
        "assignments": {
          "assignments": [
            {
              "id": "56135cac-0d83-4af3-8c53-f69f0dd5d823",
              "name": "chat_id",
              "value": "={{ $json.body.data.key.remoteJid }}",
              "type": "string"
            },
            {
              "id": "8ae7d762-dfa9-4fa7-a6d5-e553370e8fad",
              "name": "phone",
              "value": "={{ $json.body.data.key.remoteJid.split('@')[0] }}",
              "type": "string"
            },
            {
              "id": "499cbc33-c721-475c-9ade-7474c960ea88",
              "name": "sender_name",
              "value": "={{ $json.body.data.pushName }}",
              "type": "string"
            },
            {
              "id": "df9820ef-66e6-40df-8fc0-04b4b4f87356",
              "name": "text",
              "value": "={{ $json.body.data.message.conversation || $json.body.data.message.extendedTextMessage?.text || \"\" }}",
              "type": "string"
            },
            {
              "id": "59e1519b-1ad2-4f8e-a04d-b5d1a74306a9",
              "name": "msg_type",
              "value": "={{ $json.body.data.messageType }}",
              "type": "string"
            },
            {
              "id": "b9485752-1250-40b6-a48a-4a4f49de5c31",
              "name": "from_me",
              "value": "={{ $json.body.data.key.fromMe }}",
              "type": "string"
            },
            {
              "id": "67e6499e-4ded-433f-aef0-e29c9f70b801",
              "name": "=msg_id",
              "value": "={{ $json.body.data.key.id }}",
              "type": "string"
            },
            {
              "id": "344088ff-af6b-4d8d-aff9-549dd59c9c1e",
              "name": "msg_Timestamp",
              "value": "={{ $json.body.data.messageTimestamp }}",
              "type": "string"
            },
            {
              "id": "73e46203-26fe-4c1c-89c4-4325868e7457",
              "name": "event",
              "value": "={{ $json.body.event }}",
              "type": "string"
            },
            {
              "id": "bab01dad-858b-4cc1-8371-e82362247456",
              "name": "instance",
              "value": "={{ $json.body.instance }}",
              "type": "string"
            },
            {
              "id": "438cbd54-12ec-4082-9c39-2d2187901b7a",
              "name": "instance_id",
              "value": "={{ $json.body.data.instanceId }}",
              "type": "string"
            },
            {
              "id": "00a9a3df-a534-47e0-83fc-36aad9d967e6",
              "name": "source",
              "value": "={{ $json.body.data.source }}",
              "type": "string"
            },
            {
              "id": "9c536dc7-289b-43c7-8f81-9ffb3e361b12",
              "name": "server_url",
              "value": "={{ $json.body.server_url }}",
              "type": "string"
            },
            {
              "id": "4a554811-50b0-4952-94c7-cae1d7badcf9",
              "name": "apikey",
              "value": "={{ $json.body.apikey }}",
              "type": "string"
            }
          ]
        },
        "options": {}
      },
      "type": "n8n-nodes-base.set",
      "typeVersion": 3.5,
      "position": [
        -608,
        -512
      ],
      "id": "cb5b8cae-f8ea-429c-9705-da48379e0a93",
      "name": "Mensagem e Conversa"
    },
    {
      "parameters": {
        "rules": {
          "values": [
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "loose",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "22907707-55fb-488d-add6-48b8713f8a7e",
                    "leftValue": "={{ $('Mensagem e Conversa').item.json.from_me }}_{{ $json.phone }}",
                    "rightValue": "true_5574935050160",
                    "operator": {
                      "type": "string",
                      "operation": "equals"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "meu_comando"
            },
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "loose",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "54dcc013-0ff6-4391-af24-94ed82c2604e",
                    "leftValue": "={{ $json.from_me }}",
                    "rightValue": "true",
                    "operator": {
                      "type": "string",
                      "operation": "equals"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "ignorar_loop"
            },
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "loose",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "62067d97-c542-42b7-b0a6-3d38b45a7af9",
                    "leftValue": "={{ $json.from_me }}",
                    "rightValue": "false",
                    "operator": {
                      "type": "string",
                      "operation": "equals"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "cliente"
            }
          ]
        },
        "looseTypeValidation": true,
        "options": {}
      },
      "type": "n8n-nodes-base.switch",
      "typeVersion": 3.5,
      "position": [
        -416,
        -528
      ],
      "id": "2b58e79b-9bbe-4c0b-80f0-6be396748134",
      "name": "Switch"
    },
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "a8b1e962-2b72-473f-aa28-900e002a8a8d",
        "options": {}
      },
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 2.2,
      "position": [
        -800,
        -512
      ],
      "id": "0edaaeb4-946b-4086-8532-ee79d425f044",
      "name": "Webhook",
      "webhookId": "a8b1e962-2b72-473f-aa28-900e002a8a8d"
    },
    {
      "parameters": {
        "sessionId": "={{ $('Mensagem e Conversa').item.json.chat_id }}{{ $('Mensagem e Conversa').item.json.instance }}",
        "message": "={{ ($json.text || $json.content?.parts?.[0]?.text || '').trim() }}",
        "debounceWindow": "={{ $json.msg_type === 'conversation' ? 10 : 40 }}",
        "options": {}
      },
      "type": "n8n-nodes-message-debounce.messageDebounce",
      "typeVersion": 1,
      "position": [
        768,
        -720
      ],
      "id": "28f17f22-f27b-49f5-a55f-274575de21af",
      "name": "Message Debounce",
      "credentials": {
        "redisApi": {
          "id": "e06i9CsNdsQ8j6gg",
          "name": "Redis account 2"
        }
      }
    },
    {
      "parameters": {
        "rules": {
          "values": [
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "strict",
                  "version": 4
                },
                "conditions": [
                  {
                    "leftValue": "={{ $json.msg_type }}",
                    "rightValue": "conversation",
                    "operator": {
                      "type": "string",
                      "operation": "equals"
                    },
                    "id": "44b46250-ceb2-47f4-bcde-4b3adb120750"
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "text"
            },
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "strict",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "9319c9f5-7b34-4ead-b304-dd2096e15b1c",
                    "leftValue": "={{ $json.msg_type }}",
                    "rightValue": "audioMessage",
                    "operator": {
                      "type": "string",
                      "operation": "regex"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "audio"
            },
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "strict",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "7b0b08ec-8990-4f15-bfb8-9345d5182dd0",
                    "leftValue": "={{ $json.msg_type }}",
                    "rightValue": "imageMessage",
                    "operator": {
                      "type": "string",
                      "operation": "equals",
                      "name": "filter.operator.equals"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "image"
            },
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "strict",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "daa60dbc-f078-4906-b5c9-0adc1357f197",
                    "leftValue": "={{ $json.msg_type }}",
                    "rightValue": "^(documentMessage|documentWithCaptionMessage)$",
                    "operator": {
                      "type": "string",
                      "operation": "regex"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "arquivo/documento"
            },
            {
              "conditions": {
                "options": {
                  "caseSensitive": true,
                  "leftValue": "",
                  "typeValidation": "strict",
                  "version": 4
                },
                "conditions": [
                  {
                    "id": "bcc46b2c-9c31-4051-8f5c-e4a807dd7570",
                    "leftValue": "={{ $json.msg_type }}",
                    "rightValue": "videoMessage",
                    "operator": {
                      "type": "string",
                      "operation": "equals",
                      "name": "filter.operator.equals"
                    }
                  }
                ],
                "combinator": "and"
              },
              "renameOutput": true,
              "outputKey": "video"
            }
          ]
        },
        "options": {}
      },
      "type": "n8n-nodes-base.switch",
      "typeVersion": 3.5,
      "position": [
        -80,
        -560
      ],
      "id": "91c9a8a7-0174-403f-8eeb-668ce9abc9db",
      "name": "Switch1"
    },
    {
      "parameters": {
        "resource": "chat-api",
        "operation": "get-media-base64",
        "instanceName": "={{ $('Mensagem e Conversa').item.json.instance }}",
        "messageId": "={{ $('Mensagem e Conversa').item.json.msg_id }}"
      },
      "type": "n8n-nodes-evolution-api.evolutionApi",
      "typeVersion": 1,
      "position": [
        304,
        -544
      ],
      "id": "5936d9e1-db06-442f-afb8-cee801d73d64",
      "name": "Obter m dia em base64",
      "credentials": {
        "evolutionApi": {
          "id": "ZVDZc1zHgCQf2DhM",
          "name": "Evolution account"
        }
      }
    },
    {
      "parameters": {},
      "type": "n8n-nodes-base.wait",
      "typeVersion": 1.1,
      "position": [
        160,
        -544
      ],
      "id": "d70afba1-f465-4e0d-9400-0a42f48bf34e",
      "name": "Wait",
      "webhookId": "4064a882-3077-45df-9f32-30bde1ecdd75"
    },
    {
      "parameters": {
        "resource": "audio",
        "operation": "analyze",
        "modelId": {
          "__rl": true,
          "value": "models/gemini-3.5-flash-lite",
          "mode": "list",
          "cachedResultName": "Gemini 3.5 Flash Lite"
        },
        "text": "Transcreva o audio em portugues. quero somente a fala sem explicaçao do que ele diz",
        "inputType": "binary",
        "options": {}
      },
      "type": "@n8n/n8n-nodes-langchain.googleGemini",
      "typeVersion": 1.2,
      "position": [
        624,
        -544
      ],
      "id": "ea2ec443-a1c1-410c-ac39-28f6232219d7",
      "name": "Analyze audio",
      "retryOnFail": true,
      "maxTries": 4,
      "waitBetweenTries": 2000,
      "notesInFlow": true,
      "credentials": {
        "googlePalmApi": {
          "id": "1aHEoJgogcpJdGL0",
          "name": "Google Gemini(PaLM) Api account"
        }
      }
    },
    {
      "parameters": {
        "operation": "toBinary",
        "sourceProperty": "data.base64",
        "options": {}
      },
      "type": "n8n-nodes-base.convertToFile",
      "typeVersion": 1.2,
      "position": [
        464,
        -544
      ],
      "id": "bac45cb8-7857-45d7-b572-33c8672494ba",
      "name": "Convert to File"
    },
    {
      "parameters": {
        "resource": "messages-api",
        "instanceName": "={{ $('Mensagem e Conversa').item.json.instance }}",
        "remoteJid": "={{ $('Mensagem e Conversa').item.json.phone }}",
        "messageText": "={{ $('HTTP Request chama api next').item.json.response }}",
        "options_message": {}
      },
      "type": "n8n-nodes-evolution-api.evolutionApi",
      "typeVersion": 1,
      "position": [
        1616,
        -960
      ],
      "id": "0d5ceb4b-a703-46e7-8fb1-054419b5d3b1",
      "name": "Enviar texto",
      "credentials": {
        "evolutionApi": {
          "id": "ZVDZc1zHgCQf2DhM",
          "name": "Evolution account"
        }
      }
    },
    {
      "parameters": {
        "method": "POST",
        "url": "=http://evolution_api:8080/chat/sendPresence/{{$('Mensagem e Conversa').item.json.instance}}",
        "authentication": "genericCredentialType",
        "genericAuthType": "httpHeaderAuth",
        "sendBody": true,
        "specifyBody": "json",
        "jsonBody": "={\n  \"presence\": \"composing\",\n  \"number\": \"{{ $('Mensagem e Conversa').item.json.phone }}\",\n  \"delay\": {{ Math.min(8000, Math.max(1500, ($('HTTP Request chama api next').item.json.response || '').length * 50)) }}\n}",
        "options": {}
      },
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.5,
      "position": [
        1408,
        -960
      ],
      "id": "10bd3328-c025-422c-a3b9-540b36ce9081",
      "name": "HTTP Request Digitando",
      "credentials": {
        "httpHeaderAuth": {
          "id": "Rsdvr0L7iWu3zVg1",
          "name": "Header Auth account"
        }
      }
    },
    {
      "parameters": {
        "method": "POST",
        "url": "=http://host.docker.internal:3000/api/agente/atendimento",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            {
              "name": "x-webhook-secret",
              "value": ""
            }
          ]
        },
        "sendBody": true,
        "specifyBody": "=json",
        "bodyParameters": {
          "parameters": [
            {}
          ]
        },
        "jsonBody": "={{ (() => {\n  const msgNode = $('Mensagem e Conversa').item.json;\n  const debounceNode = $('Message Debounce').item.json;\n\n  const rawInstance = String(msgNode.instance || '');\n  const cleanId = rawInstance.replace(/^trx_/, '');\n  const tenantId = cleanId.replace(\n    /^(.{8})(.{4})(.{4})(.{4})(.{12})$/,\n    '$1-$2-$3-$4-$5'\n  );\n\n  let parsedHistory = [];\n  const rawResult = $json.result;\n  if (typeof rawResult === 'string' && rawResult.trim().startsWith('[')) {\n    try {\n      const arr = JSON.parse(rawResult);\n      if (Array.isArray(arr)) {\n        parsedHistory = arr.slice(-20);\n      }\n    } catch (e) {\n      parsedHistory = [];\n    }\n  } else if (Array.isArray(rawResult)) {\n    parsedHistory = rawResult.slice(-20);\n  }\n\n  const phone = String(msgNode.phone ?? '');\n  const contactName = String(msgNode.sender_name || msgNode.name || '');\n\n  return {\n    tenantId,\n    sessionId: rawInstance,\n    message: String(debounceNode.fullMessage ?? ''),\n    metadata: {\n      phoneNumber: phone,\n      contactName,\n      messageId: String(msgNode.messageId ?? msgNode.id ?? ''),\n      timestamp: Number(msgNode.timestamp ?? Date.now())\n    },\n    context: {\n      history: parsedHistory,\n      customer: {\n        id: msgNode.customerId || undefined,\n        name: contactName,\n        phone\n      }\n    }\n  };\n})() }}",
        "options": {}
      },
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.5,
      "position": [
        1184,
        -960
      ],
      "id": "7c35766b-7d2c-4649-88a2-dac80eceff6c",
      "name": "HTTP Request chama api next",
      "retryOnFail": true,
      "waitBetweenTries": 3000
    },
    {
      "parameters": {
        "key": "={{ `chat_history:${$('Mensagem e Conversa').item.json.phone}` }}",
        "options": {}
      },
      "type": "n8n-nodes-redis-extended.redisExtended",
      "typeVersion": 1,
      "position": [
        960,
        -960
      ],
      "id": "f1d8ffb6-050e-4e87-b2f5-857d5c42b72a",
      "name": "Redis Extended",
      "credentials": {
        "redis": {
          "id": "KfWaNBfNcX8Shj6B",
          "name": "Redis account"
        }
      }
    },
    {
      "parameters": {
        "operation": "set",
        "key": "=chat_history:{{ $('Mensagem e Conversa').item.json.phone }}",
        "value": "={{ (() => {\n  const rawPrev = $('Redis Extended').first()?.json?.result;\n  let history = [];\n\n  if (typeof rawPrev === 'string' && rawPrev.trim().startsWith('[')) {\n    try {\n      const parsed = JSON.parse(rawPrev);\n      if (Array.isArray(parsed)) history = parsed;\n    } catch (e) {\n      history = [];\n    }\n  } else if (Array.isArray(rawPrev)) {\n    history = rawPrev;\n  }\n\n  const userMsg = String($('Message Debounce').first()?.json?.fullMessage ?? $('Mensagem e Conversa').first()?.json?.text ?? '');\n  const assistantMsg = String($json?.data?.message?.conversation ?? '');\n  const now = Date.now();\n\n  if (userMsg) {\n    history.push({ role: 'user', content: userMsg, timestamp: now });\n  }\n  if (assistantMsg) {\n    history.push({ role: 'assistant', content: assistantMsg, timestamp: now });\n  }\n\n  return JSON.stringify(history.slice(-20));\n})() }}",
        "expire": true,
        "ttl": 43200
      },
      "type": "n8n-nodes-redis-extended.redisExtended",
      "typeVersion": 1,
      "position": [
        1808,
        -960
      ],
      "id": "cd3f6902-482e-4a6d-87a6-86ce8741ad6f",
      "name": "Redis Extended1",
      "credentials": {
        "redis": {
          "id": "KfWaNBfNcX8Shj6B",
          "name": "Redis account"
        }
      }
    }
  ],
  "connections": {
    "Mensagem e Conversa": {
      "main": [
        [
          {
            "node": "Switch",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Switch": {
      "main": [
        [
          {
            "node": "Switch1",
            "type": "main",
            "index": 0
          }
        ],
        [],
        [
          {
            "node": "Switch1",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Webhook": {
      "main": [
        [
          {
            "node": "Mensagem e Conversa",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Message Debounce": {
      "main": [
        [
          {
            "node": "Redis Extended",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Switch1": {
      "main": [
        [
          {
            "node": "Message Debounce",
            "type": "main",
            "index": 0
          }
        ],
        [
          {
            "node": "Wait",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Obter m dia em base64": {
      "main": [
        [
          {
            "node": "Convert to File",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Wait": {
      "main": [
        [
          {
            "node": "Obter m dia em base64",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Analyze audio": {
      "main": [
        [
          {
            "node": "Message Debounce",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Convert to File": {
      "main": [
        [
          {
            "node": "Analyze audio",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Enviar texto": {
      "main": [
        [
          {
            "node": "Redis Extended1",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "HTTP Request Digitando": {
      "main": [
        [
          {
            "node": "Enviar texto",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "HTTP Request chama api next": {
      "main": [
        [
          {
            "node": "HTTP Request Digitando",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Redis Extended": {
      "main": [
        [
          {
            "node": "HTTP Request chama api next",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  },
  "pinData": {},
  "meta": {
    "templateCredsSetupCompleted": true,
    "instanceId": "65d84259c00121d9e28ec5e1fa1654600afd4f6e4322a121d387b1e0831648ef"
  }
}
```

> **Como importar**: No n8n → Workflows → Import → Cole o JSON acima → Save → Ative o workflow

---

## Fluxo: Gerar Instância Evolution

![Fluxo Gerar Instância Evolution](../public/n8n-fluxo-Gerar%20instancia%20evolution.png)

### O que faz
Workflow auxiliar para **provisionamento automático de instâncias WhatsApp** na Evolution API. Usado no onboarding de novos tenants (marmitarias) para criar a instância, gerar QR Code e configurar webhooks automaticamente.

### Etapas do fluxo
1. **Trigger** - Webhook manual ou HTTP Request com dados do tenant (`tenantId`, `instanceName`)
2. **Criar Instância** - POST `/instance/create` na Evolution API
3. **Configurar Webhook** - POST `/webhook/set` apontando para o webhook do Trin Agent
4. **Gerar QR Code** - GET `/instance/connect` retorna base64 do QR Code
5. **Salvar Credenciais** - Armazena `instanceName`, `apikey`, `webhookUrl` no Supabase (tabela `tenants` ou `whatsapp_instances`)
6. **Notificação** - Envia QR Code por email/Slack para o dono da marmitaria escanear

### Variáveis de ambiente necessárias
```env
EVOLUTION_API_KEY=chave_da_evolution
EVOLUTION_SERVER_URL=http://evolution_api:8080
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=service_role_key
```

---

### JSON do Workflow: Gerar Instância Evolution

```json
{
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": "gerar-instancia",
        "responseMode": "responseNode",
        "options": {}
      },
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 2.2,
      "position": [
        -96,
        176
      ],
      "id": "73b35dde-94bc-4f8b-aed5-c559a0764f69",
      "name": "Webhook",
      "webhookId": "02f9695d-db72-4a38-ab70-9adfa244e06e"
    },
    {
      "parameters": {
        "method": "POST",
        "url": "http://evolution_api:8080/instance/create",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            {
              "name": "apikey",
              "value": "veStyZUDVQJCYBmuC2MJTicHmXetd85C"
            }
          ]
        },
        "sendBody": true,
        "specifyBody": "json",
        "jsonBody": "={\n  \"instanceName\": \"{{ $json.body.instanceName }}\",\n  \"integration\": \"WHATSAPP-BAILEYS\",\n  \"qrcode\": true,\n  \"groupsIgnore\": true,\n  \"webhook\": {\n    \"url\": \"http://host.docker.internal:5678/webhook/a8b1e962-2b72-473f-aa28-900e002a8a8d\",\n    \"byEvents\": false,\n    \"base64\": true,\n    \"events\": [\n      \"MESSAGES_UPSERT\"\n    ]\n  },\n  \"settings\": {\n    \"groupsIgnore\": true\n  }\n}",
        "options": {}
      },
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.5,
      "position": [
        96,
        176
      ],
      "id": "3e34bf34-507b-49c3-af34-f365d511a4e2",
      "name": "HTTP Request",
      "onError": "continueErrorOutput"
    },
    {
      "parameters": {
        "respondWith": "json",
        "responseBody": "={\n  \"success\": true,\n  \"instanceName\":\"{{ $json.instance.instanceName }}\",\n  \"status\":\"{{ $json.instance.status === 'connecting' ? 'qr_pending' : ($json.instance.status === 'open' ? 'connected' : $json.instance.status) }}\",\n  \"qrCode\":\"{{ $('HTTP Request').item.json.qrcode.base64 }}\"\n}",
        "options": {}
      },
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1.5,
      "position": [
        304,
        64
      ],
      "id": "246892e9-cd2d-4c03-b85f-dcb9435a1b1e",
      "name": "Respond to Webhook"
    },
    {
      "parameters": {
        "url": "={{ 'http://evolution_api:8080/instance/connect/' + $('Webhook').first().json.body.instanceName }}",
        "sendHeaders": true,
        "headerParameters": {
          "parameters": [
            {
              "name": "apikey",
              "value": "veStyZUDVQJCYBmuC2MJTicHmXetd85C"
            }
          ]
        },
        "options": {}
      },
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4.5,
      "position": [
        688,
        192
      ],
      "id": "5933e8ee-9569-4997-a928-8b993c87cc90",
      "name": "HTTP Request2",
      "onError": "continueErrorOutput"
    },
    {
      "parameters": {
        "respondWith": "json",
        "responseBody": "={{ ({ success: true, instanceName: $('Webhook').first().json.body.instanceName, status: 'qr_pending', qrCode: $json.base64 }) }}",
        "options": {}
      },
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1.5,
      "position": [
        912,
        176
      ],
      "id": "bc1c0318-5265-49c5-845e-a2ad281fc923",
      "name": "Respond to Webhook1"
    },
    {
      "parameters": {
        "conditions": {
          "options": {
            "caseSensitive": true,
            "leftValue": "",
            "typeValidation": "strict",
            "version": 4
          },
          "conditions": [
            {
              "id": "30145100-8261-4f16-8b40-8964e4ba42d7",
              "leftValue": "={{ $json.body.action }}",
              "rightValue": "reconnect",
              "operator": {
                "type": "string",
                "operation": "equals",
                "name": "filter.operator.equals"
              }
            }
          ],
          "combinator": "and"
        },
        "options": {}
      },
      "type": "n8n-nodes-base.if",
      "typeVersion": 2.4,
      "position": [
        464,
        64
      ],
      "id": "13be584b-2e5b-4eba-825a-348d87cf8c74",
      "name": "If"
    }
  ],
  "connections": {
    "Webhook": {
      "main": [
        [
          {
            "node": "HTTP Request",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "HTTP Request": {
      "main": [
        [
          {
            "node": "Respond to Webhook",
            "type": "main",
            "index": 0
          }
        ],
        [
          {
            "node": "HTTP Request2",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Respond to Webhook": {
      "main": [
        [
          {
            "node": "If",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "HTTP Request2": {
      "main": [
        [
          {
            "node": "Respond to Webhook1",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "If": {
      "main": [
        [
          {
            "node": "HTTP Request2",
            "type": "main",
            "index": 0
          }
        ],
        [
          {
            "node": "HTTP Request2",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  },
  "pinData": {},
  "meta": {
    "instanceId": "65d84259c00121d9e28ec5e1fa1654600afd4f6e4322a121d387b1e0831648ef"
  }
}
```

> **Como importar**: No n8n → Workflows → Import → Cole o JSON acima → Save → Ative o workflow

---

## Estrutura de Pastas Sugerida no n8n

```
Workflows/
├── 🤖 Atendimento/
│   ├── Trin Agent - Atendimento IA (PRINCIPAL)
│   └── Trin Agent - Fallback/Handoff Humano
├── ⚙️ Provisionamento/
│   ├── Gerar Instância Evolution
│   ├── Configurar Webhook Instância
│   └── Deletar Instância Evolution
├── 📊 Monitoramento/
│   ├── Health Check Agente IA
│   ├── Métricas Diárias Atendimento
│   └── Alertas Erros Críticos
└── 🔧 Utilitários/
    ├── Limpar Sessões Antigas Redis
    └── Sincronizar Cardápio Supabase → Cache
```

---

## Boas Práticas no Marmix

| Prática | Descrição |
|---------|-----------|
| **Um workflow por responsabilidade** | Separe atendimento, provisionamento, monitoramento |
| **Variáveis de ambiente** | Nunca hardcode secrets; use `$env.VARIAVEL` nos nós |
| **Error Workflow** | Configure workflow de erro global para alertas no Slack/Email |
| **Versionamento** | Exporte JSONs versionados no Git (pasta `docs/n8n-workflows/`) |
| **Nomenclatura** | `Marmix - [Módulo] - [Ação]` (ex: `Marmix - Atendimento - Trin Agent`) |
| **Testes** | Use "Execute Workflow" com dados mock antes de ativar |
| **Logs** | Ative "Save Execution Progress" para debug de produção |

---

## Links Úteis

- [Documentação oficial n8n](https://docs.n8n.io/)
- [Referência de nós](https://docs.n8n.io/integrations/)
- [Auto-hospedagem Docker](https://docs.n8n.io/hosting/installation/docker/)
- [Webhooks](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/)
- [Expressões e código](https://docs.n8n.io/code/expressions/)
- [Evolution API Docs](https://doc.evolution-api.com/)
