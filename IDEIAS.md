# Ideias para o Wanwan

**Origem:** conversa com uma pessoa que não encontra um bom app de acompanhamento alimentar e não confia no destino dos próprios dados.

> São ideias para explorar, não requisitos fechados. Parte delas foi "pensada em voz alta".

> Documento versionado e público: não incluir dados pessoais de terceiros.

---

## As dores

- **Não há um app de acompanhamento que atenda bem.**
- **Falta confiança sobre os dados:** para onde vão?
- **Números demais podem fazer mal.** Ver calorias o tempo todo deixa a pessoa "meio noiada".
- **O app fala uma língua diferente do plano.** O plano da pessoa usa colheres e unidades, não gramas.
- **Registrar não pode dar trabalho.** Mais detalhe significa mais coisa para preencher.

## Princípios

1. **A pessoa escolhe o que vê.** Informações que podem afetar o psicológico têm opção de ligar e desligar.
2. **Registrar precisa ser simples.** O uso básico não exige pesar, calcular nem detalhar.
3. **Seguir o jeito do plano.** Se ele diz "2 colheres", o app trabalha com "2 colheres".
4. **Detalhe é opcional.** Quem quiser mais precisão ativa; quem não quiser não é obrigado.

---

## Ideias

### 1. Ligar e desligar calorias e gramas ✅ *implementado em 01/12/2026*

Permitir esconder **calorias** e **quantidades em gramas**, mostrando o plano em medidas caseiras (colher, unidade etc.).

- Calorias não são sempre inúteis: ajudam, por exemplo, a saber se algo **cabe na quantidade de sobremesa ou de lanche**. Por isso a ideia é poder desativar, não remover.
- **Como ficou (01/12/2026):** dois interruptores no Perfil — esconder calorias e esconder gramas. Vale em hoje, plano, resumos, busca de alimentos e chat (o modelo recebe os dados sem os números escondidos).
- **Busca de alimentos (resolvido):** com gramas escondidas, a lista de resultados não mostra mais a base `100 g` (nem os kcal, que só fazem sentido com ela); a prévia em kcal aparece depois que a pessoa digita a quantidade, que segue em gramas porque é assim que se digita. O seletor de **substituição** na tela Hoje também ignorava `hideKcal`/`hideGrams` e passou a respeitá-los.

### 2. Marcar se a refeição foi feita certo ✅ *implementado em 01/12/2026*

Marcar apenas se **fez ou não a refeição conforme o plano**, sem detalhar quantidades.

- Segundo a pessoa, só isso **já atende bem**.
- **Como ficou (01/12/2026):** cada refeição na tela Hoje tem "Fiz a refeição" e "Pulei", que marcam todos os itens de uma vez, com "Desfazer". A marcação item por item continua igual para quem quiser detalhe.

### 3. Checklist com as opções da refeição ✅ *implementado em 01/12/2026*

Mostrar as opções que o plano oferece (por exemplo, para o almoço) e a pessoa **dar check no que comeu**.

- Surgiu como forma de ter mais detalhe **sem precisar digitar**.
- **Como ficou (01/12/2026):** a opção virou uma coisa da refeição, não um texto: **"Adicionar opção"** cria a próxima ("Opção 1", "Opção 2", "Opção 3"…) na ordem, sem digitar nome. Remover uma opção apaga os itens dela e renumera as seguintes; cada item pode ser movido com **"mudar de opção"**. A tela Hoje agrupa por opção, cada uma com **"Comi esta opção"** e o kcal da opção, e a aderência do dia conta só a opção usada — comer a opção 2 não deixa o almoço em 33%. O chat entende "comi a opção 2 do almoço".
- **Importação de planilha com opções (20/12/2026):** coluna opcional **"Opção"** (`Opção 1`, `2`, `Base`/`Sempre`/`-` para itens que valem sempre). Célula vazia ou mesclada herda a opção da linha anterior da mesma refeição; sem a coluna, nada muda. Números com lacunas (1 e 3) são renumerados para 1..n. A IA de fallback agora mantém todas as alternativas em vez de só a primeira.
- **Falta:** validar com uma planilha real de nutricionista (o formato exato das opções ainda não foi visto).

### 4. Aderência parcial por macronutriente 🔭 *explorar depois*

Comparar o que foi comido com o plano, separando por grupo. O almoço parece o caso mais fácil.

| Situação | Exemplo | Resultado |
|---|---|---|
| Igual ao plano | 2 colheres de arroz, 1 de feijão, 3 de carne e legumes à vontade | 100% do almoço |
| Diferença em um grupo | 4 colheres de arroz e o resto certo | Só o carboidrato sai do plano; o almoço ficaria com algo como 70% |

