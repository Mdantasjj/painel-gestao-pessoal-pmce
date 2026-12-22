# Painel de Apresentação PMCE

## Atualização de 22/12/2026

O estudo de perdas reúne **1.244 registros**. Dos 409 lançamentos de janeiro a novembro da relação de 2026, foram retiradas 12 repetições. Os 397 processos conciliados incluem 113 pedidos de exoneração e 284 de demissão. Com os 80 registros agregados de 2025, os indicadores passam a 177 e 300. As 767 promoções requeridas permanecem inalteradas.

Um registro sem NUP foi conciliado com a relação anterior pela identificação, tipo, unidade e data. A contagem segue a seção da fonte e inclui pedidos com NUP de anos anteriores. O agregado de 2025 não permite descartar sobreposição individual. Pedidos iniciados não comprovam desligamento efetivo.

A análise situacional usa a posição de efetivo ativo de 10/12/2026 e a projeção de necessidade por unidade. A pesquisa original de **1.644 PMs** passa para **346 PMs**. O total projetado inclui 197 nos 34 BPMs e 149 nas 19 unidades especializadas. A apresentação dos classificados ainda depende de confirmação.

| Grupo | Ativos em 10/12 | Entradas | Saídas | Saldo do período | Necessidade pesquisada | Necessidade projetada |
|---|---:|---:|---:|---:|---:|---:|
| 34 BPMs | 10.013 | 1.854 | 513 | +1.341 | 1.471 | 197 |
| 19 especializadas | 6.676 | 193 | 56 | +137 | 173 | 149 |
| Total das unidades | 16.689 | 2.047 | 569 | +1.478 | 1.644 | 346 |

A reestruturação dos nove batalhões passa de 410 para 317 PMs ao atualizar as médias dos CRPMs. A projeção do projeto 2027–2030 passa de 1.986 para 1.473 PMs. Esses dois recortes têm critérios próprios e não se somam à necessidade de 346. Consulte a [memória de cálculo](ALOCACAO_NOVOS_SOLDADOS.md).

## Histórico das versões anteriores

> Etapa 4 de 10/11/2026 — BPGEP atualizado pela SAPM de 04/11/2026: efetivo 582 PMs, saldo acumulado +77, necessidade calculada 0. Totais na época: 1.218 registros e 1.644 PMs de necessidade, sendo 173 nas 19 especializadas. Os registros abaixo incluem estados anteriores, preservados como histórico.

> Segunda etapa de 10/11/2026 — BPGEP reincluído por orientação do responsável: +2 demissões e +60 requeridas no estudo de perdas (1.218 registros); +60 PMs de necessidade (1.704 no consolidado, 233 nas especializadas). São 53 unidades, incluindo 19 especializadas. O BPGEP mantém 581 PMs de referência, com saldo SAPM +2 (135 entradas − 133 saídas). Os dados abaixo também registram estados históricos anteriores à reinclusão. Nenhum nome ou matrícula é publicado.

> Atualização parcial dos dados em 10/11/2026: estudo de perdas **1.156 registros**, análise situacional **1.644 PMs**, necessidade nas especializadas **173 PMs**. Projeto **1.986** e reestruturação **410** preservados. Consulte `ATUALIZACAO_DADOS_2026-11-10.md` para a conciliação, o critério de um impacto por militar no caso do 25º BPM e as diferenças em relação às referências históricas descritas abaixo.

Painel institucional responsivo da Polícia Militar do Ceará, preparado para apresentação em reunião, projetor ou telão no formato 16:9.

## Executar

Abra o arquivo `index.html` no navegador e use o botão de tela cheia no cabeçalho. Não há dependências externas nem etapa de compilação.

Para conferir a contabilidade interna, execute `node tests/validate_personnel_accounting.js`. A verificação compara os 34 BPMs com os oito CRPMs, confere os nove BPMs da reestruturação individualmente, reconcilia a tabela com o CSV e testa os totais de POG, RAIO, COPAC e dos cards. A conferência direta da planilha histórica e a comparação com a base mais recente estão documentadas em `ANALISE_DADOS.md`.

## Detalhamento interativo

Os quatro cards principais são clicáveis e também podem ser acionados pelas teclas `Enter` ou `Espaço`. Cada card abre uma memória de cálculo com composição do total, percentuais, tabelas discriminadas e ressalvas metodológicas. O botão `VOLTAR`, a tecla `Esc` ou um clique fora da janela retornam ao painel.

