# Comparação de alocação dos novos soldados

## Projeção revisada em 22/12/2026

A relação de janeiro a novembro acrescenta 26 pedidos à anterior. Os 15 dos BPMs e os cinco das especializadas entram na revisão por unidade. Os seis de outras OPMs entram somente no estudo de perdas. A atualização não altera o relatório de ativos.

A revisão recalcula a necessidade de cada unidade com os pedidos novos, mantendo os demais componentes da pesquisa original. O saldo anterior do 31º BPM absorve um pedido. Os outros 19 aumentam a necessidade de referência para fins de cálculo. Em seguida o saldo das movimentações absorve outros dois, no 20º e no 24º BPM. A projeção passa de 329 para 346 PMs. A coluna de necessidade pesquisada preserva 1.644 PMs.

A pesquisa de 10/11/2026 fixa a necessidade anterior de cada unidade. A série de movimentações que alimentou a pesquisa fechou em 30/09, exceto no BPGEP, com posição de 04/11. A atualização considera registros a partir do dia seguinte a cada fechamento até 10/12, inclusive. As 2.047 entradas das 53 unidades incluem os 1.491 classificados uma vez. As 569 saídas são debitadas nas origens. Os totais representam movimentos nas unidades estudadas, inclusive entre elas.

Para cada unidade calculamos o saldo de entradas menos saídas. A necessidade projetada é a necessidade revisada menos esse saldo, com mínimo de zero. A soma é feita depois desse cálculo, inclusive nas nove unidades do BPRAIO. A necessidade de 1.644 passa a 346. A redução líquida é de 1.298 PMs. As especializadas ficam separadas dos CRPMs. A apresentação de todos os classificados continua a confirmar.

O efetivo ativo vem diretamente do relatório de 10/12. Cada uma das 261 linhas consolidadas entra em apenas uma unidade. Somar o saldo ao efetivo ativo repetiria movimentos já incorporados. Na tabela, o campo de perdas mantém o critério administrativo e o saldo acumulado. A reestruturação usa a média dos efetivos ativos em cada CRPM, arredondada para cima, e os ajustes do estudo. O cálculo das 317 vagas de reestruturação é independente da projeção de 346, pois a pesquisa já incluía a reestruturação original.

O projeto 2027–2030 mantém sua metodologia de somar os saldos negativos acumulados dos BPMs. Após atualizar as movimentações, os saldos negativos do 10º, 3º e 1º BPM correspondem a 27, 12 e 2 PMs. Aos 41 do POG somam-se as metas de implantação de 110 na Pronta-Resposta e 50 no BPTUR, mais 912 do RAIO e 360 do COPAC. A projeção é de 1.473 PMs. A entrada em uma unidade não comprova a destinação a uma companhia prevista.

## Histórico da projeção inicial de dezembro

As seções a seguir documentam a simulação anterior que considerava apenas a classificação. Para a posição atual, valem os cálculos acima.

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

## Cálculo histórico apenas com a classificação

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


## Restauração visual — 11/12/2026

Restaurado o modelo anterior à organização compacta, conforme solicitação: cards maiores em duas colunas no desktop, ticker animado e comparação com resumos, regiões e detalhamentos expansíveis. Mantidos o card principal com 489 PMs projetados, a referência anterior de 1.644 PMs, o lote único de 1.491 e os dados e cálculos aprovados.
