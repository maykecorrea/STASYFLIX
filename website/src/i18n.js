// StashFlix Global Web i18n + IP Geolocation Engine (16 Languages / 177+ Countries)

export const LANGUAGES = [
  { code: 'pt', htmlLang: 'pt-BR', dir: 'ltr', nativeName: 'Português', regionLabel: 'Brasil / Portugal', flag: '/flags/br.png' },
  { code: 'en', htmlLang: 'en-US', dir: 'ltr', nativeName: 'English', regionLabel: 'Global / US / UK', flag: '/flags/us.png' },
  { code: 'es', htmlLang: 'es-ES', dir: 'ltr', nativeName: 'Español', regionLabel: 'España / LatAm', flag: '/flags/es.png' },
  { code: 'fr', htmlLang: 'fr-FR', dir: 'ltr', nativeName: 'Français', regionLabel: 'France / Canada', flag: '/flags/fr.png' },
  { code: 'de', htmlLang: 'de-DE', dir: 'ltr', nativeName: 'Deutsch', regionLabel: 'Deutschland / AT / CH', flag: '/flags/de.png' },
  { code: 'it', htmlLang: 'it-IT', dir: 'ltr', nativeName: 'Italiano', regionLabel: 'Italia', flag: '/flags/it.png' },
  { code: 'ru', htmlLang: 'ru-RU', dir: 'ltr', nativeName: 'Русский', regionLabel: 'Россия / CIS', flag: '/flags/ru.png' },
  { code: 'ar', htmlLang: 'ar-SA', dir: 'rtl', nativeName: 'العربية', regionLabel: 'الشرق الأوسط', flag: '/flags/sa.png' },
  { code: 'hi', htmlLang: 'hi-IN', dir: 'ltr', nativeName: 'हिन्दी', regionLabel: 'भारत (India)', flag: '/flags/in.png' },
  { code: 'zh', htmlLang: 'zh-CN', dir: 'ltr', nativeName: '中文 (简体)', regionLabel: '中国 / 台湾 / 香港', flag: '/flags/cn.png' },
  { code: 'ja', htmlLang: 'ja-JP', dir: 'ltr', nativeName: '日本語', regionLabel: '日本 (Japan)', flag: '/flags/jp.png' },
  { code: 'ko', htmlLang: 'ko-KR', dir: 'ltr', nativeName: '한국어', regionLabel: '대한민국 (Korea)', flag: '/flags/kr.png' },
  { code: 'tr', htmlLang: 'tr-TR', dir: 'ltr', nativeName: 'Türkçe', regionLabel: 'Türkiye', flag: '/flags/tr.png' },
  { code: 'id', htmlLang: 'id-ID', dir: 'ltr', nativeName: 'Bahasa Indonesia', regionLabel: 'Indonesia / MY', flag: '/flags/id.png' },
  { code: 'nl', htmlLang: 'nl-NL', dir: 'ltr', nativeName: 'Nederlands', regionLabel: 'Nederland / BE', flag: '/flags/nl.png' },
  { code: 'pl', htmlLang: 'pl-PL', dir: 'ltr', nativeName: 'Polski', regionLabel: 'Polska', flag: '/flags/pl.png' },
];

export const LANG_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

// ISO-3166-1 alpha-2 Country Code -> Language Code (177+ Play Store territories)
const COUNTRY_TO_LANG = {
  // Português
  BR: 'pt', PT: 'pt', AO: 'pt', MZ: 'pt', CV: 'pt', GW: 'pt', ST: 'pt', TL: 'pt', MO: 'pt',
  // Español
  ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', VE: 'es', EC: 'es',
  GT: 'es', CU: 'es', BO: 'es', DO: 'es', HN: 'es', PY: 'es', SV: 'es', NI: 'es',
  CR: 'es', PA: 'es', UY: 'es', GQ: 'es', PR: 'es',
  // Français
  FR: 'fr', MC: 'fr', LU: 'fr', SN: 'fr', CI: 'fr', CM: 'fr', MG: 'fr', ML: 'fr',
  BF: 'fr', NE: 'fr', TD: 'fr', GN: 'fr', RW: 'fr', BJ: 'fr', BI: 'fr', TG: 'fr',
  CF: 'fr', CG: 'fr', CD: 'fr', GA: 'fr', DJ: 'fr', KM: 'fr', HT: 'fr', RE: 'fr',
  GP: 'fr', MQ: 'fr', GF: 'fr', PF: 'fr', NC: 'fr',
  // Deutsch
  DE: 'de', AT: 'de', LI: 'de', CH: 'de',
  // Italiano
  IT: 'it', SM: 'it', VA: 'it',
  // Русский
  RU: 'ru', BY: 'ru', KZ: 'ru', KG: 'ru', TJ: 'ru', UZ: 'ru', AM: 'ru', AZ: 'ru', MD: 'ru', TM: 'ru',
  // العربية
  SA: 'ar', AE: 'ar', EG: 'ar', MA: 'ar', DZ: 'ar', IQ: 'ar', SY: 'ar', YE: 'ar',
  JO: 'ar', LB: 'ar', LY: 'ar', OM: 'ar', KW: 'ar', QA: 'ar', BH: 'ar', TN: 'ar',
  PS: 'ar', SD: 'ar', MR: 'ar', SO: 'ar',
  // हिन्दी
  IN: 'hi', NP: 'hi',
  // 中文
  CN: 'zh', TW: 'zh', HK: 'zh',
  // 日本語
  JP: 'ja',
  // 한국어
  KR: 'ko',
  // Türkçe
  TR: 'tr',
  // Bahasa Indonesia
  ID: 'id', MY: 'id', BN: 'id',
  // Nederlands
  NL: 'nl', BE: 'nl', SR: 'nl', AW: 'nl', CW: 'nl', SX: 'nl',
  // Polski
  PL: 'pl',
};

export function countryToLanguage(countryCode) {
  if (!countryCode) return 'en';
  const cc = String(countryCode).trim().toUpperCase();
  return COUNTRY_TO_LANG[cc] || 'en';
}

export function detectBrowserLanguage() {
  try {
    const raw = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    const base = raw.split('-')[0];
    if (LANG_MAP[base]) return base;
  } catch {}
  return 'en';
}