O detalhamento de **MARIA DA PENHA - POG** apresenta somente o efetivo da opção escolhida: **21 policiais** para sete municípios ou **60 policiais** para 20 municípios. Esses valores não são somados à base de 1.986 policiais do **PROJETO DE EFETIVO 2027–2030**. Cada município recebe uma patrulha fixa de três policiais: os mesmos profissionais trabalham de segunda a sexta e folgam no sábado e domingo. Portanto, o efetivo não é multiplicado pelos cinco dias úteis. Reserva técnica para férias, licenças e substituições ainda não foi incorporada. Como os modelos são alternativos, 21 e 60 não são somados entre si.

Nas tabelas de detalhamento, as colunas de identificação e os valores estratégicos recebem tipografia ampliada e destaque em verde: cidade-polo e total no RAIO, mês e total mensal nas saídas, OPM e saldo no POG, unidade/base e necessidade no COPAC, e batalhão e efetivo adicional necessário na reestruturação do interior e do litoral.

O detalhamento do POG possui uma consulta para os 34 BPMs territoriais. Ao selecionar um batalhão, são apresentados a cidade de referência, os totais de saídas e entradas, o saldo e a perda líquida. CRPMs e demais OPMs não integram esse recorte, pois a fonte consolidada não permite redistribuir seus registros entre batalhões.

O detalhamento do COPAC/PReVio apresenta uma proposta estratégica de implantação em três fases, seguindo o padrão de seleção utilizado no RAIO. Cada fase reúne quatro bases, 120 policiais e 12 viaturas, com botões comparativos e uma tabela própria de bases, localizações e recursos. Como a resposta oficial do COPAC não informa cronograma ou prioridade, o faseamento territorial exibido é uma proposta de planejamento e não um cronograma oficial.

No primeiro eixo do **PROJETO DE EFETIVO 2027–2030**, o total de 714 policiais é composto por 554 do déficit do POG, 110 para a COTAM e 50 para a 6ª Cia/BPTUR. O resumo e os detalhamentos mantêm as três parcelas separadas. O Bloco 01 trata exclusivamente do déficit do POG, enquanto o Bloco 02 apresenta dois quadros independentes — um para a COTAM, com 10 oficiais e 100 praças, e outro para a 6ª Cia/BPTUR, com 02 oficiais e 48 praças.

O card **BATALHÕES - Análise situacional de Efetivo** apresenta **1.598 policiais de necessidade consolidada ajustada**: 1.028 da necessidade dos 34 BPMs após ajustes direcionados, 410 da reestruturação do interior e do litoral e 160 das unidades especializadas após o ajuste de −10 no BPMA. A base de efetivo dos BPMs permanece calculada pela soma de 84 Companhias territoriais informadas, totalizando 10.241 policiais. A tabela reúne os 34 BPMs e 18 especializadas, incluindo a COPAC e excluindo o BPGEP, com subtotais separados. Os nove BPRAIO são preservados individualmente na base e exibidos em uma única linha consolidada na tabela. Após a exclusão do BPGEP, permanecem 707 promoções requeridas consideradas: 430 vinculadas aos BPMs, 94 às especializadas listadas e 183 a outras OPMs. As movimentações foram atualizadas pela base SAPM de 30/09/2026, consolidando em cada unidade sua sede, Companhias, Pelotões e Destacamentos subordinados. Para cada unidade, **Perdas** corresponde a `máximo(0, exonerações + demissões + requeridas − saldo das movimentações)`; a **Necessidade final de efetivo** incorpora ainda os ajustes direcionados registrados em 04/10/2026.

Na contabilização do 12º e do 26º BPM, foram neutralizados 302 lançamentos recíprocos ligados à reorganização territorial de Caucaia. O ajuste retira 302 saídas do 12º BPM e as mesmas 302 entradas do 26º BPM, preservando integralmente o saldo conjunto das duas unidades em −49. Assim, o 12º BPM passa a 325 saídas, 285 entradas e saldo −40; o 26º BPM passa a 533 saídas, 524 entradas e saldo −9. A transferência estrutural deixa de ser tratada como perda ou ganho operacional.

