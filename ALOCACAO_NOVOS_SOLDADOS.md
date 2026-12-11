# Comparação de alocação dos novos soldados

A seção abaixo do ticker preserva a necessidade publicada em 10/11/2026: **1.644 PMs**, em 53 unidades (34 BPMs e 19 especializadas). A interface foi incluída em 11/12/2026, sem alocações cadastradas e sem números simulados.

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
- `status`: `planned` ou `confirmed`;
- `records`: lista de objetos com somente `unitId` e `received` (inteiro não negativo).

Os lotes são **incrementais**. Se a nova planilha trouxer valores acumulados, conciliar os registros e incluir apenas o acréscimo ainda não contado. Uma retificação deve corrigir o lote original, em vez de cadastrar novamente o mesmo reforço. Antes da publicação, conferir origem, quantidade, apresentação efetiva e eventual inclusão anterior nos saldos SAPM. A validação de IDs não detecta repetição de pessoas entre arquivos de origem; essa conferência ocorre localmente, antes de agregar.

Lotes planejados não alteram os resultados. O seletor exibe os lotes confirmados e o resultado acumulado até o lote escolhido. Sem lote confirmado, recebido, depois e percentual são desconhecidos (`—`), nunca zero. Unidades omitidas em um lote confirmado recebem zero naquele lote; publicar somente lotes previamente conciliados e completos.

## Cálculo

Para cada unidade:
- recebidos = soma dos reforços confirmados até o lote selecionado;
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

