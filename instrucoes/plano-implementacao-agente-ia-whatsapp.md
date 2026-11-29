# Plano de implementação: agente de IA para WhatsApp

## Objetivo

Implementar, de forma modular e incremental, um atendimento de clientes pelo WhatsApp usando Evolution API, n8n, Next.js, Gemini, Supabase e Redis. O agente deve respeitar as configurações de cada empresa, consultar dados confiáveis de produtos e clientes, preservar contexto temporário e parar quando o atendimento for transferido para uma pessoa.

Este documento é um plano e um prompt de execução futura. **Nenhuma etapa abaixo foi executada por este documento.**

## Regras obrigatórias

- Não apagar, reinicializar ou recriar tabelas existentes. Usar migrations incrementais.
- Não modificar nem interromper o fluxo de criação/reconexão de instâncias WhatsApp que já funciona.
- Criar o atendimento em módulos e workflows separados.
- Não publicar nem alterar um workflow n8n ativo sem autorização explícita.
- Não colocar tokens, API keys, segredos, QR Codes ou conteúdo integral de conversas em código, logs ou documentação.
- Nunca confiar em `tenantId`, papel, prompt ou permissão enviados pelo webhook. Resolver a empresa no servidor pela instância e pelo banco.
- Não permitir que a IA execute SQL ou altere o banco diretamente. Toda ação deve passar por serviço de backend validado e autorizado.
- Antes de alterar código Next.js, ler os guias pertinentes existentes em `node_modules/next/dist/docs/`, conforme a versão instalada no repositório.
- Não ampliar o escopo para corrigir problemas não relacionados.

## Estado inicial observado

Revalidar estes pontos no início da execução, pois o código pode mudar:

- `libs/ia/gemini.js` contém um helper inicial para chamar o Gemini com prompt, histórico e saída JSON, mas ainda não existe fluxo de atendimento integrado.
- `libs/redis/ratelimit.js` usa Upstash para rate limiting. O Redis do Docker Compose está configurado para a Evolution; não deve ser presumido como Redis da aplicação.
- `app/api/integrations/whatsapp/route.js` administra a conexão WhatsApp. Não é um endpoint de mensagens/atendimento.
- `supabase.sql` contém perfis e conexões WhatsApp; não contém atualmente catálogo, clientes, endereços, pedidos, prompts ou horários de atendimento.
- O workflow n8n fornecido contém normalização inicial de mensagens, porém há saídas sem conexão e um caminho administrativo de áudio. Ele deve ser avaliado antes de qualquer reaproveitamento.
- `README.md` pode descrever módulos de agente que não estejam presentes no checkout. Confirmar os arquivos reais antes de implementar.

## Requisitos funcionais

### Atendimento e conversas

1. Receber eventos de mensagem da Evolution pelo workflow n8n.
2. Normalizar instância, conversa, telefone, `fromMe`, tipo/conteúdo da mensagem e identificador único da mensagem.
3. Ignorar eventos que não sejam mensagens elegíveis e impedir que mensagens enviadas pelo próprio negócio iniciem uma resposta da IA.
4. Deduplicar mensagens repetidas e preservar a ordem das mensagens da mesma conversa.
5. Resolver o tenant pela instância WhatsApp no banco, sem confiar em identificadores enviados pelo chamador.
6. Verificar horário de atendimento e estado de transferência humana antes de chamar o Gemini.
7. Carregar somente o contexto necessário daquele tenant: instruções ativas, dados do cliente e produtos relevantes/disponíveis.
8. Retornar ao n8n uma decisão estruturada, por exemplo: responder, não responder ou transferir. O n8n só deve enviar pela Evolution quando a decisão for responder.
9. Em uma transferência humana, pausar respostas automáticas por **1 hora**. A memória da conversa permanece com TTL separado de **23 horas**.
10. Mensagens enviadas manualmente durante a pausa não podem disparar uma resposta da IA. Se forem recebidas pelo webhook, podem ser adicionadas ao histórico como mensagem humana, sem chamar o modelo.

