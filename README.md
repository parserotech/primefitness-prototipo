# PrimeFitness · Gestão (protótipo)

Protótipo da Parsero para o controle geral da academia PrimeFitness (unidade Praia Grande). Todos os dados são fictícios e as alterações ficam no navegador. Não inserir informações reais de alunos.

Publicado em https://primefitness.parsero.co

## Executar

Abra `index.html` no navegador. `node build.mjs` gera `PrimeFitness.html`, dois níveis acima, um arquivo único para enviar ou abrir em outro computador (as fontes vêm do Google Fonts; sem internet, usa a fonte do sistema).

## Telas

| Grupo | Telas |
| --- | --- |
| | Visão geral: pendências, caixa, ocupação por horário |
| Operação | Agenda (dia e semana), Alunos, Avaliações e treinos, Nutrição |
| Comercial | Aula teste e leads, Retenção |
| Gestão | Financeiro (resumo, mensalidades, contas, DRE, repasse), Planos, Equipe, Equipamentos e manutenção, Rotinas e estoque, Relatórios |

## Arquivos

- `data.js`: dados de demonstração e catálogo (professores, planos, equipamentos).
- `ui.js`: menu, componentes, gráficos, regras e pendências.
- `operacao.js`: visão geral, agenda, alunos, avaliações, nutrição, leads e retenção.
- `gestao.js`: financeiro, planos, equipe, equipamentos, rotinas e relatórios.
- `style.css`: identidade do site (marinho `#101840`, vermelho `#e11d2e`, Plus Jakarta Sans e Inter).

## Regras simuladas

- Treino individualizado: 1 aluno por horário (60 min). Pilates: até 2 (50 min).
- Seg a sex, 06h às 21h; sábado, 08h às 12h.
- Cancelamento gera crédito de reposição.
- Reavaliação física a cada 90 dias e revisão de ficha a cada 45.
- Chamado concluído lança a despesa em contas a pagar.

Os dados são gerados a partir da data de hoje. No dia seguinte a demonstração recomeça, e "Restaurar demonstração" no menu faz o mesmo na hora.

## Conteúdo a confirmar com o cliente

Do site vieram a marca, o logo, as fotos, as modalidades e a duração e lotação das aulas. A confirmar para a unidade Praia Grande:

- horário de funcionamento (o protótipo usa o publicado no site hoje);
- fotos das salas (são do espaço atual, não da unidade nova).

Foi inventado para o protótipo:

- preços dos planos e da nutrição;
- nomes de professores, equipe, alunos, fornecedores;
- repasse (R$ 42 por sessão individual e R$ 40 por aula de Pilates);
- turnos, despesas, histórico financeiro e lista de equipamentos (além dos aparelhos de Pilates citados no site);
- regras de reposição, reavaliação e revisão de ficha.

A página pede para não aparecer no Google (`noindex`).
