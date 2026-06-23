# Gerador de Cartão de Bloqueio - Padrão Vale

![Status do Projeto](https://img.shields.io/badge/Status-Pronto%20para%20Uso-success)
![Tecnologias](https://img.shields.io/badge/Tech-HTML5%20%7C%20CSS3%20%7C%20JS%20-blue)

Uma aplicação web responsiva, leve e segura desenvolvida para automatizar e padronizar a emissão de Cartões de Bloqueio (Lockout/Tagout - LOTO) para empresas contratadas e Vale.

---

## 🎯 Objetivo do Projeto

O objetivo principal é garantir a **conformidade rigorosa com as RACs (Requisitos de Atividades Criticas)** da Vale, mitigando o risco de erros de preenchimento manual em cartões de bloqueio de energias perigosas. A ferramenta permite que as empresas prestadoras de serviço gerem cartões individuais ou em lote com rapidez, mantendo a identidade visual regulamentar exigida nas áreas operacionais.

---

## 🚀 O que o Aplicativo Faz?

* **Leitura de Planilhas em Lote (CSV):** Importa instantaneamente a lista de funcionários e suas respectivas habilitações de segurança diretamente de arquivos gerados pelo Excel ou sistemas de RH.
* **Vínculo Inteligente de Fotos:** Motor de busca em memória que cruza arquivos de imagem em lote e os associa automaticamente ao colaborador via **CPF/Matrícula**, **Nome Completo** ou nome do arquivo citado na planilha.
* **Fidelidade Visual Regulamentar:** Renderiza a máscara exata do padrão de LOTO da Vale (faixas diagonais vermelhas/brancas, badge "PERIGO", e caixas de autorização no verso para EBD, SB, LB, OB e ES).
* **Impressão Otimizada (4 por A4):** Regras avançadas de CSS Print que organizam milimetricamente 4 cartões (frente e verso) por folha A4 para corte e dobra perfeitos, evitando desperdício de papel.
* **Foco em Mobile-First e Offline:** Funciona perfeitamente em computadores legados, tablets ou smartphones na frente de obra, sem a necessidade de instalar frameworks ou banco de dados externo (100% Client-Side).

---

## 🛠️ Estrutura dos Dados (CSV)

Para a importação em lote, o aplicativo espera uma planilha formatada com os seguintes cabeçalhos (separados por `,` ou `;`):

`nome` | `matricula_cpf` | `empresa` | `setor` | `contato` | `foto` | `ebd` | `sb` | `lb` | `ob` | `es`

*Nota: Para ativar as habilitações de segurança na planilha, basta preencher o campo correspondente com a palavra **"sim"**.*

---

## 🔧 Como Executar

Por ser construído em JavaScript puramente nativo, o projeto não possui dependências complexas de instalação.

1. Acesse o app.
2. Dê um duplo clique para abrir diretamente em qualquer navegador moderno.
3. Carregue a planilha, jogue o lote de fotos e mande imprimir.