### Produtos e instruções da empresa

Planejar uma página administrativa de cadastro/listagem com:

- Nome, descrição, imagem, categoria e preço.
- Unidade de medida e quantidade/peso, para permitir itens como pizza, espetinho e ração.
- Estado do produto: disponível, indisponível ou arquivado.
- Controle de estoque opcional por produto e quantidade de estoque quando ativado.
- Campo inteiro `z_index`, conforme solicitado. Confirmar antes da implementação se representa camada visual CSS; se for ordenação de listagem, manter também um campo de ordenação próprio.
- Variações (por exemplo, tamanho/embalagem) quando houver preços, unidades ou estoque diferentes entre opções.
- Instrução específica de produtos configurável pelo administrador. Instruções futuras de outras páginas devem poder ser cadastradas por escopo, sem embutir prompts no código.

Imagens devem ser armazenadas no Supabase Storage, com caminhos isolados por tenant e validação de tipo/tamanho. Não enviar imagens em base64 nos prompts.

### Clientes e endereços

- Criar ou atualizar o cliente na primeira mensagem elegível.
- Normalizar o telefone para E.164.
- Aplicar unicidade por empresa, recomendada como `unique (admin_id, phone_e164)`, em vez de unicidade global.
- Nome, foto, e-mail e dados adicionais devem ser opcionais quando a origem não os fornecer.
- Manter endereços em tabela separada, permitindo vários endereços por cliente, rótulo, endereço estruturado, instruções de entrega e indicação de endereço padrão.
- Toda consulta e alteração deve verificar o tenant proprietário.

### Prompts e horários

- Armazenar configurações por tenant e carregá-las do servidor, nunca do payload recebido.
- Permitir instruções por escopo, como geral, produtos e pedidos, com possibilidade de instrução específica por produto ou categoria.
- Registrar quem alterou as instruções e quando; restringir a edição ao administrador autorizado.
- Configurar fuso horário e horários por dia da semana, além de exceções/feriados se necessário.
- O comportamento fora do horário precisa ser configurável e definido antes da implementação: não responder, responder com aviso configurado ou aguardar o próximo horário.

### Comandos e ações administrativas

- Comandos administrativos pertencem a um canal separado e protegido, não ao fluxo de atendimento ao cliente.
- Validar identidade e permissão do administrador no servidor.
- Para criar reuniões, editar produtos ou outras ações futuras, usar ferramentas determinísticas com schemas validados.
- A IA pode interpretar a solicitação, mas não pode executar alterações diretamente.
- Confirmar com o usuário antes de ações que gravem pedidos, alterem dados ou tenham efeito externo.
- Não implementar ações de reuniões/produtos antes de confirmar suas tabelas, permissões e regras de negócio.

## Arquitetura proposta

Os nomes abaixo são sugestões; seguir os padrões reais do repositório depois de revalidá-lo.

```text
app/api/agente/atendimento/route.js
app/api/agente/admin/...                 # canal distinto e protegido
modules/agente/evolution/                # schema e normalização do webhook
modules/agente/atendimento/              # orquestração do atendimento
modules/agente/memoria/                  # histórico e estado de pausa no Redis
modules/agente/prompts/                  # composição de instruções confiáveis
modules/produtos/                        # schemas, repositório, serviços e UI
modules/clientes/                        # schemas, repositório, serviços e UI
libs/ia/gemini.js                        # cliente reutilizável e validado
libs/redis/                              # cliente Redis compartilhado, se adequado
supabase/migrations/                     # mudanças incrementais de banco
```

Fluxo de mensagens:

```text
Evolution API
  -> workflow de atendimento no n8n
  -> validação/normalização e roteamento
  -> endpoint interno do Next.js
  -> tenant, cliente, horário, pausa, contexto e memória
  -> Gemini com saída estruturada
  -> decisão retornada ao n8n
  -> Evolution somente para decisões que permitem resposta
```

