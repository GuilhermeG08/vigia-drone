# Entendimento do projeto — Vigia Drone

[← Apresentação do projeto](../README.md)

Protótipo simulado, não é serviço oficial. Drones, agentes, bases e ocorrências são fictícios. Em emergência, ligue 190 (Polícia Militar), 193 (Bombeiros) ou 199 (Defesa Civil).

## 1. O que motivou você a fazer esse projeto?

Em maio de 2024, as chuvas atingiram 364 dos 497 municípios do Rio Grande do Sul [B1]. Em Porto Alegre, a imprensa registrou saques a mercados, lojas e farmácias, além de tentativas de assalto em áreas alagadas. Moradores da Ilha da Pintada resistiam a sair de casa por medo de saques [B1].

Outros relatos mostraram criminosos explorando a tragédia: contas falsas que trocavam a chave PIX oficial de doações [B2] e falsos serviços de resgate de helicóptero que pediam pagamento adiantado [B3].

O problema que escolhi é a combinação desses dois fatores: enquanto o efetivo está concentrado no resgate, quem fica em casa ou precisa sair do imóvel não tem apoio de segurança perto de si. O medo de deixar a casa sem vigilância pode levar pessoas a permanecer em áreas de risco.

**Resposta:**

Em calamidades, o efetivo das forças de segurança é concentrado no resgate e no atendimento emergencial. Com isso, a cobertura de patrulha cai justamente quando moradores mais precisam dela. Em 2024, a imprensa registrou medo de saques e de assaltos em Porto Alegre, e moradores de áreas alagadas resistiam a sair de casa por esse motivo [B1]. Relatos de golpes ligados à tragédia mostram que o risco também vem de fora da área alagada: criminosos se aproveitam da urgência e da doação [B2, B3].

O Vigia Drone responde a essa lacuna com uma proposta simples: dar à pessoa uma presença de segurança sobre o seu ponto, sem depender de efetivo físico no local. Este é um protótipo simulado, criado para testar o fluxo do serviço. Nenhuma das ocorrências ou dos atendimentos mostrados é real.

## 2. Qual o impacto social do seu projeto?

**Público:** moradores de áreas atingidas por calamidade que ficam em casa, e moradores que precisam sair por algumas horas ou dias e temem perder o imóvel. Também são afetados os agentes que precisariam atender a áreas sem cobertura.

**O que muda para eles:**
- Quem fica em casa tem uma área vigiada 24 horas, com troca automática de bateria e sem brecha de cobertura durante a troca.
- Quem precisa sair pode escolher o modo "casa vigiada", acompanhar boletins a cada 30 minutos e ser avisado se houver movimento suspeito, sem precisar voltar.
- A entrega de kits de suprimentos na troca de bateria reduz a necessidade de sair de casa para comprar itens básicos. Nesta versão, o kit é apenas simulado.

**Como pode crescer:** o modelo funciona com outras bases e outros municípios, trocando as bases e a frota no código. O mesmo fluxo pode ser usado em outros tipos de calamidade e, no futuro, para entregas de suprimentos médicos e alimentares.

**Como verificar o impacto:** a simulação já mostra cobertura contínua, minutos descobertos, trocas e kits. Um piloto real poderia medir a taxa de evacuação de quem tinha medo de saque, o tempo de resposta e o número de ocorrências na área vigiada. Nenhum desses resultados foi medido ainda, porque o projeto é um protótipo.

**Resposta:**

Os principais beneficiários são moradores de áreas atingidas por calamidade, especialmente quem precisa escolher entre ficar em casa com medo de saques e sair sem garantia de que o imóvel será preservado [B1]. O projeto mostra como um serviço aéreo de vistoria, acionado pelo próprio cidadão, poderia oferecer presença de segurança sobre o imóvel ou a área de interesse. O impacto esperado é reduzir o tempo em que a área fica sem nenhuma vigilância e permitir que mais pessoas saiam de áreas de risco com menos medo.

Esse impacto ainda é uma hipótese. A verificação dependeria de um piloto com os órgãos competentes, usando indicadores como os descritos acima.

## 3. Como o seu projeto funciona?

**Percurso principal do cidadão:**

