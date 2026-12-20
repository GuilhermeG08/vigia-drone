# Vigia Drone

> **Projeto de hackathon. Protótipo simulado, não é serviço oficial.** Drones, agentes, bases e ocorrências são fictícios.
>
> **Em emergência, ligue 190 (Polícia Militar), 193 (Bombeiros) ou 199 (Defesa Civil).**

**Hackathon de Natal — Papo de Dev RJ · 2026**
**Tema:** Segurança Pública
**Participante:** Guilherme da Rosa Gomes
**Área de atuação:** Automação de Processos
**Formato da entrega:** Aplicação web estática (protótipo simulado)
**Pitch:** descritivo completo com prints em [docs/perguntas-projeto.md](docs/perguntas-projeto.md#4-faça-o-pitch-do-seu-projeto)
**Perfil para divulgação em caso de premiação:** https://www.linkedin.com/in/guilherme-gomes-fend/

## Sobre o projeto

Em calamidades como as enchentes de 2024 no Rio Grande do Sul, o efetivo das forças de segurança vai para o resgate e o patrulhamento diminui. Moradores passam a temer saques e invasões, e muitos evitam sair de casa ou deixam o imóvel sem vigilância.

O Vigia Drone é um protótipo que simula um serviço de vistoria aérea acionado pelo cidadão: ele marca um ponto no mapa, escolhe um raio e recebe um drone que circula a área 24 horas, com troca automática de bateria. Um agente das forças de segurança acompanha a área pelo painel de controle. Também há o modo "casa vigiada", pensado para quem precisa sair de casa e quer que o imóvel seja vigiado enquanto estiver no abrigo.

Tudo o que aparece na tela é simulado. Não há drones reais, transmissão de vídeo, microfone nem integração com órgãos públicos.

## Acesso à entrega

- **Site (HostGator):** https://guilhermedarosagomes1797024386412.1280107.meusitehostgator.com.br/vigia-drone/
- **Uso local:** abrir `index.html` no navegador, conforme [Como executar e testar](#como-executar-e-testar).
- **Código-fonte:** https://github.com/GuilhermeG08/vigia-drone

## Versão entregue

**Identificação da versão:** tag `entrega-2026`, disponível em https://github.com/GuilhermeG08/vigia-drone/tree/entrega-2026

Após o envio, a versão deve permanecer inalterada até 25/12/2026, inclusive.

## Funcionalidades e resultados

- Pedido de vistoria por ponto e raio (de 50 m a 500 m), com alocação do drone livre mais próximo de uma das duas bases fictícias.
- Status do pedido em tempo simulado: procurando drone, a caminho, em vistoria, trocando bateria e encerrado.
- Troca automática de bateria: o drone reserva sai da base antes de o drone em serviço ficar sem carga e assume a área.
- Kit de suprimentos de até 2 kg (itens fictícios), entregue por cabo durante a troca de bateria, sem voo extra.
- Modo "casa vigiada": vigilância da casa durante a noite, com boletins a cada 30 minutos e câmera térmica.
- Alerta simulado de situação suspeita, com agente fictício, viatura ou barco de patrulha fictícios e orientações ao cidadão. Nenhuma pessoa é identificada.
- Lembrete após 6 horas de vistoria, com opção de prolongar ou encerrar.
- Indicadores calculados pela simulação: tempo de chegada, cobertura contínua, minutos descobertos, trocas, kits entregues e boletins.
- Duas demonstrações guiadas (vistoria e casa vigiada) e uma barra de controles do avaliador, com velocidade da simulação (1x, 10x, 60x).

## Dados fictícios

Todos os dados abaixo são fictícios e foram criados apenas para demonstrar o fluxo. Nenhum dado pessoal real é usado.

| Elemento | Onde está no código | Como foi criado e por que foi usado |
|---|---|---|
| Drones DR-01 a DR-06 | `FROTA` | Identificadores inventados. Os DR-01 a DR-03 estão na Base A e os DR-04 a DR-06 na Base B |
| Drones DR-07 a DR-09 | `OUTROS_PEDIDOS` | Simulam outros atendimentos ocupando a área, para o mapa não ficar vazio |
| Base A e Base B | `BASES` | Pontos genéricos, não são quartéis nem bases reais |
| Agente 03 | `ALERTA` | Nome fictício para o agente que acompanha o alerta |
| Pedidos #001 a #003 | `OUTROS_PEDIDOS` | Pedidos fictícios de outros cidadãos. O pedido do usuário começa em #004 |
| Coordenadas de exemplo | `PONTO_EXEMPLO`, `ABRIGO` | Pontos genéricos em Porto Alegre. O abrigo é "Abrigo fictício Centro" |
| Catálogo de itens do kit | `CATALOGO` | Itens comuns de kit de sobrevivência, com pesos aproximados inventados |
| Cenários de alerta | `CENARIOS`, `CENARIOS_CASA` | Textos neutros que descrevem situações sem culpar ninguém nem identificar pessoas |
| Parâmetros | `CONFIG` | Autonomia de 25 min, velocidade de 25 m/s (90 km/h), recarga de 30 min, alcance de 5 km por base, carga de 2 kg, descida do kit em 120 s e boletins a cada 30 min. São valores inventados para o protótipo |

**Auditoria das coordenadas:** [pendente] confirmar em um mapa que nenhuma coordenada fictícia cai sobre residência identificável, quartel ou base real, ou abrigo real usado em 2024. Se houver sobreposição, mover para um ponto genérico.

**Ilustrações:** os drones e a base são ilustrações vetoriais abstratas. Não há foto de pessoa nem reconhecimento facial nesta versão.

## Como executar e testar

### Requisitos
- Navegador moderno com JavaScript habilitado.
- Conexão com a internet para os mapas base (Esri e OpenStreetMap). Sem ela, a simulação continua, mas o mapa aparece vazio.
- Para os testes: Node.js 18 ou superior. Não há dependências npm.

### Executar
1. Abrir `index.html` diretamente no navegador, ou
2. Rodar um servidor local na pasta do projeto:
   ```sh
   python -m http.server 8000
   ```
   e acessar `http://localhost:8000`.

### Testar
- **Manual:** use a "Demonstração guiada" e a "Demonstração: casa vigiada" na barra do avaliador. Cada uma tem 5 ou 6 etapas, com instruções na tela.
- **Automatizado:**
  ```sh
  node tests/test_local.js
  node tests/test_casa.js
  ```
  Ou, com `sh` disponível (Linux, macOS ou Git Bash): `sh tests/run_all.sh`.
  - `test_local.js` cobre o roteiro de vistoria: kit, troca de bateria, alerta e encerramento.
  - `test_casa.js` cobre a casa vigiada: noite, boletins a cada 30 min, alerta, barco de patrulha fictício e retorno ao modo local.
  - Os testes rodam a lógica da simulação em um DOM falso. **Não há teste visual**: o layout foi conferido manualmente.

## Percurso para avaliação

1. Abrir a página. A fita amarela no topo informa que o projeto é um protótipo simulado.
2. Clicar em **Demonstração guiada**. O roteiro marca o ponto, pede a vistoria, pede um kit, faz a troca de bateria com entrega e mostra um alerta simulado.
3. Clicar em **Demonstração: casa vigiada**. O roteiro mostra a vigilância noturna, os boletins a cada 30 minutos e o alerta na casa.
4. Resultado esperado: os indicadores mostram cobertura contínua de 100% e zero minutos descobertos durante as trocas de bateria.

Os drones, agentes, bases e ocorrências são fictícios. Os dados sobre o contexto das enchentes de 2024 estão na [bibliografia](docs/perguntas-projeto.md#bibliografia), com fontes públicas.

## Configuração e variáveis de ambiente

Este projeto não usa variáveis de ambiente, chaves de API nem backend. Por isso não há `.env.example`. Os mapas base (Esri e OpenStreetMap) não exigem chave.

## Organização do projeto

```text
README.md
LICENSE                          licença MIT
index.html                       página do protótipo
assets/
  css/styles.css                 estilos
  js/app.js                      lógica da simulação e da interface
  img/favicon.svg                ícone da página
  vendor/leaflet/                Leaflet 1.9.4 (BSD-2), copiado localmente
tests/
  harness.js                     DOM falso para rodar o app.js
  test_local.js                  roteiro de vistoria
  test_casa.js                   roteiro de casa vigiada
  run_all.sh                     executa os dois testes
docs/
  perguntas-projeto.md           respostas às quatro perguntas e bibliografia
  imagens/                       prints usados no pitch
```

## Documentação complementar

Consulte o documento de [entendimento do projeto](docs/perguntas-projeto.md), com as respostas às quatro perguntas obrigatórias (motivação, impacto social, funcionamento e pitch), além da bibliografia com as fontes que fundamentam as informações apresentadas.

## Escalabilidade e impacto

**Escalabilidade:**
- Outros municípios: basta trocar `BASES` e `FROTA` em `assets/js/app.js`.
- Outros tipos de calamidade: as telas e textos podem ser adaptados sem mudar o motor da simulação.
- Painel do agente: o motor `Sim` já foi escrito para ser reaproveitado no painel de controle, que é próximo passo.
- Integração futura com dados agregados da Defesa Civil RS, sem dados pessoais.
- Entregas contínuas de suprimentos por drones, além da troca de bateria.

**Impacto e como verificar:**
- Indicadores que já aparecem na tela: cobertura contínua, minutos descobertos, trocas, kits e boletins.
- Em um piloto real, o acompanhamento poderia medir: taxa de evacuação de quem tinha medo de saque, tempo de resposta e ocorrências na área vigiada.

## Limitações e próximos passos

**Limitações atuais:**
- Simulação: não há drones, câmeras, microfone nem transmissão ao vivo reais.
- Dados fictícios: as ocorrências, bases e drones não correspondem a operações reais.
- Apenas um município (Porto Alegre) e um tipo de calamidade (enchentes).
- Os mapas dependem de serviços externos (Esri e OpenStreetMap).
- Os testes automatizados não verificam o layout visual.

**Próximos passos:**
- Painel do agente, com controle dos drones, das bases e dos alertas (o motor `Sim` já é reutilizável).
- Reconhecimento facial em uma tela de experimentação, com rostos sintéticos rotulados como simulação. Esta etapa exige nova revisão das regras de dados antes de ser construída.
- Microfone para o agente conversar com quem está na área.
- Transmissão ao vivo das câmeras 360º.
- Entregas de suprimentos fora da troca de bateria, e cargas acima de 2 kg.
- Integração com dados oficiais agregados, sem dados pessoais.

## Créditos e licenças

- **Leaflet 1.9.4:** licença BSD-2. Cópia local em `assets/vendor/leaflet/`.
- **Mapas base:** Esri (termos de uso dos tiles) e OpenStreetMap (© OpenStreetMap contributors, licença ODbL).
- **Licença do projeto:** MIT, ver arquivo [LICENSE](LICENSE).

**Realização, organização e premiação: Papo de Dev RJ.**