Os 34 BPMs possuem referências territoriais exibidas na mesma linha e ao lado do nome da unidade. Fora da Capital e de Caucaia, são exibidas, nesta ordem, as cidades da 1ª e da 2ª Companhia constantes na aba `POG` de `ENDEREÇOS_DAS_BASES.xlsx`; quando ambas ficam no mesmo município, o nome aparece uma única vez. Em Caucaia, o 12º BPM exibe Centro e Cumbuco, enquanto o 26º BPM exibe Jurema e Nova Metrópole. Para os BPMs da Capital, “Fortaleza” é substituída pelos bairros de referência informados no estudo: 5º BPM — Centro e Carlito Pamplona; 6º BPM — Parangaba e Bairro de Fátima; 8º BPM — Aldeota e Vicente Pinzón; 16º BPM — Messejana e Jangurussu; 17º BPM — Conjunto Ceará e Bom Jardim; 18º BPM — Antônio Bezerra e Parquelândia; 19º BPM — Cambeba e Aerolândia; 20º BPM — Pirambu e Barra do Ceará; 21º BPM — Conjunto Esperança e Maraponga; e 22º BPM — Papicu e Dionísio Torres. Esse padrão acompanha composições, seletores, tabelas, rankings e detalhamentos individuais. A 4ª Cia/2º BPM consta na base de efetivo com um policial, mas não possui cidade informada na planilha de endereços.

O detalhamento apresenta somente informações agregadas, sem nomes ou matrículas. No COPAC/PReVio, a projeção atualizada considera 12 bases cidadãs, 30 policiais e três viaturas por unidade, totalizando 360 policiais e 36 viaturas. A subpágina também discrimina a composição funcional, os recursos mínimos de armamento, proteção e comunicação e a relação das localidades. O documento não informa efetivo já disponível, cronograma de obras, inauguração ou mobiliário; por isso, 360 representa necessidade bruta de funcionamento, e não déficit líquido.

O card **Reestruturação dos batalhões do interior e do litoral** apresenta **600 policiais adicionais necessários para implementação**. A planilha `Resumo Organograma - Defasagem efetivo Unidades criadas.xlsx` identifica o escopo dos nove BPMs (26º a 34º, excluindo BPRAIO), e os efetivos atuais agora são calculados pela soma das Companhias de cada batalhão. Os nove BPMs somam **1.797 policiais**; com o reforço, o conjunto chegaria a **2.397**. Cada referência é a média *atual* do respectivo CRPM arredondada para cima; todos os nove BPMs ficam abaixo dela. A tabela também exibe as perdas já apuradas de cada batalhão apenas como informação contextual; elas não alteram a coluna **Efetivo adicional necessário** nem o total de 600. Nessa coluna, cada necessidade é apresentada com sinal negativo para comunicar a insuficiência de efetivo, mas os valores-base permanecem positivos nos cálculos. A consulta individual mostra o efetivo, a referência e a necessidade de cada unidade. O Top 5 é calculado com esses mesmos nove valores. Trata-se de um cenário de nivelamento à média de referência atual — não uma média recalculada após o reforço, nem efetivo já autorizado. Conforme orientação posterior, os 600 são incorporados ao cenário consolidado da tabela dos 34 BPMs, embora a metodologia permaneça distinta da parcela situacional de 585. A conferência unidade a unidade está em `ANALISE_DADOS.md`.

Na tabela **Distribuição do efetivo adicional por batalhão**, a coluna de identificação foi renomeada para **Batalhão / localidades**. O 26º BPM apresenta os bairros Jurema e Nova Metrópole; do 27º ao 34º BPM, são exibidas, nesta ordem, as cidades da 1ª e da 2ª Companhia.

No detalhamento do RAIO, três botões permitem escolher os níveis de implantação. Antes da escolha, cada botão informa o total de bases, municípios satélites e policiais do respectivo nível. Após a seleção, o painel discrimina as cidades-polo, os municípios satélites e a composição do efetivo por base.

A tabela **Visão geral por batalhão** não exibe licenças saúde, efetivo médio do CRPM nem efetivo total do CRPM. Esses dados permanecem documentados na base metodológica, mas não são apresentados no painel. A relação funcional de 14/09/2026 reúne 645 militares em LTS própria ou de dependente nos BPMs, somados a 81 agregados por mais de um ano em LTS sem sobreposição de matrícula, totalizando 726 militares. Outros 15 agregados pertencem a comandos ou unidades fora do recorte. Licenças gestante, paternidade e interesse particular não integram esse indicador. Somente quantitativos agregados são mantidos no projeto, sem nomes ou matrículas. **Reestruturação interior e litoral** mostra os valores do 26º ao 34º BPM e um hífen nos demais; **Necessidade de efetivo** incorpora esses valores à parcela situacional. O controle de classificação inclui somente campos exibidos na tabela.