const pt = {
  meta_title: 'StashFlix — Cofre de Fotos e Vídeos AES-256 para Android, Calculadora Falsa & Painel Web',
  meta_desc: 'Esconda fotos, vídeos e áudios no Android com criptografia AES-256 real. Calculadora Falsa, Cofre Falso (PIN Isca), Selfie de Intruso, Camuflagem de Ícone, restauração em novo celular e Painel Web para baixar backup em .ZIP no PC.',
  lang_auto: 'Automático (por IP)',
  lang_detected_prefix: 'IP detectado:',

  nav_features: 'Recursos',
  nav_plans: 'Planos',
  nav_compare: 'Comparativo',
  nav_faq: 'FAQ',
  nav_support: 'Suporte',
  nav_access: 'Acessar Cofre',
  nav_open_panel: 'Abrir Meu Painel →',

  hero_pill: 'APP COFRE DE FOTOS AES-256 PARA ANDROID • PAINEL WEB .ZIP',
  hero_h1: 'Cofre de Fotos e Vídeos.<br /><span class="accent-gradient">Blindagem Profissional.</span>',
  hero_sub: 'Esconda fotos, vídeos e áudios no Android com <strong>criptografia AES-256 real</strong>, <strong>Calculadora Falsa</strong>, <strong>Cofre Isca</strong> e <strong>Selfie de Intruso</strong>. Restaure tudo ao trocar de celular ou baixe seu backup completo em <strong>.ZIP</strong> no PC pelo Painel Web.',
  hero_play: 'BAIXAR NO GOOGLE PLAY',
  hero_cta: 'ENTRAR NO COFRE WEB',
  hero_cta_logged: 'ACESSAR MEU PAINEL →',
  hero_explore: 'EXPLORAR SEGURANÇA',
  m1_title: 'AES-256',
  m1_sub: 'Criptografia On-Device',
  m2_title: '100% Sync',
  m2_sub: 'Restauração em Novo Celular',
  m3_title: 'Painel Web',
  m3_sub: 'Gestão & Backup .ZIP no PC',

  feat_tag: 'ARQUITETURA DE DEFESA',
  feat_title: 'Segurança projetada para cenários reais',
  feat_sub: 'Cada camada do StashFlix foi desenhada para esconder e criptografar seus arquivos sem sacrificar a praticidade.',
  f1_title: 'Criptografia AES-256-CBC',
  f1_desc: 'Todos os arquivos salvos no celular são criptografados individualmente no dispositivo e removidos da galeria pública do Android.',
  f2_title: 'Calculadora Falsa & Disfarces',
  f2_desc: 'Camufle o aplicativo como Calculadora funcional, tela de erro (Crash), navegador com palavra-chave secreta ou 6 ícones disfarçados.',
  f3_title: 'Central Anti-Invasão',
  f3_desc: 'Captura silenciosa de selfie, vídeo oculto (até 30s) e áudio ambiente pela câmera frontal, além de sirene, Modo Fantasma e bloqueio de prints.',
  f4_title: 'Cofre Falso & PIN Kamikaze',
  f4_desc: 'Configure um PIN isca para abrir um cofre alternativo sob coerção ou ative o PIN de Emergência e o Dead Man\'s Switch por inatividade.',
  f5_title: 'Restauração Multi-Celular',
  f5_desc: 'Trocou ou formatou o celular? Faça login com sua conta StashFlix e baixe todos os álbuns e mídias da nuvem em um único toque.',
  f6_title: 'Painel Web & Backup .ZIP',
  f6_desc: 'Acesse o Painel completo no computador com e-mail, senha e PIN para visualizar mídias, subir arquivos e baixar o backup inteiro em <strong>.ZIP</strong>.',

  steps_tag: 'CONTINUIDADE TOTAL',
  steps_title: 'Seus arquivos protegidos onde você precisar',
  s1_title: 'Sincronize no Celular',
  s1_desc: 'No app StashFlix, abra <strong>Menu → Backup & Nuvem</strong> e toque em <strong>Sincronizar</strong> para enviar seus álbuns para sua conta privada.',
  s2_title: 'Restaure em Outro Aparelho',
  s2_desc: 'Ao entrar com a mesma conta em outro celular Android, todos os arquivos na nuvem aparecem prontos com o botão <strong>Baixar Tudo</strong>.',
  s3_title: 'Administre no Painel Web',
  s3_desc: 'Faça login abaixo para entrar no seu Painel Web dedicado, desbloquear com seu PIN de 4 dígitos e baixar o backup completo em <strong>.ZIP</strong>.',

  plans_tag: 'PLANOS TRANSPARENTES',
  plans_title: 'Escolha o nível de blindagem ideal',
  plans_sub: 'Comece gratuitamente no Android e faça upgrade direto pelo Google Play quando precisar de mais nuvem ou camuflagem extrema.',
  p_free_badge: 'GRATUITO',
  p_free_name: 'Plano Free',
  p_free_price: 'R$ 0 <span>/ sempre</span>',
  p_free_quota: '1 GB de Armazenamento em Nuvem',
  p_free_l1: 'Criptografia local AES-256-CBC',
  p_free_l2: 'Bloqueio por PIN e senha por álbum',
  p_free_l3: 'Captura de Intruso (Selfie)',
  p_free_l4: 'Acesso ao Painel Web & Backup .ZIP',
  p_free_cta: 'Baixar Grátis',

  p_pro_badge: 'MAIS POPULAR • PRO',
  p_pro_name: 'Plano PRO',
  p_pro_price: 'R$ 25,99 <span>/ mês</span>',
  p_pro_quota: 'ou R$ 179,99 / ano • 10 GB na Nuvem',
  p_pro_l1: 'Sem anúncios & cofres ilimitados',
  p_pro_l2: 'Cofre Falso (Isca com PIN Alternativo)',
  p_pro_l3: 'Temas Customizados & Teclado Diamante',
  p_pro_l4: 'Sirene Anti-Invasão, Modo Fantasma e Anti-Print',
  p_pro_l5: 'Lixeira estendida (30 dias)',
  p_pro_cta: 'Assinar PRO no App',

  p_ultra_badge: 'SEGURANÇA EXTREMA • ULTRA',
  p_ultra_name: 'Plano ULTRA',
  p_ultra_price: 'R$ 50,99 <span>/ mês</span>',
  p_ultra_quota: 'ou R$ 359,99 / ano • 100 GB na Nuvem',
  p_ultra_l1: 'Tudo do Plano PRO + 100 GB Cloud',
  p_ultra_l2: 'Camuflagem de Ícone e Nome (6 disfarces)',
  p_ultra_l3: 'Calculadora Falsa, Navegador Falso e Crash',
  p_ultra_l4: 'Evidência de Intruso em Vídeo e Áudio',
  p_ultra_l5: 'PIN Kamikaze & Dead Man\'s Switch (90 dias lixeira)',
  p_ultra_cta: 'Assinar ULTRA no App',

  cmp_tag: 'COMPARATIVO TÉCNICO',
  cmp_title: 'StashFlix vs. Apps Comuns de Esconder Fotos',
  cmp_sub: 'Entenda por que um cofre criptografado multi-camadas supera apps simples de galeria oculta.',
  cmp_h1: 'Recurso',
  cmp_h2: 'Cofres Comuns',
  cmp_h3: 'StashFlix',
  cmp_r1_c1: 'Criptografia AES-256-CBC por arquivo no dispositivo',
  cmp_r1_c2: 'Apenas oculta pasta (.nomedia)',
  cmp_r1_c3: 'Sim — Criptografia real',
  cmp_r2_c1: 'Painel Web Desktop + Download completo em .ZIP',
  cmp_r2_c2: 'Inexistente',
  cmp_r2_c3: 'Sim — Completo ou por álbum',
  cmp_r3_c1: 'Restauração automática ao trocar de celular',
  cmp_r3_c2: 'Risco de perda ao formatar',
  cmp_r3_c3: 'Sim — 1 toque na nuvem',
  cmp_r4_c1: 'Calculadora Falsa + Navegador Falso + Crash + 6 Ícones',
  cmp_r4_c2: 'Apenas 1 fachada básica',
  cmp_r4_c3: 'Sim — Camuflagem completa',
  cmp_r5_c1: 'Cofre Falso (PIN Isca) + PIN Kamikaze + Dead Man\'s Switch',
  cmp_r5_c2: 'Não disponível',
  cmp_r5_c3: 'Sim — Proteção anti-coação',
  cmp_r6_c1: 'Central Anti-Invasão (Foto, Vídeo, Áudio, Sirene e Anti-Print)',
  cmp_r6_c2: 'Somente foto simples',
  cmp_r6_c3: 'Sim — Arsenal completo',

  auth_tag: 'ACESSO AO PAINEL WEB',
  auth_title: 'Entre no seu Cofre Desktop',
  auth_sub: 'Faça login ou crie sua conta abaixo. Você será redirecionado automaticamente para o <strong>Painel StashFlix</strong> com verificação de PIN de 4 dígitos e gestão completa dos seus backups.',
  auth_badge: 'E-MAIL & SENHA + PIN DE 4 DÍGITOS',
  auth_info_title: 'Mesma Conta. Mesma Blindagem.',
  auth_info_desc: 'A mesma segurança em camadas do celular agora em um Painel Web dedicado para Desktop. Visualize álbuns, envie arquivos, gerencie seu PIN e baixe o backup completo em <strong>.ZIP</strong>.',
  auth_c1: 'Painel Web dedicado em tela cheia com menu lateral',
  auth_c2: 'Bloqueio por PIN de 4 dígitos sincronizado com o celular',
  auth_c3: 'Download completo em .ZIP organizado por pastas de álbum',
  auth_c4: 'Recuperação de senha e PIN oficial via e-mail',
  auth_connected_pill: '● SESSÃO ATIVA',
  auth_connected_title: 'Você já está conectado',
  auth_open_panel: 'ABRIR PAINEL DO COFRE →',
  auth_tab_login: 'Entrar',
  auth_tab_register: 'Criar Conta',
  auth_email_lbl: 'E-mail da conta',
  auth_pwd_lbl: 'Senha',
  auth_pwd_ph: 'Sua senha do StashFlix',
  auth_show: 'Mostrar',
  auth_hide: 'Ocultar',
  auth_forgot: 'Esqueci minha senha',
  auth_login_btn: 'Iniciar Sessão',
  auth_reg_email_lbl: 'Seu e-mail',
  auth_reg_pwd_lbl: 'Senha (mín. 6 caracteres)',
  auth_reg_pwd_ph: 'Crie uma senha forte',
  auth_reg_confirm_lbl: 'Confirmar senha',
  auth_reg_confirm_ph: 'Repita sua senha',
  auth_reg_btn: 'Criar Conta',
  auth_recover_title: 'Recuperar senha por e-mail',
  auth_recover_desc: 'Informe seu e-mail cadastrado. Enviaremos um link seguro para redefinir sua senha.',
  auth_cancel: 'Cancelar',
  auth_send_reset: 'Enviar link de recuperação',

  faq_tag: 'PERGUNTAS FREQUENTES',
  faq_title: 'Dúvidas sobre o StashFlix',
  faq_sub: 'Respostas diretas sobre privacidade, criptografia, camuflagem e recuperação multi-dispositivo.',
  faq1_q: 'Qual o melhor app para esconder fotos e vídeos no Android com segurança real?',
  faq1_a: 'O <strong>StashFlix</strong> foi criado para ir muito além de pastas ocultas comuns: ele aplica criptografia <strong>AES-256-CBC</strong> em cada mídia, oferece disfarce de <strong>Calculadora Falsa</strong>, <strong>Cofre Falso (PIN Isca)</strong>, captura silenciosa de intrusos e <strong>Painel Web Desktop</strong> para download completo em <code>.ZIP</code>.',
  faq2_q: 'Como funciona a Calculadora Falsa e a Camuflagem de Ícone?',
  faq2_a: 'No modo Calculadora Falsa, o app abre e calcula normalmente; basta digitar seu PIN de 4 dígitos e apertar <code>=</code> para entrar no cofre. No plano ULTRA, você ainda pode alterar o ícone e o nome exibidos (Calculadora, Navegador, Clima, Safari ou Google) e sincronizar a fachada automaticamente.',
  faq3_q: 'Se eu trocar, formatar ou perder o celular, consigo recuperar minhas fotos?',
  faq3_a: 'Sim. Com a <strong>Sincronização Cloud</strong> ativa, basta fazer login na sua conta StashFlix em outro celular Android e tocar em <strong>Baixar Tudo da Nuvem</strong> para restaurar todos os álbuns e arquivos criptografados.',
  faq4_q: 'Como baixar o backup completo do cofre do celular no computador?',
  faq4_a: 'Entre na sua conta aqui na homepage, desbloqueie o <a href="/panel.html">Painel Web</a> com seu PIN de 4 dígitos e acesse a aba <strong>Backup .ZIP</strong> para baixar todo o cofre ou álbuns individuais em um único arquivo <code>.ZIP</code>.',
  faq5_q: 'O que é o Cofre Falso (PIN Isca) e o PIN de Emergência (Kamikaze)?',
  faq5_a: 'O <strong>Cofre Falso</strong> usa um segundo PIN de 4 dígitos para abrir uma galeria isca separada em caso de coação. Já o <strong>PIN Kamikaze</strong> abre o cofre falso enquanto destrói permanentemente os arquivos locais do cofre real de forma silenciosa.',
  faq6_q: 'Esqueci minha senha ou meu PIN. Consigo recuperar o acesso?',
  faq6_a: 'Sim. A senha de login é recuperada via e-mail oficial clicando em <em>Esqueci minha senha</em>. O PIN de 4 dígitos pode ser redefinido com segurança validando a senha da sua conta StashFlix.',

  g1_tag: 'GUIA COMPLETO',
  g1_title: 'Como Esconder Fotos e Vídeos no Android com AES-256 →',
  g1_desc: 'Entenda a diferença entre apps comuns de galeria oculta e criptografia real com backup em nuvem.',
  g2_tag: 'CAMUFLAGEM',
  g2_title: 'Calculadora Falsa, Ícone Camuflado e Cofre Isca →',
  g2_desc: 'Veja como funcionam os disfarces de tela, troca de ícone, PIN Kamikaze e captura silenciosa de intrusos.',

  ft_panel: 'Painel Web',
  ft_guide1: 'Guia Android AES-256',
  ft_guide2: 'Calculadora Falsa',
  ft_privacy: 'Política de Privacidade',
  ft_terms: 'Termos de Uso',
  ft_delete: 'Exclusão de Conta',
  ft_support: 'Suporte',
  ft_rights: 'Todos os direitos reservados.',
};