- O **70% é só ilustrativo**. A regra de cálculo não foi definida.
- O plano precisa aceitar itens **"à vontade"**, sem quantidade fixa.
- **Ressalva levantada na conversa:** complica a programação e também o **preenchimento**.

### 5. Base ampliada com Open Food Facts (busca, foto e código de barras) 🔭 *explorar depois*

Integrar com a [Open Food Facts](https://br.openfoodfacts.org/) — banco aberto e colaborativo de alimentos, com **API gratuita e sem chave obrigatória** — para ampliar a cobertura além da TACO e agilizar o registro.

- **Buscar novos alimentos:** a base é muito maior que a TACO e cobre **produtos industrializados/embalados** (que hoje quase sempre caem em "estimativa da IA" no chat).
- **Identificar por foto:** tirar foto do alimento/prato para sugerir o registro. Já há lastro no código para isso (tabela `food_photos` da Fase 2 e `LLM_VISION_MODEL` reservado no `.env`).
- **Ler código de barras:** escanear a embalagem e puxar os dados do rótulo direto (a busca por código de barras é nativa da API).
- **Hoje no app:** a base é a TACO (591 alimentos) + alimentos personalizados; a busca já existe em `/api/foods/search`. Foto e código de barras ainda não existem.

> **Atenção:** os dados da Open Food Facts são **colaborativos** (qualidade varia; os valores vêm do rótulo e podem ter erros ou lacunas). Vale confirmar/editar antes de registrar, e decidir como isso conversa com a promessa de privacidade do app (não há envio de dados pessoais, mas a fonte é terceira).

---

## Ordem sugerida

*Proposta de organização; as etapas 1–3 foram feitas em 01/12/2026.*

| Etapa | Ideia | Motivo | Status |
|---|---|---|---|
| 1 | Marcar a refeição inteira (ideia 2) | Já atende bem e simplifica o uso | Feito em 01/12/2026 |
| 2 | Ligar e desligar calorias e gramas (ideia 1) | Trata o incômodo com os números | Feito em 01/12/2026 |
| 3 | Checklist de opções (ideia 3) | Dá mais detalhe com pouco esforço | Feito em 01/12/2026 |
| 4 | Aderência por macronutriente (ideia 4) | É a mais complexa; validar antes se vale o esforço | A explorar |

As etapas 1 e 2 tinham prioridade parecida. A ideia 1 veio primeiro porque os números eram o que mais afastava do uso.

## Pontos de atenção

*Observações da análise do app; não vieram da conversa.*

- **Esconder calorias precisa valer no app todo:** tela de hoje, plano, painéis de dia, semana e mês, busca de alimentos e chat (respostas e confirmações). Um número que escapa anula a opção. Vale incluir as metas e os macros em gramas.
- **Aderência atual:** é a proporção de itens do plano marcados como comidos **ou substituídos**. Ela não considera a quantidade, e qualquer substituição conta como cumprida. Isso precisa ser revisto para as ideias 2 e 4.
- **Privacidade precisa ser visível.** Segundo o README, a IA usa apenas provedores com retenção zero de dados, a conversa do chat não é salva no servidor e é possível exportar os dados ou excluir a conta. Porém, os registros ficam em um banco na nuvem (Neon), e o uso da IA envia informações a um serviço externo (OpenRouter). Sugestões:
  - uma tela em linguagem simples explicando o que é guardado, onde e o que vai para a IA;
  - uma opção para usar o app com a IA desligada.
- **Privacidade, status em 01/12/2026:** a tela `/privacidade` existe, ainda como rascunho com notas de revisão (revisão jurídica humana pendente), e o cadastro/consentimento passaram a exigir o aceite de uma versão do texto (`consent_version`), com tela própria para contas antigas. O app **não está hospedado**; o repositório é público apenas como código. **Falta:** decidir quando publicar a página, fazer a revisão jurídica e criar a opção de usar o app com a IA desligada.

## Perguntas respondidas

- Calorias e gramas têm um botão único ou dois separados? **Dois interruptores separados.**
- Elas vêm ligadas ou desligadas por padrão? **Os números aparecem por padrão** (esconder é opcional).

## Perguntas em aberto

- É possível ver as calorias só quando quiser, como no caso da sobremesa ou do lanche?
- Na marcação da refeição basta "fiz" ou "não fiz", ou é preciso um "fiz em parte"?
- Que outros indicadores podem afetar o psicológico e precisam de opção para desligar (peso, sequência de dias, percentual de aderência, melhor e pior dia)?
- O que mais é preciso saber sobre os dados para confiar no app?

## Próximo passo

- [ ] Receber da pessoa a lista completa do que **gostaria de ter ou sente falta** no controle alimentar, incluindo as opções de ligar e desligar que afetam o psicológico. Foi combinado que não há pressa.