1. Marca um ponto no mapa e escolhe o raio, de 50 m a 500 m. O sistema não pede nome, telefone nem endereço.
2. O drone livre mais próximo de uma das duas bases decola e chega à área em tempo simulado.
3. O drone circula a área com câmera 360º, 24 horas, enquanto o cidadão acompanha o status, a bateria e os indicadores de cobertura.
4. Quando a bateria do drone em serviço chega a um nível crítico, o drone reserva, com 100%, sai da base e assume a área. Só depois o drone anterior volta para recarga.
5. O cidadão pode pedir um kit de até 2 kg. O kit vai no drone reserva e é descido por cabo durante a troca.
6. Em caso de situação suspeita simulada, um agente fictício acompanha pela câmera e uma viatura ou um barco de patrulha fictício é acionado. O cidadão recebe orientações, como ficar longe de portas e janelas.

**Modo casa vigiada:** o morador marca a casa, escolhe "vou sair, vigiem minha casa" e acompanha, do abrigo, boletins a cada 30 minutos. À noite, a câmera é térmica.

**Tecnologias:** HTML, CSS e JavaScript estáticos, sem backend e sem banco de dados. A simulação do tempo roda no navegador. O mapa usa Leaflet 1.9.4 com tiles do Esri e do OpenStreetMap. A hospedagem é a HostGator, por ser um site estático.

