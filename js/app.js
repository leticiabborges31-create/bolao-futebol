/* ============================================
   BOLÃO DE FUTEBOL - APLICAÇÃO
   ============================================ */

// --- Estado da aplicação (localStorage) ---
const STORAGE_KEY = 'bolao-futebol-data';

function loadData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw);
  return { boloes: [], palpites: {} };
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// --- Jogos de exemplo por campeonato ---
const JOGOS_CAMPEONATO = {
  brasileirao: [
    { casa: 'Flamengo', fora: 'Palmeiras' },
    { casa: 'Corinthians', fora: 'São Paulo' },
    { casa: 'Grêmio', fora: 'Internacional' },
    { casa: 'Atlético-MG', fora: 'Cruzeiro' },
    { casa: 'Botafogo', fora: 'Fluminense' },
    { casa: 'Santos', fora: 'Vasco' },
  ],
  'copa-brasil': [
    { casa: 'Flamengo', fora: 'Athletico-PR' },
    { casa: 'Palmeiras', fora: 'Grêmio' },
    { casa: 'São Paulo', fora: 'Fortaleza' },
    { casa: 'Cruzeiro', fora: 'Bahia' },
  ],
  libertadores: [
    { casa: 'Flamengo', fora: 'River Plate' },
    { casa: 'Palmeiras', fora: 'Boca Juniors' },
    { casa: 'Atlético-MG', fora: 'Peñarol' },
    { casa: 'Botafogo', fora: 'Olimpia' },
  ],
  'copa-mundo': [
    { casa: 'Brasil', fora: 'Alemanha' },
    { casa: 'Argentina', fora: 'França' },
    { casa: 'Espanha', fora: 'Holanda' },
    { casa: 'Itália', fora: 'Inglaterra' },
    { casa: 'Portugal', fora: 'Bélgica' },
  ],
  outro: [
    { casa: 'Time A', fora: 'Time B' },
    { casa: 'Time C', fora: 'Time D' },
    { casa: 'Time E', fora: 'Time F' },
  ],
};

const CAMPEONATO_NOMES = {
  brasileirao: 'Brasileirão Série A',
  'copa-brasil': 'Copa do Brasil',
  libertadores: 'Libertadores',
  'copa-mundo': 'Copa do Mundo',
  outro: 'Outro',
};

// --- Navegação ---
function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  const targetPage = document.getElementById('page-' + page);
  if (targetPage) {
    targetPage.classList.add('active');
  }

  const activeLink = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (activeLink) {
    activeLink.classList.add('active');
  }

  // Fecha menu mobile
  document.querySelector('.nav-links').classList.remove('open');

  // Atualiza conteúdo dinâmico
  if (page === 'palpites') renderPalpitesPage();
  if (page === 'ranking') renderRankingPage();
}

// --- Inicialização da navegação ---
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const page = link.getAttribute('data-page');
    navigateTo(page);
  });
});

// Menu mobile toggle
document.querySelector('.menu-toggle').addEventListener('click', () => {
  document.querySelector('.nav-links').classList.toggle('open');
});

// --- Toast ---
function showToast(message) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.remove(), 3000);
}

// --- CRIAR BOLÃO ---
document.getElementById('form-criar-bolao').addEventListener('submit', (e) => {
  e.preventDefault();

  const nome = document.getElementById('nome-bolao').value.trim();
  const campeonato = document.getElementById('campeonato').value;
  const participantesRaw = document.getElementById('participantes').value.trim();

  if (!nome || !campeonato || !participantesRaw) return;

  const participantes = participantesRaw
    .split(',')
    .map(p => p.trim())
    .filter(p => p.length > 0);

  if (participantes.length < 2) {
    showToast('Adicione pelo menos 2 participantes!');
    return;
  }

  const data = loadData();
  const bolao = {
    id: Date.now().toString(),
    nome,
    campeonato,
    participantes,
    jogos: JOGOS_CAMPEONATO[campeonato] || JOGOS_CAMPEONATO.outro,
  };

  data.boloes.push(bolao);
  saveData(data);

  // Limpa form
  e.target.reset();

  showToast('Bolão criado com sucesso!');
  renderBoloesLista();
});