const en = {
  meta_title: 'StashFlix — AES-256 Photo & Video Vault for Android, Fake Calculator & Web Panel',
  meta_desc: 'Hide photos, videos, and audio on Android with true AES-256 encryption. Fake Calculator, Decoy Vault (Fake PIN), Intruder Selfie, Icon Camouflage, multi-device cloud restore, and Web Panel .ZIP backup.',
  lang_auto: 'Automatic (by IP)',
  lang_detected_prefix: 'Detected IP:',

  nav_features: 'Features',
  nav_plans: 'Plans',
  nav_compare: 'Compare',
  nav_faq: 'FAQ',
  nav_support: 'Support',
  nav_access: 'Open Vault',
  nav_open_panel: 'Open My Panel →',

  hero_pill: 'AES-256 PHOTO VAULT FOR ANDROID • DESKTOP WEB .ZIP PANEL',
  hero_h1: 'Private Photo &amp; Video Vault.<br /><span class="accent-gradient">Military-Grade Shielding.</span>',
  hero_sub: 'Hide photos, videos, and audio on Android with <strong>true AES-256 encryption</strong>, <strong>Fake Calculator</strong>, <strong>Decoy Vault</strong>, and <strong>Intruder Selfie</strong>. Restore everything on a new phone or download a full <strong>.ZIP</strong> backup on your PC.',
  hero_play: 'GET IT ON GOOGLE PLAY',
  hero_cta: 'OPEN WEB VAULT',
  hero_cta_logged: 'OPEN MY PANEL →',
  hero_explore: 'EXPLORE SECURITY',
  m1_title: 'AES-256',
  m1_sub: 'On-Device Encryption',
  m2_title: '100% Sync',
  m2_sub: 'One-Tap New Phone Restore',
  m3_title: 'Web Panel',
  m3_sub: 'Desktop Manager & .ZIP Backup',

  feat_tag: 'DEFENSE ARCHITECTURE',
  feat_title: 'Security built for real-world threats',
  feat_sub: 'Every layer of StashFlix is engineered to hide and encrypt your private files without sacrificing speed or usability.',
  f1_title: 'AES-256-CBC Encryption',
  f1_desc: 'Every photo, video, and audio file is encrypted individually on your device and hidden from the public Android gallery.',
  f2_title: 'Fake Calculator & Disguises',
  f2_desc: 'Disguise the app as a working Calculator, fake system Crash screen, secret-keyword Browser, or 6 camouflaged home icons.',
  f3_title: 'Anti-Invasion HQ',
  f3_desc: 'Silent intruder selfie, hidden video recording (up to 30s), ambient audio capture, panic siren, Ghost Mode, and screenshot blocking.',
  f4_title: 'Decoy Vault & Kamikaze PIN',
  f4_desc: 'Set a secondary decoy PIN to open a harmless vault under pressure, or enable the Emergency Kamikaze PIN and Dead Man\'s Switch.',
  f5_title: 'Multi-Device Cloud Restore',
  f5_desc: 'Switched or reset your phone? Sign in to your StashFlix account and restore all encrypted albums and media in one tap.',
  f6_title: 'Web Panel & .ZIP Backup',
  f6_desc: 'Log in from your computer with email, password, and PIN to browse albums, upload files, and download your full vault as a <strong>.ZIP</strong>.',

  steps_tag: 'TOTAL CONTINUITY',
  steps_title: 'Your private files protected everywhere',
  s1_title: 'Sync from Your Phone',
  s1_desc: 'In StashFlix, open <strong>Menu → Cloud Backup</strong> and tap <strong>Sync</strong> to upload your encrypted albums to your private cloud.',
  s2_title: 'Restore on Another Device',
  s2_desc: 'Sign in with the same account on any Android device and tap <strong>Download All</strong> to restore every album instantly.',
  s3_title: 'Manage on the Web Panel',
  s3_desc: 'Sign in below to enter your full-screen Desktop Web Panel, unlock with your 4-digit PIN, and export everything in <strong>.ZIP</strong>.',

  plans_tag: 'TRANSPARENT PRICING',
  plans_title: 'Choose your protection level',
  plans_sub: 'Start free on Android and upgrade via Google Play whenever you need more cloud storage or extreme camouflage.',
  p_free_badge: 'FREE',
  p_free_name: 'Free Plan',
  p_free_price: '$0 <span>/ forever</span>',
  p_free_quota: '1 GB Cloud Storage',
  p_free_l1: 'On-device AES-256-CBC encryption',
  p_free_l2: 'PIN lock & per-album passwords',
  p_free_l3: 'Intruder Capture (Selfie)',
  p_free_l4: 'Web Panel & .ZIP Backup access',
  p_free_cta: 'Download Free',

  p_pro_badge: 'MOST POPULAR • PRO',
  p_pro_name: 'PRO Plan',
  p_pro_price: '$4.99 <span>/ mo</span>',
  p_pro_quota: 'or $34.99 / yr • 10 GB Cloud Storage',
  p_pro_l1: 'Ad-free & unlimited vaults',
  p_pro_l2: 'Decoy Vault (Alternative Fake PIN)',
  p_pro_l3: 'Custom Themes & Diamond Keypad',
  p_pro_l4: 'Intruder Siren, Ghost Mode & Anti-Screenshot',
  p_pro_l5: 'Extended Trash (30 days)',
  p_pro_cta: 'Get PRO in App',

  p_ultra_badge: 'EXTREME SECURITY • ULTRA',
  p_ultra_name: 'ULTRA Plan',
  p_ultra_price: '$9.99 <span>/ mo</span>',
  p_ultra_quota: 'or $69.99 / yr • 100 GB Cloud Storage',
  p_ultra_l1: 'Everything in PRO + 100 GB Cloud',
  p_ultra_l2: 'Icon & Name Camouflage (6 disguises)',
  p_ultra_l3: 'Fake Calculator, Fake Browser & Crash',
  p_ultra_l4: 'Intruder Video & Audio Evidence',
  p_ultra_l5: 'Kamikaze PIN & Dead Man\'s Switch (90-day trash)',
  p_ultra_cta: 'Get ULTRA in App',

  cmp_tag: 'TECHNICAL COMPARISON',
  cmp_title: 'StashFlix vs. Basic Photo Hider Apps',
  cmp_sub: 'See why a multi-layered encrypted vault beats simple hidden-folder apps.',
  cmp_h1: 'Feature',
  cmp_h2: 'Ordinary Vaults',
  cmp_h3: 'StashFlix',
  cmp_r1_c1: 'Per-file on-device AES-256-CBC encryption',
  cmp_r1_c2: 'Only hides folder (.nomedia)',
  cmp_r1_c3: 'Yes — Real encryption',
  cmp_r2_c1: 'Desktop Web Panel + Full .ZIP Export',
  cmp_r2_c2: 'Not available',
  cmp_r2_c3: 'Yes — Full or per album',
  cmp_r3_c1: 'One-tap restore on a new phone',
  cmp_r3_c2: 'Data lost after factory reset',
  cmp_r3_c3: 'Yes — Cloud restore',
  cmp_r4_c1: 'Fake Calculator + Browser + Crash + 6 Icons',
  cmp_r4_c2: 'Only 1 basic disguise',
  cmp_r4_c3: 'Yes — Full camouflage',
  cmp_r5_c1: 'Decoy Vault (Fake PIN) + Kamikaze PIN + Dead Man\'s Switch',
  cmp_r5_c2: 'Not available',
  cmp_r5_c3: 'Yes — Anti-coercion defense',
  cmp_r6_c1: 'Anti-Invasion HQ (Photo, Video, Audio, Siren & Anti-Print)',
  cmp_r6_c2: 'Basic photo only',
  cmp_r6_c3: 'Yes — Full arsenal',

  auth_tag: 'WEB PANEL ACCESS',
  auth_title: 'Sign in to Your Desktop Vault',
  auth_sub: 'Sign in or create an account below. You will be taken directly to the <strong>StashFlix Web Panel</strong> with 4-digit PIN lock and full backup controls.',
  auth_badge: 'EMAIL & PASSWORD + 4-DIGIT PIN',
  auth_info_title: 'Same Account. Same Shielding.',
  auth_info_desc: 'The same layered protection from your phone now in a dedicated Desktop Web Panel. Browse albums, upload files, manage your PIN, and download everything in <strong>.ZIP</strong>.',
  auth_c1: 'Dedicated full-screen Web Panel with sidebar navigation',
  auth_c2: '4-digit PIN lock synced securely with your phone',
  auth_c3: 'Full .ZIP download organized by album folders',
  auth_c4: 'Official email password and PIN recovery',
  auth_connected_pill: '● ACTIVE SESSION',
  auth_connected_title: 'You are signed in',
  auth_open_panel: 'OPEN VAULT PANEL →',
  auth_tab_login: 'Sign In',
  auth_tab_register: 'Create Account',
  auth_email_lbl: 'Account email',
  auth_pwd_lbl: 'Password',
  auth_pwd_ph: 'Your StashFlix password',
  auth_show: 'Show',
  auth_hide: 'Hide',
  auth_forgot: 'Forgot password?',
  auth_login_btn: 'Sign In',
  auth_reg_email_lbl: 'Your email',
  auth_reg_pwd_lbl: 'Password (min. 6 characters)',
  auth_reg_pwd_ph: 'Create a strong password',
  auth_reg_confirm_lbl: 'Confirm password',
  auth_reg_confirm_ph: 'Repeat your password',
  auth_reg_btn: 'Create Account',
  auth_recover_title: 'Reset password via email',
  auth_recover_desc: 'Enter your registered email. We will send you a secure password reset link.',
  auth_cancel: 'Cancel',
  auth_send_reset: 'Send reset link',

  faq_tag: 'FREQUENTLY ASKED QUESTIONS',
  faq_title: 'Questions about StashFlix',
  faq_sub: 'Direct answers on privacy, AES-256 encryption, camouflage, and multi-device cloud restore.',
  faq1_q: 'What is the best app to hide photos and videos on Android securely?',
  faq1_a: '<strong>StashFlix</strong> goes far beyond basic hidden folders: it encrypts every photo, video, and audio file with <strong>AES-256-CBC</strong>, adds a working <strong>Fake Calculator</strong>, <strong>Decoy Vault</strong>, silent intruder capture, and a <strong>Desktop Web Panel</strong> for full <code>.ZIP</code> backup.',
  faq2_q: 'How do the Fake Calculator and Icon Camouflage work?',
  faq2_a: 'In Fake Calculator mode, the app opens and calculates normally; enter your 4-digit PIN and press <code>=</code> to unlock the vault. On ULTRA, you can also disguise the home screen icon and name (Calculator, Browser, Weather, Safari, or Google).',
  faq3_q: 'If I switch, reset, or lose my phone, can I recover my hidden files?',
  faq3_a: 'Yes. With <strong>Cloud Sync</strong> enabled, sign in to your StashFlix account on a new Android phone and tap <strong>Download All from Cloud</strong> to restore every album and file.',
  faq4_q: 'How do I download a full backup of my phone vault on my computer?',
  faq4_a: 'Sign in on this homepage, unlock the <a href="/panel.html">Web Panel</a> with your 4-digit PIN, and open the <strong>.ZIP Backup</strong> tab to export the entire vault or individual albums.',
  faq5_q: 'What are the Decoy Vault (Fake PIN) and Kamikaze PIN?',
  faq5_a: 'The <strong>Decoy Vault</strong> uses an alternate 4-digit PIN to open a harmless decoy gallery under coercion. The <strong>Kamikaze PIN</strong> opens the decoy vault while silently wiping the real local vault.',
  faq6_q: 'I forgot my password or PIN. Can I recover access?',
  faq6_a: 'Yes. Account passwords can be reset via official email by clicking <em>Forgot password</em>. Your 4-digit PIN can be safely reset by confirming your StashFlix account password.',

  g1_tag: 'COMPLETE GUIDE',
  g1_title: 'How to Hide Photos & Videos on Android with AES-256 →',
  g1_desc: 'Learn the difference between basic folder-hider apps and true on-device encryption with cloud backup.',
  g2_tag: 'CAMOUFLAGE',
  g2_title: 'Fake Calculator, Disguised Icon & Decoy Vault →',
  g2_desc: 'Discover how screen facades, icon disguises, Kamikaze PIN, and silent intruder capture work.',

  ft_panel: 'Web Panel',
  ft_guide1: 'Android AES-256 Guide',
  ft_guide2: 'Fake Calculator',
  ft_privacy: 'Privacy Policy',
  ft_terms: 'Terms of Use',
  ft_delete: 'Delete Account',
  ft_support: 'Support',
  ft_rights: 'All rights reserved.',
};