Não reutilizar o workflow de criação/reconexão de instância para esse fluxo. Usar credenciais do n8n e segredo servidor-a-servidor dedicado; não confiar em `body.apikey` como autenticação do endpoint Next.js.

## Modelo de dados a projetar

Criar migrations revisáveis, com chaves e políticas RLS por `admin_id`/tenant. Ajustar nomes e tipos depois de comparar com o schema ativo do Supabase.

1. **Categorias de produto**: tenant, nome e estado.
2. **Produtos**: tenant, categoria, nome, descrição, referência da imagem, preço, unidade, peso/quantidade, estado, `track_stock`, quantidade em estoque, `z_index` e timestamps.
3. **Variações de produto**, se opções como tamanho/embalagem alterarem preço, unidade ou estoque.
4. **Instruções do agente**: tenant, escopo, conteúdo, ativo, versão/autor e, opcionalmente, vínculo a produto/categoria.
5. **Configurações e horários**: tenant, timezone, janelas semanais e comportamento fora do horário.
6. **Clientes**: tenant, telefone E.164 único dentro do tenant, nome e dados de perfil opcionais.
7. **Endereços de clientes**: cliente/tenant, rótulo, campos de endereço, instruções e endereço padrão.
8. **Pedidos e itens**: etapa posterior, com preço/unidade copiados no momento da compra e validação de estoque.

O histórico de conversa e a pausa temporária podem começar no Redis. Se surgir requisito de auditoria ou retenção maior, projetar armazenamento persistente separadamente, sem transformar o TTL de conversa em retenção permanente por acidente.

## Etapas de execução e critérios de aceite

### Etapa 0 — Revalidar o repositório e os contratos

- Confirmar arquivos, rotas, versão do Next.js, schema ativo do Supabase e workflow n8n atual.
- Ler a documentação Next.js pertinente em `node_modules/next/dist/docs/` antes de implementar qualquer rota ou componente.
- Registrar decisões para `z_index`, variações, fuso/horários, comportamento fora do horário e quais eventos de mídia entram na primeira versão.

**Aceite:** escopo e contratos documentados; nenhum fluxo ativo alterado.

### Etapa 1 — Migrations e permissões

- Criar migrations incrementais para as entidades aprovadas.
- Definir índices, constraints, FKs, timestamps e RLS para isolamento por tenant.
- Validar upload de imagens e permissões do Storage.
- Não usar o script de reset nem remover dados existentes.

**Aceite:** migrations executam em ambiente de teste e consultas entre tenants são bloqueadas.

### Etapa 2 — CRUD administrativo

- Implementar páginas de categorias/produtos, imagens, estoque, disponibilidade e instruções de produto.
- Implementar clientes e endereços conforme a prioridade definida.
- Proteger telas e APIs para administradores do tenant.

**Aceite:** criação/edição/listagem funciona; estoque desligado não impede venda; produto de outro tenant não fica visível.

### Etapa 3 — Configurações do agente

- Implementar prompt geral e escopos adicionais.
- Implementar horários, timezone e comportamento fora do expediente.
- Resolver instruções do banco no backend, com validação e limites de tamanho.

**Aceite:** alterações de configuração afetam somente o tenant e escopo corretos.

### Etapa 4 — Redis e Gemini

- Reutilizar Upstash para a aplicação ou documentar a decisão de infraestrutura antes de criar outra conexão Redis.
- Isolar chaves por tenant, instância e conversa.
- TTL do histórico: 23 horas; TTL da pausa humana: 1 hora.
- Validar formato e tamanho do histórico, deduplicar `msg_id` e proteger concorrência/ordem por conversa.
- Validar resposta Gemini conforme schema; remover logs de conteúdo privado.

**Aceite:** contexto de conversas e tenants não se mistura; estados expiram conforme seus TTLs.