function renderBoloesLista() {
  const data = loadData();
  const container = document.getElementById('lista-boloes');
  const section = document.getElementById('boloes-criados');

  if (data.boloes.length === 0) {
    section.style.display = 'none';
    return;
  }

  section.style.display = 'block';
  container.innerHTML = data.boloes.map(b => `
    <div class="bolao-card">
      <h4>${escapeHtml(b.nome)}</h4>
      <span class="campeonato-tag">${CAMPEONATO_NOMES[b.campeonato] || b.campeonato}</span>
      <p class="participantes-text">Participantes: ${b.participantes.map(escapeHtml).join(', ')}</p>
    </div>
  `).join('');
}

// --- PALPITES ---
function renderPalpitesPage() {
  const data = loadData();
  const semBolao = document.getElementById('sem-bolao-msg');
  const palpitesArea = document.getElementById('palpites-area');

  if (data.boloes.length === 0) {
    semBolao.style.display = 'block';
    palpitesArea.style.display = 'none';
    return;
  }

  semBolao.style.display = 'none';
  palpitesArea.style.display = 'block';

  // Popula select de bolões
  const selectBolao = document.getElementById('select-bolao-palpite');
  selectBolao.innerHTML = data.boloes.map(b =>
    `<option value="${b.id}">${escapeHtml(b.nome)}</option>`
  ).join('');

  selectBolao.onchange = () => renderPalpitesJogos();
  renderPalpitesJogos();
}

function renderPalpitesJogos() {
  const data = loadData();
  const bolaoId = document.getElementById('select-bolao-palpite').value;
  const bolao = data.boloes.find(b => b.id === bolaoId);

  if (!bolao) return;

  // Popula select de participantes
  const selectParticipante = document.getElementById('select-participante');
  selectParticipante.innerHTML = bolao.participantes.map(p =>
    `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`
  ).join('');

  selectParticipante.onchange = () => preencherPalpitesExistentes();

  // Renderiza jogos
  const jogosContainer = document.getElementById('jogos-lista');
  jogosContainer.innerHTML = bolao.jogos.map((jogo, i) => `
    <div class="jogo-card" data-jogo-index="${i}">
      <span class="time time-casa">${escapeHtml(jogo.casa)}</span>
      <input type="number" min="0" max="99" class="palpite-casa" data-index="${i}" placeholder="0">
      <span class="vs">X</span>
      <input type="number" min="0" max="99" class="palpite-fora" data-index="${i}" placeholder="0">
      <span class="time time-fora">${escapeHtml(jogo.fora)}</span>
    </div>
  `).join('');

  preencherPalpitesExistentes();
}

function preencherPalpitesExistentes() {
  const data = loadData();
  const bolaoId = document.getElementById('select-bolao-palpite').value;
  const participante = document.getElementById('select-participante').value;
  const key = `${bolaoId}_${participante}`;

  if (data.palpites[key]) {
    data.palpites[key].forEach((p, i) => {
      const casaInput = document.querySelector(`.palpite-casa[data-index="${i}"]`);
      const foraInput = document.querySelector(`.palpite-fora[data-index="${i}"]`);
      if (casaInput) casaInput.value = p.casa;
      if (foraInput) foraInput.value = p.fora;
    });
  }
}

function salvarPalpites() {
  const data = loadData();
  const bolaoId = document.getElementById('select-bolao-palpite').value;
  const participante = document.getElementById('select-participante').value;
  const key = `${bolaoId}_${participante}`;

  const bolao = data.boloes.find(b => b.id === bolaoId);
  if (!bolao) return;

  const palpites = bolao.jogos.map((_, i) => {
    const casaInput = document.querySelector(`.palpite-casa[data-index="${i}"]`);
    const foraInput = document.querySelector(`.palpite-fora[data-index="${i}"]`);
    return {
      casa: parseInt(casaInput.value) || 0,
      fora: parseInt(foraInput.value) || 0,
    };
  });

  data.palpites[key] = palpites;
  saveData(data);

  showToast(`Palpites de ${participante} salvos!`);
}