## Identidade visual

A assinatura institucional oficial fornecida está preservada em `assets/timbrado.png` e é exibida integralmente no cabeçalho lateral, sem cortes ou alteração de cores.

O símbolo fornecido para a reestruturação dos batalhões está preservado em `assets/icone-reestruturacao-batalhoes.jpeg` e é apresentado em formato reduzido no respectivo card.

A imagem fornecida para o COPAC/PReVio está preservada em `assets/icone-copac-previo.jpeg` e é utilizada como ícone reduzido no card das bases cidadãs.

A imagem fornecida para as saídas de efetivo está preservada em `assets/icone-saidas-efetivo.jpeg` e é utilizada como ícone reduzido no respectivo card.

## Próxima etapa

O card **PERDA DE EFETIVO** apresenta **1.111 registros considerados** após excluir o BPGEP. O total reúne 16 processos de demissão e 64 de exoneração informados para 2025, 243 demissões e 81 exonerações consideradas de 2026 e 707 promoções requeridas de 2025–2026. Foram retiradas duas demissões e 60 requeridas vinculadas ao BPGEP. Também foram excluídas do indicador **374 movimentações dos BPMs numerados para unidades especializadas** — 271 em 2025 e 103 em 2026 — porque representam transferências internas, e não saídas institucionais. O total combina fontes e naturezas diferentes e não comprova pessoas únicas entre fontes distintas nem baixas institucionais.

Somente na subpágina **PERDA DE EFETIVO**, o painel apresenta também o recorte por natureza da OPM: **810 registros** associados às unidades operacionais (660 nos 34 BPMs territoriais e 150 nas 18 especializadas), **221 registros** associados às unidades administrativas, comandos, apoio e demais OPMs, além de **80 processos de 2025 sem OPM individualizada**. A classificação concilia o total de 1.111 após a exclusão do BPGEP e das transferências internas dos BPMs para as unidades especializadas.

No painel, demissões e exonerações são identificadas como relacionadas a **outros concursos**, conforme orientação do responsável pelo estudo. Os totais não mudaram; os 80 registros de 2025 continuam classificados como processos agregados, sem confirmação individual de conclusão na fonte.

No eixo POG/COTAM/BPTUR, os **160 policiais para implementação** permanecem discriminados: 110 para a COTAM (10 oficiais e 100 praças) e 50 para a 6ª Cia/BPTUR (02 oficiais e 48 praças). Esse quantitativo é adicional e não foi descontado nem redistribuído dos batalhões analisados no POG.

A página principal foi simplificada para exibir somente o cabeçalho institucional, a faixa de referência e quatro cards estratégicos. Os estudos do RAIO e do COPAC/PReVio foram incorporados como subcards do **PROJETO DE EFETIVO 2027–2030**. Os gráficos e visualizadores inferiores permanecem retirados; as análises discriminadas continuam disponíveis nas subpáginas abertas pelos cards.

As fontes publicáveis estão preservadas na pasta `data`. Os valores das quatro primeiras bases da planilha foram conferidos com suas fórmulas; os saldos de movimentação dos 34 BPMs e das 18 especializadas foram recalculados a partir de `2026.09.30---sapm -qtd por opm.xlsx`, fornecida para a atualização e consolidada até setembro de 2026.

O detalhamento metodológico e o ranking completo estão em `ESTUDO_DEFICIT_2025_2026.md`.

## Exportações

Os arquivos abaixo são exportações históricas e não incorporam a atualização das promoções requeridas de 2025–2026. Para os indicadores atuais, consulte o painel HTML; a regeneração do PDF e do PowerPoint editável exige atualizar o roteiro de exportação.

- `exportacoes/Painel_Gestao_Pessoal_PMCE.pdf`: painel em PDF com duas páginas 16:9.
- `exportacoes/Painel_Gestao_Pessoal_PMCE_EDITAVEL.pptx`: apresentação PowerPoint com dois slides 16:9, textos, formas e gráficos editáveis.
- `gerar_exportacoes.py`: recria as duas exportações a partir da prévia atualizada.