const es = {
  ...en,
  meta_title: 'StashFlix — Bóveda de Fotos y Videos AES-256 para Android, Calculadora Falsa y Panel Web',
  meta_desc: 'Oculta fotos, videos y audios en Android con cifrado AES-256 real. Calculadora Falsa, Bóveda Falsa (PIN Señuelo), Selfie de Intruso, Camuflaje de Ícono y Panel Web para respaldo en .ZIP.',
  lang_auto: 'Automático (por IP)',
  lang_detected_prefix: 'IP detectada:',
  nav_features: 'Funciones',
  nav_plans: 'Planes',
  nav_compare: 'Comparar',
  nav_faq: 'FAQ',
  nav_support: 'Soporte',
  nav_access: 'Abrir Bóveda',
  nav_open_panel: 'Abrir Mi Panel →',
  hero_pill: 'BÓVEDA DE FOTOS AES-256 PARA ANDROID • PANEL WEB .ZIP',
  hero_h1: 'Bóveda de Fotos y Videos.<br /><span class="accent-gradient">Blindaje Profesional.</span>',
  hero_sub: 'Oculta fotos, videos y audios en Android con <strong>cifrado AES-256 real</strong>, <strong>Calculadora Falsa</strong>, <strong>Bóveda Señuelo</strong> y <strong>Selfie de Intruso</strong>. Restaura todo en un celular nuevo o descarga tu respaldo completo en <strong>.ZIP</strong> en PC.',
  hero_play: 'DESCARGAR EN GOOGLE PLAY',
  hero_cta: 'ENTRAR A LA BÓVEDA WEB',
  hero_cta_logged: 'ABRIR MI PANEL →',
  hero_explore: 'EXPLORAR SEGURIDAD',
  m1_sub: 'Cifrado en el Dispositivo',
  m2_sub: 'Restauración en Otro Móvil',
  m3_title: 'Panel Web',
  m3_sub: 'Gestión y Respaldo .ZIP en PC',
  feat_tag: 'ARQUITECTURA DE DEFENSA',
  feat_title: 'Seguridad diseñada para escenarios reales',
  feat_sub: 'Cada capa de StashFlix está pensada para ocultar y cifrar tus archivos sin perder comodidad.',
  f1_title: 'Cifrado AES-256-CBC',
  f1_desc: 'Cada archivo guardado se cifra individualmente en el dispositivo y desaparece de la galería pública de Android.',
  f2_title: 'Calculadora Falsa y Disfraces',
  f2_desc: 'Camufla la app como Calculadora funcional, fallo falso (Crash), navegador con palabra clave o 6 íconos ocultos.',
  f3_title: 'Central Anti-Intrusos',
  f3_desc: 'Selfie silenciosa, video oculto (hasta 30s), audio ambiente, sirena, Modo Fantasma y bloqueo de capturas.',
  f4_title: 'Bóveda Falsa y PIN Kamikaze',
  f4_desc: 'Configura un PIN señuelo para abrir una bóveda alternativa bajo presión o activa el PIN de Emergencia y Dead Man\'s Switch.',
  f5_title: 'Restauración Multi-Celular',
  f5_desc: '¿Cambiaste o formateaste tu teléfono? Inicia sesión y descarga todos tus álbumes desde la nube con un toque.',
  f6_title: 'Panel Web y Respaldo .ZIP',
  f6_desc: 'Accede desde tu PC con correo, contraseña y PIN para ver álbumes, subir archivos y descargar todo en <strong>.ZIP</strong>.',
  steps_tag: 'CONTINUIDAD TOTAL',
  steps_title: 'Tus archivos protegidos donde los necesites',
  s1_title: 'Sincroniza en el Móvil',
  s1_desc: 'Abre <strong>Menú → Respaldo en Nube</strong> y toca <strong>Sincronizar</strong> para guardar tus álbumes en tu nube privada.',
  s2_title: 'Restaura en Otro Equipo',
  s2_desc: 'Inicia sesión en otro Android y toca <strong>Descargar Todo</strong> para restaurar tus carpetas cifradas.',
  s3_title: 'Administra en el Panel Web',
  s3_desc: 'Inicia sesión abajo, desbloquea con tu PIN de 4 dígitos y descarga el respaldo completo en <strong>.ZIP</strong>.',
  plans_tag: 'PLANES TRANSPARENTES',
  plans_title: 'Elige tu nivel de protección',
  plans_sub: 'Empieza gratis en Android y mejora desde Google Play cuando necesites más nube o camuflaje extremo.',
  p_free_badge: 'GRATIS',
  p_free_name: 'Plan Free',
  p_free_price: '$0 <span>/ siempre</span>',
  p_free_quota: '1 GB de Almacenamiento en la Nube',
  p_free_cta: 'Descargar Gratis',
  p_pro_badge: 'MÁS POPULAR • PRO',
  p_pro_name: 'Plan PRO',
  p_pro_cta: 'Suscribirse a PRO',
  p_ultra_badge: 'SEGURIDAD EXTREMA • ULTRA',
  p_ultra_name: 'Plan ULTRA',
  p_ultra_cta: 'Suscribirse a ULTRA',
  cmp_tag: 'COMPARATIVA TÉCNICA',
  cmp_title: 'StashFlix vs. Apps Comunes para Ocultar Fotos',
  cmp_h1: 'Función',
  cmp_h2: 'Bóvedas Comunes',
  auth_tag: 'ACCESO AL PANEL WEB',
  auth_title: 'Entra a tu Bóveda de Escritorio',
  auth_badge: 'CORREO Y CONTRASEÑA + PIN DE 4 DÍGITOS',
  auth_info_title: 'Misma Cuenta. Mismo Blindaje.',
  auth_connected_pill: '● SESIÓN ACTIVA',
  auth_connected_title: 'Ya has iniciado sesión',
  auth_open_panel: 'ABRIR PANEL DE BÓVEDA →',
  auth_tab_login: 'Iniciar Sesión',
  auth_tab_register: 'Crear Cuenta',
  auth_email_lbl: 'Correo de la cuenta',
  auth_pwd_lbl: 'Contraseña',
  auth_pwd_ph: 'Tu contraseña de StashFlix',
  auth_show: 'Mostrar',
  auth_hide: 'Ocultar',
  auth_forgot: 'Olvidé mi contraseña',
  auth_login_btn: 'Iniciar Sesión',
  auth_reg_email_lbl: 'Tu correo',
  auth_reg_pwd_lbl: 'Contraseña (mín. 6 caracteres)',
  auth_reg_pwd_ph: 'Crea una contraseña segura',
  auth_reg_confirm_lbl: 'Confirmar contraseña',
  auth_reg_confirm_ph: 'Repite tu contraseña',
  auth_reg_btn: 'Crear Cuenta',
  auth_recover_title: 'Recuperar contraseña por correo',
  auth_recover_desc: 'Ingresa tu correo registrado. Te enviaremos un enlace seguro.',
  auth_cancel: 'Cancelar',
  auth_send_reset: 'Enviar enlace',
  faq_tag: 'PREGUNTAS FRECUENTES',
  faq_title: 'Dudas sobre StashFlix',
  ft_panel: 'Panel Web',
  ft_privacy: 'Política de Privacidad',
  ft_terms: 'Términos de Uso',
  ft_delete: 'Eliminar Cuenta',
  ft_support: 'Soporte',
  ft_rights: 'Todos los derechos reservados.',
};

