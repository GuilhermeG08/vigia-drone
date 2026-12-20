(function(){
'use strict';

/* ===================== 1) CONFIGURAÇÃO E DADOS FICTÍCIOS ===================== */
const CONFIG = {
  autonomiaMin: 25, velocidadeMS: 25, coberturaBaseM: 5000, bateriaAssumeAte: 15, margemPct: 2,
  recargaMin: 30, lembreteSeg: 6 * 3600, tickMs: 100, inicioSeg: 8 * 3600, velOrbitaMS: 4,
  cargaMaxG: 2000,          // limite de carga do drone (fictício)
  entregaSeg: 120,          // tempo para descer o kit pelo cabo
  boletimSeg: 30 * 60       // casa vigiada: um boletim a cada 30 min
};
/* Casa vigiada: abrigo fictício onde o morador acompanha a vigilância */
const ABRIGO = { nome: 'Abrigo fictício Centro', lat: -30.0262, lng: -51.2215 };
/* Catálogo fictício de itens do kit (pesos aproximados, inventados para o protótipo) */
const CATALOGO = [
  { id: 'agua', nome: 'Água mineral 500 ml', g: 520 },
  { id: 'barra', nome: 'Barras de cereal, 3 unidades', g: 90 },
  { id: 'socorros', nome: 'Kit de primeiros socorros', g: 350 },
  { id: 'powerbank', nome: 'Carregador portátil de celular', g: 240 },
  { id: 'lanterna', nome: 'Lanterna com pilhas', g: 180 },
  { id: 'radio', nome: 'Rádio a pilha', g: 300 },
  { id: 'manta', nome: 'Manta térmica', g: 60 },
  { id: 'capa', nome: 'Capa de chuva', g: 150 },
  { id: 'saco', nome: 'Saco à prova d’água para documentos', g: 80 }
];
const BASES = [
  { id: 'A', nome: 'Base A', lat: -30.0125, lng: -51.1760 },
  { id: 'B', nome: 'Base B', lat: -30.0840, lng: -51.2010 }
];
const FROTA = [
  { id: 'DR-01', base: 'A' }, { id: 'DR-02', base: 'A' }, { id: 'DR-03', base: 'A' },
  { id: 'DR-04', base: 'B' }, { id: 'DR-05', base: 'B' }, { id: 'DR-06', base: 'B' }
];
const OUTROS_PEDIDOS = [
  { id: '#001', lat: -30.0180, lng: -51.1980, raio: 180, drone: 'DR-07' },
  { id: '#002', lat: -30.0560, lng: -51.1750, raio: 220, drone: 'DR-08' },
  { id: '#003', lat: -30.0950, lng: -51.2150, raio: 140, drone: 'DR-09' }
];
const PONTO_EXEMPLO = { lat: -30.0350, lng: -51.1900 };
/* Cenários de alerta 100% fictícios (linguagem neutra, sem rótulo de culpa) */
const CENARIOS = [
  { curto: 'possível tentativa de arrombamento', texto: 'uma pessoa forçando a porta de um imóvel desocupado' },
  { curto: 'possível invasão de imóvel', texto: 'uma pessoa pulando o muro de um imóvel' },
  { curto: 'movimentação suspeita', texto: 'uma pessoa testando portões e janelas de casas vazias' }
];
const ALERTA = { agente: 'Agente 03', viaturaEtaMin: 8, distMin: 0.35, distMax: 0.8, barcoEtaMin: 10 };
/* Casa vazia: padrão relatado na enchente (barcos a remo, à noite), em linguagem neutra */
const CENARIOS_CASA = [
  { curto: 'possível tentativa de entrada na casa', texto: 'um barco a remo parando junto à casa e uma pessoa tentando abrir uma janela' },
  { curto: 'possível tentativa de entrada na casa', texto: 'duas pessoas num barco sem motor testando a porta e as janelas da casa' },
  { curto: 'movimento na casa desocupada', texto: 'uma pessoa subindo no telhado da casa a partir de um barco' }
];

/* Mapas base sem chave de API, em ordem de preferência */
const PROVEDORES = [
  { nome: 'esri', credito: 'Mapa base: Esri e colaboradores do OpenStreetMap.', camadas: [
    ['https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 18, attribution: 'Tiles © Esri, HERE, Garmin, © OpenStreetMap contributors' }],
    ['https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 16, maxZoom: 18 }]
  ]},
  { nome: 'osm', credito: 'Mapa base: colaboradores do OpenStreetMap.', camadas: [
    ['https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap contributors' }]
  ]}
];

/* ===================== 2) UTILITÁRIOS ===================== */
const M_DEG = 111320, DRENO_S = 100 / (CONFIG.autonomiaMin * 60), RECARGA_S = 100 / (CONFIG.recargaMin * 60);
const pad = n => String(n).padStart(2, '0');
const cosLat = lat => Math.cos(lat * Math.PI / 180);
function distM(a, b){ const dy = (b.lat - a.lat) * M_DEG, dx = (b.lng - a.lng) * M_DEG * cosLat(a.lat); return Math.hypot(dx, dy); }
function mover(p, alvo, m){ const d = distM(p, alvo); if (d <= m || d === 0) return { lat: alvo.lat, lng: alvo.lng, chegou: true };
  const f = m / d; return { lat: p.lat + (alvo.lat - p.lat) * f, lng: p.lng + (alvo.lng - p.lng) * f, chegou: false }; }
function deslocar(c, m, ang){ return { lat: c.lat + m * Math.sin(ang) / M_DEG, lng: c.lng + m * Math.cos(ang) / (M_DEG * cosLat(c.lat)) }; }
function anguloDe(c, p){ return Math.atan2((p.lat - c.lat), (p.lng - c.lng) * cosLat(c.lat)); }
const custoVooPct = m => (m / CONFIG.velocidadeMS) * DRENO_S;
const ENTREGA_PCT = (CONFIG.entregaSeg + 40) * DRENO_S;
const fmtPeso = g => g < 1000 ? `${g} g` : `${fmtNumG(g / 1000)} kg`;
const fmtNumG = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const nomeItem = id => CATALOGO.find(c => c.id === id).nome;
const base = id => BASES.find(b => b.id === id);
const baseMaisProxima = p => BASES.map(b => ({ b, d: distM(b, p) })).sort((x, y) => x.d - y.d)[0];
const fmtRelogio = t => { const dia = Math.floor(t / 86400) + 1, s = t % 86400; return `Dia ${dia}, ${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}`; };
const fmtHora = t => { const s= t % 86400; return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}`; };
const fmtDur = s => { s = Math.floor(s); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s % 3600 / 60))}:${pad(s % 60)}`; };
const fmtNum = (n, d = 1) => n.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtArea = r => { const a = Math.PI * r * r; return a < 10000 ? `${Math.round(a).toLocaleString('pt-BR')} m²` : `${fmtNum(a / 10000)} ha`; };
const corBateria = b => b > 50 ? 'var(--artifact-ok)' : b >= 20 ? 'var(--artifact-warn)' : 'var(--artifact-crit)';
const ehNoite = t => { const h = (t % 86400) / 3600; return h >= 19 || h < 6; };
const classeBateria = b => b > 50 ? 'ok' : b >= 20 ? 'warn' : 'crit';

/* ===================== 3) MOTOR DA SIMULAÇÃO (reutilizável no painel do agente) ===================== */
const Sim = {
  t: CONFIG.inicioSeg, velocidade: 60, drones: [], pedido: null, seq: 4,
  init(){
    this.drones = FROTA.map(d => { const b = base(d.base); return { id: d.id, base: d.base, lat: b.lat, lng: b.lng, bat: 100, estado: 'pronto' }; });
    OUTROS_PEDIDOS.forEach((p, i) => this.drones.push({ id: p.drone, base: null, estado: 'outro', centro: p, raio: p.raio * 0.6, ang: i * 2.1, lat: p.lat, lng: p.lng, bat: 80 }));
  },
  drone(id){ return this.drones.find(d => d.id === id); },
  log(texto, tipo = 'info', d = null){ const p = this.pedido; if (!p) return; if (d && d.pedidoId !== p.id) return; p.eventos.push({ t: this.t, texto, tipo }); },
  melhorDisponivel(baseId, excluir){
    return this.drones.filter(d => d.base === baseId && d.id !== excluir && (d.estado === 'pronto' || d.estado === 'recarga')).sort((a, b) => b.bat - a.bat)[0] || null;
  },
  reservaAtual(){ const p = this.pedido; if (!p || p.status === 'encerrado' || !p.ativo) return null; return p.emVooReserva ? this.drone(p.emVooReserva) : this.melhorDisponivel(p.base, p.ativo); },
  criarPedido(ponto, raio, tipo = 'local'){
    const bp = baseMaisProxima(ponto), id = '#' + String(this.seq++).padStart(3, '0');
    this.pedido = { id, lat: ponto.lat, lng: ponto.lng, raio, base: bp.b.id, distBase: bp.d, status: 'alocando', ativo: null, emVooReserva: null,
      tempoVistoria: 0, trocas: 0, proxLembrete: CONFIG.lembreteSeg, lembretePendente: false, eventos: [],
      criadoEm: this.t, tempoChegada: null, segCoberto: 0, segDescoberto: 0, kit: null, kitsEntregues: 0, ultimoKit: null,
      tipo, boletins: [], proxBoletim: null,
      limiarTroca: CONFIG.bateriaAssumeAte + custoVooPct(bp.d) + CONFIG.margemPct };
    this.log(tipo === 'casa' ? `Casa vigiada ${id} registrada com raio de ${raio} m. Morador a caminho do ${ABRIGO.nome}` : `Solicitação ${id} registrada com raio de ${raio} m`, 'info');
    return this.pedido;
  },
  decolar(d, p){ d.estado = 'ida'; d.pedidoId = p.id; d.alvoAng = anguloDe(p, base(p.base)); d.alvo = deslocar(p, p.raio * 0.65, d.alvoAng); },
  alocar(){
    const p = this.pedido; if (!p || p.status !== 'alocando') return;
    const d = this.melhorDisponivel(p.base, null);
    this.decolar(d, p); p.ativo = d.id; p.status = 'a_caminho';
    this.log(`${d.id} decolou da ${base(p.base).nome} com ${Math.round(d.bat)}% de bateria`, 'ok', d);
  },
  boletim(texto, k = 'ok', titulo = null){ const p = this.pedido; if (!p || p.tipo !== 'casa') return; p.boletins.push({ t: this.t, texto, k, titulo }); },
  irPara(segDia){ const p = this.pedido; if (p && p.status !== 'encerrado') return; const atual = this.t % 86400; this.t += ((segDia - atual) + 86400) % 86400; },
  avancarAte(segDia){ let g = 0; while (Math.floor(this.t) % 86400 !== segDia && g++ < 90000) this.step(1); },
  limiarEfetivo(p, comKit){ return p.limiarTroca + (comKit ? ENTREGA_PCT : 0); },
  kitProntoParaTroca(p){ return !!(p.kit && p.kit.status === 'aguardando' && !p.kit.esperaProxima); },
  assumir(d){
    const p = this.pedido, velho = this.drone(p.ativo); velho.estado = 'volta';
    p.ativo = d.id; p.emVooReserva = null; p.trocas++; p.status = 'vistoria';
    if (p.kit && p.kit.esperaProxima) p.kit.esperaProxima = false;
    this.log(`${d.id} assumiu a área. ${velho.id} voltou para a base com ${Math.round(velho.bat)}%`, 'res', d);
  },
  aoChegar(d){
    const p = this.pedido; if (!p || d.pedidoId !== p.id) return;
    if (d.id === p.ativo && p.status === 'a_caminho'){
      p.status = 'vistoria'; p.tempoChegada = this.t - p.criadoEm;
      this.log(p.tipo === 'casa' ? `${d.id} chegou e começou a vigiar a casa` : `${d.id} chegou e começou a circular a área`, 'ok', d);
      if (p.tipo === 'casa'){ p.proxBoletim = this.t + CONFIG.boletimSeg;
        this.boletim(`${d.id} está sobre a sua casa, com ${Math.round(d.bat)}% de bateria. Fique no abrigo: o próximo boletim chega em 30 min.`, 'ok', 'O drone chegou à sua casa'); }
    } else if (d.id === p.emVooReserva){
      if (p.kit && p.kit.status === 'a_bordo' && p.kit.drone === d.id){
        d.estado = 'entrega'; d.entregaRest = CONFIG.entregaSeg;
        this.log(`${d.id} chegou com o kit e está indo até o ponto marcado`, 'res', d);
      } else this.assumir(d);
    }
  },
  pedirKit(itens){
    const p = this.pedido; if (!p || p.tipo === 'casa' || !(p.status === 'vistoria' || p.status === 'troca') || p.kit) return null;
    const peso = itens.reduce((s, i) => s + CATALOGO.find(c => c.id === i.id).g * i.qtd, 0);
    if (!peso || peso > CONFIG.cargaMaxG) return null;
    p.kit = { itens, peso, status: 'aguardando', esperaProxima: p.status === 'troca', drone: null, pedidoEm: this.t };
    this.log(`Kit pedido (${fmtPeso(peso)}). ${p.kit.esperaProxima ? 'Vai na troca seguinte, porque o reserva já saiu' : 'Vai na próxima troca de bateria'}`, 'info');
    return p.kit;
  },
  etaKit(){
    const p = this.pedido, k = p && p.kit, v = CONFIG.velocidadeMS; if (!k) return null;
    if (k.status === 'descendo'){ return Math.max(0, this.drone(k.drone).entregaRest); }
    if (k.status === 'a_bordo'){ const d = this.drone(k.drone); return (d.estado === 'ida' ? distM(d, d.alvo) / v : 0) + distM(d.estado === 'ida' ? d.alvo : d, p) / v + CONFIG.entregaSeg; }
    const lim = this.limiarEfetivo(p, true), viagem = p.distBase / v + CONFIG.entregaSeg + 20;
    if (k.esperaProxima && p.emVooReserva){
      const r = this.drone(p.emVooReserva), falta = distM(r, r.alvo);
      return falta / v + Math.max(0, (r.bat - custoVooPct(falta) - lim) / DRENO_S) + viagem;
    }
    const a = this.drone(p.ativo); return Math.max(0, (a.bat - lim) / DRENO_S) + viagem;
  },
  step(dt){
    this.t += dt; const p = this.pedido;
    for (const d of this.drones){
      if (d.estado === 'outro'){ d.ang += (CONFIG.velOrbitaMS / d.raio) * dt; Object.assign(d, deslocar(d.centro, d.raio, d.ang)); continue; }
      if (d.estado === 'ida' || d.estado === 'volta'){
        const alvo = d.estado === 'ida' ? d.alvo : base(d.base), r = mover(d, alvo, CONFIG.velocidadeMS * dt);
        d.lat = r.lat; d.lng = r.lng; d.bat = Math.max(1, d.bat - DRENO_S * dt);
        if (r.chegou){
          if (d.estado === 'ida'){ d.estado = 'vistoria'; d.ang = d.alvoAng; this.aoChegar(d); }
          else { d.estado = 'recarga'; this.log(`${d.id} pousou na ${base(d.base).nome} e começou a recarregar`, 'info', d); }
        }
      } else if (d.estado === 'vistoria' && p){
        const ro = p.raio * 0.65; d.ang += (CONFIG.velOrbitaMS / ro) * dt;
        const alvo = (p.alerta && d.id === p.ativo) ? p.alerta : deslocar(p, ro, d.ang);
        const r = mover(d, alvo, CONFIG.velocidadeMS * dt); d.lat = r.lat; d.lng = r.lng;
        d.bat = Math.max(1, d.bat - DRENO_S * dt);
      } else if (d.estado === 'entrega' && p && p.kit){
        const r = mover(d, p, CONFIG.velocidadeMS * dt); d.lat = r.lat; d.lng = r.lng; d.bat = Math.max(1, d.bat - DRENO_S * dt);
        if (r.chegou){
          if (p.kit.status === 'a_bordo'){ p.kit.status = 'descendo'; this.log(`${d.id} parou sobre o ponto e começou a descer o kit pelo cabo`, 'info', d); }
          d.entregaRest -= dt;
          if (d.entregaRest <= 0){
            p.kit.status = 'entregue'; p.kit.entregueEm = this.t; p.kitsEntregues++; p.ultimoKit = p.kit;
            this.log(`Kit entregue às ${fmtHora(Math.floor(this.t))} (${fmtPeso(p.kit.peso)})`, 'ok', d);
            p.kit = null; d.estado = 'vistoria'; d.ang = anguloDe(p, base(p.base)); this.assumir(d);
          }
        }
      } else if (d.estado === 'recarga'){
        d.bat = Math.min(100, d.bat + RECARGA_S * dt);
        if (d.bat >= 100){ d.estado = 'pronto'; this.log(`${d.id} recarregado e pronto como reserva`, 'res', d); }
      }
    }
    if (p && p.alerta && p.alerta.fase === 'ativo' && this.t >= p.alerta.chegadaViatura){
      p.alerta.fase = 'controlado';
      if (p.tipo === 'casa'){
        this.log(`Barco de patrulha (fictício) chegou à casa. ${p.alerta.agente} segue acompanhando`, 'ok');
        this.boletim(`A equipe de patrulha (fictícia) chegou de barco às ${fmtHora(Math.floor(this.t))}. O drone segue sobre a casa. Continue no abrigo.`, 'warn', 'Equipe na sua casa');
      } else this.log(`Viatura fictícia chegou à região. ${p.alerta.agente} segue acompanhando`, 'ok');
    }
    if (p && (p.status === 'vistoria' || p.status === 'troca')){
      p.tempoVistoria += dt;
      const coberto = this.drones.some(x => x.pedidoId === p.id && (x.estado === 'vistoria' || x.estado === 'entrega'));
      if (coberto) p.segCoberto += dt; else p.segDescoberto += dt;
      if (p.tipo === 'casa' && p.proxBoletim != null && this.t >= p.proxBoletim){
        p.proxBoletim += CONFIG.boletimSeg;
        if (!p.alerta){ const a = this.drone(p.ativo);
          this.boletim(`${ehNoite(this.t) ? 'Câmera térmica sem' : 'Câmera 360º sem'} movimento na casa e no entorno. ${a.id} sobre o local, com ${Math.round(a.bat)}% de bateria.`, 'ok', 'Casa verificada, sem movimento'); }
      }
      if (p.tempoVistoria >= p.proxLembrete){
        const h = Math.round(p.proxLembrete / 3600); p.proxLembrete += CONFIG.lembreteSeg; p.lembretePendente = true;
        this.log(`Lembrete enviado: vistoria ativa há ${h} h`, 'warn');
      }
      if (p.status === 'vistoria'){
        const a = this.drone(p.ativo);
        const comKit = this.kitProntoParaTroca(p);
        if (a.bat <= this.limiarEfetivo(p, comKit)){
          const r = this.melhorDisponivel(p.base, p.ativo);
          if (r){ this.decolar(r, p); p.emVooReserva = r.id; p.status = 'troca';
            if (comKit){ p.kit.status = 'a_bordo'; p.kit.drone = r.id; }
            this.log(`${a.id} com ${Math.round(a.bat)}% de bateria. Reserva ${r.id} decolou para assumir${comKit ? `, levando o seu kit (${fmtPeso(p.kit.peso)})` : ''}`, 'crit', a); }
        }
      }
    }
  },
  encerrar(){
    const p = this.pedido; if (!p || p.status === 'encerrado') return;
    [p.ativo, p.emVooReserva].forEach(id => { if (!id) return; const d = this.drone(id); if (d.estado === 'ida' || d.estado === 'vistoria' || d.estado === 'entrega') d.estado = 'volta'; });
    if (p.kit){ this.log('Kit não entregue: a vistoria foi encerrada antes da troca', 'warn'); p.kit = null; }
    p.emVooReserva = null; p.lembretePendente = false; p.status = 'encerrado'; p.alerta = null;
    this.log(`${p.tipo === 'casa' ? 'Vigilância da casa encerrada' : 'Vistoria encerrada'} após ${fmtDur(p.tempoVistoria)} de cobertura e ${p.trocas} ${p.trocas === 1 ? 'troca' : 'trocas'}`, 'info');
  },
  dispararAlerta(){
    const p = this.pedido; if (!p || !(p.status === 'vistoria' || p.status === 'troca') || p.alerta) return null;
    const casa = p.tipo === 'casa';
    const dist = casa ? Math.min(25, p.raio * 0.2) : p.raio * (ALERTA.distMin + Math.random() * (ALERTA.distMax - ALERTA.distMin));
    const pos = deslocar(p, dist, Math.random() * Math.PI * 2);
    const lista = casa ? CENARIOS_CASA : CENARIOS, cen = lista[Math.floor(Math.random() * lista.length)];
    p.alerta = { lat: pos.lat, lng: pos.lng, dist: Math.round(dist), drone: p.ativo, agente: ALERTA.agente, cenario: cen,
      inicio: this.t, chegadaViatura: this.t + (casa ? ALERTA.barcoEtaMin : ALERTA.viaturaEtaMin) * 60, fase: 'ativo' };
    if (casa){
      this.log(`Simulação: ${p.ativo} detectou ${cen.curto}`, 'crit');
      this.log(`${ALERTA.agente} (fictício) confirmou pela câmera térmica do ${p.ativo}`, 'warn');
      this.log('Barco de patrulha (fictício) chamado para a casa', 'warn');
      this.boletim(`O ${ALERTA.agente} (fictício) confirmou e chamou um barco de patrulha (fictício), que chega em ${ALERTA.barcoEtaMin} min. Não volte para casa: a equipe está a caminho.`, 'crit', 'Movimento na sua casa');
    } else {
      this.log(`Simulação: ${p.ativo} detectou ${cen.curto} a ${p.alerta.dist} m do ponto marcado`, 'crit');
      this.log(`${ALERTA.agente} (fictício) assumiu o acompanhamento pela câmera do ${p.ativo}`, 'warn');
      this.log('Viatura fictícia solicitada para a região', 'warn');
    }
    return p.alerta;
  },
  fecharAlerta(){ const p = this.pedido; if (!p || !p.alerta) return; p.alerta = null;
    if (p.tipo === 'casa'){ this.log('Equipe fictícia verificou a casa. A vigilância continua normalmente', 'info');
      this.boletim('A equipe fictícia verificou o local e saiu. O drone continua vigiando a sua casa.', 'ok', 'Casa verificada pela equipe'); }
    else this.log('Alerta simulado encerrado. A vistoria continua normalmente', 'info'); },
  prolongar(){ const p = this.pedido; if (!p) return; p.lembretePendente = false; this.log('Vistoria prolongada por mais 6 h', 'ok'); },
  pularParaTroca(){ const p = this.pedido; if (!p || p.status !== 'vistoria') return; const a = this.drone(p.ativo); a.bat = Math.min(a.bat, this.limiarEfetivo(p, this.kitProntoParaTroca(p)) + 0.4); },
  avancarAteLembrete(){ const p = this.pedido; if (!p || !(p.status === 'vistoria' || p.status === 'troca')) return;
    const alvo = p.proxLembrete - 20; let g = 0; while (p.tempoVistoria < alvo && g++ < 40000) this.step(1); }
};

/* ===================== 4) ILUSTRAÇÕES (linha clara: contorno de tinta, cor chapada) ===================== */
function droneSVG(cor, tam, o = {}){
  const L_ = 'var(--artifact-line)', S_ = 'var(--artifact-map-surface)';
  const pts = [[13,13],[51,13],[13,51],[51,51]];
  const scan = o.scan ? `<path class="scan" d="M32 32 L32 1 A31 31 0 0 1 58.8 16.5 Z" style="fill:${cor};opacity:.28"/>` +
    `<circle cx="32" cy="32" r="31" style="fill:none;stroke:${cor};stroke-width:1.5;opacity:.6"/>` : '';
  const rotors = pts.map(([x,y]) => `<circle cx="${x}" cy="${y}" r="10.5" style="fill:${S_};fill-opacity:.75;stroke:${L_};stroke-width:1.6"/><line x1="${x-7}" y1="${y}" x2="${x+7}" y2="${y}" style="stroke:${L_};stroke-width:1.6;stroke-linecap:round"/>`).join('');
  const arms = pts.map(([x,y]) => `<line x1="32" y1="32" x2="${x}" y2="${y}" style="stroke:${L_};stroke-width:4;stroke-linecap:round"/>`).join('');
  return `<svg viewBox="0 0 64 64" width="${tam}" height="${tam}" aria-hidden="true">${scan}${arms}${rotors}` +
    `<rect x="21" y="21" width="22" height="22" rx="6" style="fill:${cor};stroke:${L_};stroke-width:2.4"/>` +
    `<circle cx="32" cy="32" r="5.6" style="fill:${L_}"/><circle cx="30.2" cy="30.2" r="1.7" style="fill:${S_}"/></svg>`;
}
function baseSVG(){
  const L_ = 'var(--artifact-line)', S_ = 'var(--artifact-map-surface)';
  return `<svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true"><circle cx="20" cy="20" r="17" style="fill:${S_};stroke:${L_};stroke-width:2.2"/>` +
    `<circle cx="20" cy="20" r="12.5" style="fill:none;stroke:${L_};stroke-width:1.2;stroke-dasharray:3 3"/>` +
    `<path d="M14 12 V28 M26 12 V28 M14 20 H26" style="stroke:var(--artifact-accent);stroke-width:3.2;stroke-linecap:round;fill:none"/></svg>`;
}
document.getElementById('marca').innerHTML = droneSVG('var(--artifact-accent)', 52, {});

/* ===================== 5) TELA DO CIDADÃO ===================== */
const $ = id => document.getElementById(id);
const temMapa = typeof window.L !== 'undefined';
const UI = { modo: 'escolher', ponto: null, raio: 150, nEventos: -1, iconKeys: {}, tipo: 'local', rot: 'local', nBol: -1};
let marcaAbrigo = null;
let mapa, camadaPonto, camadaArea, camadaBanda, balao = null, balaoKey = '', marcadores = {};

function toast(msg, k = 'info'){ const t = $('toast'); t.textContent = msg; t.dataset.k = k; t.hidden = false; clearTimeout(toast._h); toast._h = setTimeout(() => t.hidden = true, 3600); }

function usarProvedor(i){
  const prov = PROVEDORES[i]; if (!prov){ toast('O mapa base não carregou neste ambiente. Os drones e a simulação continuam funcionando.', 'erro'); return; }
  (usarProvedor.camadas || []).forEach(c => mapa.removeLayer(c));
  $('mapwrap').classList.toggle('osm', prov.nome === 'osm');
  $('creditoMapa').textContent = prov.credito;
  let erros = 0, trocou = false;
  usarProvedor.camadas = prov.camadas.map(([url, opt]) => {
    const c = L.tileLayer(url, opt).addTo(mapa);
    c.on('tileerror', () => { if (!trocou && ++erros >= 4){ trocou = true; usarProvedor(i + 1); } });
    return c;
  });
}

function iniciarMapa(){
  if (!temMapa){ $('mapa').innerHTML = '<div class="maperr">O mapa não carregou (Leaflet via CDN). Use “Usar um ponto de exemplo” no painel: a simulação continua funcionando.</div>'; return; }
  mapa = L.map('mapa', { minZoom: 11, maxZoom: 18, maxBounds: L.latLngBounds([-30.22, -51.36], [-29.92, -51.02]) }).setView([-30.045, -51.195], 13);
  L.control.scale({ imperial: false, position: 'bottomright' }).addTo(mapa);
  usarProvedor(0);
  BASES.forEach(b => {
    L.circle([b.lat, b.lng], { radius: CONFIG.coberturaBaseM, interactive: false, color: 'var(--artifact-line)', opacity: .45, weight: 1.2, dashArray: '2 6', fill: false }).addTo(mapa);
    L.marker([b.lat, b.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'vd-icon', iconSize: [110, 60], iconAnchor: [55, 18],
      html: `<div class="basebox">${baseSVG()}<span class="dlabel">${b.nome} (fictícia)</span></div>` }) }).addTo(mapa);
  });
  OUTROS_PEDIDOS.forEach(p => L.circle([p.lat, p.lng], { radius: p.raio, interactive: false, color: 'var(--artifact-muted)', weight: 1.2, fillColor: 'var(--artifact-muted)', fillOpacity: .15 }).addTo(mapa));
  mapa.on('click', e => escolherPonto({ lat: e.latlng.lat, lng: e.latlng.lng }));
}

