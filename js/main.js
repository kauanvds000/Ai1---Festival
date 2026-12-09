/* =========================================================
   ROCK IN VISEU — JavaScript Principal (js/main.js)
   Funcionalidades implementadas:
   1. Data e hora atual em tempo real (todas as páginas - Req. 1c)
   1b. Contagem decrescente dinâmica para o início do festival
   2. Menu de navegação responsivo com submenus (PC e telemóvel - Req. 1b)
   3. Slider/Carrossel automático com controlos e pausa no hover (Req. 1a)
   4. Separadores (tabs) interativos da agenda por palco e fallback de fotos
   5. Mapa interativo do recinto em SVG com tooltip dinâmico
   ========================================================= */

document.addEventListener('DOMContentLoaded', function () {

  /* ---------------------------------------------------------
     1. DATA E HORA ATUAL (Requisito 1c — todas as páginas)
     Obtém a data e hora do sistema do cliente (client-side)
     e atualiza o elemento #relogio no rodapé a cada segundo.
     --------------------------------------------------------- */
  const relogio = document.getElementById('relogio');

  function atualizarRelogio() {
    const agora = new Date();
    const data = agora.toLocaleDateString('pt-PT', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
    const hora = agora.toLocaleTimeString('pt-PT');

    // Coloca a primeira letra do dia da semana em maiúscula
    const dataFormatada = data.charAt(0).toUpperCase() + data.slice(1);
    relogio.textContent = '🕒 ' + dataFormatada + ' · ' + hora;
  }

  if (relogio) {
    atualizarRelogio();
    setInterval(atualizarRelogio, 1000);
  }

  /* ---------------------------------------------------------
     1b. CONTAGEM DECRESCENTE PARA O FESTIVAL
     Calcula a diferença em milissegundos entre a data atual e
     o dia do evento (10 de dezembro de 2026 às 18h00).
     --------------------------------------------------------- */
  const DATA_FESTIVAL = new Date('2026-12-10T18:00:00');
  const cdDias = document.getElementById('cdDias');
  const cdHoras = document.getElementById('cdHoras');
  const cdMin = document.getElementById('cdMin');
  const cdSeg = document.getElementById('cdSeg');
  let timerContagem = null;

  /** Formata números inferiores a 10 com zero à esquerda (ex: "09") */
  function doisDigitos(n) {
    return String(n).padStart(2, '0');
  }

  function atualizarContagem() {
    const diff = Math.max(0, DATA_FESTIVAL - new Date());

    // Quando o festival começa, substitui o contador e liberta o temporizador
    if (diff === 0) {
      const barraContagem = document.querySelector('.contagem');
      if (barraContagem) {
        barraContagem.textContent = '🤘 O Rock in Viseu já começou!';
      }
      if (timerContagem) clearInterval(timerContagem);
      return;
    }

    const dias = Math.floor(diff / 86400000);
    const horas = Math.floor((diff % 86400000) / 3600000);
    const min = Math.floor((diff % 3600000) / 60000);
    const seg = Math.floor((diff % 60000) / 1000);

    cdDias.textContent = dias;
    if (cdHoras) cdHoras.textContent = doisDigitos(horas);
    if (cdMin) cdMin.textContent = doisDigitos(min);
    if (cdSeg) cdSeg.textContent = doisDigitos(seg);
  }

  if (cdDias) {
    atualizarContagem();
    timerContagem = setInterval(atualizarContagem, 1000);
  }

  /* ---------------------------------------------------------
     2. MENU DE NAVEGAÇÃO E SUBMENUS (Requisito 1b)
     No desktop, os submenus abrem via CSS (:hover).
     No telemóvel (<= 896px / 56rem), o botão hambúrguer abre
     o painel e os submenus funcionam em modo acordeão.
     --------------------------------------------------------- */
  const menuToggle = document.getElementById('menuToggle');
  const navs = document.querySelectorAll('.nav');
  const itensComSub = document.querySelectorAll('.tem-sub');
  const header = document.querySelector('.header');
  const MOBILE = 896; // Corresponde ao breakpoint @media (max-width: 56rem)

  /** Fecha o menu mobile e todos os submenus abertos */
  function fecharMenu() {
    navs.forEach(function (n) { n.classList.remove('aberto'); });
    itensComSub.forEach(function (item) { item.classList.remove('aberto'); });
    if (header) header.classList.remove('menu-aberto');
    if (menuToggle) {
      menuToggle.classList.remove('aberto');
      menuToggle.setAttribute('aria-expanded', 'false');
    }
  }

  // Alterna abertura/fecho do menu hambúrguer em ecrãs pequenos
  if (menuToggle) {
    menuToggle.addEventListener('click', function () {
      const aberto = menuToggle.classList.toggle('aberto');
      navs.forEach(function (n) { n.classList.toggle('aberto', aberto); });
      if (header) header.classList.toggle('menu-aberto', aberto); // fundo mais escuro com o menu aberto
      menuToggle.setAttribute('aria-expanded', String(aberto));
      if (!aberto) {
        itensComSub.forEach(function (item) { item.classList.remove('aberto'); });
      }
    });
  }

  // No telemóvel, o primeiro toque num item pai abre/fecha o respetivo submenu
  document.querySelectorAll('.tem-sub > .nav__link').forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (window.innerWidth <= MOBILE) {
        e.preventDefault();
        const itemAtual = link.parentElement;
        // Fecha outros submenus para evitar que o menu ultrapasse a altura máxima
        itensComSub.forEach(function (item) {
          if (item !== itemAtual) item.classList.remove('aberto');
        });
        itemAtual.classList.toggle('aberto');
      }
    });
  });

  // Fecha o menu ao clicar numa opção do submenu
  document.querySelectorAll('.submenu a').forEach(function (a) {
    a.addEventListener('click', fecharMenu);
  });

  // Fecha o menu se o utilizador clicar fora do cabeçalho
  document.addEventListener('click', function (e) {
    if (window.innerWidth <= MOBILE && !e.target.closest('.header')) {
      fecharMenu();
    }
  });

  // Limpa classes mobile se o ecrã for redimensionado para desktop
  window.addEventListener('resize', function () {
    if (window.innerWidth > MOBILE) {
      fecharMenu();
    }
  });

  /* ---------------------------------------------------------
     3. SLIDER / CARROSSEL DE IMAGENS (Requisito 1a)
     Alterna automaticamente entre 3 fotografias a cada 4s,
     com botões anterior/seguinte, indicadores (dots) e pausa
     quando o cursor está sobre a secção ou o separador oculto.
     --------------------------------------------------------- */
  const slides = document.querySelectorAll('.slide');
  const dotsContainer = document.getElementById('dots');
  const INTERVALO = 4000; // Intervalo de mudança automática: 4 segundos
  let atual = 0;
  let temporizador = null;

  if (slides.length > 0 && dotsContainer) {
    // Gera dinamicamente um indicador (dot) por cada slide existente
    slides.forEach(function (_, i) {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot' + (i === 0 ? ' ativo' : '');
      dot.setAttribute('aria-label', 'Ir para a imagem ' + (i + 1));
      dot.addEventListener('click', function () {
        mostrarSlide(i);
        reiniciar();
      });
      dotsContainer.appendChild(dot);
    });

    const dots = dotsContainer.querySelectorAll('.dot');

    /** Ativa o slide de índice n (com navegação circular) */
    function mostrarSlide(n) {
      slides[atual].classList.remove('ativo');
      dots[atual].classList.remove('ativo');
      atual = (n + slides.length) % slides.length;
      slides[atual].classList.add('ativo');
      dots[atual].classList.add('ativo');
    }

    function seguinte() { mostrarSlide(atual + 1); }
    function anterior() { mostrarSlide(atual - 1); }

    function parar() {
      clearInterval(temporizador);
      temporizador = null;
    }

    function reiniciar() {
      parar();
      temporizador = setInterval(seguinte, INTERVALO);
    }

    const btnNext = document.getElementById('next');
    const btnPrev = document.getElementById('prev');
    if (btnNext) btnNext.addEventListener('click', function () { seguinte(); reiniciar(); });
    if (btnPrev) btnPrev.addEventListener('click', function () { anterior(); reiniciar(); });

    // Pausa o slider enquanto o rato está sobre a área principal ou nos controlos
    const zonaHoverSlider = document.querySelector('.intro') || document.querySelector('.slider__controlos');
    if (zonaHoverSlider) {
      zonaHoverSlider.addEventListener('mouseenter', parar);
      zonaHoverSlider.addEventListener('mouseleave', reiniciar);
    }

    // Pausa quando o separador do browser não está visível
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        parar();
      } else {
        reiniciar();
      }
    });

    reiniciar();
  }

  /* ---------------------------------------------------------
     4. CARTAZ: SEPARADORES (TABS) POR PALCO
     Permite alternar entre o alinhamento do Palco Viseu e do
     Palco Dão, incluindo navegação direta a partir do submenu.
     --------------------------------------------------------- */
  const tabs = document.querySelectorAll('.tab');
  const palcos = document.querySelectorAll('.cartaz__dia');

  /** Mostra o cartaz correspondente ao palco selecionado ("viseu" ou "dao") */
  function mostrarPalco(palco) {
    tabs.forEach(function (t) {
      const ativo = t.dataset.palco === palco;
      t.classList.toggle('ativo', ativo);
      t.setAttribute('aria-selected', String(ativo));
    });
    palcos.forEach(function (p) {
      p.classList.toggle('ativo', p.dataset.palco === palco);
    });
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      mostrarPalco(tab.dataset.palco);
    });
  });

  // Liga os itens do submenu "Agenda" ao separador do palco respetivo
  document.querySelectorAll('.submenu a[data-palco]').forEach(function (a) {
    a.addEventListener('click', function () {
      const palcoEscolhido = a.dataset.palco;
      if (tabs.length) {
        mostrarPalco(palcoEscolhido);
      } else {
        // Se o clique ocorrer noutra página, guarda a escolha para aplicar ao carregar index.html
        sessionStorage.setItem('palcoSelecionado', palcoEscolhido);
      }
    });
  });

  // Ao abrir a página inicial, verifica se foi selecionado um palco no submenu de outra página
  const palcoGuardado = sessionStorage.getItem('palcoSelecionado');
  if (palcoGuardado && tabs.length) {
    mostrarPalco(palcoGuardado);
    sessionStorage.removeItem('palcoSelecionado');
  }

  /* ---------------------------------------------------------
     4b. FALLBACK DAS FOTOGRAFIAS DOS ARTISTAS
     Se a foto de um artista ainda não estiver na pasta img/artistas,
     mostra uma silhueta padrão no lugar da imagem partida.
     --------------------------------------------------------- */
  function semFoto(img) {
    img.src = 'img/artistas/sem-foto.svg';
  }

  document.querySelectorAll('.artista img').forEach(function (img) {
    if (img.complete && img.naturalWidth === 0) {
      semFoto(img); // Já falhou antes do script correr
    } else {
      img.addEventListener('error', function () { semFoto(img); });
    }
  });

  /* ---------------------------------------------------------
     5. MAPA INTERATIVO DO RECINTO (SVG)
     Apresenta um balão informativo (tooltip) que acompanha o
     cursor ao passar pelas zonas clicáveis do recinto.
     --------------------------------------------------------- */
  const mapa = document.querySelector('.mapa__container');
  const tooltip = document.getElementById('mapaTooltip');
  const feedbackMapa = document.getElementById('mapaFeedback');

  if (mapa && tooltip) {
    const TEXTOS = {
      'Palco Viseu': 'Clica para comprar bilhete',
      'Palco Dão': 'Clica para comprar bilhete',
      'Restauração': 'Ementas disponíveis em breve',
      'Loja Oficial': 'Loja online disponível em breve'
    };

    document.querySelectorAll('.zona').forEach(function (zona) {
      const nome = zona.dataset.nome;

      // Mostra o tooltip ao entrar com o rato na zona
      zona.addEventListener('mouseenter', function () {
        tooltip.innerHTML = '<strong>' + nome + '</strong> · ' + TEXTOS[nome];
        tooltip.classList.add('visivel');
      });

      // Atualiza a posição relativa do tooltip conforme o movimento do rato
      zona.addEventListener('mousemove', function (e) {
        const caixa = mapa.getBoundingClientRect();
        tooltip.style.left = (e.clientX - caixa.left) + 'px';
        tooltip.style.top = (e.clientY - caixa.top) + 'px';
      });

      zona.addEventListener('mouseleave', function () {
        tooltip.classList.remove('visivel');
      });

      // Suporte para navegação por teclado (acessibilidade)
      zona.addEventListener('focus', function () {
        const caixaMapa = mapa.getBoundingClientRect();
        const caixaZona = zona.getBoundingClientRect();
        tooltip.innerHTML = '<strong>' + nome + '</strong> · ' + TEXTOS[nome];
        tooltip.style.left = (caixaZona.left - caixaMapa.left + caixaZona.width / 2) + 'px';
        tooltip.style.top = (caixaZona.top - caixaMapa.top) + 'px';
        tooltip.classList.add('visivel');
      });

      zona.addEventListener('blur', function () {
        tooltip.classList.remove('visivel');
      });

      // Para zonas informativas sem hiperligação (Restauração e Loja Oficial)
      if (!zona.matches('a')) {
        const mostrarFeedback = function () {
          if (feedbackMapa) {
            feedbackMapa.textContent = nome + ': ' + TEXTOS[nome] + '.';
          }
        };

        zona.addEventListener('click', mostrarFeedback);
        zona.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            mostrarFeedback();
          }
        });
      }
    });
  }
});