const fr = {
  ...en,
  meta_title: 'StashFlix — Coffre-Fort Photos & Vidéos AES-256 Android, Calculatrice Secrète & Portail Web',
  lang_auto: 'Automatique (par IP)',
  lang_detected_prefix: 'IP détectée :',
  nav_features: 'Fonctions',
  nav_plans: 'Tarifs',
  nav_compare: 'Comparer',
  nav_faq: 'FAQ',
  nav_support: 'Support',
  nav_access: 'Ouvrir le Coffre',
  nav_open_panel: 'Ouvrir Mon Portail →',
  hero_pill: 'COFFRE PHOTOS AES-256 POUR ANDROID • PORTAIL WEB .ZIP',
  hero_h1: 'Coffre-Fort Photos &amp; Vidéos.<br /><span class="accent-gradient">Blindage Professionnel.</span>',
  hero_sub: 'Masquez photos, vidéos et audios sur Android avec un <strong>chiffrement AES-256 réel</strong>, une <strong>Calculatrice Fausse</strong>, un <strong>Coffre Leurre</strong> et la <strong>Capture d\'Intrus</strong>. Téléchargez votre sauvegarde <strong>.ZIP</strong> sur PC.',
  hero_play: 'TÉLÉCHARGER SUR GOOGLE PLAY',
  hero_cta: 'OUVRIR LE COFFRE WEB',
  hero_cta_logged: 'OUVRIR MON PORTAIL →',
  hero_explore: 'EXPLORER LA SÉCURITÉ',
  feat_tag: 'ARCHITECTURE DE DÉFENSE',
  feat_title: 'Sécurité conçue pour les menaces réelles',
  plans_tag: 'TARIFS TRANSPARENTS',
  plans_title: 'Choisissez votre niveau de protection',
  p_free_badge: 'GRATUIT',
  p_free_cta: 'Télécharger Gratuitement',
  auth_tag: 'ACCÈS PORTAIL WEB',
  auth_title: 'Connectez-vous à votre Coffre PC',
  auth_tab_login: 'Connexion',
  auth_tab_register: 'Créer un compte',
  auth_email_lbl: 'E-mail du compte',
  auth_pwd_lbl: 'Mot de passe',
  auth_forgot: 'Mot de passe oublié ?',
  auth_login_btn: 'Se connecter',
  auth_reg_btn: 'Créer un compte',
  auth_cancel: 'Annuler',
  auth_send_reset: 'Envoyer le lien',
  faq_tag: 'QUESTIONS FRÉQUENTES',
  faq_title: 'Questions sur StashFlix',
  ft_privacy: 'Confidentialité',
  ft_terms: 'Conditions',
  ft_delete: 'Supprimer le compte',
  ft_support: 'Support',
  ft_rights: 'Tous droits réservés.',
};

const de = {
  ...en,
  meta_title: 'StashFlix — AES-256 Foto- & Videotresor für Android, Fake-Rechner & Web-Panel',
  lang_auto: 'Automatisch (per IP)',
  lang_detected_prefix: 'Erkannte IP:',
  nav_features: 'Funktionen',
  nav_plans: 'Preise',
  nav_compare: 'Vergleich',
  nav_faq: 'FAQ',
  nav_support: 'Support',
  nav_access: 'Tresor öffnen',
  nav_open_panel: 'Mein Panel öffnen →',
  hero_pill: 'AES-256 FOTOTRESOR FÜR ANDROID • WEB-PANEL .ZIP',
  hero_h1: 'Privater Foto- &amp; Videotresor.<br /><span class="accent-gradient">Professioneller Schutz.</span>',
  hero_sub: 'Verstecke Fotos, Videos und Audios auf Android mit <strong>echter AES-256-Verschlüsselung</strong>, <strong>Fake-Rechner</strong>, <strong>Tarn-Tresor</strong> und <strong>Eindringlings-Selfie</strong>. Lade dein komplettes <strong>.ZIP</strong>-Backup am PC herunter.',
  hero_play: 'BEI GOOGLE PLAY LADEN',
  hero_cta: 'WEB-TRESOR ÖFFNEN',
  hero_cta_logged: 'MEIN PANEL ÖFFNEN →',
  hero_explore: 'SICHERHEIT ENTDECKEN',
  feat_tag: 'SCHUTZARCHITEKTUR',
  feat_title: 'Sicherheit für reale Bedrohungen',
  plans_tag: 'TRANSPARENTE PREISE',
  plans_title: 'Wähle dein Sicherheitslevel',
  p_free_badge: 'KOSTENLOS',
  p_free_cta: 'Kostenlos laden',
  auth_tag: 'WEB-PANEL ZUGANG',
  auth_title: 'Desktop-Tresor anmelden',
  auth_tab_login: 'Anmelden',
  auth_tab_register: 'Konto erstellen',
  auth_email_lbl: 'Konto-E-Mail',
  auth_pwd_lbl: 'Passwort',
  auth_forgot: 'Passwort vergessen?',
  auth_login_btn: 'Anmelden',
  auth_reg_btn: 'Konto erstellen',
  auth_cancel: 'Abbrechen',
  auth_send_reset: 'Link senden',
  faq_tag: 'HÄUFIGE FRAGEN',
  faq_title: 'Fragen zu StashFlix',
  ft_privacy: 'Datenschutz',
  ft_terms: 'Nutzungsbedingungen',
  ft_delete: 'Konto löschen',
  ft_support: 'Support',
  ft_rights: 'Alle Rechte vorbehalten.',
};

const it = {
  ...en,
  meta_title: 'StashFlix — Cassaforte Foto e Video AES-256 per Android, Calcolatrice Finta & Pannello Web',
  lang_auto: 'Automatico (da IP)',
  lang_detected_prefix: 'IP rilevato:',
  nav_features: 'Funzioni',
  nav_plans: 'Piani',
  nav_compare: 'Confronto',
  nav_faq: 'FAQ',
  nav_support: 'Supporto',
  nav_access: 'Apri Cassaforte',
  nav_open_panel: 'Apri Pannello →',
  hero_pill: 'CASSAFORTE FOTO AES-256 PER ANDROID • PANNELLO WEB .ZIP',
  hero_h1: 'Cassaforte Foto e Video.<br /><span class="accent-gradient">Protezione Professionale.</span>',
  hero_sub: 'Nascondi foto, video e audio su Android con <strong>crittografia AES-256 reale</strong>, <strong>Calcolatrice Finta</strong>, <strong>Cassaforte Esca</strong> e <strong>Selfie Intruso</strong>. Scarica il backup completo in <strong>.ZIP</strong> su PC.',
  hero_play: 'SCARICA SU GOOGLE PLAY',
  hero_cta: 'APRI CASSAFORTE WEB',
  hero_cta_logged: 'APRI IL MIO PANNELLO →',
  hero_explore: 'ESPLORA SICUREZZA',
  feat_tag: 'ARCHITETTURA DI DIFESA',
  feat_title: 'Sicurezza progettata per minacce reali',
  plans_tag: 'PIANI TRASPARENTI',
  plans_title: 'Scegli il tuo livello di protezione',
  p_free_badge: 'GRATIS',
  p_free_cta: 'Scarica Gratis',
  auth_tag: 'ACCESSO PANNELLO WEB',
  auth_title: 'Accedi alla Cassaforte Desktop',
  auth_tab_login: 'Accedi',
  auth_tab_register: 'Crea Account',
  auth_email_lbl: 'Email account',
  auth_pwd_lbl: 'Password',
  auth_forgot: 'Password dimenticata?',
  auth_login_btn: 'Accedi',
  auth_reg_btn: 'Crea Account',
  auth_cancel: 'Annulla',
  auth_send_reset: 'Invia link',
  faq_tag: 'DOMANDE FREQUENTI',
  faq_title: 'Domande su StashFlix',
  ft_privacy: 'Privacy',
  ft_terms: 'Termini',
  ft_delete: 'Elimina Account',
  ft_support: 'Supporto',
  ft_rights: 'Tutti i diritti riservati.',
};