function escolherPonto(p){
  if (UI.modo !== 'escolher') return;
  const bp = baseMaisProxima(p);
  if (bp.d > CONFIG.coberturaBaseM){ toast('Esse ponto fica fora do alcance das bases fictícias. Escolha um ponto dentro dos círculos pontilhados.', 'erro'); return; }
  UI.ponto = p;
  const info = $('pontoInfo'); info.classList.add('set');
  info.innerHTML = `<strong>Ponto fictício</strong> em ${p.lat.toFixed(3)}, ${p.lng.toFixed(3)}<br>Atendido pela ${bp.b.nome}, a ${fmtNum(bp.d / 1000)} km`;
  $('btnSolicitar').disabled = false;
  $('dicaMapa').textContent = UI.tipo === 'casa' ? 'Ajuste o raio em volta da casa e peça a vigilância' : 'Ajuste o raio no painel e solicite a vistoria';
  desenharArea('previa');
}

function desenharArea(estilo){
  if (!temMapa || !UI.ponto) return;
  const ll = [UI.ponto.lat, UI.ponto.lng], A = 'var(--artifact-accent)', M = 'var(--artifact-muted)';
  const st = {
    previa:    { linha: { color: A, weight: 2, dashArray: '7 6', fillColor: A, fillOpacity: .08 }, banda: { color: A, weight: 0, opacity: 0 } },
    ativa:     { linha: { color: A, weight: 2, dashArray: null, fillColor: A, fillOpacity: .07 }, banda: { color: A, weight: 10, opacity: .22 } },
    encerrada: { linha: { color: M, weight: 1.5, dashArray: '4 6', fillColor: M, fillOpacity: .06 }, banda: { color: M, weight: 0, opacity: 0 } }
  }[estilo];
  if (!camadaArea){
    camadaBanda = L.circle(ll, Object.assign({ radius: UI.raio, interactive: false, fill: false }, st.banda)).addTo(mapa);
    camadaArea = L.circle(ll, Object.assign({ radius: UI.raio, interactive: false }, st.linha)).addTo(mapa);
    camadaPonto = L.circleMarker(ll, { radius: 5, interactive: false, color: 'var(--artifact-line)', weight: 2, fillColor: A, fillOpacity: 1 }).addTo(mapa);
  } else {
    camadaArea.setLatLng(ll).setRadius(UI.raio).setStyle(st.linha);
    camadaBanda.setLatLng(ll).setRadius(UI.raio).setStyle(st.banda);
    camadaPonto.setLatLng(ll);
  }
}
function limparArea(){ if (camadaArea){ [camadaArea, camadaBanda, camadaPonto].forEach(c => mapa.removeLayer(c)); camadaArea = camadaBanda = camadaPonto = null; } }