/* ---------------------------------------------------------
     6. SUBSCRIÇÃO DE NEWSLETTER (página de contactos)
     Valida nome (sem números, mínimo 3 letras) e formato de
     email antes de permitir a subscrição.
     --------------------------------------------------------- */
  const formNewsletter = document.getElementById('formNewsletter');

  if (formNewsletter) {
    const nlNome = document.getElementById('nlNome');
    const nlEmail = document.getElementById('nlEmail');

    const grupoNlNome = document.getElementById('grupoNlNome');
    const grupoNlEmail = document.getElementById('grupoNlEmail');
    const erroNlNome = document.getElementById('erroNlNome');
    const erroNlEmail = document.getElementById('erroNlEmail');
    const nlMsg = document.getElementById('newsletterMsg');

    const CHAVE_NL = 'rockinviseu_newsletter';

    /** Define ou limpa a mensagem de erro de um campo */
    function definirErro(grupo, elementoErro, mensagem) {
      if (grupo) grupo.classList.toggle('erro', Boolean(mensagem));
      if (elementoErro) elementoErro.textContent = mensagem || '';
    }

    /** Valida o campo Nome (obrigatório, sem números, apenas letras e mínimo 3 caracteres) */
    function validarNome() {
      const valor = nlNome.value.trim();

      if (!valor) {
        definirErro(grupoNlNome, erroNlNome, 'O nome é obrigatório.');
        return false;
      }
      if (/\d/.test(valor)) {
        definirErro(grupoNlNome, erroNlNome, 'O nome não pode conter números.');
        return false;
      }
      if (!/^[A-Za-zÀ-ÿ\s'-]{3,}$/.test(valor)) {
        definirErro(grupoNlNome, erroNlNome, 'O nome deve ter pelo menos 3 letras e sem símbolos inválidos.');
        return false;
      }

      definirErro(grupoNlNome, erroNlNome, '');
      return true;
    }

    /** Valida o campo E-mail (obrigatório, sem espaços e com formato válido) */
    function validarEmail() {
      const valor = nlEmail.value.trim();

      if (!valor) {
        definirErro(grupoNlEmail, erroNlEmail, 'O e-mail é obrigatório.');
        return false;
      }
      if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(valor)) {
        definirErro(grupoNlEmail, erroNlEmail, 'Formato de e-mail inválido (ex: nome@dominio.pt).');
        return false;
      }

      definirErro(grupoNlEmail, erroNlEmail, '');
      return true;
    }

    // Validação em tempo real enquanto o utilizador escreve
    nlNome.addEventListener('input', function () {
      nlMsg.textContent = '';
      if (/\d/.test(nlNome.value)) {
        definirErro(grupoNlNome, erroNlNome, 'O nome não pode conter números.');
      } else if (grupoNlNome.classList.contains('erro')) {
        validarNome();
      }
    });

    nlEmail.addEventListener('input', function () {
      nlMsg.textContent = '';
      if (grupoNlEmail.classList.contains('erro')) {
        validarEmail();
      }
    });

    // Só permite subscrever se nome e e-mail forem válidos
    formNewsletter.addEventListener('submit', function (e) {
      e.preventDefault();
      nlMsg.textContent = '';

      const nomeValido = validarNome();
      const emailValido = validarEmail();

      if (!nomeValido) { nlNome.focus(); return; }
      if (!emailValido) { nlEmail.focus(); return; }

      const nome = nlNome.value.trim();
      const email = nlEmail.value.trim().toLowerCase();

      const lista = JSON.parse(localStorage.getItem(CHAVE_NL) || '[]');
      const jaExiste = lista.some(function (item) { return item.email === email; });

      if (jaExiste) {
        definirErro(grupoNlEmail, erroNlEmail, 'Este e-mail já está subscrito na nossa newsletter.');
        nlEmail.focus();
        return;
      }

      lista.push({ nome: nome, email: email, data: new Date().toLocaleString('pt-PT') });
      localStorage.setItem(CHAVE_NL, JSON.stringify(lista));

      formNewsletter.reset();
      nlMsg.textContent = 'Obrigado, ' + nome + '! Subscrição confirmada com sucesso. 🤘';
      nlMsg.className = 'newsletter__msg newsletter__msg--sucesso';
    });
  }

  /* ---------------------------------------------------------
     7. PERGUNTAS MAIS FREQUENTES — ACORDEÃO (página de bilhetes)
     Alterna a abertura/fecho das respostas e mantém apenas uma
     pergunta aberta de cada vez.
     --------------------------------------------------------- */
  const faqItens = document.querySelectorAll('.faq__item');

  if (faqItens.length > 0) {
    faqItens.forEach(function (item) {
      const botao = item.querySelector('.faq__pergunta');
      const icone = item.querySelector('.faq__icone');

      if (!botao) return;

      botao.addEventListener('click', function () {
        const vaiAbrir = !item.classList.contains('ativo');

        // Fecha todas as outras perguntas antes de abrir a atual
        faqItens.forEach(function (outro) {
          outro.classList.remove('ativo');
          const outroBtn = outro.querySelector('.faq__pergunta');
          const outroIcone = outro.querySelector('.faq__icone');
          if (outroBtn) outroBtn.setAttribute('aria-expanded', 'false');
          if (outroIcone) outroIcone.textContent = '+';
        });

        if (vaiAbrir) {
          item.classList.add('ativo');
          botao.setAttribute('aria-expanded', 'true');
          if (icone) icone.textContent = '−';
        }
      });
    });
  }