const ru = {
  ...en,
  meta_title: 'StashFlix — Сейф Фото и Видео AES-256 для Android, Ложный Калькулятор и Веб-Панель',
  lang_auto: 'Авто (по IP)',
  lang_detected_prefix: 'Определён IP:',
  nav_features: 'Функции',
  nav_plans: 'Тарифы',
  nav_compare: 'Сравнение',
  nav_faq: 'FAQ',
  nav_support: 'Поддержка',
  nav_access: 'Открыть Сейф',
  nav_open_panel: 'Открыть Панель →',
  hero_pill: 'СЕЙФ ФОТО AES-256 ДЛЯ ANDROID • ВЕБ-ПАНЕЛЬ .ZIP',
  hero_h1: 'Сейф Фото и Видео.<br /><span class="accent-gradient">Профессиональная Защита.</span>',
  hero_sub: 'Скрывайте фото, видео и аудио на Android с <strong>настоящим шифрованием AES-256</strong>, <strong>Ложным Калькулятором</strong>, <strong>Ложным Сейфом</strong> и <strong>Фото Взломщика</strong>. Скачивайте полный бэкап в <strong>.ZIP</strong> на ПК.',
  hero_play: 'СКАЧАТЬ В GOOGLE PLAY',
  hero_cta: 'ОТКРЫТЬ ВЕБ-СЕЙФ',
  hero_cta_logged: 'ОТКРЫТЬ МОЮ ПАНЕЛЬ →',
  hero_explore: 'О БЕЗОПАСНОСТИ',
  feat_tag: 'АРХИТЕКТУРА ЗАЩИТЫ',
  feat_title: 'Безопасность для реальных угроз',
  plans_tag: 'ПРОЗРАЧНЫЕ ТАРИФЫ',
  plans_title: 'Выберите уровень защиты',
  p_free_badge: 'БЕСПЛАТНО',
  p_free_cta: 'Скачать бесплатно',
  auth_tag: 'ДОСТУП К ВЕБ-ПАНЕЛИ',
  auth_title: 'Вход в Веб-Сейф',
  auth_tab_login: 'Войти',
  auth_tab_register: 'Создать аккаунт',
  auth_email_lbl: 'Email аккаунта',
  auth_pwd_lbl: 'Пароль',
  auth_forgot: 'Забыли пароль?',
  auth_login_btn: 'Войти',
  auth_reg_btn: 'Создать аккаунт',
  auth_cancel: 'Отмена',
  auth_send_reset: 'Отправить ссылку',
  faq_tag: 'ЧАСТЫЕ ВОПРОСЫ',
  faq_title: 'Вопросы о StashFlix',
  ft_privacy: 'Конфиденциальность',
  ft_terms: 'Условия',
  ft_delete: 'Удалить аккаунт',
  ft_support: 'Поддержка',
  ft_rights: 'Все права защищены.',
};

const ar = {
  ...en,
  meta_title: 'StashFlix — خزنة الصور والفيديو AES-256 لأندرويد، آلة حاسبة وهمية ولوحة ويب',
  lang_auto: 'تلقائي (حسب IP)',
  lang_detected_prefix: 'الدولة المكتشفة:',
  nav_features: 'المزايا',
  nav_plans: 'الباقات',
  nav_compare: 'المقارنة',
  nav_faq: 'الأسئلة',
  nav_support: 'الدعم',
  nav_access: 'دخول الخزنة',
  nav_open_panel: 'فتح لوحتي ←',
  hero_pill: 'خزنة صور مشفرة AES-256 لأندرويد • لوحة ويب .ZIP',
  hero_h1: 'خزنة الصور والفيديو.<br /><span class="accent-gradient">حماية احترافية قصوى.</span>',
  hero_sub: 'أخفِ صورك وفيديوهاتك على أندرويد مع <strong>تشفير AES-256 حقيقي</strong>، <strong>آلة حاسبة وهمية</strong>، <strong>خزنة مموهة</strong> و<strong>التقاط صورة المتطفل</strong>. استعد ملفاتك أو حمّل نسخة <strong>.ZIP</strong> كاملة على الكمبيوتر.',
  hero_play: 'التحميل من GOOGLE PLAY',
  hero_cta: 'دخول خزنة الويب',
  hero_cta_logged: 'فتح لوحة التحكم ←',
  hero_explore: 'اكتشف الحماية',
  feat_tag: 'بنية الدفاع',
  feat_title: 'أمان مصمم لتهديدات الواقع',
  plans_tag: 'باقات واضحة',
  plans_title: 'اختر مستوى الحماية المناسب',
  p_free_badge: 'مجاني',
  p_free_cta: 'تحميل مجاني',
  auth_tag: 'بوابة الويب',
  auth_title: 'سجّل الدخول إلى خزنتك',
  auth_tab_login: 'تسجيل الدخول',
  auth_tab_register: 'إنشاء حساب',
  auth_email_lbl: 'البريد الإلكتروني',
  auth_pwd_lbl: 'كلمة المرور',
  auth_forgot: 'نسيت كلمة المرور؟',
  auth_login_btn: 'دخول',
  auth_reg_btn: 'إنشاء حساب',
  auth_cancel: 'إلغاء',
  auth_send_reset: 'إرسال الرابط',
  faq_tag: 'الأسئلة الشائعة',
  faq_title: 'أسئلة حول StashFlix',
  ft_privacy: 'سياسة الخصوصية',
  ft_terms: 'شروط الاستخدام',
  ft_delete: 'حذف الحساب',
  ft_support: 'الدعم',
  ft_rights: 'جميع الحقوق محفوظة.',
};

const hi = {
  ...en,
  meta_title: 'StashFlix — Android के लिए AES-256 फोटो और वीडियो वॉल्ट, नकली कैलकुलेटर और वेब पैनल',
  lang_auto: 'स्वचालित (IP द्वारा)',
  lang_detected_prefix: 'पहचाना गया IP:',
  nav_features: 'फीचर्स',
  nav_plans: 'प्लान्स',
  nav_compare: 'तुलना',
  nav_faq: 'FAQ',
  nav_support: 'सहायता',
  nav_access: 'वॉल्ट खोलें',
  nav_open_panel: 'मेरा पैनल खोलें →',
  hero_pill: 'ANDROID के लिए AES-256 फोटो वॉल्ट • वेब .ZIP बैकअप',
  hero_h1: 'प्राइवेट फोटो और वीडियो वॉल्ट।<br /><span class="accent-gradient">प्रोफेशनल सुरक्षा।</span>',
  hero_sub: 'Android पर <strong>असली AES-256 एन्क्रिप्शन</strong>, <strong>नकली कैलकुलेटर</strong>, <strong>डिकॉय वॉल्ट</strong> और <strong>घुसपैठिया सेल्फी</strong> के साथ फोटो-वीडियो छुपाएं। PC पर पूरा <strong>.ZIP</strong> बैकअप डाउनलोड करें।',
  hero_play: 'GOOGLE PLAY से डाउनलोड करें',
  hero_cta: 'वेब वॉल्ट खोलें',
  hero_cta_logged: 'मेरा पैनल खोलें →',
  hero_explore: 'सुरक्षा जानें',
  auth_tab_login: 'साइन इन',
  auth_tab_register: 'खाता बनाएं',
  auth_email_lbl: 'ईमेल',
  auth_pwd_lbl: 'पासवर्ड',
  auth_forgot: 'पासवर्ड भूल गए?',
  auth_login_btn: 'साइन इन करें',
  auth_reg_btn: 'खाता बनाएं',
  auth_cancel: 'रद्द करें',
  auth_send_reset: 'लिंक भेजें',
  ft_privacy: 'गोपनीयता नीति',
  ft_terms: 'उपयोग की शर्तें',
  ft_delete: 'खाता हटाएं',
  ft_support: 'सहायता',
  ft_rights: 'सर्वाधिकार सुरक्षित।',
};

const zh = {
  ...en,
  meta_title: 'StashFlix — Android AES-256 加密照片视频保险箱、伪装计算器与网页控制台',
  lang_auto: '自动（根据 IP）',
  lang_detected_prefix: '已检测 IP:',
  nav_features: '功能',
  nav_plans: '套餐',
  nav_compare: '对比',
  nav_faq: '常见问题',
  nav_support: '支持',
  nav_access: '进入保险箱',
  nav_open_panel: '打开我的面板 →',
  hero_pill: 'ANDROID AES-256 加密保险箱 • 电脑网页 .ZIP 备份',
  hero_h1: '私密照片与视频保险箱。<br /><span class="accent-gradient">专业级安全防护。</span>',
  hero_sub: '使用<strong>真正的 AES-256 加密</strong>、<strong>伪装计算器</strong>、<strong>诱饵保险箱</strong>与<strong>入侵者抓拍</strong>保护隐私。随时在新手机一键恢复，或在电脑端导出完整 <strong>.ZIP</strong> 备份。',
  hero_play: '在 GOOGLE PLAY 下载',
  hero_cta: '进入网页保险箱',
  hero_cta_logged: '打开我的控制台 →',
  hero_explore: '探索安全架构',
  feat_tag: '防御架构',
  feat_title: '为真实隐私场景打造的安全防护',
  plans_tag: '透明套餐',
  plans_title: '选择您的安全级别',
  p_free_badge: '免费',
  p_free_cta: '免费下载',
  auth_tag: '网页控制台入口',
  auth_title: '登录桌面端保险箱',
  auth_tab_login: '登录',
  auth_tab_register: '创建账户',
  auth_email_lbl: '账户邮箱',
  auth_pwd_lbl: '密码',
  auth_forgot: '忘记密码？',
  auth_login_btn: '立即登录',
  auth_reg_btn: '创建账户',
  auth_cancel: '取消',
  auth_send_reset: '发送重置链接',
  faq_tag: '常见问题',
  faq_title: '关于 StashFlix',
  ft_privacy: '隐私政策',
  ft_terms: '服务条款',
  ft_delete: '删除账户',
  ft_support: '支持',
  ft_rights: '保留所有权利。',
};

