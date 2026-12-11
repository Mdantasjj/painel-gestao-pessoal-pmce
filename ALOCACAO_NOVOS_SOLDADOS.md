# Comparação de alocação dos novos soldados

A seção abaixo do ticker preserva a necessidade publicada em 10/11/2026: **1.644 PMs**, em 53 unidades (34 BPMs e 19 especializadas). A interface foi incluída em 11/12/2026 e passou a apresentar o lote de classificação registrado em 04/12/2026, com impacto projetado e apresentação efetiva ainda a confirmar.

## Lote de classificação registrado

Fonte local: MOVIMENTAÇÕES ATUAL GESTÃO - 2025-2026.xlsx, SHA-256 5441d7c489e2cf99d8b1032e36661f16a5daf20381c875c78209af5b844d6cb4. A fonte nominal não é publicada.

Recorte: linhas 4229 a 5719, modalidade CLASSIFICAÇÃO, data 04/12/2026, graduação registrada AL-SD PM, origem COGEIC/CAL, BCG 224, Nota 1378. Foram conferidos 1.491 identificadores distintos, sem duplicidade no lote, e 34 batalhões de destino. A contagem foi confrontada com o XML do XLSX. Somente totais por batalhão são publicados.

O status `classified` registra a classificação, sem afirmar apresentação efetiva. O resultado é uma projeção que considera todos os classificados disponíveis nos destinos. Não foram acrescentados os 1.491 ao relatório de ativos de 10/12/2026, nem utilizados os cenários anteriores de 1.551 ou 2.085. O lote é descontado uma única vez da necessidade-base preservada.

Conciliação: 1.471 PMs de necessidade territorial anterior; 1.491 classificados; 1.155 de necessidade atendida; 316 de necessidade territorial restante; 336 destinados acima da necessidade-base dos respectivos batalhões, sem compensação entre unidades. As especializadas mantêm 173, totalizando **489 PMs de necessidade projetada** e redução de 70,3% sobre os 1.644 anteriores. Os 336 não representam disponibilidade para transferência.

CRPMs (antes / classificados / depois): 1º 233/372/0; 2º 129/197/0; 3º 176/152/27; 4º 285/134/151; 5º 191/284/0; 6º 173/206/0; 7º 119/88/31; 8º 165/58/107.

O card situacional superior destaca 489 PMs de necessidade projetada, com 1.644 PMs identificados como ANTES e composição 316 BPMs + 173 especializadas. O valor é derivado do mesmo cálculo da seção de comparação. O detalhamento abre com a projeção e identifica os quadros históricos como referência anterior. A base de cálculo de 1.644, os demais estudos e o ticker não são alterados.

## Base preservada

`allocation-data.js` contém uma fotografia agregada por unidade, com a necessidade anterior e o grupo territorial. A base é congelada em memória e identificada por `necessidade-20261110`. Atualizações de outras bases não devem sobrescrever essa fotografia. Os quatro indicadores existentes, o ticker e suas memórias de cálculo mantêm seus dados.

Os grupos da nova comparação incluem somente os BPMs efetivamente vinculados aos CRPMs: Capital 424, Metropolitana 302, Norte 295 e Sul 450 PMs. As especializadas somam 173 PMs em grupo próprio. A comparação não reproduz o rateio proporcional das especializadas usado nos cards regionais do detalhamento anterior; esse rateio não comprova a lotação territorial das unidades especializadas.

## Inclusão da próxima base

Cadastrar em `batches` apenas totais agregados por unidade. Não cadastrar nomes de pessoas, matrículas, NUPs ou linhas individuais. O identificador da unidade deve corresponder a um `baseline.units[].id`.

Cada lote tem:
- `id`: identificador único e estável;
- `label`: descrição pública curta;
- `date`: data de referência no formato AAAA-MM-DD, em ordem cronológica;
- `baselineId`: `necessidade-20261110`;
- `status`: `planned`, `classified` (classificação registrada; impacto projetado) ou `confirmed` (alocação efetivamente confirmada);
- `records`: lista de objetos com somente `unitId` e `received` (inteiro não negativo).

Os lotes são **incrementais**. Se a nova planilha trouxer valores acumulados, conciliar os registros e incluir apenas o acréscimo ainda não contado. Uma retificação deve corrigir o lote original, em vez de cadastrar novamente o mesmo reforço. Antes da publicação, conferir origem, quantidade, apresentação efetiva e eventual inclusão anterior nos saldos SAPM. A validação de IDs não detecta repetição de pessoas entre arquivos de origem; essa conferência ocorre localmente, antes de agregar.

Lotes planejados não alteram os resultados. O seletor exibe lotes classificados ou confirmados e o resultado acumulado até o lote escolhido. Se houver lote classificado no recorte, o resultado é identificado como projetado. Sem lote classificado ou confirmado, recebido, depois e percentual são desconhecidos (`—`), nunca zero. Unidades omitidas em um lote recebem zero naquele lote; publicar somente lotes previamente conciliados e completos. A confirmação de apresentação deve atualizar o status do lote original, sem cadastrar novamente as mesmas pessoas.

## Cálculo

Para cada unidade:
- recebidos = soma dos classificados ou reforços confirmados até o lote selecionado; se houver classificação sem apresentação confirmada, o resultado é projetado;
- necessidade depois = máximo(0, necessidade anterior − recebidos);
- reforço além da necessidade = máximo(0, recebidos − necessidade anterior).

Somar os resultados por unidade para chegar aos grupos e ao consolidado. Não compensar uma unidade com excedente de outra. Redução percentual = (necessidade anterior − necessidade depois) / necessidade anterior × 100.

Unidades novas, alterações metodológicas ou necessidades adicionais exigem uma conciliação própria; não atribuir a elas silenciosamente necessidade zero. O validador rejeita unidades desconhecidas, lotes de outra referência, IDs repetidos, unidades duplicadas no mesmo lote, datas inválidas e campos adicionais.

## Verificação

Executar:
```
node tests/validate_personnel_accounting.js
node tests/validate_allocation_comparison.js
```

Conferir visualmente as opções Antes, Depois e Comparar, a tabela por unidade e a versão para celular. Após atualizar a base de alocação, incrementar a versão do recurso no `index.html` para evitar cache antigo. Os documentos de antes e depois das atualizações anteriores continuam fora desta funcionalidade.


## Organização visual compacta — 11/12/2026

Aplicada a prévia aprovada: cabeçalho compacto, quatro cards em uma linha no desktop, faixa regional fixa e uma única área de distribuição. As abas Por região, Por CRPM e Por batalhão exibem uma visão de cada vez e aceitam navegação por setas, Home e End. Metodologia e fontes iniciam recolhidas. Não há segundo conjunto de quatro cards no painel inicial.

O card principal mostra 489 PMs, Antes: 1.644 PMs e redução projetada de 70,3%. A visão regional compara os números anteriores e projetados e destaca a variação da necessidade; o lote de 1.491 aparece no contexto. Os 336 acima da necessidade-base permanecem nas tabelas e na metodologia. Ganhos de efetivo e reduções da necessidade usam verde; perdas de efetivo e aumentos da necessidade usam vermelho; ausência de alteração usa cinza, sempre com sinais e rótulos.

Nenhum dado de origem, necessidade-base, classificação ou critério de cálculo foi alterado pela reorganização. A fonte nominal não é publicada.