**Dados:** todos os drones, bases, agentes, pedidos, coordenadas, itens de kit e parâmetros são fictícios. Estão listados no [README](../README.md#dados-fictícios), com a forma de criação de cada um. As fontes públicas usadas são apenas para contexto do problema e não alimentam a simulação.

**O que funciona hoje:** toda a simulação descrita acima, com os dois roteiros guiados e os testes automatizados. Não há microfone, vídeo ao vivo, painel do agente nem reconhecimento facial. Essas partes são próximos passos.

**Resposta:**

A página é uma aplicação estática. O cidadão usa a tela "Pedir vistoria" e o painel de status para acompanhar o serviço. Os drones se movimentam em tempo simulado, com troca de bateria e entrega de kit. Um painel do agente, com controle dos drones, ainda não foi construído; o motor da simulação foi escrito para ser reaproveitado nele.

Limitações atuais: a simulação não tem drones, câmeras, microfone ou transmissão reais. Só há um município e um tipo de calamidade. Os mapas dependem de serviços externos.

## 4. Faça o pitch do seu projeto

**Formato escolhido:** descritivo completo com prints.

**Pitch:**

Em uma enchente, a água é só uma parte do problema. Quem fica em casa tem medo de saque. Quem sai tem medo de perder o imóvel. E a polícia está atendendo resgates. O Vigia Drone pergunta: e se a pessoa pudesse pedir uma vistoria aérea para a sua rua, como quem pede um táxi?

O cidadão marca o ponto no mapa e escolhe o raio. Um drone sai da base mais próxima e fica circulando a área, 24 horas. Quando a bateria chega ao fim, outro drone, com carga cheia, assume antes de o primeiro voltar. Se o cidadão precisar de água, lanterna ou um kit de primeiros socorros, pode pedir um kit de até 2 kg, que desce por cabo na próxima troca.

Quem precisa sair pode usar a casa vigiada. O morador vai para o abrigo e recebe boletins de 30 em 30 minutos. Se a câmera térmica registrar movimento suspeito, um agente é acionado e o morador é avisado para não voltar.

Isto é um protótipo. Os drones, agentes, bases e ocorrências são fictícios. O que está pronto é o fluxo do cidadão, com a simulação da troca de bateria e da entrega. O que falta é o painel do agente, o microfone, o vídeo ao vivo e os dados oficiais.

**Prints do protótipo (todos com dados fictícios):**

![Tela inicial com a fita de aviso, o mapa com bases e drones fictícios e o formulário de pedido](imagens/tela_inicial.png)

*Figura 1: tela inicial. A fita amarela informa que o projeto é um protótipo simulado.*

![Demonstração guiada, etapa 1: o cidadão marca o ponto e o raio no mapa](imagens/img1.png)

*Figura 2: etapa 1 da demonstração. O cidadão marca o ponto e o raio. Nenhum dado pessoal é pedido.*

![Demonstração guiada, etapa 2: o drone DR-01 chega à área e a reserva DR-02 aguarda na base](imagens/img2.png)

*Figura 3: etapa 2. O drone livre mais próximo decola, e a reserva DR-02 aguarda na Base A (fictícia).*

![Demonstração guiada, etapa 3: pedido de kit de suprimentos com até 2 kg](imagens/img3.png)

*Figura 4: etapa 3. O cidadão monta um kit de itens fictícios, com limite de carga de 2 kg.*

![Demonstração guiada, etapa 4: o drone reserva assume a área durante a troca de bateria](imagens/img4.png)

*Figura 5: etapa 4. O drone DR-02 volta à base para recarga enquanto o reserva DR-03 assume a área.*

![Alerta simulado: DR-01 registra uma situação suspeita e um agente fictício acompanha](imagens/img5.png)

*Figura 6: alerta simulado. Um agente e uma viatura fictícios são acionados, e o cidadão recebe orientações. Nenhuma pessoa é identificada.*

![Encerramento da vistoria com indicadores: cobertura contínua de 100% e zero minutos descobertos](imagens/img7.png)

*Figura 7: encerramento. Os indicadores mostram a cobertura contínua, os minutos descobertos, as trocas e os kits entregues.*

## Bibliografia

Fontes consultadas em 18/12/2026. Afirmações sem fonte neste documento são hipóteses ou escolhas de projeto.

### B1 — Em meio a enchentes históricas, população do RS enfrenta medo de saques e violência

- **Autor ou instituição:** Carlos Villela, Folha de S.Paulo
- **Publicação:** 6 de maio de 2024
- **Link ou identificação da fonte:** https://www1.folha.uol.com.br/cotidiano/2024/05/arroio-do-meio-enfrenta-saques-e-uma-morte-apos-enchente-devastadora.shtml
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** chuvas que atingiram 364 dos 497 municípios do RS; saques a estabelecimentos comerciais em Porto Alegre; tentativas de assalto em áreas alagadas; moradores da Ilha da Pintada que resistiam a sair de casa por medo de saques.
- **Onde foi utilizada:** Pergunta 1 (motivação), Pergunta 2 (público e problema) e Pergunta 3 (contexto da solução).

### B2 — Golpistas criam vaquinhas falsas para Rio Grande do Sul; confira canal oficial de doações

- **Autor ou instituição:** Felipe Igreja, CBN
- **Publicação:** 6 de maio de 2024 (atualizado em 8 de maio de 2024)
- **Link ou identificação da fonte:** https://cbn.globo.com/brasil/noticia/2024/05/06/golpistas-criam-vaquinhas-falsas-para-rio-grande-do-sul-confira-canal-oficial-de-doacoes.ghtml
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** criminosos criaram contas falsas que trocavam a chave PIX oficial de doações para o Rio Grande do Sul.
- **Onde foi utilizada:** Pergunta 1 (motivação).

### B3 — Golpe do helicóptero: criminosos se aproveitam da tragédia no RS para aplicar golpes

- **Autor ou instituição:** Equipe InfoMoney
- **Publicação:** 6 de maio de 2024
- **Link ou identificação da fonte:** https://www.infomoney.com.br/consumo/golpe-do-helicoptero-criminosos-se-aproveitam-da-tragedia-no-rs-para-aplicar-golpes/
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** falso serviço de resgate de helicóptero que pedia pagamento adiantado de R$ 2 mil, em caso relatado pelo jornal Zero Hora em Bento Gonçalves.
- **Onde foi utilizada:** Pergunta 1 (motivação) e Pergunta 3 (contexto dos riscos).

### B4 — Serviços de Utilidade Pública e de Emergência (SUP)

- **Autor ou instituição:** Anatel (Agência Nacional de Telecomunicações)
- **Publicação:** página publicada em 22/11/2020, modificada em 10/12/2026
- **Link ou identificação da fonte:** https://www.gov.br/anatel/pt-br/regulado/numeracao/codigos-nacionais/servicos-de-utilidade-publica-e-de-emergencia
- **Data de acesso:** 18/12/2026
- **Informação utilizada:** números de emergência 190 (Polícia Militar), 193 (Corpo de Bombeiros) e 199 (Defesa Civil), mostrados nos avisos da interface.
- **Onde foi utilizada:** avisos do README e da página.

**Pendente antes da entrega:** reconferir os links no dia da submissão. B1, B2 e B3 foram abertas e o conteúdo citado foi conferido. A B1 foi lida apenas em parte. A B4 foi conferida pelo resultado de busca, não pela página completa.