const ja = {
  ...en,
  meta_title: 'StashFlix — Android向け AES-256 写真・動画金庫、偽電卓 & Webパネル',
  lang_auto: '自動（IPから判定）',
  lang_detected_prefix: '検出IP:',
  nav_features: '機能',
  nav_plans: 'プラン',
  nav_compare: '比較',
  nav_faq: 'FAQ',
  nav_support: 'サポート',
  nav_access: '金庫を開く',
  nav_open_panel: 'パネルを開く →',
  hero_pill: 'ANDROID用 AES-256 写真金庫 • PC WEB .ZIP バックアップ',
  hero_h1: '写真・動画の秘密金庫。<br /><span class="accent-gradient">プロ仕様の暗号化保護。</span>',
  hero_sub: '<strong>本物のAES-256暗号化</strong>、<strong>偽電卓カモフラージュ</strong>、<strong>ダミー金庫</strong>、<strong>侵入者自動撮影</strong>で大切なメディアを保護。PCから <strong>.ZIP</strong> で一括バックアップ可能。',
  hero_play: 'GOOGLE PLAY で入手',
  hero_cta: 'Web金庫にログイン',
  hero_cta_logged: 'マイパネルを開く →',
  hero_explore: 'セキュリティ詳細',
  feat_tag: '防御アーキテクチャ',
  feat_title: '現実の脅威に備えた多層セキュリティ',
  plans_tag: '料金プラン',
  plans_title: '最適な保護レベルを選択',
  p_free_badge: '無料',
  p_free_cta: '無料でダウンロード',
  auth_tag: 'WEBパネルアクセス',
  auth_title: 'デスクトップ金庫にログイン',
  auth_tab_login: 'ログイン',
  auth_tab_register: 'アカウント作成',
  auth_email_lbl: 'メールアドレス',
  auth_pwd_lbl: 'パスワード',
  auth_forgot: 'パスワードをお忘れですか？',
  auth_login_btn: 'ログイン',
  auth_reg_btn: 'アカウント作成',
  auth_cancel: 'キャンセル',
  auth_send_reset: 'リンクを送信',
  faq_tag: 'よくある質問',
  faq_title: 'StashFlix に関するFAQ',
  ft_privacy: 'プライバシーポリシー',
  ft_terms: '利用規約',
  ft_delete: 'アカウント削除',
  ft_support: 'サポート',
  ft_rights: 'All rights reserved.',
};

const ko = {
  ...en,
  meta_title: 'StashFlix — 안드로이드 AES-256 사진·동영상 금고, 가짜 계산기 & 웹 패널',
  lang_auto: '자동 (IP 기반)',
  lang_detected_prefix: '감지된 IP:',
  nav_features: '기능',
  nav_plans: '요금제',
  nav_compare: '비교',
  nav_faq: 'FAQ',
  nav_support: '지원',
  nav_access: '금고 열기',
  nav_open_panel: '내 패널 열기 →',
  hero_pill: '안드로이드 AES-256 암호화 금고 • PC 웹 .ZIP 백업',
  hero_h1: '프라이빗 사진·동영상 금고.<br /><span class="accent-gradient">전문가급 보안 실드.</span>',
  hero_sub: '<strong>실제 AES-256 암호화</strong>, <strong>가짜 계산기</strong>, <strong>미끼 금고</strong>, <strong>침입자 자동 촬영</strong>으로 완벽 보호. 새 폰에서 원탭 복원하거나 PC에서 <strong>.ZIP</strong>으로 전체 백업하세요.',
  hero_play: 'GOOGLE PLAY에서 받기',
  hero_cta: '웹 금고 로그인',
  hero_cta_logged: '내 패널 열기 →',
  hero_explore: '보안 기능 보기',
  auth_tab_login: '로그인',
  auth_tab_register: '계정 만들기',
  auth_email_lbl: '이메일',
  auth_pwd_lbl: '비밀번호',
  auth_forgot: '비밀번호를 잊으셨나요?',
  auth_login_btn: '로그인',
  auth_reg_btn: '계정 만들기',
  auth_cancel: '취소',
  auth_send_reset: '링크 보내기',
  ft_privacy: '개인정보 처리방침',
  ft_terms: '이용약관',
  ft_delete: '계정 삭제',
  ft_support: '지원',
  ft_rights: 'All rights reserved.',
};

const tr = {
  ...en,
  meta_title: 'StashFlix — Android için AES-256 Fotoğraf & Video Kasası, Sahte Hesap Makinesi & Web Paneli',
  lang_auto: 'Otomatik (IP ile)',
  lang_detected_prefix: 'Algılanan IP:',
  nav_features: 'Özellikler',
  nav_plans: 'Planlar',
  nav_compare: 'Karşılaştır',
  nav_faq: 'SSS',
  nav_support: 'Destek',
  nav_access: 'Kasayı Aç',
  nav_open_panel: 'Panelimi Aç →',
  hero_pill: 'ANDROID İÇİN AES-256 FOTOĞRAF KASASI • WEB .ZIP YEDEK',
  hero_h1: 'Gizli Fotoğraf ve Video Kasası.<br /><span class="accent-gradient">Profesyonel Koruma.</span>',
  hero_sub: 'Android\'de <strong>gerçek AES-256 şifreleme</strong>, <strong>Sahte Hesap Makinesi</strong>, <strong>Sahte Kasa</strong> ve <strong>Davetsiz Misafir Fotoğrafı</strong> ile dosyalarını gizle. PC\'den tüm yedeği <strong>.ZIP</strong> olarak indir.',
  hero_play: 'GOOGLE PLAY\'DEN İNDİR',
  hero_cta: 'WEB KASASINA GİR',
  hero_cta_logged: 'PANELİMİ AÇ →',
  hero_explore: 'GÜVENLİĞİ KEŞFET',
  auth_tab_login: 'Giriş Yap',
  auth_tab_register: 'Hesap Oluştur',
  auth_email_lbl: 'Hesap e-postası',
  auth_pwd_lbl: 'Şifre',
  auth_forgot: 'Şifremi unuttum',
  auth_login_btn: 'Giriş Yap',
  auth_reg_btn: 'Hesap Oluştur',
  auth_cancel: 'İptal',
  auth_send_reset: 'Bağlantı Gönder',
  ft_privacy: 'Gizlilik Politikası',
  ft_terms: 'Kullanım Şartları',
  ft_delete: 'Hesabı Sil',
  ft_support: 'Destek',
  ft_rights: 'Tüm hakları saklıdır.',
};

const id = {
  ...en,
  meta_title: 'StashFlix — Brankas Foto & Video AES-256 Android, Kalkulator Palsu & Panel Web',
  lang_auto: 'Otomatis (dari IP)',
  lang_detected_prefix: 'IP terdeteksi:',
  nav_features: 'Fitur',
  nav_plans: 'Paket',
  nav_compare: 'Perbandingan',
  nav_faq: 'FAQ',
  nav_support: 'Bantuan',
  nav_access: 'Buka Brankas',
  nav_open_panel: 'Buka Panel Saya →',
  hero_pill: 'BRANKAS FOTO AES-256 ANDROID • PANEL WEB .ZIP',
  hero_h1: 'Brankas Foto &amp; Video Privat.<br /><span class="accent-gradient">Perlindungan Profesional.</span>',
  hero_sub: 'Sembunyikan foto, video, dan audio di Android dengan <strong>enkripsi AES-256 asli</strong>, <strong>Kalkulator Palsu</strong>, <strong>Brankas Umpan</strong>, dan <strong>Foto Penyusup</strong>. Unduh backup <strong>.ZIP</strong> penuh di PC.',
  hero_play: 'UNDUH DI GOOGLE PLAY',
  hero_cta: 'MASUK BRANKAS WEB',
  hero_cta_logged: 'BUKA PANEL SAYA →',
  hero_explore: 'LIHAT KEAMANAN',
  auth_tab_login: 'Masuk',
  auth_tab_register: 'Buat Akun',
  auth_email_lbl: 'Email akun',
  auth_pwd_lbl: 'Kata sandi',
  auth_forgot: 'Lupa kata sandi?',
  auth_login_btn: 'Masuk',
  auth_reg_btn: 'Buat Akun',
  auth_cancel: 'Batal',
  auth_send_reset: 'Kirim tautan',
  ft_privacy: 'Kebijakan Privasi',
  ft_terms: 'Syarat & Ketentuan',
  ft_delete: 'Hapus Akun',
  ft_support: 'Bantuan',
  ft_rights: 'Hak cipta dilindungi.',
};

const nl = {
  ...en,
  meta_title: 'StashFlix — AES-256 Foto- & Videokluis voor Android, Nep-Rekenmachine & Webpaneel',
  lang_auto: 'Automatisch (op IP)',
  lang_detected_prefix: 'Gedetecteerd IP:',
  nav_features: 'Functies',
  nav_plans: 'Pakketten',
  nav_compare: 'Vergelijk',
  nav_faq: 'FAQ',
  nav_support: 'Support',
  nav_access: 'Kluis openen',
  nav_open_panel: 'Mijn Paneel openen →',
  hero_pill: 'AES-256 FOTOKLUIS VOOR ANDROID • WEBPANEEL .ZIP',
  hero_h1: 'Privé Foto- &amp; Videokluis.<br /><span class="accent-gradient">Professionele Beveiliging.</span>',
  hero_sub: 'Verberg foto\'s, video\'s en audio op Android met <strong>echte AES-256-versleuteling</strong>, <strong>Nep-Rekenmachine</strong>, <strong>Lokkluis</strong> en <strong>Indringer-Selfie</strong>. Download een volledige <strong>.ZIP</strong>-back-up op pc.',
  hero_play: 'DOWNLOAD OP GOOGLE PLAY',
  hero_cta: 'WEBKLUIS OPENEN',
  hero_cta_logged: 'MIJN PANEEL OPENEN →',
  hero_explore: 'BEVEILIGING BEKIJKEN',
  auth_tab_login: 'Inloggen',
  auth_tab_register: 'Account maken',
  auth_email_lbl: 'E-mailadres',
  auth_pwd_lbl: 'Wachtwoord',
  auth_forgot: 'Wachtwoord vergeten?',
  auth_login_btn: 'Inloggen',
  auth_reg_btn: 'Account maken',
  auth_cancel: 'Annuleren',
  auth_send_reset: 'Link verzenden',
  ft_privacy: 'Privacybeleid',
  ft_terms: 'Voorwaarden',
  ft_delete: 'Account verwijderen',
  ft_support: 'Support',
  ft_rights: 'Alle rechten voorbehouden.',
};