function posicaoExibida(d){
  if (d.estado !== 'pronto' && d.estado !== 'recarga') return [d.lat, d.lng];
  const naBase = Sim.drones.filter(x => x.base === d.base && (x.estado === 'pronto' || x.estado === 'recarga'));
  const i = naBase.indexOf(d), n = naBase.length, b = base(d.base);
  if (temMapa && mapa){
    const pt = mapa.latLngToContainerPoint([b.lat, b.lng]).add([(i - (n - 1) / 2) * 30, 56]);
    const ll = mapa.containerPointToLatLng(pt); return [ll.lat, ll.lng];
  }
  return [b.lat - 0.0045, b.lng + (i - (n - 1) / 2) * 0.0034];
}
function visualDrone(d){
  const p = Sim.pedido, vivo = p && p.status !== 'encerrado';
  if (vivo && d.id === p.ativo && d.estado !== 'pronto' && d.estado !== 'recarga') return { tipo: 'meu', cor: corBateria(d.bat), rot: d.id, tam: 54 };
  if (vivo && d.estado === 'entrega'){
    const desc = p.kit && p.kit.status === 'descendo' ? Math.min(1, (CONFIG.entregaSeg - d.entregaRest) / CONFIG.entregaSeg) : 0;
    return { tipo: 'entrega', cor: corBateria(d.bat), rot: `${d.id} entregando kit`, tam: 40, cabo: 6 + Math.round(desc * 4) * 8 };
  }
  const res = Sim.reservaAtual();
  if (vivo && res && d.id === res.id){
    const cor = (d.estado === 'pronto' && d.bat >= 100) ? 'var(--artifact-reserve)' : corBateria(d.bat);
    return { tipo: 'reserva', cor, rot: d.estado === 'ida' ? `${d.id} indo assumir` : `${d.id} reserva`, tam: 36 };
  }
  if (p && d.pedidoId === p.id && (d.estado === 'volta' || d.estado === 'ida' || d.estado === 'vistoria')) return { tipo: 'retorno', cor: corBateria(d.bat), rot: `${d.id} voltando`, tam: 32 };
  return { tipo: 'cinza', cor: 'var(--artifact-muted)', rot: '', tam: 24 };
}
function renderMapa(){
  const p = Sim.pedido, casaOn = UI.modo === 'escolher' ? UI.tipo === 'casa' : !!(p && p.tipo === 'casa' && p.status !== 'encerrado');
  $('mapwrap').classList.toggle('noite', ehNoite(Sim.t));
  if (!temMapa) return;
  if (casaOn && !marcaAbrigo){
    marcaAbrigo = L.marker([ABRIGO.lat, ABRIGO.lng], { interactive: false, keyboard: false, zIndexOffset: 500, icon: L.divIcon({ className: 'vd-icon', iconSize: [30, 30], iconAnchor: [15, 15],
      html: `<div class="abrigo-mk"><span class="ab-ico"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M3 10 L10 3 L17 10 V17 H3 Z" style="fill:var(--artifact-accent);stroke:var(--artifact-line);stroke-width:1.6;stroke-linejoin:round"/></svg></span><span class="dlabel">Você: ${ABRIGO.nome}</span></div>` }) }).addTo(mapa);
  } else if (!casaOn && marcaAbrigo){ mapa.removeLayer(marcaAbrigo); marcaAbrigo = null; }
  for (const d of Sim.drones){
    const v = visualDrone(d), key = `${v.tipo}|${v.cor}|${v.rot}|${v.cabo || 0}`, pos = posicaoExibida(d);
    let m = marcadores[d.id];
    if (!m) m = marcadores[d.id] = L.marker(pos, { interactive: false, keyboard: false }).addTo(mapa); else m.setLatLng(pos);
    if (UI.iconKeys[d.id] !== key){
      UI.iconKeys[d.id] = key;
      m.setIcon(L.divIcon({ className: 'vd-icon', iconSize: [v.tam, v.tam], iconAnchor: [v.tam / 2, v.tam / 2],
        html: v.tipo === 'entrega'
          ? `<div class="drone drone-entrega"><span class="cabo" style="height:${v.cabo}px"></span><span class="pacote" style="top:calc(50% + ${v.cabo}px)"></span>${droneSVG(v.cor, v.tam, {})}<span class="dlabel top">${v.rot}</span></div>`
          : `<div class="drone drone-${v.tipo}">${droneSVG(v.cor, v.tam, { scan: v.tipo === 'meu' })}${v.rot ? `<span class="dlabel">${v.rot}</span>` : ''}</div>` }));
      m.setZIndexOffset({ meu: 1000, entrega: 900, reserva: 800, retorno: 600, cinza: 0 }[v.tipo]);
    }
  }
}