### Etapa 5 — Endpoint Next.js e workflow n8n

- Criar endpoint interno de atendimento com autenticação servidor-a-servidor.
- Normalizar somente eventos suportados e resolver tenant pela instância.
- Separar inbound de outbound; `fromMe=true` não inicia geração de resposta.
- Conectar debounce/serialização de mensagens de forma testável.
- Criar workflow de atendimento separado, primeiro em modo de teste, sem editar/publicar o workflow de conexão.

**Aceite:** cada mensagem elegível produz no máximo uma resposta; mensagem própria, evento duplicado, tenant desconhecido ou chamada não autorizada não geram envio.

### Etapa 6 — Catálogo no contexto e transferência humana

- Buscar produtos disponíveis e relevantes ao texto; confirmar preço e estoque no banco.
- Respeitar horário e pausa antes de chamar Gemini.
- Ao detectar pedido de pessoa real, registrar transferência e não enviar novas respostas automáticas durante uma hora.

**Aceite:** Gemini não inventa preço/estoque; durante pausa ou fora da janela a política configurada é respeitada.

### Etapa 7 — Pedidos e ações futuras

- Projetar pedidos/itens e ferramentas de servidor somente após aprovar regras de negócio.
- Validar produto, preço, estoque, cliente/endereço e tenant no instante da gravação.
- Exigir confirmação antes de gravar ou executar ação externa.

**Aceite:** entradas inválidas ou não autorizadas não causam alteração; gravações são idempotentes e testadas.

### Etapa 8 — Testes e publicação gradual

- Adicionar testes para schemas, normalização, autorização, isolamento, duplicidade, memória, pausa, horários, prompts e respostas do Gemini.
- Testar integração com mocks e workflow de teste antes de qualquer publicação.
- Revisar logs para garantir que não contenham API keys, prompts ou dados pessoais desnecessários.
- Documentar env vars sem valores secretos e procedimento de rollback.

**Aceite:** testes direcionados, lint e build passam; produção só é alterada após aprovação explícita.

## Prompt para execução futura

Copie o texto abaixo ao iniciar a implementação:

> Implemente o plano em `instrucoes/plano-implementacao-agente-ia-whatsapp.md`, seguindo as etapas em ordem e entregando código funcional, testes e migrations incrementais.
>
> Antes de editar, inspecione o estado atual do repositório, os fluxos n8n relacionados e o schema ativo conhecido. Confirme os arquivos existentes: não presuma que módulos descritos em documentação antiga estão no checkout. Antes de escrever código Next.js, leia os guias relevantes em `node_modules/next/dist/docs/` para a versão instalada.
>
> Preserve tudo que já funciona, especialmente o fluxo de criação/reconexão WhatsApp. Não faça reset de banco, não remova dados, não publique nem altere workflows ativos e não faça chamadas reais que enviem mensagens ou executem ações sem autorização explícita.
>
> Use a arquitetura e padrões já existentes. Mantenha atendimento de clientes separado do canal administrativo. Derive o tenant de dados confiáveis no servidor, valide payloads com schemas, proteja endpoints internos, use Redis com chaves isoladas e os TTLs definidos neste plano, e não exponha segredos ou conteúdo de conversa em logs.
>
> A IA não pode executar SQL nem alterar dados diretamente. Implemente ações por serviços determinísticos, com autorização, validação, idempotência e confirmação quando houver efeitos. Não invente schema de reuniões, pedidos ou outras tabelas sem inspecionar e confirmar requisitos.
>
> Se uma decisão em aberto impedir uma implementação segura — especialmente significado de `z_index`, variações, política fora do horário ou mudanças em workflow ativo — pare e pergunte antes de assumir. Faça mudanças cirúrgicas, não corrija problemas alheios ao escopo, atualize documentação diretamente relacionada e rode os testes/lint/build mais específicos para cada etapa. No final, informe arquivos alterados, decisões assumidas e validações executadas.