const pl = {
  ...en,
  meta_title: 'StashFlix — Sejf Zdjęć i Wideo AES-256 na Androida, Fałszywy Kalkulator i Panel Web',
  lang_auto: 'Automatycznie (po IP)',
  lang_detected_prefix: 'Wykryty IP:',
  nav_features: 'Funkcje',
  nav_plans: 'Plany',
  nav_compare: 'Porównanie',
  nav_faq: 'FAQ',
  nav_support: 'Pomoc',
  nav_access: 'Otwórz Sejf',
  nav_open_panel: 'Otwórz Panel →',
  hero_pill: 'SEJF ZDJĘĆ AES-256 NA ANDROIDA • PANEL WEB .ZIP',
  hero_h1: 'Prywatny Sejf Zdjęć i Wideo.<br /><span class="accent-gradient">Profesjonalna Ochrona.</span>',
  hero_sub: 'Ukryj zdjęcia, filmy i audio na Androidzie dzięki <strong>prawdziwemu szyfrowaniu AES-256</strong>, <strong>Fałszywemu Kalkulatorowi</strong>, <strong>Sejfowi Pułapce</strong> i <strong>Zdjęciu Intruza</strong>. Pobierz pełną kopię <strong>.ZIP</strong> na PC.',
  hero_play: 'POBIERZ Z GOOGLE PLAY',
  hero_cta: 'WEJDŹ DO SEJFU WEB',
  hero_cta_logged: 'OTWÓRZ MÓJ PANEL →',
  hero_explore: 'POZNAJ ZABEZPIECZENIA',
  auth_tab_login: 'Zaloguj się',
  auth_tab_register: 'Utwórz konto',
  auth_email_lbl: 'E-mail konta',
  auth_pwd_lbl: 'Hasło',
  auth_forgot: 'Nie pamiętasz hasła?',
  auth_login_btn: 'Zaloguj się',
  auth_reg_btn: 'Utwórz konto',
  auth_cancel: 'Anuluj',
  auth_send_reset: 'Wyślij link',
  ft_privacy: 'Polityka prywatności',
  ft_terms: 'Regulamin',
  ft_delete: 'Usuń konto',
  ft_support: 'Pomoc',
  ft_rights: 'Wszelkie prawa zastrzeżone.',
};

export const DICT = { pt, en, es, fr, de, it, ru, ar, hi, zh, ja, ko, tr, id, nl, pl };

const STORAGE_PREF_KEY = 'stashflix_web_lang_pref';
const SESSION_GEO_KEY = 'stashflix_ip_geo_v1';

let activeLang = 'pt';
let detectedCountry = null;

export function getActiveLang() {
  return activeLang;
}

export function getDetectedCountry() {
  return detectedCountry;
}

export function t(key) {
  const pack = DICT[activeLang] || DICT.en;
  return pack[key] ?? DICT.en[key] ?? DICT.pt[key] ?? key;
}

async function fetchJsonWithTimeout(url, timeoutMs = 2400) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Detecta o país do visitante pelo IP usando 3 camadas resilientes:
 * 1. Netlify Edge Function (/api/geo) — <15ms, sem CORS, sem limite
 * 2. api.country.is — fallback leve baseado em IP
 * 3. ipwho.is — fallback secundário baseado em IP
 */
export async function detectCountryByIP() {
  try {
    const cached = sessionStorage.getItem(SESSION_GEO_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed?.country) {
        detectedCountry = parsed.country;
        return parsed;
      }
    }
  } catch {}

  // 1. Netlify Edge Function same-origin
  const edge = await fetchJsonWithTimeout('/api/geo', 1800);
  if (edge && edge.country && /^[A-Za-z]{2}$/.test(edge.country)) {
    const result = { country: edge.country.toUpperCase(), countryName: edge.countryName || '', source: 'netlify-edge' };
    detectedCountry = result.country;
    try { sessionStorage.setItem(SESSION_GEO_KEY, JSON.stringify(result)); } catch {}
    return result;
  }

  // 2. Fallback público leve por IP (api.country.is)
  const cis = await fetchJsonWithTimeout('https://api.country.is/', 2400);
  if (cis && cis.country && /^[A-Za-z]{2}$/.test(cis.country)) {
    const result = { country: cis.country.toUpperCase(), countryName: '', source: 'country.is' };
    detectedCountry = result.country;
    try { sessionStorage.setItem(SESSION_GEO_KEY, JSON.stringify(result)); } catch {}
    return result;
  }

  // 3. Fallback secundário por IP (ipwho.is)
  const who = await fetchJsonWithTimeout('https://ipwho.is/?fields=success,country,country_code', 2400);
  if (who && who.success && who.country_code && /^[A-Za-z]{2}$/.test(who.country_code)) {
    const result = { country: who.country_code.toUpperCase(), countryName: who.country || '', source: 'ipwho.is' };
    detectedCountry = result.country;
    try { sessionStorage.setItem(SESSION_GEO_KEY, JSON.stringify(result)); } catch {}
    return result;
  }

  return { country: null, countryName: '', source: 'browser-fallback' };
}

export function applyLanguage(langCode) {
  const safeCode = LANG_MAP[langCode] ? langCode : 'en';
  activeLang = safeCode;
  const meta = LANG_MAP[safeCode];

  document.documentElement.lang = meta.htmlLang;
  document.documentElement.dir = meta.dir;

  if (t('meta_title')) document.title = t('meta_title');
  const descMeta = document.querySelector('meta[name="description"]');
  if (descMeta && t('meta_desc')) descMeta.setAttribute('content', t('meta_desc'));

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const val = t(key);
    if (val) el.textContent = val;
  });

  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    const val = t(key);
    if (val) el.innerHTML = val;
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    const val = t(key);
    if (val) el.setAttribute('placeholder', val);
  });

  updateSwitcherUI();
  window.dispatchEvent(new CustomEvent('stashflix:langchange', { detail: { lang: safeCode, country: detectedCountry } }));
}

function updateSwitcherUI() {
  const btnFlag = document.getElementById('lang-btn-flag');
  const btnCode = document.getElementById('lang-btn-code');
  const menu = document.getElementById('lang-dropdown-list');
  const pref = localStorage.getItem(STORAGE_PREF_KEY) || 'auto';
  const current = LANG_MAP[activeLang] || LANG_MAP.en;

  if (btnFlag) {
    btnFlag.src = current.flag;
    btnFlag.alt = current.nativeName;
  }
  if (btnCode) {
    btnCode.textContent = current.code.toUpperCase();
  }

  if (menu) {
    menu.querySelectorAll('.lang-option').forEach((opt) => {
      const code = opt.getAttribute('data-lang');
      const isSelected = (pref === 'auto' && code === 'auto') || (pref !== 'auto' && code === activeLang);
      opt.classList.toggle('active', isSelected);
    });

    const autoSub = document.getElementById('lang-auto-sub');
    if (autoSub) {
      autoSub.textContent = detectedCountry
        ? `${t('lang_detected_prefix')} ${detectedCountry}`
        : current.nativeName;
    }
    const autoLabel = document.getElementById('lang-auto-label');
    if (autoLabel) {
      autoLabel.textContent = t('lang_auto');
    }
  }
}

function renderLanguageDropdown() {
  const switcher = document.getElementById('lang-switcher');
  const btn = document.getElementById('lang-switcher-btn');
  const list = document.getElementById('lang-dropdown-list');
  if (!switcher || !btn || !list) return;

  list.innerHTML = '';

  // Auto (by IP) option
  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = 'lang-option lang-option-auto';
  autoBtn.setAttribute('data-lang', 'auto');
  autoBtn.innerHTML = `
    <span class="lang-globe-icon" aria-hidden="true">🌐</span>
    <span class="lang-opt-text">
      <strong id="lang-auto-label">${t('lang_auto')}</strong>
      <small id="lang-auto-sub">${detectedCountry ? `${t('lang_detected_prefix')} ${detectedCountry}` : ''}</small>
    </span>
  `;
  autoBtn.addEventListener('click', async () => {
    localStorage.setItem(STORAGE_PREF_KEY, 'auto');
    list.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    const geo = await detectCountryByIP();
    const resolved = geo.country ? countryToLanguage(geo.country) : detectBrowserLanguage();
    applyLanguage(resolved);
  });
  list.appendChild(autoBtn);

  // All 16 languages with crisp PNG flags
  LANGUAGES.forEach((item) => {
    const opt = document.createElement('button');
    opt.type = 'button';
    opt.className = 'lang-option';
    opt.setAttribute('data-lang', item.code);
    opt.innerHTML = `
      <img src="${item.flag}" alt="${item.nativeName}" class="lang-flag-img" width="24" height="16" loading="lazy" />
      <span class="lang-opt-text">
        <strong>${item.nativeName}</strong>
        <small>${item.regionLabel}</small>
      </span>
    `;
    opt.addEventListener('click', () => {
      localStorage.setItem(STORAGE_PREF_KEY, item.code);
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      applyLanguage(item.code);
    });
    list.appendChild(opt);
  });

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = list.hidden;
    list.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });

  document.addEventListener('click', (e) => {
    if (!switcher.contains(e.target)) {
      list.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    }
  });
}

export async function initWebI18n() {
  renderLanguageDropdown();

  // 1. Check URL query parameter (?lang=es / ?lang=en / ?lang=auto)
  const urlLang = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
  if (urlLang === 'auto') {
    localStorage.removeItem(STORAGE_PREF_KEY);
  } else if (urlLang && LANG_MAP[urlLang]) {
    localStorage.setItem(STORAGE_PREF_KEY, urlLang);
    applyLanguage(urlLang);
    return;
  }

  // 2. Check saved manual preference
  const savedPref = localStorage.getItem(STORAGE_PREF_KEY);
  if (savedPref && savedPref !== 'auto' && LANG_MAP[savedPref]) {
    applyLanguage(savedPref);
    // Still detect country quietly in background so "Auto (IP)" displays it
    detectCountryByIP().then(() => updateSwitcherUI()).catch(() => {});
    return;
  }

  // 3. Auto-detect via Visitor IP Geolocation (Netlify Edge -> api.country.is -> ipwho.is -> browser)
  const geo = await detectCountryByIP();
  const resolved = geo.country ? countryToLanguage(geo.country) : detectBrowserLanguage();
  applyLanguage(resolved);
}