const ROTULO = { alocando: 'Procurando drone', a_caminho: 'Drone a caminho', vistoria: 'Em vistoria', troca: 'Trocando bateria', encerrado: 'Vistoria encerrada' };
const ROTULO_CASA = { alocando: 'Procurando drone', a_caminho: 'Drone a caminho', vistoria: 'Casa vigiada', troca: 'Trocando bateria', encerrado: 'Vigilância encerrada' };
function renderTipo(){
  const casa = UI.tipo === 'casa';
  [...$('tipoPedido').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.t === UI.tipo ? 'true' : 'false'));
  $('casaNota').hidden = !casa;
  $('pedLead').textContent = casa ? 'Você vai para o abrigo e um drone fica sobre a sua casa, 24 horas, até você encerrar.' : 'Um drone fica circulando o ponto que você marcar, 24 horas, até você encerrar.';
  $('pontoLbl').textContent = casa ? 'Marque a sua casa no mapa' : 'Marque o ponto no mapa';
  $('btnSolicitar').textContent = casa ? 'Vigiar minha casa' : 'Solicitar vistoria';
}
function renderBoletins(){
  const p = Sim.pedido, on = UI.modo === 'acompanhar' && p && p.tipo === 'casa';
  $('cardBoletins').hidden = !on; if (!on) return;
  if (UI.nBol === p.boletins.length) return; UI.nBol = p.boletins.length;
  const u = p.boletins[p.boletins.length - 1], box = $('bolUltimo');
  if (!u){ box.dataset.k = 'warn'; box.innerHTML = '<strong>Aguardando o drone</strong>O primeiro boletim chega quando o drone estiver sobre a casa.'; }
  else { box.dataset.k = u.k; box.innerHTML = `<time>${fmtRelogio(Math.floor(u.t))}</time><strong>${u.titulo || 'Boletim'}</strong>${u.texto}`; }
  const ul = $('bolLista'); ul.innerHTML = '';
  p.boletins.slice(0, -1).reverse().slice(0, 4).forEach(b => {
    const li = document.createElement('li');
    li.innerHTML = `<i class="sw ${COR_EVT[b.k] || 'ok'}"></i><time>${fmtHora(Math.floor(b.t))}</time><span>${b.titulo || 'Boletim'}</span>`;
    ul.appendChild(li);
  });
}
const PASSO = { alocando: 0, a_caminho: 1, vistoria: 2, troca: 2, encerrado: 3 };
const COR_EVT = { info: 'mut', ok: 'ok', warn: 'warn', crit: 'crit', res: 'res' };