// --- RANKING ---
function renderRankingPage() {
  const data = loadData();
  const semBolao = document.getElementById('sem-bolao-ranking');
  const rankingArea = document.getElementById('ranking-area');

  if (data.boloes.length === 0) {
    semBolao.style.display = 'block';
    rankingArea.style.display = 'none';
    return;
  }

  semBolao.style.display = 'none';
  rankingArea.style.display = 'block';

  const selectBolao = document.getElementById('select-bolao-ranking');
  selectBolao.innerHTML = data.boloes.map(b =>
    `<option value="${b.id}">${escapeHtml(b.nome)}</option>`
  ).join('');

  selectBolao.onchange = () => renderRankingTabela();
  renderRankingTabela();
}

function renderRankingTabela() {
  const data = loadData();
  const bolaoId = document.getElementById('select-bolao-ranking').value;
  const bolao = data.boloes.find(b => b.id === bolaoId);

  if (!bolao) return;

  // Gera resultados aleatórios simulados (em app real viria de API)
  const resultados = gerarResultadosSimulados(bolao);

  // Calcula pontuação de cada participante
  const ranking = bolao.participantes.map(p => {
    const key = `${bolaoId}_${p}`;
    const palpites = data.palpites[key];
    let pontos = 0;
    let exatos = 0;
    let vencedores = 0;

    if (palpites) {
      palpites.forEach((palpite, i) => {
        const res = resultados[i];
        if (palpite.casa === res.casa && palpite.fora === res.fora) {
          pontos += 3;
          exatos++;
        } else {
          const palpiteResult = Math.sign(palpite.casa - palpite.fora);
          const realResult = Math.sign(res.casa - res.fora);
          if (palpiteResult === realResult) {
            pontos += 1;
            vencedores++;
          }
        }
      });
    }

    return { nome: p, pontos, exatos, vencedores };
  });

  ranking.sort((a, b) => b.pontos - a.pontos || b.exatos - a.exatos);

  const medals = ['🥇', '🥈', '🥉'];

  const container = document.getElementById('ranking-tabela');
  container.innerHTML = `
    <table class="ranking-table">
      <thead>
        <tr>
          <th>#</th>
          <th style="text-align:left">Participante</th>
          <th>Exatos</th>
          <th>Vencedor</th>
          <th>Pontos</th>
        </tr>
      </thead>
      <tbody>
        ${ranking.map((r, i) => `
          <tr>
            <td class="ranking-pos">
              ${i < 3 ? `<span class="medal">${medals[i]}</span>` : ''}
              ${i + 1}º
            </td>
            <td class="ranking-nome">${escapeHtml(r.nome)}</td>
            <td>${r.exatos}</td>
            <td>${r.vencedores}</td>
            <td class="ranking-pts">${r.pontos}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
    <p style="text-align:center; margin-top:1rem; color:var(--text-muted); font-size:0.85rem;">
      * Resultados simulados para demonstração. Em produção, os placares viriam de uma API de esportes.
    </p>
  `;
}

function gerarResultadosSimulados(bolao) {
  // Gera resultados consistentes baseados no ID do bolão (seed)
  let seed = parseInt(bolao.id) || 12345;
  function random() {
    seed = (seed * 16807 + 0) % 2147483647;
    return (seed - 1) / 2147483646;
  }

  return bolao.jogos.map(() => ({
    casa: Math.floor(random() * 4),
    fora: Math.floor(random() * 3),
  }));
}

// --- Utilidades ---
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Inicialização ---
document.addEventListener('DOMContentLoaded', () => {
  renderBoloesLista();
});