function renderPainel(){
  $('relogio').textContent = fmtRelogio(Sim.t); $('noiteTag').hidden = !ehNoite(Sim.t);
  const p = Sim.pedido, ac = UI.modo === 'acompanhar' && p;
  $('cardPedido').hidden = !!ac; $('cardStatus').hidden = !ac; $('cardTimeline').hidden = !ac; $('dicaMapa').hidden = !!ac;
  $('cardKit').hidden = !(ac && p.status !== 'encerrado' && p.tipo !== 'casa');
  $('btnPularTroca').disabled = !(ac && p.status === 'vistoria');
  $('btnPular6h').disabled = !(ac && (p.status === 'vistoria' || p.status === 'troca'));
  $('cardLembrete').hidden = !(ac && p.lembretePendente);
  if (!ac) return;

  const casa = p.tipo === 'casa';
  $('stTitulo').textContent = `${casa ? 'Casa vigiada' : 'Solicitação'} ${p.id}`;
  $('stSub').textContent = casa ? `Raio de ${p.raio} m em volta da casa. Você acompanha do ${ABRIGO.nome}. Pedido fictício, sem dados pessoais`
    : `Raio de ${p.raio} m, cerca de ${fmtArea(p.raio)}. Pedido fictício, sem dados pessoais`;
  const bd = $('stBadge'); bd.dataset.s = p.status; bd.textContent = (casa ? ROTULO_CASA : ROTULO)[p.status];
  $('stSteps').children[2].textContent = casa ? '3 Vigiando' : '3 Em vistoria';
  $('mTempoLbl').textContent = casa ? 'Casa vigiada há' : 'Em vistoria';
  $('mKitsLbl').textContent = casa ? 'Boletins enviados' : 'Kits entregues';
  [...$('stSteps').children].forEach((li, i) => { const k = PASSO[p.status]; li.className = (i < k || p.status === 'encerrado') ? 'done' : (i === k ? 'cur' : ''); });

  const d = p.ativo ? Sim.drone(p.ativo) : null;
  if (d){
    const b = Math.round(d.bat), cor = corBateria(d.bat);
    $('stDroneId').textContent = d.id;
    $('stDroneSub').textContent = p.status === 'encerrado' ? `Voltando para a ${base(p.base).nome}` : d.estado === 'ida' ? `Saiu da ${base(p.base).nome}` : casa ? 'Vigiando a sua casa' : 'Circulando a sua área';
    $('stBat').textContent = `${b}%`;
    $('stBatFill').style.width = `${b}%`; $('stBatFill').style.background = cor; $('stBar').style.background = cor;
    const k = `${classeBateria(d.bat)}|${d.id}`;
    if (UI.iconKey !== k){ UI.iconKey = k; $('stDroneIcon').innerHTML = droneSVG(cor, 46, {}); }
  } else {
    $('stDroneId').textContent = 'DR-..'; $('stDroneSub').textContent = 'Procurando o drone livre mais próximo';
    $('stBat').textContent = '--'; $('stBatFill').style.width = '0%'; $('stBar').style.background = 'var(--artifact-muted)';
    if (UI.iconKey !== 'none'){ UI.iconKey = 'none'; $('stDroneIcon').innerHTML = droneSVG('var(--artifact-muted)', 46, {}); }
  }

  let chegada = '--';
  if (p.status === 'a_caminho' && d) chegada = `faltam ${Math.max(1, Math.ceil(distM(d, d.alvo) / CONFIG.velocidadeMS / 60))} min`;
  else if (p.tempoChegada != null) chegada = `${Math.max(1, Math.round(p.tempoChegada / 60))} min`;
  $('mChegada').textContent = chegada;
  $('mTempo').textContent = fmtDur(p.tempoVistoria);
  const tot = p.segCoberto + p.segDescoberto, pct = tot > 0 ? p.segCoberto / tot * 100 : null;
  $('mCob').textContent = pct == null ? '--' : `${pct >= 99.95 ? '100' : fmtNum(pct)}%`;
  $('mDesc').textContent = tot > 0 ? `${Math.floor(p.segDescoberto / 60)} min` : '--';
  $('mTrocas').textContent = p.trocas;
  $('mKits').textContent = casa ? p.boletins.length : p.kitsEntregues;

  const r = Sim.reservaAtual(), rv = $('stReserva');
  if (r && p.status !== 'encerrado'){
    rv.hidden = false;
    const cls = (r.estado === 'pronto' && r.bat >= 100) ? 'res' : classeBateria(r.bat);
    const txt = p.emVooReserva ? `Reserva <strong>${r.id}</strong> a caminho para assumir, com ${Math.round(r.bat)}%`
      : r.estado === 'pronto' ? `Reserva <strong>${r.id}</strong> pronta na ${base(r.base).nome}, com 100%`
      : `Reserva <strong>${r.id}</strong> recarregando na ${base(r.base).nome}, com ${Math.round(r.bat)}%`;
    rv.innerHTML = `<i class="sw ${cls}"></i><span>${txt}</span>`;
  } else rv.hidden = true;

  const cam = ehNoite(Sim.t) ? 'câmera térmica' : 'câmera 360º';
  $('stMsg').textContent = casa ? {
    alocando: 'Procurando o drone livre mais próximo da sua casa. Você já pode seguir para o abrigo.',
    a_caminho: d ? `${d.id} saiu da ${base(p.base).nome} e está indo até a sua casa. Siga para o abrigo com segurança.` : '',
    vistoria: d ? `${d.id} está vigiando a sua casa num raio de ${p.raio} m com ${cam}. Um agente fictício acompanha pelo painel. Fique no abrigo.` : '',
    troca: d ? `A bateria do ${d.id} está baixa. O reserva assume antes de o ${d.id} voltar, sem deixar a sua casa descoberta.` : '',
    encerrado: `Vigilância encerrada. A casa ficou coberta por ${fmtDur(p.tempoVistoria)}, com ${p.trocas} ${p.trocas === 1 ? 'troca' : 'trocas'} de bateria e ${p.boletins.length} boletins.`
  }[p.status] : {
    alocando: 'Procurando o drone livre mais próximo do ponto marcado.',
a_caminho: d ? `${d.id} saiu da ${base(p.base).nome} e está indo até o ponto marcado.` : '',
    vistoria: d ? `${d.id} está circulando o ponto num raio de ${p.raio} m com câmera 360º. Um agente fictício acompanha pelo painel de controle.` : '',
    troca: d ? `A bateria do ${d.id} está baixa. O reserva já saiu da base e assume a área antes de o ${d.id} voltar, sem deixar o ponto descoberto.` : '',
    encerrado: `Vistoria encerrada. Cobertura de ${fmtDur(p.tempoVistoria)} com ${p.trocas} ${p.trocas === 1 ? 'troca' : 'trocas'} de bateria.`
  }[p.status];
  if (p.alerta && casa) $('stMsg').textContent = p.alerta.fase === 'ativo'
    ? 'Movimento detectado na sua casa. Não volte para casa: a equipe de patrulha (fictícia) está a caminho.'
    : 'A equipe fictícia chegou à sua casa. O drone continua sobre o local. Continue no abrigo.';
  else if (p.alerta) $('stMsg').textContent = p.alerta.fase === 'ativo'
    ? `Alerta simulado na sua área. Fique em casa e siga as orientações no mapa. ${p.alerta.agente} já está cuidando da situação.`
    : `O alerta simulado está sob acompanhamento. A viatura fictícia chegou e a vistoria continua.`;
  $('btnEncerrar').hidden = p.status === 'encerrado';
  $('btnNovo').hidden = p.status !== 'encerrado';
  if (p.lembretePendente) $('lembreteTxt').textContent = casa ? `Sua casa está sendo vigiada há ${Math.floor(p.tempoVistoria / 3600)} h. Você quer manter o drone sobre ela?` : `Sua vistoria está ativa há ${Math.floor(p.tempoVistoria / 3600)} h. Você quer manter o drone no local?`;

  if (UI.nEventos !== p.eventos.length){
    UI.nEventos = p.eventos.length;
    const ul = $('timeline'); ul.innerHTML = '';
    p.eventos.slice().reverse().forEach((e, i) => {
      const li = document.createElement('li');
      li.innerHTML = `<i class="sw ${COR_EVT[e.tipo]}"></i><time>${fmtRelogio(Math.floor(e.t))}</time><span>${e.texto}</span>`;
      ul.appendChild(li);
    });
  }
  if (temMapa && camadaArea) desenharArea(p.status === 'encerrado' ? 'encerrada' : 'ativa');
}
function renderAlerta(){
  const p = Sim.pedido, ac = UI.modo === 'acompanhar' && p, a = ac ? p.alerta : null, wrap = $('mapwrap');
  wrap.classList.toggle('alerta-on', !!a);
  wrap.classList.toggle('alerta-vivo', !!a && a.fase === 'ativo');
  $('alertCard').hidden = !a; $('stAlerta').hidden = !a;
  const btn = $('btnAlerta');
  btn.disabled = !(ac && (p.alerta || p.status === 'vistoria' || p.status === 'troca'));
  btn.textContent = a ? 'Encerrar alerta' : 'Simular alerta';
  if (!a){ if (balao && temMapa){ mapa.removeLayer(balao); balao = null; balaoKey = ''; } return; }

  const drone = p.ativo || a.drone, vivo = a.fase === 'ativo', casa = p.tipo === 'casa';
  $('alertCard').dataset.fase = a.fase;
  const resta = Math.max(0, a.chegadaViatura - Sim.t);
  if (casa){
    $('acTitulo').textContent = vivo ? 'Movimento na sua casa' : 'Equipe na sua casa';
    $('acTexto').textContent = vivo
      ? `A câmera térmica do ${a.drone} registrou ${a.cenario.texto}. Não volte para casa: a equipe está a caminho.`
      : `O barco de patrulha (fictício) chegou. O ${drone} continua sobre a casa até a equipe liberar.`;
    $('acAgente').innerHTML = `<strong>${a.agente}</strong> (fictício) confirmou o movimento pela câmera do ${drone}.`;
    $('acViatura').innerHTML = vivo
      ? `Um barco de patrulha (fictício) já foi chamado. Chegada em <b>${Math.max(1, Math.ceil(resta / 60))} min</b>`
      : `<b>Barco de patrulha (fictício) na casa</b> desde ${fmtHora(Math.floor(a.chegadaViatura))}`;
  } else {
    $('acTitulo').textContent = vivo ? 'Situação suspeita na sua área' : 'Situação acompanhada pelo agente';
    $('acTexto').textContent = vivo
      ? `A câmera 360º do ${a.drone} registrou ${a.cenario.texto}, a ${a.dist} m do ponto que você marcou.`
      : `A viatura fictícia chegou à região. O ${drone} continua sobre o local até o agente liberar.`;
    $('acAgente').innerHTML = `<strong>${a.agente}</strong> (fictício) está cuidando da situação pela câmera do ${drone}.`;
    $('acViatura').innerHTML = vivo
      ? `Uma viatura fictícia já foi solicitada para a região. Chegada em <b>${Math.max(1, Math.ceil(resta / 60))} min</b>`
      : `<b>Viatura no local</b> desde ${fmtHora(Math.floor(a.chegadaViatura))}`;
  }
  const dk = casa ? 'casa' : 'local';
  if (UI.dicasKey !== dk){ UI.dicasKey = dk; $('acDicas').innerHTML = casa ? DICAS_CASA : DICAS_LOCAL; }
  $('btnFecharAlerta').hidden = vivo;

  if (temMapa){
    const k = `${a.fase}|${drone}`;
    if (!balao){ balao = L.marker([a.lat, a.lng], { interactive: false, keyboard: false, zIndexOffset: 2000 }).addTo(mapa); }
    if (balaoKey !== k){
      balaoKey = k;
      balao.setIcon(L.divIcon({ className: 'vd-icon', iconSize: [230, 74], iconAnchor: [115, 66],
        html: `<div class="balloon ${vivo ? '' : 'ok'}"><div class="bl-box"><strong>${drone}</strong> ${casa ? (vivo ? 'detectou movimento na sua casa' : 'acompanha a casa com a equipe') : (vivo ? 'detectou uma situação suspeita aqui' : 'acompanha o local com a viatura')}<small>Solicitação ${p.id}, raio de ${p.raio} m. Simulação</small></div><div class="bl-tail"></div><div class="bl-dot"></div></div>` }));
    }
  }
}
const DICAS_LOCAL = $('acDicas').innerHTML;
const DICAS_CASA = '<li>Não volte para casa: a equipe já está a caminho</li><li>Não peça para vizinhos ou parentes irem até lá</li><li>Não confronte ninguém. Nenhum bem vale a sua vida</li><li>Numa situação real, ligue 190 (Polícia Militar)</li>';
function focarAlerta(a){
  if (!temMapa || !a) return;
  const el = $('mapwrap'), w = el.clientWidth, h = el.clientHeight;
  mapa.setView([a.lat, a.lng], Math.max(mapa.getZoom(), 15), { animate: false });
  if (w > 760){ const pt = mapa.latLngToContainerPoint([a.lat, a.lng]); const card = $('alertCard').offsetWidth + 24; mapa.panBy([pt.x - (card + (w - card) / 2), pt.y - h * 0.45], { animate: false }); }
}
/* ---- Kit ---- */
const carrinho = {};
const pesoCarrinho = () => CATALOGO.reduce((s, c) => s + (carrinho[c.id] || 0) * c.g, 0);
function montarListaKit(){
  const ul = $('kitLista'); ul.innerHTML = '';
  CATALOGO.forEach(c => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${c.nome}<small>${fmtPeso(c.g)}</small></span>
      <span class="stepper" role="group" aria-label="Quantidade de ${c.nome}">
        <button type="button" data-a="-" data-id="${c.id}" aria-label="Remover ${c.nome}">−</button>
        <output id="q-${c.id}">0</output>
        <button type="button" data-a="+" data-id="${c.id}" aria-label="Adicionar ${c.nome}">+</button></span>`;
    ul.appendChild(li);
  });
  ul.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.dataset.id, c = CATALOGO.find(x => x.id === id);
    if (b.dataset.a === '+' && pesoCarrinho() + c.g <= CONFIG.cargaMaxG) carrinho[id] = (carrinho[id] || 0) + 1;
    if (b.dataset.a === '-' && carrinho[id]) carrinho[id]--;
    renderKit();
  });
}
function limparCarrinho(){ CATALOGO.forEach(c => carrinho[c.id] = 0); }
function pedirKit(){
  const itens = CATALOGO.filter(c => carrinho[c.id]).map(c => ({ id: c.id, qtd: carrinho[c.id] }));
  const k = Sim.pedirKit(itens); if (!k) return;
  limparCarrinho();
  toast(k.esperaProxima ? 'Kit pedido. Ele vai na troca seguinte.' : 'Kit pedido. Ele vai na próxima troca de bateria.');
  render();
}
function renderKit(){
  const p = Sim.pedido; if (!p || UI.modo !== 'acompanhar') return;
  const k = p.kit, pode = (p.status === 'vistoria' || p.status === 'troca');
  $('kitMontar').hidden = !!k;
  $('kitStatus').hidden = !k;
  const peso = pesoCarrinho();
  $('kitPeso').textContent = fmtPeso(peso);
  const f = $('kitFill'); f.style.width = `${Math.min(100, peso / CONFIG.cargaMaxG * 100)}%`; f.classList.toggle('cheio', peso > CONFIG.cargaMaxG * 0.9);
  CATALOGO.forEach(c => {
    const q = carrinho[c.id] || 0; $(`q-${c.id}`).textContent = q;
    const li = $(`q-${c.id}`).parentNode;
    li.children[0].disabled = !pode || q === 0;
    li.children[2].disabled = !pode || peso + c.g > CONFIG.cargaMaxG;
  });
  $('btnPedirKit').disabled = !pode || peso === 0;
  $('kitOff').hidden = pode;
  if (k){
    const eta = Sim.etaKit(), min = eta == null ? null : Math.max(1, Math.ceil(eta / 60));
    const res = Sim.reservaAtual();
    let titulo, texto;
    if (k.status === 'aguardando' && k.esperaProxima){ titulo = `Seu kit vai na troca seguinte, em cerca de ${min} min`; texto = 'O reserva desta troca já tinha saído da base quando você pediu.'; }
    else if (k.status === 'aguardando'){ titulo = `Seu kit chega com o ${res ? res.id : 'reserva'} na próxima troca, em cerca de ${min} min`; texto = `Carga de ${fmtPeso(k.peso)}. Ele sai da base quando a bateria do ${p.ativo} pedir a troca.`; }
    else if (k.status === 'a_bordo'){ titulo = `O ${k.drone} está a caminho com o seu kit, chega em cerca de ${min} min`; texto = `Carga de ${fmtPeso(k.peso)}. O ${p.ativo} continua sobre a área até o kit ser entregue.`; }
    else { titulo = `O ${k.drone} está descendo o kit pelo cabo`; texto = `Fique em casa: o kit desce até o ponto marcado. Faltam cerca de ${min} min.`; }
    $('kitStTitulo').textContent = titulo; $('kitStTexto').textContent = texto;
    const idx = { aguardando: 0, a_bordo: 1, descendo: 2 }[k.status];
    [...$('kitSteps').children].forEach((li, i) => li.className = i < idx ? 'done' : i === idx ? 'cur' : '');
  }
  const u = p.ultimoKit, ul = $('kitUltimo');
  ul.hidden = !u;
  if (u) ul.innerHTML = `<i class="sw ok"></i><span>Kit entregue às ${fmtHora(Math.floor(u.entregueEm))}: ${u.itens.map(i => `${i.qtd}x ${nomeItem(i.id).toLowerCase()}`).join(', ')}</span>`;
}

/* ---- Demonstração guiada ---- */
const GUIA = [
  { titulo: 'Marcar o ponto e o raio', texto: 'O cidadão marca no mapa o ponto que quer manter vigiado e escolhe o raio. Ele não informa nome, telefone nem endereço.',
    iniciar(){ reiniciar(); setTipo('local'); setVel(60); escolherPonto(PONTO_EXEMPLO); setRaio(150); if (temMapa) mapa.setView([PONTO_EXEMPLO.lat, PONTO_EXEMPLO.lng], 14); }, pronto: () => true },
  { titulo: 'O drone sai da base e chega ao local', texto: 'O drone livre mais próximo decola. O cidadão acompanha a bateria e o tempo de chegada.',
    iniciar(){ solicitar(); }, pronto: () => Sim.pedido && Sim.pedido.status === 'vistoria', espera: 'O drone está a caminho.' },
  { titulo: 'Pedir um kit de suprimentos', texto: 'Com a vistoria ativa, o cidadão escolhe itens de até 2 kg. O kit vai no drone reserva, que já viria para a troca de bateria.',
    iniciar(){ limparCarrinho(); carrinho.agua = 2; carrinho.powerbank = 1; carrinho.socorros = 1; pedirKit(); mostrar('cardKit'); }, pronto: () => true },
  { titulo: 'Troca de bateria com entrega do kit', texto: 'O reserva sai da base com o kit, desce o pacote por um cabo e só depois assume a vistoria. A área não fica descoberta em nenhum momento.',
    iniciar(){ Sim.pularParaTroca(); mostrar('cardKit'); }, pronto: () => Sim.pedido && Sim.pedido.kitsEntregues > 0 && Sim.pedido.status === 'vistoria', espera: 'A troca e a entrega estão acontecendo.' },
  { titulo: 'Alerta de situação suspeita', texto: 'A câmera 360º registra uma situação suspeita, simulada. Um agente fictício assume, uma viatura fictícia é solicitada e o cidadão recebe orientações.',
    iniciar(){ const a = Sim.dispararAlerta(); render(); focarAlerta(a); }, pronto: () => Sim.pedido && Sim.pedido.alerta && Sim.pedido.alerta.fase === 'controlado', espera: 'A viatura fictícia está a caminho.' },
  { titulo: 'Encerrar e ver o impacto', texto: 'Ao encerrar, os indicadores mostram o tempo de chegada, a cobertura contínua, os minutos descobertos, as trocas e os kits entregues.',
    iniciar(){ Sim.fecharAlerta(); Sim.encerrar(); render(); mostrar('cardStatus'); if (temMapa){ const p = Sim.pedido; mapa.setView([p.lat, p.lng], 14); } }, pronto: () => true }
];
const GUIA_CASA = [
  { titulo: 'Sair de casa sem deixar a casa sozinha', texto: 'Na enchente, muita gente ficou em casa com medo de saque e arriscou a vida. Aqui o morador marca a casa, escolhe “Vou sair, vigiem minha casa” e segue para o abrigo. São 21:30.',
    iniciar(){ reiniciar(); setTipo('casa'); Sim.irPara(21 * 3600 + 1800); setVel(60); escolherPonto(PONTO_EXEMPLO); setRaio(80); if (temMapa) mapa.fitBounds(L.latLngBounds([[ABRIGO.lat, ABRIGO.lng], [PONTO_EXEMPLO.lat, PONTO_EXEMPLO.lng]]).pad(0.4)); }, pronto: () => true },
  { titulo: 'O drone assume a casa', texto: 'O drone livre mais próximo vai até a casa. O morador acompanha pelo celular, já no abrigo.',
    iniciar(){ solicitar(); mostrar('cardStatus'); }, pronto: () => Sim.pedido && Sim.pedido.status === 'vistoria', espera: 'O drone está indo até a casa.' },
  { titulo: 'Boletins durante a noite', texto: 'A cada 30 minutos chega um boletim: casa verificada com câmera térmica, sem movimento. As trocas de bateria não deixam a casa descoberta. O relógio avançou até 02:10.',
    iniciar(){ Sim.avancarAte(2 * 3600 + 600); mostrar('cardBoletins'); }, pronto: () => true },
  { titulo: 'Movimento na casa vazia', texto: 'De madrugada, a câmera térmica registra um barco a remo junto à casa, simulado. O agente fictício confirma e chama um barco de patrulha (fictício). O morador recebe: não volte para casa, a equipe está a caminho.',
    iniciar(){ const a = Sim.dispararAlerta(); render(); focarAlerta(a); mostrar('cardBoletins'); }, pronto: () => Sim.pedido && Sim.pedido.alerta && Sim.pedido.alerta.fase === 'controlado', espera: 'O barco de patrulha (fictício) está a caminho.' },
  { titulo: 'A equipe chega e a casa segue vigiada', texto: 'A equipe fictícia verifica o local e o drone continua sobre a casa. O morador passou a noite no abrigo, em segurança e informado, sem precisar voltar.',
    iniciar(){ Sim.fecharAlerta(); render(); mostrar('cardBoletins'); }, pronto: () => true }
];
const ROTEIROS = { local: GUIA, casa: GUIA_CASA };
const roteiro = () => ROTEIROS[UI.rot];
function mostrar(id){ const el = $(id); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
function iniciarGuia(rot = 'local'){ UI.rot = rot; UI.guia = 0; $('guia').hidden = false; $('mapwrap').classList.add('guia-on'); roteiro()[0].iniciar(); render(); }
function proximoGuia(){
  const R = roteiro();
  if (UI.guia == null || !R[UI.guia].pronto()) return;
  if (UI.guia === R.length - 1){ sairGuia(); return; }
  UI.guia++; R[UI.guia].iniciar(); render();
}
function sairGuia(){ UI.guia = null; $('guia').hidden = true; $('mapwrap').classList.remove('guia-on'); }
function renderGuia(){
  if (UI.guia == null) return;
  const R = roteiro(), e = R[UI.guia], ok = e.pronto(), ultimo = UI.guia === R.length - 1;
  $('gEtapa').textContent = `${UI.rot === 'casa' ? 'Casa vigiada, etapa' : 'Etapa'} ${UI.guia + 1} de ${R.length}`;
  $('gTitulo').textContent = e.titulo; $('gTexto').textContent = e.texto;
  const bar = $('gBarra');
  if (bar.children.length !== R.length){ bar.innerHTML = ''; for (let i = 0; i < R.length; i++) bar.appendChild(document.createElement('li')); }
  [...bar.children].forEach((li, i) => li.className = i < UI.guia ? 'done' : i === UI.guia ? 'cur' : '');
  const b = $('gProximo'); b.disabled = !ok; b.textContent = ultimo ? 'Concluir' : 'Próximo';
  $('gEspera').textContent = ok ? '' : (e.espera || '');
}

function render(){ renderMapa(); renderPainel(); renderAlerta(); renderKit(); renderBoletins(); renderGuia(); }

/* Eventos */
$('raio').addEventListener('input', e => {
  UI.raio = +e.target.value; $('raioVal').textContent = `${UI.raio} m`; $('areaPrev').textContent = `cobre cerca de ${fmtArea(UI.raio)}`;
  if (UI.ponto) desenharArea('previa');
});
$('btnExemplo').addEventListener('click', () => { escolherPonto(PONTO_EXEMPLO); if (temMapa) mapa.setView([PONTO_EXEMPLO.lat, PONTO_EXEMPLO.lng], 14); });
function setVel(v){
  Sim.velocidade = v; $('velLabel').textContent = `${v}x`;
  [...$('vel').children].forEach(x => x.setAttribute('aria-pressed', +x.dataset.v === v ? 'true' : 'false'));
}
function setRaio(r){ const el = $('raio'); el.value = r; UI.raio = r; $('raioVal').textContent = `${r} m`; $('areaPrev').textContent = `cobre cerca de ${fmtArea(r)}`; if (UI.ponto) desenharArea('previa'); }
function novoPedido(){
  UI.modo = 'escolher'; UI.ponto = null; limparArea(); limparCarrinho();
  const info = $('pontoInfo'); info.classList.remove('set'); info.textContent = 'Nenhum ponto marcado';
  $('btnSolicitar').disabled = true; $('dicaMapa').textContent = 'Toque ou clique no mapa no local que você quer manter vigiado';
  render();
}
function setTipo(t){ if (UI.modo !== 'escolher') return; UI.tipo = t; renderTipo();
  if (UI.ponto) $('dicaMapa').textContent = t === 'casa' ? 'Ajuste o raio em volta da casa e peça a vigilância' : 'Ajuste o raio no painel e solicite a vistoria';
  render(); }
function reiniciar(){ const p = Sim.pedido; if (p && p.status !== 'encerrado'){ Sim.fecharAlerta(); Sim.encerrar(); } novoPedido(); }
function solicitar(){
  if (!UI.ponto || UI.modo !== 'escolher') return;
  const p = Sim.criarPedido(UI.ponto, UI.raio, UI.tipo);
  UI.modo = 'acompanhar'; UI.nEventos = -1; UI.nBol = -1; desenharArea('ativa');
  if (temMapa){ const b = base(p.base); mapa.fitBounds(L.latLngBounds([[b.lat, b.lng], [p.lat, p.lng]]).pad(0.35)); }
  toast(p.tipo === 'casa' ? `Casa vigiada ${p.id} registrada. Siga para o abrigo com segurança.` : `Vistoria solicitada. ${p.id} registrada.`);
  setTimeout(() => Sim.alocar(), 1300);
  render();
}
$('btnSolicitar').addEventListener('click', solicitar);
$('btnEncerrar').addEventListener('click', () => { Sim.encerrar(); toast('Vistoria encerrada.'); render(); });
$('btnEncerrarLembrete').addEventListener('click', () => { Sim.encerrar(); toast('Vistoria encerrada.'); render(); });
$('btnProlongar').addEventListener('click', () => { Sim.prolongar(); toast('Vistoria prolongada por mais 6 h.'); render(); });
$('btnNovo').addEventListener('click', novoPedido);
$('btnPedirKit').addEventListener('click', pedirKit);
$('btnGuia').addEventListener('click', () => iniciarGuia('local'));
$('btnGuiaCasa').addEventListener('click', () => iniciarGuia('casa'));
$('tipoPedido').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTipo(b.dataset.t); });
$('gProximo').addEventListener('click', proximoGuia);
$('gSair').addEventListener('click', sairGuia);
$('btnPularTroca').addEventListener('click', () => { Sim.pularParaTroca(); render(); });
$('btnPular6h').addEventListener('click', () => { Sim.avancarAteLembrete(); render(); });
$('btnAlerta').addEventListener('click', () => {
  const p = Sim.pedido; if (!p) return;
  if (p.alerta){ Sim.fecharAlerta(); toast('Alerta simulado encerrado.'); render(); return; }
  const a = Sim.dispararAlerta(); render(); focarAlerta(a);
});
$('btnFecharAlerta').addEventListener('click', () => { Sim.fecharAlerta(); toast('Alerta simulado encerrado.'); render(); });
$('vel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; setVel(+b.dataset.v);
});

Sim.init(); limparCarrinho(); montarListaKit(); renderTipo(); iniciarMapa(); render();
setInterval(() => { Sim.step((CONFIG.tickMs / 1000) * Sim.velocidade); render(); }, CONFIG.tickMs);
})();
