import {
  AccessibleLocationType,
  CareerTraitId,
  DialogueTone,
  DifficultyLevel,
  GameLanguage,
  HudStyleId,
  LocomotionMode,
  MapId,
  PedestrianBodyType,
  PedestrianDisposition,
  PhotoFilterId
} from '../types/game';

export interface LanguageOption {
  id: GameLanguage;
  code: string;
  label: string;
  nativeLabel: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'pt', code: 'PT', label: 'Português', nativeLabel: 'Português' },
  { id: 'en', code: 'EN', label: 'English', nativeLabel: 'English' },
  { id: 'es', code: 'ES', label: 'Español', nativeLabel: 'Español' },
  { id: 'ko', code: 'KO', label: '한국어', nativeLabel: '한국어' },
  { id: 'zh', code: 'ZH', label: '中文', nativeLabel: '简体中文' }
];

const VALID_LANGUAGES: GameLanguage[] = ['pt', 'en', 'es', 'ko', 'zh'];

let currentGlobalLanguage: GameLanguage = 'pt';

export function normalizeLanguage(value: unknown): GameLanguage {
  return typeof value === 'string' && VALID_LANGUAGES.includes(value as GameLanguage)
    ? (value as GameLanguage)
    : 'pt';
}

export function setGlobalLanguage(lang: GameLanguage): void {
  currentGlobalLanguage = normalizeLanguage(lang);
  if (typeof document !== 'undefined') {
    const htmlLang =
      currentGlobalLanguage === 'zh'
        ? 'zh-CN'
        : currentGlobalLanguage === 'pt'
        ? 'pt-BR'
        : currentGlobalLanguage;
    document.documentElement.lang = htmlLang;
  }
}

export function getGlobalLanguage(): GameLanguage {
  return currentGlobalLanguage;
}

type Dict = Record<string, string>;

const PT_DICT: Dict = {
  // General & Shared
  'common.back': 'Voltar',
  'common.close': 'Fechar',
  'common.cancel': 'Cancelar',
  'common.confirm': 'Confirmar',
  'common.save': 'Salvar',
  'common.reset': 'Resetar',
  'common.free': 'Grátis',
  'common.unlocked': 'Desbloqueado',
  'common.locked': 'Bloqueado',
  'common.completed': 'Concluído',
  'common.active': 'Ativo',
  'common.on': 'Ligado',
  'common.off': 'Desligado',
  'common.language': 'Idioma',
  'common.languageSubtitle': 'Altera textos dos menus, HUD, diálogos e zonas da cidade',
  'common.cash': 'Dinheiro',
  'common.rep': 'REP',
  'common.pilot': 'Piloto',
  'common.map': 'Mapa',
  'common.difficulty': 'Dificuldade',
  'common.yes': 'Sim',
  'common.no': 'Não',

  // Achievement Toast
  'toast.achievementUnlocked': 'Conquista Desbloqueada',
  'toast.bonus': 'Bônus',

  // TitleScreen
  'title.playNow': 'Jogar Agora',
  'title.subtitle': 'Mundo aberto 3D · 3 cidades interligadas · Casas e edifícios acessíveis',
  'title.storyMode': 'Modo História',
  'title.storySub': 'Campanha 3 capítulos',
  'title.career': 'Carreira',
  'title.careerSub': 'Progressão livre',
  'title.garage': 'Garagem',
  'title.garageSub': 'Veículos e tunagem',
  'title.multiplayer': 'Multiplayer',
  'title.multiplayerSub': 'Salas online',
  'title.challenges': 'Desafios',
  'title.challengesSub': 'Provas diárias',
  'title.ranking': 'Ranking',
  'title.rankingSub': 'Melhores tempos',
  'title.achievements': 'Conquistas',
  'title.achievementsSub': 'Troféus e bônus',
  'title.settings': 'Ajustes',
  'title.settingsSub': 'Controles e gráfico',
  'title.tutorial': 'Treinamento',
  'title.trainingSub': 'Guiado · Avançado',
  'title.freeRoamChar': 'Personagem no Modo Livre',
  'training.modalTitle': 'Modo Treinamento',
  'training.modalSubtitle': 'Escolha como deseja treinar no asfalto e a pé',
  'training.guidedTitle': 'Treinamento Guiado',
  'training.guidedDesc': 'Tutorial passo a passo com GPS, celular GPI, dicas de voz e bônus de +$5.000.',
  'training.guidedStart': 'Iniciar Guiado',
  'training.advancedTitle': 'Treinamento Avançado',
  'training.advancedDesc': 'Livre para andar e dirigir pela cidade selecionada sem policiais ou perseguições.',
  'training.advancedStart': 'Iniciar Livre (Sem Polícia)',
  'training.freeNoPolice': 'Treino Avançado · Sem Polícia',
  'title.difficultyLabel': 'Dificuldade da Polícia & Tráfego',
  'title.openWorldSelect': 'Selecionar Cidade de Início',
  'title.activeVehicle': 'Veículo Ativo',
  'title.escapes': 'Fugas',
  'title.copsDestroyed': 'Viaturas',

  // SettingsScreen
  'settings.title': 'Configurações',
  'settings.subtitle': 'Idioma, áudio, gráficos, controles e backup de progresso',
  'settings.languageTitle': 'Idioma do Jogo',
  'settings.languageDesc': 'Escolha entre Português, Inglês, Espanhol, Coreano ou Chinês',
  'settings.audioTitle': 'Áudio e Trilha',
  'settings.sfxVolume': 'Efeitos Sonoros & Motor',
  'settings.musicVolume': 'Rádio & Música',
  'settings.graphicsTitle': 'Qualidade Gráfica',
  'settings.graphicsDesc': 'Ajusta sombras, iluminação, densidade de interiores e distância de visão',
  'settings.gfxLow': 'Baixa',
  'settings.gfxMedium': 'Média',
  'settings.gfxHigh': 'Alta',
  'settings.gfxUltra': 'Ultra',
  'settings.ultraUnsupported': 'Ultra requer GPU dedicada no navegador; ajustado automaticamente se necessário.',
  'settings.controlsTitle': 'Controles & Sensibilidade',
  'settings.controlsKeyboard': 'Teclado',
  'settings.controlsMouse': 'Mouse',
  'settings.controlsTouch': 'Toque',
  'settings.controlsJoystick': 'Joystick',
  'settings.controlsGamepad': 'Gamepad',
  'settings.controlsGyro': 'Giroscópio',
  'settings.gyroSens': 'Sensibilidade do Giroscópio',
  'settings.gyroSensDesc': 'Controla o quanto a inclinação do dispositivo vira o volante.',
  'settings.steeringDeadzone': 'Zona Morta do Volante',
  'settings.steeringDeadzoneDesc': 'Ignora micro-movimentos no centro do volante, analógico, mouse e giroscópio.',
  'settings.resetDefault': 'Padrão',
  'settings.difficultyTitle': 'Intensidade da Polícia',
  'settings.pilotTitle': 'Perfil do Piloto',
  'settings.pilotName': 'Nome do Piloto',
  'settings.pilotNick': 'Apelido',
  'settings.backupTitle': 'Backup de Save (JSON)',
  'settings.exportSave': 'Exportar Save',
  'settings.importSave': 'Importar Save',
  'settings.importOk': 'Save importado com sucesso!',
  'settings.importFail': 'Arquivo JSON inválido.',

  // PauseMenuModal
  'pause.title': 'Jogo Pausado',
  'pause.subtitle': 'Ajuste idioma, interface ou retorne para o asfalto',
  'pause.resume': 'Continuar',
  'pause.restart': 'Reiniciar Sessão',
  'pause.settings': 'Configurações Avançadas',
  'pause.exit': 'Voltar ao Menu',
  'pause.hudStyleTitle': 'Estilo do HUD',
  'pause.languageTitle': 'Idioma Rápido',
  'pause.openManualHud': 'Personalizar HUD Manual',

  // GamePlayScreen / GameHUD
  'hud.speedUnit': 'km/h',
  'hud.heat': 'Procurado',
  'hud.heatClear': 'Área Limpa',
  'hud.drift': 'Drift',
  'hud.nitro': 'Nitro',
  'hud.hp': 'Integridade',
  'hud.paused': 'Pausa',
  'hud.camera': 'Câmera',
  'hud.photoMode': 'Modo Foto',
  'hud.phone': 'Celular',
  'hud.enterLocation': 'Pressione [E] para entrar em',
  'hud.walkInInterior': 'Interior acessível · Explore os cômodos ou aperte [E]',
  'hud.enterVehicle': 'Pressione [F] para entrar em',
  'hud.stealVehicle': 'Pressione [F] para pegar',
  'hud.sitBench': 'Pressione [E] para sentar no banco',
  'hud.standBench': 'Pressione [E] para levantar',
  'hud.talkPedestrian': 'Pressione [T] para conversar com',
  'hud.borderCross': 'Pressione [B] para atravessar para',
  'hud.tollFee': 'Pedágio',
  'hud.youDied': 'Você morreu',
  'hud.youDiedDesc': 'Seu veículo ou personagem não resistiu aos impactos.',
  'hud.busted': 'Você foi preso!',
  'hud.bustedDesc': 'As viaturas cercaram sua rota e encerraram a fuga.',
  'hud.restartRun': 'Tentar Novamente',
  'hud.respawnHospital': 'Renascer no Hospital',
  'hud.hospitalDischarged': 'Alta no {{name}}! Saúde, nitro e veículo 100% renovados.',
  'hud.returnMenu': 'Voltar ao Menu',
  'hud.chapterComplete': 'Etapa Concluída!',
  'hud.escaped': 'Fuga Concluída!',
  'hud.keepPlaying': 'Continuar Jogando',
  'hud.payoutCash': 'Bônus',
  'hud.locomotionTitle': 'Modo de Locomoção',
  'hud.gpsActive': 'GPS Ativo',
  'hud.clearGps': 'Limpar Rota',
  'hud.tutorialStep': 'Treino Guiado',
  'hud.skipTutorial': 'Pular Treino',
  'hud.copsHit': 'Viaturas abatidas',
  'hud.damageWarning': 'Dano crítico! Procure oficina, hospital ou farmácia.',
  'hud.houseTip': 'Residência · Porta aberta para explorar por dentro',

  // AccessibleLocationModal
  'loc.npcSpeaking': 'Atendimento no local',
  'loc.actionsTitle': 'Serviços e Interações',
  'loc.executeAction': 'Executar',
  'loc.insufficientCash': 'Saldo insuficiente para este serviço.',
  'loc.actionSuccess': 'Serviço concluído!',
  'loc.cooldown': 'Aguarde {{sec}}s',
  'loc.exitBuilding': 'Sair para a Rua',
  'loc.floorInfo': 'Andares',
  'loc.houseInteriorBadge': 'Interior Residencial 3D Mobiliado',
  'loc.demolishStatusIntact': 'Estrutura intacta (colisão em alta velocidade danifica o prédio)',
  'loc.demolishStatusDestroyed': 'Estrutura colapsada pelos impactos',
  'loc.type.convenience_store': 'Loja de Conveniência',
  'loc.type.building': 'Edifício Comercial',
  'loc.type.mansion': 'Mansão',
  'loc.type.workshop': 'Oficina & Garagem',
  'loc.type.cabin': 'Cabana & Refúgio',
  'loc.type.warehouse': 'Galpão Industrial',
  'loc.type.bunker': 'Bunker Subterrâneo',
  'loc.type.parking_garage': 'Estacionamento',
  'loc.type.destructible_building': 'Prédio Destrutível',
  'loc.type.nightclub': 'Clube Noturno',
  'loc.type.house': 'Casa Residencial',
  'loc.type.skyscraper': 'Arranha-Céu',
  'loc.type.police_station': 'Delegacia de Polícia',
  'loc.type.fire_station': 'Corpo de Bombeiros',
  'loc.type.hospital': 'Hospital',
  'loc.type.bank': 'Banco Central',
  'loc.type.cafe_diner': 'Café & Lanchonete',
  'loc.type.pharmacy': 'Farmácia',

  // Zones & Soundscape
  'zone.jounnte_center': 'Centro Urbano · The Jounnte',
  'zone.jounnte_residential': 'Bairro Residencial · The Jounnte',
  'zone.jounnte_industrial': 'Setor Industrial & Cais · The Jounnte',
  'zone.chamed_forest': 'Bosque dos Pinheiros · The Chamed',
  'zone.chamed_town': 'Vila Residencial · The Chamed',
  'zone.laymed_desert': 'Dunas & Cânions · The Laymed',
  'zone.laymed_town': 'Vila do Oásis · The Laymed',

  // Story & Career & Other Screens
  'story.title': 'Modo História',
  'story.subtitle': '3 capítulos interligados por The Jounnte, The Chamed e The Laymed',
  'story.startChapter': 'Iniciar Capítulo',
  'story.watchCutscene': 'Ver Cena',
  'story.reward': 'Recompensa',
  'story.endingTitle': 'Desfecho da Campanha',

  'career.title': 'Modo Carreira',
  'career.subtitle': 'Evolua seu piloto, personalidade de direção e conquiste os 3 territórios',
  'career.freeRoam': 'Exploração Livre',
  'career.stages': 'Etapas da Carreira',
  'career.profileTab': 'Piloto & Traços',
  'career.startStage': 'Iniciar Etapa',
  'career.traitsTitle': 'Traços de Condução',

  'garage.title': 'Garagem & Tunagem',
  'garage.subtitle': 'Desbloqueie veículos e personalize motor, dirigibilidade, nitro e blindagem',
  'garage.select': 'Selecionar',
  'garage.selected': 'Equipado',
  'garage.buy': 'Comprar',
  'garage.upgrade': 'Melhorar',
  'garage.maxed': 'Nível Máximo',
  'garage.engine': 'Motor',
  'garage.handling': 'Dirigibilidade',
  'garage.nitro': 'Nitro',
  'garage.armor': 'Blindagem',
  'garage.paintNeon': 'Pintura & Neon',

  'multiplayer.title': 'Multiplayer Online',
  'multiplayer.subtitle': 'Crie ou entre em salas para drift livre, apostas de corrida ou fuga cooperativa',
  'multiplayer.createRoom': 'Criar Sala',
  'multiplayer.join': 'Entrar',
  'multiplayer.refresh': 'Atualizar',
  'multiplayer.roomName': 'Nome da Sala',
  'multiplayer.serverMode': 'Modo do Servidor',

  'challenges.title': 'Desafios Diários',
  'challenges.subtitle': 'Cumpra metas de velocidade, drift e fuga para ganhar dinheiro extra',
  'challenges.start': 'Aceitar Desafio',

  'leaderboard.title': 'Ranking Global',
  'leaderboard.subtitle': 'Maiores pontuações de drift registradas',
  'leaderboard.empty': 'Nenhuma pontuação registrada ainda.',

  'achievements.title': 'Conquistas',
  'achievements.subtitle': 'Objetivos especiais com bônus em dinheiro e reputação',
  'achievements.unlockedCount': 'Desbloqueadas',

  // Phone, Photo, Cutscene, Dialogue
  'phone.title': 'Celular Tático',
  'phone.gpsTab': 'GPS',
  'phone.shopTab': 'Loja',
  'phone.radioTab': 'Rádio',
  'phone.setRoute': 'Traçar Rota',
  'phone.buyItem': 'Comprar',
  'phone.owned': 'Adquirido',
  'phone.callBackup': 'Chamar Resgate',

  'photo.title': 'Modo Foto & Replay',
  'photo.filter': 'Filtro',
  'photo.fov': 'Campo de Visão',
  'photo.capture': 'Capturar Foto',
  'photo.saved': 'Foto salva!',
  'photo.replay': 'Linha do Tempo do Replay',

  'cutscene.skip': 'Pular Cena [Espaço]',

  'dialogue.title': 'Diálogo com Pedestre',
  'dialogue.height': 'Altura',
  'dialogue.body': 'Porte',
  'dialogue.disposition': 'Humor',
  'dialogue.send': 'Falar',
  'dialogue.placeholder': 'Digite algo para dizer ao pedestre...',
  'dialogue.quickPhrases': 'Falas Rápidas',

  // Daily Check-In
  'checkin.buttonTitle': 'Check-In Diário',
  'checkin.readyBadge': 'Disponível',
  'checkin.claimedBadge': 'Resgatado',
  'checkin.streakDays': '{{count}}d seguidos',
  'checkin.modalTitle': 'Check-In Diário',
  'checkin.modalSubtitle': 'Acesse o jogo diariamente para resgatar bônus crescentes de dinheiro e reputação.',
  'checkin.streakLabel': 'Sequência',
  'checkin.totalLabel': 'Resgates',
  'checkin.repLevelLabel': 'Nível REP',
  'checkin.dayLabel': 'Dia {{day}}',
  'checkin.milestoneTag': 'Bônus Semanal',
  'checkin.statusClaimed': 'Resgatado',
  'checkin.statusReady': 'Disponível Hoje',
  'checkin.statusLocked': 'Próximo',
  'checkin.claimAction': 'Resgatar Dia {{day}} (+${{cash}} · +{{rep}} REP)',
  'checkin.claimedTodayAction': 'Resgatado Hoje · Próximo em {{time}}',
  'checkin.rewardSuccess': 'Bônus do Dia {{day}} creditado: +${{cash}} e +{{rep}} REP.',
  'checkin.levelUpNotice': 'Reputação subiu para o Nível {{level}}!',
  'checkin.streakResetNotice': 'Sequência anterior expirada — reiniciando a partir do Dia 1.',

  // Daily Missions
  'missions.title': 'Missões Diárias',
  'missions.resetIn': 'Reinicia em {{time}}',
  'missions.progressCount': '{{done}}/3 concluídas',
  'missions.play': 'Iniciar',
  'missions.claim': 'Resgatar',
  'missions.claimed': 'Resgatado',
  'missions.reroll': 'Trocar desafio',
  'missions.rerollsLeft': '{{count}} troca(s)',
  'missions.bonusLabel': 'Bônus Diário Completo (3/3)',
  'missions.bonusClaim': 'Resgatar Bônus',
  'missions.bonusClaimed': 'Bônus Resgatado',
  'missions.bonusLocked': 'Complete as 3 missões',
  'missions.rewardToast': 'Missão concluída: +${{cash}} e +{{rep}} REP!',
  'missions.bonusToast': 'Bônus Diário completo: +${{cash}} e +{{rep}} REP!',
  'missions.hudCompleted': 'Missão Diária pronta para resgate no Menu: {{title}}!'
};

const EN_DICT: Dict = {
  'common.back': 'Back',
  'common.close': 'Close',
  'common.cancel': 'Cancel',
  'common.confirm': 'Confirm',
  'common.save': 'Save',
  'common.reset': 'Reset',
  'common.free': 'Free',
  'common.unlocked': 'Unlocked',
  'common.locked': 'Locked',
  'common.completed': 'Completed',
  'common.active': 'Active',
  'common.on': 'On',
  'common.off': 'Off',
  'common.language': 'Language',
  'common.languageSubtitle': 'Updates menus, HUD, NPC dialogues, and city district names',
  'common.cash': 'Cash',
  'common.rep': 'REP',
  'common.pilot': 'Driver',
  'common.map': 'Map',
  'common.difficulty': 'Difficulty',
  'common.yes': 'Yes',
  'common.no': 'No',

  'toast.achievementUnlocked': 'Achievement Unlocked',
  'toast.bonus': 'Bonus',

  'title.playNow': 'Play Now',
  'title.subtitle': '3D Open World · 3 Connected Cities · Accessible Houses & Landmarks',
  'title.storyMode': 'Story Mode',
  'title.storySub': '3-chapter campaign',
  'title.career': 'Career',
  'title.careerSub': 'Free progression',
  'title.garage': 'Garage',
  'title.garageSub': 'Vehicles & tuning',
  'title.multiplayer': 'Multiplayer',
  'title.multiplayerSub': 'Online lobbies',
  'title.challenges': 'Challenges',
  'title.challengesSub': 'Daily trials',
  'title.ranking': 'Leaderboard',
  'title.rankingSub': 'Top scores',
  'title.achievements': 'Achievements',
  'title.achievementsSub': 'Trophies & bonuses',
  'title.settings': 'Settings',
  'title.settingsSub': 'Controls & graphics',
  'title.tutorial': 'Training',
  'title.trainingSub': 'Guided · Advanced',
  'title.freeRoamChar': 'Free Roam Character',
  'training.modalTitle': 'Training Mode',
  'training.modalSubtitle': 'Choose how you want to practice driving and on-foot exploration',
  'training.guidedTitle': 'Guided Training',
  'training.guidedDesc': 'Step-by-step interactive tutorial with GPS, GPI Phone, voice tips, and +$5,000 bonus.',
  'training.guidedStart': 'Start Guided',
  'training.advancedTitle': 'Advanced Training',
  'training.advancedDesc': 'Roam and drive freely around the selected city with zero police patrols or chases.',
  'training.advancedStart': 'Start Free (No Police)',
  'training.freeNoPolice': 'Advanced Training · No Police',
  'title.difficultyLabel': 'Police & Traffic Difficulty',
  'title.openWorldSelect': 'Select Starting City',
  'title.activeVehicle': 'Active Vehicle',
  'title.escapes': 'Escapes',
  'title.copsDestroyed': 'Units Wrecked',

  'settings.title': 'Settings',
  'settings.subtitle': 'Language, audio, graphics, controls, and save backup',
  'settings.languageTitle': 'Game Language',
  'settings.languageDesc': 'Choose between Portuguese, English, Spanish, Korean, or Chinese',
  'settings.audioTitle': 'Audio & Soundtrack',
  'settings.sfxVolume': 'SFX & Engine',
  'settings.musicVolume': 'Radio & Music',
  'settings.graphicsTitle': 'Graphics Quality',
  'settings.graphicsDesc': 'Adjusts shadows, lighting, interior detail, and draw distance',
  'settings.gfxLow': 'Low',
  'settings.gfxMedium': 'Medium',
  'settings.gfxHigh': 'High',
  'settings.gfxUltra': 'Ultra',
  'settings.ultraUnsupported': 'Ultra requires capable browser GPU; scaled automatically if needed.',
  'settings.controlsTitle': 'Controls & Sensitivity',
  'settings.controlsKeyboard': 'Keyboard',
  'settings.controlsMouse': 'Mouse',
  'settings.controlsTouch': 'Touch',
  'settings.controlsJoystick': 'Joystick',
  'settings.controlsGamepad': 'Gamepad',
  'settings.controlsGyro': 'Gyroscope',
  'settings.gyroSens': 'Gyroscope Sensitivity',
  'settings.gyroSensDesc': 'Adjusts how sharply device tilt turns the steering wheel.',
  'settings.steeringDeadzone': 'Steering Deadzone',
  'settings.steeringDeadzoneDesc': 'Ignores small center drift on steering wheel, stick, mouse, and gyro.',
  'settings.resetDefault': 'Default',
  'settings.difficultyTitle': 'Police Intensity',
  'settings.pilotTitle': 'Driver Profile',
  'settings.pilotName': 'Driver Name',
  'settings.pilotNick': 'Callsign',
  'settings.backupTitle': 'Save Backup (JSON)',
  'settings.exportSave': 'Export Save',
  'settings.importSave': 'Import Save',
  'settings.importOk': 'Save imported successfully!',
  'settings.importFail': 'Invalid JSON save file.',

  'pause.title': 'Game Paused',
  'pause.subtitle': 'Change language, HUD style, or return to the streets',
  'pause.resume': 'Resume',
  'pause.restart': 'Restart Session',
  'pause.settings': 'Full Settings',
  'pause.exit': 'Exit to Menu',
  'pause.hudStyleTitle': 'HUD Style',
  'pause.languageTitle': 'Quick Language',
  'pause.openManualHud': 'Customize Manual HUD',

  'hud.speedUnit': 'km/h',
  'hud.heat': 'Wanted',
  'hud.heatClear': 'Area Clear',
  'hud.drift': 'Drift',
  'hud.nitro': 'Nitro',
  'hud.hp': 'Integrity',
  'hud.paused': 'Pause',
  'hud.camera': 'Camera',
  'hud.photoMode': 'Photo Mode',
  'hud.phone': 'Phone',
  'hud.enterLocation': 'Press [E] to enter',
  'hud.walkInInterior': 'Walk-in interior · Explore rooms or press [E]',
  'hud.enterVehicle': 'Press [F] to enter',
  'hud.stealVehicle': 'Press [F] to take',
  'hud.sitBench': 'Press [E] to sit on bench',
  'hud.standBench': 'Press [E] to stand up',
  'hud.talkPedestrian': 'Press [T] to talk to',
  'hud.borderCross': 'Press [B] to cross into',
  'hud.tollFee': 'Toll',
  'hud.youDied': 'You died',
  'hud.youDiedDesc': 'Critical trauma sustained from collisions or high-speed impact.',
  'hud.busted': 'Busted!',
  'hud.bustedDesc': 'Police units boxed in your escape route.',
  'hud.restartRun': 'Try Again',
  'hud.respawnHospital': 'Respawn at Hospital',
  'hud.hospitalDischarged': 'Discharged from {{name}}! Health, nitro, and vehicle 100% restored.',
  'hud.returnMenu': 'Back to Menu',
  'hud.chapterComplete': 'Stage Complete!',
  'hud.escaped': 'Escape Complete!',
  'hud.keepPlaying': 'Keep Playing',
  'hud.payoutCash': 'Bonus',
  'hud.locomotionTitle': 'Locomotion Mode',
  'hud.gpsActive': 'GPS Active',
  'hud.clearGps': 'Clear Route',
  'hud.tutorialStep': 'Guided Training',
  'hud.skipTutorial': 'Skip Training',
  'hud.copsHit': 'Units disabled',
  'hud.damageWarning': 'Critical damage! Visit a workshop, hospital, or pharmacy.',
  'hud.houseTip': 'Residence · Open front door to explore inside',

  'loc.npcSpeaking': 'On-site Assistance',
  'loc.actionsTitle': 'Services & Interactions',
  'loc.executeAction': 'Execute',
  'loc.insufficientCash': 'Insufficient cash for this service.',
  'loc.actionSuccess': 'Service completed!',
  'loc.cooldown': 'Wait {{sec}}s',
  'loc.exitBuilding': 'Step Outside',
  'loc.floorInfo': 'Floors',
  'loc.houseInteriorBadge': 'Furnished 3D Residential Interior',
  'loc.demolishStatusIntact': 'Structure intact (high-speed impacts deform and collapse structure)',
  'loc.demolishStatusDestroyed': 'Structure collapsed from heavy impacts',
  'loc.type.convenience_store': 'Convenience Store',
  'loc.type.building': 'Commercial Building',
  'loc.type.mansion': 'Mansion',
  'loc.type.workshop': 'Workshop & Garage',
  'loc.type.cabin': 'Cabin & Safehouse',
  'loc.type.warehouse': 'Industrial Warehouse',
  'loc.type.bunker': 'Underground Bunker',
  'loc.type.parking_garage': 'Parking Garage',
  'loc.type.destructible_building': 'Destructible Building',
  'loc.type.nightclub': 'Nightclub',
  'loc.type.house': 'Residential House',
  'loc.type.skyscraper': 'Skyscraper',
  'loc.type.police_station': 'Police Station',
  'loc.type.fire_station': 'Fire Station',
  'loc.type.hospital': 'Hospital',
  'loc.type.bank': 'Central Bank',
  'loc.type.cafe_diner': 'Cafe & Diner',
  'loc.type.pharmacy': 'Pharmacy',

  'zone.jounnte_center': 'Downtown District · The Jounnte',
  'zone.jounnte_residential': 'Residential Suburbs · The Jounnte',
  'zone.jounnte_industrial': 'Industrial Docks · The Jounnte',
  'zone.chamed_forest': 'Pine Highlands · The Chamed',
  'zone.chamed_town': 'Mountain Town · The Chamed',
  'zone.laymed_desert': 'Dunes & Canyons · The Laymed',
  'zone.laymed_town': 'Oasis Settlement · The Laymed',

  'story.title': 'Story Mode',
  'story.subtitle': '3 interconnected chapters across The Jounnte, The Chamed, and The Laymed',
  'story.startChapter': 'Start Chapter',
  'story.watchCutscene': 'Watch Scene',
  'story.reward': 'Reward',
  'story.endingTitle': 'Campaign Ending',

  'career.title': 'Career Mode',
  'career.subtitle': 'Develop your driver traits and conquer all 3 regions',
  'career.freeRoam': 'Free Roam',
  'career.stages': 'Career Stages',
  'career.profileTab': 'Driver & Traits',
  'career.startStage': 'Start Stage',
  'career.traitsTitle': 'Driving Traits',

  'garage.title': 'Garage & Tuning',
  'garage.subtitle': 'Unlock cars and upgrade engine, handling, nitro, and armor',
  'garage.select': 'Select',
  'garage.selected': 'Equipped',
  'garage.buy': 'Buy',
  'garage.upgrade': 'Upgrade',
  'garage.maxed': 'Max Level',
  'garage.engine': 'Engine',
  'garage.handling': 'Handling',
  'garage.nitro': 'Nitro',
  'garage.armor': 'Armor',
  'garage.paintNeon': 'Paint & Neon',

  'multiplayer.title': 'Online Multiplayer',
  'multiplayer.subtitle': 'Create or join rooms for free roam, wager races, or co-op escapes',
  'multiplayer.createRoom': 'Create Room',
  'multiplayer.join': 'Join',
  'multiplayer.refresh': 'Refresh',
  'multiplayer.roomName': 'Room Name',
  'multiplayer.serverMode': 'Server Mode',

  'challenges.title': 'Daily Challenges',
  'challenges.subtitle': 'Hit speed, drift, and escape milestones for bonus cash',
  'challenges.start': 'Accept Challenge',

  'leaderboard.title': 'Global Leaderboard',
  'leaderboard.subtitle': 'Highest recorded drift runs',
  'leaderboard.empty': 'No scores recorded yet.',

  'achievements.title': 'Achievements',
  'achievements.subtitle': 'Special milestones with cash and reputation rewards',
  'achievements.unlockedCount': 'Unlocked',

  'phone.title': 'Tactical Phone',
  'phone.gpsTab': 'GPS',
  'phone.shopTab': 'Shop',
  'phone.radioTab': 'Radio',
  'phone.setRoute': 'Set Route',
  'phone.buyItem': 'Buy',
  'phone.owned': 'Owned',
  'phone.callBackup': 'Call Rescue',

  'photo.title': 'Photo Mode & Replay',
  'photo.filter': 'Filter',
  'photo.fov': 'Field of View',
  'photo.capture': 'Take Photo',
  'photo.saved': 'Photo saved!',
  'photo.replay': 'Replay Timeline',

  'cutscene.skip': 'Skip Cutscene [Space]',

  'dialogue.title': 'Pedestrian Conversation',
  'dialogue.height': 'Height',
  'dialogue.body': 'Build',
  'dialogue.disposition': 'Mood',
  'dialogue.send': 'Speak',
  'dialogue.placeholder': 'Type something to say...',
  'dialogue.quickPhrases': 'Quick Lines',

  'checkin.buttonTitle': 'Daily Check-In',
  'checkin.readyBadge': 'Ready',
  'checkin.claimedBadge': 'Claimed',
  'checkin.streakDays': '{{count}}d streak',
  'checkin.modalTitle': 'Daily Check-In',
  'checkin.modalSubtitle': 'Log in each day to claim escalating cash and reputation rewards.',
  'checkin.streakLabel': 'Streak',
  'checkin.totalLabel': 'Total Claims',
  'checkin.repLevelLabel': 'REP Level',
  'checkin.dayLabel': 'Day {{day}}',
  'checkin.milestoneTag': 'Weekly Bonus',
  'checkin.statusClaimed': 'Claimed',
  'checkin.statusReady': 'Available Today',
  'checkin.statusLocked': 'Upcoming',
  'checkin.claimAction': 'Claim Day {{day}} (+${{cash}} · +{{rep}} REP)',
  'checkin.claimedTodayAction': 'Claimed Today · Next in {{time}}',
  'checkin.rewardSuccess': 'Day {{day}} bonus credited: +${{cash}} and +{{rep}} REP.',
  'checkin.levelUpNotice': 'Reputation increased to Level {{level}}!',
  'checkin.streakResetNotice': 'Previous streak expired — starting fresh from Day 1.',

  'missions.title': 'Daily Missions',
  'missions.resetIn': 'Resets in {{time}}',
  'missions.progressCount': '{{done}}/3 completed',
  'missions.play': 'Deploy',
  'missions.claim': 'Claim',
  'missions.claimed': 'Claimed',
  'missions.reroll': 'Swap challenge',
  'missions.rerollsLeft': '{{count}} swap(s)',
  'missions.bonusLabel': 'Daily Completion Bonus (3/3)',
  'missions.bonusClaim': 'Claim Bonus',
  'missions.bonusClaimed': 'Bonus Claimed',
  'missions.bonusLocked': 'Complete all 3 missions',
  'missions.rewardToast': 'Mission claimed: +${{cash}} & +{{rep}} REP!',
  'missions.bonusToast': 'Daily Bonus claimed: +${{cash}} & +{{rep}} REP!',
  'missions.hudCompleted': 'Daily Mission ready to claim in Menu: {{title}}!'
};

const ES_DICT: Dict = {
  'common.back': 'Volver',
  'common.close': 'Cerrar',
  'common.cancel': 'Cancelar',
  'common.confirm': 'Confirmar',
  'common.save': 'Guardar',
  'common.reset': 'Restablecer',
  'common.free': 'Gratis',
  'common.unlocked': 'Desbloqueado',
  'common.locked': 'Bloqueado',
  'common.completed': 'Completado',
  'common.active': 'Activo',
  'common.on': 'Encendido',
  'common.off': 'Apagado',
  'common.language': 'Idioma',
  'common.languageSubtitle': 'Cambia los menús, el HUD, los diálogos y las zonas del mapa',
  'common.cash': 'Dinero',
  'common.rep': 'REP',
  'common.pilot': 'Piloto',
  'common.map': 'Mapa',
  'common.difficulty': 'Dificultad',
  'common.yes': 'Sí',
  'common.no': 'No',

  'toast.achievementUnlocked': 'Logro Desbloqueado',
  'toast.bonus': 'Bono',

  'title.playNow': 'Jugar Ahora',
  'title.subtitle': 'Mundo abierto 3D · 3 ciudades conectadas · Casas y edificios accesibles',
  'title.storyMode': 'Modo Historia',
  'title.storySub': 'Campaña de 3 capítulos',
  'title.career': 'Carrera',
  'title.careerSub': 'Progreso libre',
  'title.garage': 'Garaje',
  'title.garageSub': 'Vehículos y ajustes',
  'title.multiplayer': 'Multijugador',
  'title.multiplayerSub': 'Salas en línea',
  'title.challenges': 'Desafíos',
  'title.challengesSub': 'Pruebas diarias',
  'title.ranking': 'Clasificación',
  'title.rankingSub': 'Mejores puntajes',
  'title.achievements': 'Logros',
  'title.achievementsSub': 'Trofeos y bonos',
  'title.settings': 'Ajustes',
  'title.settingsSub': 'Controles y gráficos',
  'title.tutorial': 'Entrenamiento',
  'title.trainingSub': 'Guiado · Avanzado',
  'title.freeRoamChar': 'Personaje en Modo Libre',
  'training.modalTitle': 'Modo Entrenamiento',
  'training.modalSubtitle': 'Elige cómo quieres entrenar por la ciudad y a pie',
  'training.guidedTitle': 'Entrenamiento Guiado',
  'training.guidedDesc': 'Tutorial paso a paso con GPS, teléfono GPI, consejos de voz y bono de +$5.000.',
  'training.guidedStart': 'Iniciar Guiado',
  'training.advancedTitle': 'Entrenamiento Avanzado',
  'training.advancedDesc': 'Libre para recorrer y conducir por la ciudad sin policías ni persecuciones.',
  'training.advancedStart': 'Iniciar Libre (Sin Policía)',
  'training.freeNoPolice': 'Entrenamiento Avanzado · Sin Policía',
  'title.difficultyLabel': 'Dificultad de Policía y Tráfico',
  'title.openWorldSelect': 'Ciudad de Inicio',
  'title.activeVehicle': 'Vehículo Activo',
  'title.escapes': 'Fugas',
  'title.copsDestroyed': 'Patrullas',

  'settings.title': 'Configuración',
  'settings.subtitle': 'Idioma, audio, gráficos, controles y copia de seguridad',
  'settings.languageTitle': 'Idioma del Juego',
  'settings.languageDesc': 'Elige entre Portugués, Inglés, Español, Coreano o Chino',
  'settings.audioTitle': 'Audio y Música',
  'settings.sfxVolume': 'Efectos y Motor',
  'settings.musicVolume': 'Radio y Música',
  'settings.graphicsTitle': 'Calidad Gráfica',
  'settings.graphicsDesc': 'Ajusta sombras, iluminación, detalle interior y distancia de visión',
  'settings.gfxLow': 'Baja',
  'settings.gfxMedium': 'Media',
  'settings.gfxHigh': 'Alta',
  'settings.gfxUltra': 'Ultra',
  'settings.ultraUnsupported': 'Ultra requiere GPU potente; se ajusta automáticamente si es necesario.',
  'settings.controlsTitle': 'Controles y Sensibilidad',
  'settings.controlsKeyboard': 'Teclado',
  'settings.controlsMouse': 'Ratón',
  'settings.controlsTouch': 'Táctil',
  'settings.controlsJoystick': 'Joystick',
  'settings.controlsGamepad': 'Gamepad',
  'settings.controlsGyro': 'Giroscopio',
  'settings.gyroSens': 'Sensibilidad del Giroscopio',
  'settings.gyroSensDesc': 'Ajusta cuánto gira el volante al inclinar el dispositivo.',
  'settings.steeringDeadzone': 'Zona Muerta del Volante',
  'settings.steeringDeadzoneDesc': 'Ignora pequeños movimientos en el centro del volante, stick, ratón y giroscopio.',
  'settings.resetDefault': 'Estándar',
  'settings.difficultyTitle': 'Intensidad Policial',
  'settings.pilotTitle': 'Perfil del Piloto',
  'settings.pilotName': 'Nombre del Piloto',
  'settings.pilotNick': 'Apodo',
  'settings.backupTitle': 'Copia de Seguridad (JSON)',
  'settings.exportSave': 'Exportar Progreso',
  'settings.importSave': 'Importar Progreso',
  'settings.importOk': '¡Progreso importado con éxito!',
  'settings.importFail': 'Archivo JSON inválido.',

  'pause.title': 'Juego en Pausa',
  'pause.subtitle': 'Cambia el idioma, el estilo de HUD o vuelve a la acción',
  'pause.resume': 'Continuar',
  'pause.restart': 'Reiniciar Sesión',
  'pause.settings': 'Configuración Completa',
  'pause.exit': 'Volver al Menú',
  'pause.hudStyleTitle': 'Estilo del HUD',
  'pause.languageTitle': 'Idioma Rápido',
  'pause.openManualHud': 'Personalizar HUD Manual',

  'hud.speedUnit': 'km/h',
  'hud.heat': 'Buscado',
  'hud.heatClear': 'Zona Despejada',
  'hud.drift': 'Drift',
  'hud.nitro': 'Nitro',
  'hud.hp': 'Salud',
  'hud.paused': 'Pausa',
  'hud.camera': 'Cámara',
  'hud.photoMode': 'Modo Foto',
  'hud.phone': 'Teléfono',
  'hud.enterLocation': 'Pulsa [E] para entrar en',
  'hud.walkInInterior': 'Interior accesible · Explora las salas o pulsa [E]',
  'hud.enterVehicle': 'Pulsa [F] para subir a',
  'hud.stealVehicle': 'Pulsa [F] para tomar',
  'hud.sitBench': 'Pulsa [E] para sentarte',
  'hud.standBench': 'Pulsa [E] para levantarte',
  'hud.talkPedestrian': 'Pulsa [T] para hablar con',
  'hud.borderCross': 'Pulsa [B] para cruzar a',
  'hud.tollFee': 'Peaje',
  'hud.youDied': 'Has muerto',
  'hud.youDiedDesc': 'Tu personaje o vehículo no resistió los impactos.',
  'hud.busted': '¡Arrestado!',
  'hud.bustedDesc': 'Las patrullas cerraron tu ruta de escape.',
  'hud.restartRun': 'Reintentar',
  'hud.respawnHospital': 'Renacer en el Hospital',
  'hud.hospitalDischarged': '¡Alta médica en {{name}}! Salud, nitro y vehículo 100% renovados.',
  'hud.returnMenu': 'Volver al Menú',
  'hud.chapterComplete': '¡Etapa Completada!',
  'hud.escaped': '¡Fuga Lograda!',
  'hud.keepPlaying': 'Seguir Jugando',
  'hud.payoutCash': 'Bono',
  'hud.locomotionTitle': 'Modo de Transporte',
  'hud.gpsActive': 'GPS Activo',
  'hud.clearGps': 'Borrar Ruta',
  'hud.tutorialStep': 'Entrenamiento',
  'hud.skipTutorial': 'Saltar Entrenamiento',
  'hud.copsHit': 'Patrullas neutralizadas',
  'hud.damageWarning': '¡Daño crítico! Busca taller, hospital o farmacia.',
  'hud.houseTip': 'Residencia · Puerta abierta para explorar el interior',

  'loc.npcSpeaking': 'Atención en el lugar',
  'loc.actionsTitle': 'Servicios e Interacciones',
  'loc.executeAction': 'Ejecutar',
  'loc.insufficientCash': 'Dinero insuficiente para este servicio.',
  'loc.actionSuccess': '¡Servicio completado!',
  'loc.cooldown': 'Espera {{sec}}s',
  'loc.exitBuilding': 'Salir a la Calle',
  'loc.floorInfo': 'Pisos',
  'loc.houseInteriorBadge': 'Interior Residencial 3D Amueblado',
  'loc.demolishStatusIntact': 'Estructura intacta (los choques fuertes la deforman y derrumban)',
  'loc.demolishStatusDestroyed': 'Estructura colapsada por los impactos',
  'loc.type.convenience_store': 'Tienda 24h',
  'loc.type.building': 'Edificio Comercial',
  'loc.type.mansion': 'Mansión',
  'loc.type.workshop': 'Taller y Garaje',
  'loc.type.cabin': 'Cabaña Refugio',
  'loc.type.warehouse': 'Almacén Industrial',
  'loc.type.bunker': 'Búnker Subterráneo',
  'loc.type.parking_garage': 'Estacionamiento',
  'loc.type.destructible_building': 'Edificio Destructible',
  'loc.type.nightclub': 'Club Nocturno',
  'loc.type.house': 'Casa Residencial',
  'loc.type.skyscraper': 'Rascacielos',
  'loc.type.police_station': 'Comisaría de Policía',
  'loc.type.fire_station': 'Estación de Bomberos',
  'loc.type.hospital': 'Hospital',
  'loc.type.bank': 'Banco Central',
  'loc.type.cafe_diner': 'Café y Diner',
  'loc.type.pharmacy': 'Farmacia',

  'zone.jounnte_center': 'Centro Urbano · The Jounnte',
  'zone.jounnte_residential': 'Zona Residencial · The Jounnte',
  'zone.jounnte_industrial': 'Zona Industrial · The Jounnte',
  'zone.chamed_forest': 'Bosque de Pinos · The Chamed',
  'zone.chamed_town': 'Pueblo Residencial · The Chamed',
  'zone.laymed_desert': 'Dunas y Cañones · The Laymed',
  'zone.laymed_town': 'Pueblo del Oasis · The Laymed',

  'story.title': 'Modo Historia',
  'story.subtitle': '3 capítulos conectados por The Jounnte, The Chamed y The Laymed',
  'story.startChapter': 'Iniciar Capítulo',
  'story.watchCutscene': 'Ver Escena',
  'story.reward': 'Recompensa',
  'story.endingTitle': 'Final de Campaña',

  'career.title': 'Modo Carrera',
  'career.subtitle': 'Desarrolla tus rasgos de piloto y conquista las 3 regiones',
  'career.freeRoam': 'Exploración Libre',
  'career.stages': 'Etapas de Carrera',
  'career.profileTab': 'Piloto y Rasgos',
  'career.startStage': 'Iniciar Etapa',
  'career.traitsTitle': 'Rasgos de Conducción',

  'garage.title': 'Garaje y Tuning',
  'garage.subtitle': 'Desbloquea vehículos y mejora motor, manejo, nitro y blindaje',
  'garage.select': 'Seleccionar',
  'garage.selected': 'Equipado',
  'garage.buy': 'Comprar',
  'garage.upgrade': 'Mejorar',
  'garage.maxed': 'Nivel Máximo',
  'garage.engine': 'Motor',
  'garage.handling': 'Manejo',
  'garage.nitro': 'Nitro',
  'garage.armor': 'Blindaje',
  'garage.paintNeon': 'Pintura y Neón',

  'multiplayer.title': 'Multijugador Online',
  'multiplayer.subtitle': 'Crea o únete a salas para rodar libre, apostar carreras o escapar en equipo',
  'multiplayer.createRoom': 'Crear Sala',
  'multiplayer.join': 'Unirse',
  'multiplayer.refresh': 'Actualizar',
  'multiplayer.roomName': 'Nombre de Sala',
  'multiplayer.serverMode': 'Modo de Juego',

  'challenges.title': 'Desafíos Diarios',
  'challenges.subtitle': 'Supera metas de velocidad, drift y escape para ganar dinero extra',
  'challenges.start': 'Aceptar Desafío',

  'leaderboard.title': 'Ranking Global',
  'leaderboard.subtitle': 'Mejores puntuaciones de drift registradas',
  'leaderboard.empty': 'Aún no hay puntuaciones registradas.',

  'achievements.title': 'Logros',
  'achievements.subtitle': 'Objetivos especiales con bonos de dinero y reputación',
  'achievements.unlockedCount': 'Desbloqueados',

  'phone.title': 'Teléfono Táctico',
  'phone.gpsTab': 'GPS',
  'phone.shopTab': 'Tienda',
  'phone.radioTab': 'Radio',
  'phone.setRoute': 'Marcar Ruta',
  'phone.buyItem': 'Comprar',
  'phone.owned': 'Adquirido',
  'phone.callBackup': 'Llamar Rescate',

  'photo.title': 'Modo Foto y Repetición',
  'photo.filter': 'Filtro',
  'photo.fov': 'Campo de Visión',
  'photo.capture': 'Tomar Foto',
  'photo.saved': '¡Foto guardada!',
  'photo.replay': 'Línea de Tiempo',

  'cutscene.skip': 'Saltar Escena [Espacio]',

  'dialogue.title': 'Diálogo con Peatón',
  'dialogue.height': 'Estatura',
  'dialogue.body': 'Complexión',
  'dialogue.disposition': 'Ánimo',
  'dialogue.send': 'Hablar',
  'dialogue.placeholder': 'Escribe algo para decir...',
  'dialogue.quickPhrases': 'Frases Rápidas',

  'checkin.buttonTitle': 'Check-In Diario',
  'checkin.readyBadge': 'Disponible',
  'checkin.claimedBadge': 'Reclamado',
  'checkin.streakDays': 'Racha {{count}}d',
  'checkin.modalTitle': 'Check-In Diario',
  'checkin.modalSubtitle': 'Vuelve cada día para reclamar bonificaciones crecientes de dinero y reputación.',
  'checkin.streakLabel': 'Racha',
  'checkin.totalLabel': 'Total',
  'checkin.repLevelLabel': 'Nivel REP',
  'checkin.dayLabel': 'Día {{day}}',
  'checkin.milestoneTag': 'Bono Semanal',
  'checkin.statusClaimed': 'Reclamado',
  'checkin.statusReady': 'Disponible Hoy',
  'checkin.statusLocked': 'Próximo',
  'checkin.claimAction': 'Reclamar Día {{day}} (+${{cash}} · +{{rep}} REP)',
  'checkin.claimedTodayAction': 'Reclamado Hoy · Siguiente en {{time}}',
  'checkin.rewardSuccess': 'Bono del Día {{day}} acreditado: +${{cash}} y +{{rep}} REP.',
  'checkin.levelUpNotice': '¡La reputación subió al Nivel {{level}}!',
  'checkin.streakResetNotice': 'La racha anterior expiró — reiniciando desde el Día 1.',

  'missions.title': 'Misiones Diarias',
  'missions.resetIn': 'Reinicia en {{time}}',
  'missions.progressCount': '{{done}}/3 completadas',
  'missions.play': 'Jugar',
  'missions.claim': 'Reclamar',
  'missions.claimed': 'Reclamado',
  'missions.reroll': 'Cambiar desafío',
  'missions.rerollsLeft': '{{count}} cambio(s)',
  'missions.bonusLabel': 'Bono Diario Completo (3/3)',
  'missions.bonusClaim': 'Reclamar Bono',
  'missions.bonusClaimed': 'Bono Reclamado',
  'missions.bonusLocked': 'Completa las 3 misiones',
  'missions.rewardToast': 'Misión completada: +${{cash}} y +{{rep}} REP!',
  'missions.bonusToast': 'Bono Diario completado: +${{cash}} y +{{rep}} REP!',
  'missions.hudCompleted': 'Misión Diaria lista para reclamar en el Menú: {{title}}!'
};

const KO_DICT: Dict = {
  'common.back': '뒤로',
  'common.close': '닫기',
  'common.cancel': '취소',
  'common.confirm': '확인',
  'common.save': '저장',
  'common.reset': '초기화',
  'common.free': '무료',
  'common.unlocked': '잠금 해제됨',
  'common.locked': '잠김',
  'common.completed': '완료됨',
  'common.active': '활성',
  'common.on': '켜짐',
  'common.off': '꺼짐',
  'common.language': '언어',
  'common.languageSubtitle': '메뉴, HUD, 대화 및 도시 구역 이름을 변경합니다',
  'common.cash': '자금',
  'common.rep': '명성',
  'common.pilot': '드라이버',
  'common.map': '지도',
  'common.difficulty': '난이도',
  'common.yes': '예',
  'common.no': '아니오',

  'toast.achievementUnlocked': '업적 달성',
  'toast.bonus': '보너스',

  'title.playNow': '지금 플레이',
  'title.subtitle': '3D 오픈 월드 · 3개 연결 도시 · 출입 가능한 주택과 랜드마크',
  'title.storyMode': '스토리 모드',
  'title.storySub': '3장 캠페인',
  'title.career': '커리어',
  'title.careerSub': '자유 성장',
  'title.garage': '차고',
  'title.garageSub': '차량 및 튜닝',
  'title.multiplayer': '멀티플레이',
  'title.multiplayerSub': '온라인 로비',
  'title.challenges': '도전 과제',
  'title.challengesSub': '일일 미션',
  'title.ranking': '순위표',
  'title.rankingSub': '최고 기록',
  'title.achievements': '업적',
  'title.achievementsSub': '트로피 및 보너스',
  'title.settings': '설정',
  'title.settingsSub': '조작 및 그래픽',
  'title.tutorial': '트레이닝',
  'title.trainingSub': '가이드 · 고급 훈련',
  'title.freeRoamChar': '자유 주행 캐릭터',
  'training.modalTitle': '트레이닝 모드',
  'training.modalSubtitle': '원하는 훈련 방식을 선택하세요',
  'training.guidedTitle': '가이드 훈련',
  'training.guidedDesc': 'GPS, GPI 폰, 음성 안내와 함께 진행하는 단계별 튜토리얼 (+$5,000 보너스).',
  'training.guidedStart': '가이드 시작',
  'training.advancedTitle': '고급 훈련',
  'training.advancedDesc': '경찰 추격 없이 선택한 도시를 자유롭게 주행하고 도보로 탐험합니다.',
  'training.advancedStart': '자유 훈련 시작 (경찰 없음)',
  'training.freeNoPolice': '고급 훈련 · 경찰 없음',
  'title.difficultyLabel': '경찰 및 교통 난이도',
  'title.openWorldSelect': '시작 도시 선택',
  'title.activeVehicle': '현재 차량',
  'title.escapes': '탈출 횟수',
  'title.copsDestroyed': '제압한 순찰차',

  'settings.title': '설정',
  'settings.subtitle': '언어, 오디오, 그래픽, 조작 및 저장 백업',
  'settings.languageTitle': '게임 언어',
  'settings.languageDesc': '포르투갈어, 영어, 스페인어, 한국어, 중국어 중 선택하세요',
  'settings.audioTitle': '오디오 및 사운드',
  'settings.sfxVolume': '효과음 및 엔진음',
  'settings.musicVolume': '라디오 및 음악',
  'settings.graphicsTitle': '그래픽 품질',
  'settings.graphicsDesc': '그림자, 조명, 실내 디테일 및 시야 거리를 조정합니다',
  'settings.gfxLow': '낮음',
  'settings.gfxMedium': '보통',
  'settings.gfxHigh': '높음',
  'settings.gfxUltra': '울트라',
  'settings.ultraUnsupported': '울트라는 고성능 브라우저 GPU가 필요하며 필요 시 자동 조정됩니다.',
  'settings.controlsTitle': '조작 및 감도',
  'settings.controlsKeyboard': '키보드',
  'settings.controlsMouse': '마우스',
  'settings.controlsTouch': '터치',
  'settings.controlsJoystick': '조이스틱',
  'settings.controlsGamepad': '게임패드',
  'settings.controlsGyro': '자이로',
  'settings.gyroSens': '자이로 감도',
  'settings.gyroSensDesc': '기기 기울기에 따른 핸들 회전 반응 속도를 조절합니다.',
  'settings.steeringDeadzone': '스티어링 데드존',
  'settings.steeringDeadzoneDesc': '핸들, 아날로그 스틱, 마우스, 자이로의 중앙 미세 흔들림을 무시합니다.',
  'settings.resetDefault': '기본값',
  'settings.difficultyTitle': '경찰 추적 강도',
  'settings.pilotTitle': '드라이버 프로필',
  'settings.pilotName': '드라이버 이름',
  'settings.pilotNick': '콜사인',
  'settings.backupTitle': '저장 데이터 백업 (JSON)',
  'settings.exportSave': '저장 내보내기',
  'settings.importSave': '저장 가져오기',
  'settings.importOk': '저장 데이터를 성공적으로 불러왔습니다!',
  'settings.importFail': '유효하지 않은 JSON 파일입니다.',

  'pause.title': '일시 정지',
  'pause.subtitle': '언어, HUD 스타일을 변경하거나 도로로 복귀하세요',
  'pause.resume': '계속하기',
  'pause.restart': '세션 재시작',
  'pause.settings': '전체 설정',
  'pause.exit': '메뉴로 나가기',
  'pause.hudStyleTitle': 'HUD 스타일',
  'pause.languageTitle': '빠른 언어 전환',
  'pause.openManualHud': '수동 HUD 편집',

  'hud.speedUnit': 'km/h',
  'hud.heat': '수배 단계',
  'hud.heatClear': '안전 구역',
  'hud.drift': '드리프트',
  'hud.nitro': '니트로',
  'hud.hp': '내구도',
  'hud.paused': '일시정지',
  'hud.camera': '카메라',
  'hud.photoMode': '포토 모드',
  'hud.phone': '휴대폰',
  'hud.enterLocation': '[E] 키를 눌러 입장:',
  'hud.walkInInterior': '출입 가능 실내 · 방을 둘러보거나 [E] 키를 누르세요',
  'hud.enterVehicle': '[F] 키를 눌러 탑승:',
  'hud.stealVehicle': '[F] 키를 눌러 탈취:',
  'hud.sitBench': '[E] 키를 눌러 벤치에 앉기',
  'hud.standBench': '[E] 키를 눌러 일어나기',
  'hud.talkPedestrian': '[T] 키를 눌러 대화:',
  'hud.borderCross': '[B] 키를 눌러 이동:',
  'hud.tollFee': '통행료',
  'hud.youDied': '당신은 사망했습니다',
  'hud.youDiedDesc': '강한 충격으로 캐릭터 또는 차량이 버티지 못했습니다.',
  'hud.busted': '체포됨!',
  'hud.bustedDesc': '경찰 차량이 도주 경로를 차단했습니다.',
  'hud.restartRun': '다시 시도',
  'hud.respawnHospital': '병원에서 부활',
  'hud.hospitalDischarged': '{{name}} 퇴원 완료! 체력, 니트로 및 차량이 100% 회복되었습니다.',
  'hud.returnMenu': '메뉴로 돌아가기',
  'hud.chapterComplete': '단계 완료!',
  'hud.escaped': '탈출 성공!',
  'hud.keepPlaying': '계속 플레이',
  'hud.payoutCash': '보너스',
  'hud.locomotionTitle': '이동 수단',
  'hud.gpsActive': 'GPS 안내 중',
  'hud.clearGps': '경로 지우기',
  'hud.tutorialStep': '가이드 훈련',
  'hud.skipTutorial': '훈련 건너뛰기',
  'hud.copsHit': '무력화한 순찰차',
  'hud.damageWarning': '심각한 피해! 정비소, 병원 또는 약국을 찾으세요.',
  'hud.houseTip': '주택 · 열린 문으로 걸어 들어가 실내를 탐험하세요',

  'loc.npcSpeaking': '현장 안내',
  'loc.actionsTitle': '서비스 및 상호작용',
  'loc.executeAction': '실행',
  'loc.insufficientCash': '자금이 부족합니다.',
  'loc.actionSuccess': '서비스 완료!',
  'loc.cooldown': '{{sec}}초 대기',
  'loc.exitBuilding': '밖으로 나가기',
  'loc.floorInfo': '층수',
  'loc.houseInteriorBadge': '가구가 배치된 3D 주거 실내',
  'loc.demolishStatusIntact': '건물 온전함 (고속 충돌 시 변형 및 붕괴됨)',
  'loc.demolishStatusDestroyed': '충돌로 인해 건물이 붕괴됨',
  'loc.type.convenience_store': '편의점',
  'loc.type.building': '상업 빌딩',
  'loc.type.mansion': '대저택',
  'loc.type.workshop': '정비소 및 차고',
  'loc.type.cabin': '산장 은신처',
  'loc.type.warehouse': '산업 창고',
  'loc.type.bunker': '지하 벙커',
  'loc.type.parking_garage': '주차 타워',
  'loc.type.destructible_building': '파괴 가능한 건물',
  'loc.type.nightclub': '나이트클럽',
  'loc.type.house': '주거용 주택',
  'loc.type.skyscraper': '마천루',
  'loc.type.police_station': '경찰서',
  'loc.type.fire_station': '소방서',
  'loc.type.hospital': '병원',
  'loc.type.bank': '중앙은행',
  'loc.type.cafe_diner': '카페 & 다이너',
  'loc.type.pharmacy': '약국',

  'zone.jounnte_center': '도심 지구 · The Jounnte',
  'zone.jounnte_residential': '주거 단지 · The Jounnte',
  'zone.jounnte_industrial': '산업 항구 · The Jounnte',
  'zone.chamed_forest': '소나무 고원 · The Chamed',
  'zone.chamed_town': '산악 마을 · The Chamed',
  'zone.laymed_desert': '사막과 협곡 · The Laymed',
  'zone.laymed_town': '오아시스 마을 · The Laymed',

  'story.title': '스토리 모드',
  'story.subtitle': 'The Jounnte, The Chamed, The Laymed를 잇는 3장 캠페인',
  'story.startChapter': '챕터 시작',
  'story.watchCutscene': '컷신 보기',
  'story.reward': '보상',
  'story.endingTitle': '캠페인 결말',

  'career.title': '커리어 모드',
  'career.subtitle': '주행 성향을 키우고 3개 지역을 정복하세요',
  'career.freeRoam': '자유 주행',
  'career.stages': '커리어 단계',
  'career.profileTab': '드라이버 및 특성',
  'career.startStage': '단계 시작',
  'career.traitsTitle': '주행 특성',

  'garage.title': '차고 및 튜닝',
  'garage.subtitle': '차량을 잠금 해제하고 엔진, 핸들링, 니트로, 장갑을 업그레이드하세요',
  'garage.select': '선택',
  'garage.selected': '장착됨',
  'garage.buy': '구매',
  'garage.upgrade': '업그레이드',
  'garage.maxed': '최대 레벨',
  'garage.engine': '엔진',
  'garage.handling': '핸들링',
  'garage.nitro': '니트로',
  'garage.armor': '장갑',
  'garage.paintNeon': '도색 및 네온',

  'multiplayer.title': '온라인 멀티플레이',
  'multiplayer.subtitle': '자유 주행, 내기 레이스, 협동 탈출 방에 참여하세요',
  'multiplayer.createRoom': '방 만들기',
  'multiplayer.join': '참여',
  'multiplayer.refresh': '새로고침',
  'multiplayer.roomName': '방 이름',
  'multiplayer.serverMode': '서버 모드',

  'challenges.title': '일일 도전',
  'challenges.subtitle': '속도, 드리프트, 탈출 목표를 달성해 추가 보상을 받으세요',
  'challenges.start': '도전 수락',

  'leaderboard.title': '글로벌 순위표',
  'leaderboard.subtitle': '최고 드리프트 기록',
  'leaderboard.empty': '등록된 점수가 아직 없습니다.',

  'achievements.title': '업적',
  'achievements.subtitle': '보너스 자금과 명성을 주는 특별 목표',
  'achievements.unlockedCount': '달성됨',

  'phone.title': '전술 휴대폰',
  'phone.gpsTab': 'GPS',
  'phone.shopTab': '상점',
  'phone.radioTab': '라디오',
  'phone.setRoute': '경로 설정',
  'phone.buyItem': '구매',
  'phone.owned': '보유 중',
  'phone.callBackup': '긴급 구조',

  'photo.title': '포토 모드 및 리플레이',
  'photo.filter': '필터',
  'photo.fov': '시야각',
  'photo.capture': '사진 찍기',
  'photo.saved': '사진 저장됨!',
  'photo.replay': '리플레이 타임라인',

  'cutscene.skip': '건너뛰기 [Space]',

  'dialogue.title': '보행자 대화',
  'dialogue.height': '신장',
  'dialogue.body': '체격',
  'dialogue.disposition': '성향',
  'dialogue.send': '말하기',
  'dialogue.placeholder': '보행자에게 할 말을 입력하세요...',
  'dialogue.quickPhrases': '빠른 대화',

  'checkin.buttonTitle': '일일 출석 체크',
  'checkin.readyBadge': '수령 가능',
  'checkin.claimedBadge': '수령 완료',
  'checkin.streakDays': '{{count}}일 연속',
  'checkin.modalTitle': '일일 출석 체크',
  'checkin.modalSubtitle': '매일 접속하여 점점 높아지는 현금과 평판 보상을 받으세요.',
  'checkin.streakLabel': '연속 출석',
  'checkin.totalLabel': '누적 출석',
  'checkin.repLevelLabel': 'REP 레벨',
  'checkin.dayLabel': '{{day}}일차',
  'checkin.milestoneTag': '주간 보너스',
  'checkin.statusClaimed': '수령 완료',
  'checkin.statusReady': '오늘 수령 가능',
  'checkin.statusLocked': '예정',
  'checkin.claimAction': '{{day}}일차 보상 받기 (+${{cash}} · +{{rep}} REP)',
  'checkin.claimedTodayAction': '오늘 수령 완료 · 다음까지 {{time}}',
  'checkin.rewardSuccess': '{{day}}일차 보상 지급: +${{cash}} 및 +{{rep}} REP.',
  'checkin.levelUpNotice': '평판이 레벨 {{level}}(으)로 상승했습니다!',
  'checkin.streakResetNotice': '이전 연속 기록이 만료되어 1일차부터 다시 시작합니다.',

  'missions.title': '일일 미션',
  'missions.resetIn': '{{time}} 후 초기화',
  'missions.progressCount': '{{done}}/3 완료',
  'missions.play': '출발',
  'missions.claim': '보상 받기',
  'missions.claimed': '수령 완료',
  'missions.reroll': '도전 교체',
  'missions.rerollsLeft': '{{count}}회 남음',
  'missions.bonusLabel': '일일 전체 완료 보너스 (3/3)',
  'missions.bonusClaim': '보너스 받기',
  'missions.bonusClaimed': '보너스 수령 완료',
  'missions.bonusLocked': '미션 3개 모두 완료',
  'missions.rewardToast': '미션 보상 지급: +${{cash}} 및 +{{rep}} REP!',
  'missions.bonusToast': '일일 전체 보너스 지급: +${{cash}} 및 +{{rep}} REP!',
  'missions.hudCompleted': '메뉴에서 일일 미션 보상을 받을 수 있습니다: {{title}}!'
};

const ZH_DICT: Dict = {
  'common.back': '返回',
  'common.close': '关闭',
  'common.cancel': '取消',
  'common.confirm': '确认',
  'common.save': '保存',
  'common.reset': '重置',
  'common.free': '免费',
  'common.unlocked': '已解锁',
  'common.locked': '未解锁',
  'common.completed': '已完成',
  'common.active': '使用中',
  'common.on': '开启',
  'common.off': '关闭',
  'common.language': '语言',
  'common.languageSubtitle': '切换菜单、HUD、NPC对话与城市区域名称',
  'common.cash': '资金',
  'common.rep': '声望',
  'common.pilot': '车手',
  'common.map': '地图',
  'common.difficulty': '难度',
  'common.yes': '是',
  'common.no': '否',

  'toast.achievementUnlocked': '解锁成就',
  'toast.bonus': '奖励',

  'title.playNow': '立即游玩',
  'title.subtitle': '3D开放世界 · 3座互联城市 · 可进入的住宅与地标建筑',
  'title.storyMode': '故事模式',
  'title.storySub': '三章剧情战役',
  'title.career': '生涯模式',
  'title.careerSub': '自由成长',
  'title.garage': '车库',
  'title.garageSub': '车辆与改装',
  'title.multiplayer': '多人联机',
  'title.multiplayerSub': '在线房间',
  'title.challenges': '每日挑战',
  'title.challengesSub': '限时试炼',
  'title.ranking': '排行榜',
  'title.rankingSub': '最高分记录',
  'title.achievements': '成就',
  'title.achievementsSub': '奖杯与奖金',
  'title.settings': '设置',
  'title.settingsSub': '控制与画质',
  'title.tutorial': '训练模式',
  'title.trainingSub': '引导 · 高级训练',
  'title.freeRoamChar': '自由模式角色',
  'training.modalTitle': '训练模式',
  'training.modalSubtitle': '选择您的驾驶与步行练习方式',
  'training.guidedTitle': '引导训练',
  'training.guidedDesc': '包含 GPS、GPI 手机、语音提示的互动教程（完成奖励 +$5,000）。',
  'training.guidedStart': '开始引导训练',
  'training.advancedTitle': '高级训练',
  'training.advancedDesc': '在所选城市自由驾驶与步行探索，完全无警察巡逻与追缉。',
  'training.advancedStart': '开始自由训练（无警察）',
  'training.freeNoPolice': '高级训练 · 无警察',
  'title.difficultyLabel': '警力与交通难度',
  'title.openWorldSelect': '选择起始城市',
  'title.activeVehicle': '当前座驾',
  'title.escapes': '逃脱次数',
  'title.copsDestroyed': '摧毁警车',

  'settings.title': '系统设置',
  'settings.subtitle': '语言、音效、画质、控制与存档备份',
  'settings.languageTitle': '游戏语言',
  'settings.languageDesc': '可在葡萄牙语、英语、西班牙语、韩语与简体中文间切换',
  'settings.audioTitle': '音频与原声',
  'settings.sfxVolume': '音效与引擎声',
  'settings.musicVolume': '电台与音乐',
  'settings.graphicsTitle': '画面品质',
  'settings.graphicsDesc': '调节阴影、光照、室内细节与视距',
  'settings.gfxLow': '低',
  'settings.gfxMedium': '中',
  'settings.gfxHigh': '高',
  'settings.gfxUltra': '极致',
  'settings.ultraUnsupported': '极致画质需要较高GPU性能，不支持时会自动调节。',
  'settings.controlsTitle': '控制与灵敏度',
  'settings.controlsKeyboard': '键盘',
  'settings.controlsMouse': '鼠标',
  'settings.controlsTouch': '触控',
  'settings.controlsJoystick': '摇杆',
  'settings.controlsGamepad': '手柄',
  'settings.controlsGyro': '陀螺仪',
  'settings.gyroSens': '陀螺仪灵敏度',
  'settings.gyroSensDesc': '调节设备倾斜时方向盘的转向响应幅度。',
  'settings.steeringDeadzone': '方向盘死区',
  'settings.steeringDeadzoneDesc': '忽略方向盘、摇杆、鼠标与陀螺仪中心区域的微小抖动。',
  'settings.resetDefault': '默认',
  'settings.difficultyTitle': '警察追击强度',
  'settings.pilotTitle': '车手档案',
  'settings.pilotName': '车手名称',
  'settings.pilotNick': '代号',
  'settings.backupTitle': '存档备份 (JSON)',
  'settings.exportSave': '导出存档',
  'settings.importSave': '导入存档',
  'settings.importOk': '存档导入成功！',
  'settings.importFail': '无效的 JSON 存档文件。',

  'pause.title': '游戏已暂停',
  'pause.subtitle': '切换语言、HUD样式或返回街头',
  'pause.resume': '继续游戏',
  'pause.restart': '重新开始',
  'pause.settings': '高级设置',
  'pause.exit': '返回主菜单',
  'pause.hudStyleTitle': 'HUD 样式',
  'pause.languageTitle': '快速切换语言',
  'pause.openManualHud': '自定义手动 HUD',

  'hud.speedUnit': 'km/h',
  'hud.heat': '通缉等级',
  'hud.heatClear': '区域安全',
  'hud.drift': '漂移',
  'hud.nitro': '氮气',
  'hud.hp': '生命/耐久',
  'hud.paused': '暂停',
  'hud.camera': '视角',
  'hud.photoMode': '拍照模式',
  'hud.phone': '手机',
  'hud.enterLocation': '按 [E] 进入',
  'hud.walkInInterior': '可步行进入室内 · 探索房间或按 [E]',
  'hud.enterVehicle': '按 [F] 驾驶',
  'hud.stealVehicle': '按 [F] 夺取',
  'hud.sitBench': '按 [E] 坐下休息',
  'hud.standBench': '按 [E] 起身',
  'hud.talkPedestrian': '按 [T] 与之交谈：',
  'hud.borderCross': '按 [B] 前往',
  'hud.tollFee': '通行费',
  'hud.youDied': '你死了',
  'hud.youDiedDesc': '角色或载具在剧烈撞击下未能撑住。',
  'hud.busted': '被捕了！',
  'hud.bustedDesc': '警车封锁了你的逃亡路线。',
  'hud.restartRun': '再试一次',
  'hud.respawnHospital': '在医院重生',
  'hud.hospitalDischarged': '已从 {{name}} 出院！生命、氮气与载具状态已 100% 恢复。',
  'hud.returnMenu': '返回菜单',
  'hud.chapterComplete': '阶段完成！',
  'hud.escaped': '成功逃脱！',
  'hud.keepPlaying': '继续游玩',
  'hud.payoutCash': '奖励',
  'hud.locomotionTitle': '出行方式',
  'hud.gpsActive': 'GPS 导航中',
  'hud.clearGps': '清除路线',
  'hud.tutorialStep': '引导训练',
  'hud.skipTutorial': '跳过训练',
  'hud.copsHit': '已瘫痪警车',
  'hud.damageWarning': '严重受损！请前往维修厂、医院或药店。',
  'hud.houseTip': '民宅 · 门已敞开，可直接步入室内探索',

  'loc.npcSpeaking': '现场接待',
  'loc.actionsTitle': '服务与互动',
  'loc.executeAction': '执行',
  'loc.insufficientCash': '资金不足。',
  'loc.actionSuccess': '服务已完成！',
  'loc.cooldown': '请等待 {{sec}}秒',
  'loc.exitBuilding': '走出建筑',
  'loc.floorInfo': '楼层',
  'loc.houseInteriorBadge': '精装修 3D 住宅室内',
  'loc.demolishStatusIntact': '建筑完好（高速撞击会变形或坍塌）',
  'loc.demolishStatusDestroyed': '建筑已在撞击中坍塌',
  'loc.type.convenience_store': '便利店',
  'loc.type.building': '商业大楼',
  'loc.type.mansion': '豪宅',
  'loc.type.workshop': '维修厂与车库',
  'loc.type.cabin': '林间木屋',
  'loc.type.warehouse': '工业仓库',
  'loc.type.bunker': '地下掩体',
  'loc.type.parking_garage': '停车楼',
  'loc.type.destructible_building': '可破坏建筑',
  'loc.type.nightclub': '夜店',
  'loc.type.house': '住宅房屋',
  'loc.type.skyscraper': '摩天大楼',
  'loc.type.police_station': '警察局',
  'loc.type.fire_station': '消防局',
  'loc.type.hospital': '医院',
  'loc.type.bank': '中央银行',
  'loc.type.cafe_diner': '咖啡餐馆',
  'loc.type.pharmacy': '药房',

  'zone.jounnte_center': '市中心 · The Jounnte',
  'zone.jounnte_residential': '住宅区 · The Jounnte',
  'zone.jounnte_industrial': '工业港区 · The Jounnte',
  'zone.chamed_forest': '松林高地 · The Chamed',
  'zone.chamed_town': '山间小镇 · The Chamed',
  'zone.laymed_desert': '沙丘与峡谷 · The Laymed',
  'zone.laymed_town': '绿洲小镇 · The Laymed',

  'story.title': '故事模式',
  'story.subtitle': '横跨 The Jounnte、The Chamed 与 The Laymed 的三章剧情',
  'story.startChapter': '开始章节',
  'story.watchCutscene': '观看过场',
  'story.reward': '奖励',
  'story.endingTitle': '战役结局',

  'career.title': '生涯模式',
  'career.subtitle': '培养车手特质并征服三大地区',
  'career.freeRoam': '自由探索',
  'career.stages': '生涯阶段',
  'career.profileTab': '车手与特质',
  'career.startStage': '开始阶段',
  'career.traitsTitle': '驾驶特质',

  'garage.title': '车库与改装',
  'garage.subtitle': '解锁车辆并升级引擎、操控、氮气与装甲',
  'garage.select': '选择',
  'garage.selected': '已装备',
  'garage.buy': '购买',
  'garage.upgrade': '升级',
  'garage.maxed': '已满级',
  'garage.engine': '引擎',
  'garage.handling': '操控',
  'garage.nitro': '氮气',
  'garage.armor': '装甲',
  'garage.paintNeon': '涂装与霓虹',

  'multiplayer.title': '在线多人',
  'multiplayer.subtitle': '创建或加入房间，进行自由驾驶、赌注竞速或合作逃亡',
  'multiplayer.createRoom': '创建房间',
  'multiplayer.join': '加入',
  'multiplayer.refresh': '刷新',
  'multiplayer.roomName': '房间名称',
  'multiplayer.serverMode': '服务器模式',

  'challenges.title': '每日挑战',
  'challenges.subtitle': '完成速度、漂移与逃脱目标赢取额外奖金',
  'challenges.start': '接受挑战',

  'leaderboard.title': '全球排行榜',
  'leaderboard.subtitle': '最高漂移积分榜',
  'leaderboard.empty': '暂无记录。',

  'achievements.title': '成就列表',
  'achievements.subtitle': '完成特殊目标获取奖金与声望',
  'achievements.unlockedCount': '已解锁',

  'phone.title': '战术手机',
  'phone.gpsTab': 'GPS',
  'phone.shopTab': '商店',
  'phone.radioTab': '电台',
  'phone.setRoute': '设定路线',
  'phone.buyItem': '购买',
  'phone.owned': '已拥有',
  'phone.callBackup': '呼叫救援',

  'photo.title': '拍照与回放',
  'photo.filter': '滤镜',
  'photo.fov': '视野',
  'photo.capture': '拍摄照片',
  'photo.saved': '照片已保存！',
  'photo.replay': '回放时间轴',

  'cutscene.skip': '跳过剧情 [空格]',

  'dialogue.title': '行人对话',
  'dialogue.height': '身高',
  'dialogue.body': '体型',
  'dialogue.disposition': '态度',
  'dialogue.send': '发送',
  'dialogue.placeholder': '输入想对行人说的话...',
  'dialogue.quickPhrases': '快捷短语',

  'checkin.buttonTitle': '每日签到',
  'checkin.readyBadge': '可领取',
  'checkin.claimedBadge': '已领取',
  'checkin.streakDays': '连续 {{count}} 天',
  'checkin.modalTitle': '每日签到奖励',
  'checkin.modalSubtitle': '每日登录即可领取递增的现金与声望点数奖励。',
  'checkin.streakLabel': '当前连签',
  'checkin.totalLabel': '累计签到',
  'checkin.repLevelLabel': '声望等级',
  'checkin.dayLabel': '第 {{day}} 天',
  'checkin.milestoneTag': '每周大奖',
  'checkin.statusClaimed': '已领取',
  'checkin.statusReady': '今日可领',
  'checkin.statusLocked': '未解锁',
  'checkin.claimAction': '领取第 {{day}} 天 (+${{cash}} · +{{rep}} REP)',
  'checkin.claimedTodayAction': '今日已领 · 下次重置 {{time}}',
  'checkin.rewardSuccess': '第 {{day}} 天奖励已发放：+${{cash}} 与 +{{rep}} REP。',
  'checkin.levelUpNotice': '声望已提升至 {{level}} 级！',
  'checkin.streakResetNotice': '连续签到已中断，将从第 1 天重新开始。',

  'missions.title': '每日任务',
  'missions.resetIn': '{{time}} 后重置',
  'missions.progressCount': '已完成 {{done}}/3',
  'missions.play': '前往挑战',
  'missions.claim': '领取奖励',
  'missions.claimed': '已领取',
  'missions.reroll': '更换任务',
  'missions.rerollsLeft': '剩余 {{count}} 次',
  'missions.bonusLabel': '每日全清奖励 (3/3)',
  'missions.bonusClaim': '领取全清大奖',
  'missions.bonusClaimed': '大奖已领取',
  'missions.bonusLocked': '完成全部3项任务',
  'missions.rewardToast': '任务奖励已发放：+${{cash}} 与 +{{rep}} REP！',
  'missions.bonusToast': '每日全清大奖已发放：+${{cash}} 与 +{{rep}} REP！',
  'missions.hudCompleted': '每日任务已完成，可回主菜单领奖：{{title}}！'
};

const DICTS: Record<GameLanguage, Dict> = {
  pt: PT_DICT,
  en: EN_DICT,
  es: ES_DICT,
  ko: KO_DICT,
  zh: ZH_DICT
};

export function t(
  lang: GameLanguage | undefined,
  key: string,
  vars?: Record<string, string | number>
): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  let text = DICTS[safeLang]?.[key] ?? PT_DICT[key] ?? key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      text = text.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), String(v));
    });
  }
  return text;
}

export function getLocationTypeLabel(type: AccessibleLocationType, lang?: GameLanguage): string {
  return t(lang, `loc.type.${type}`);
}

const MAP_I18N: Record<MapId, Record<GameLanguage, { name: string; subtitle: string; description: string; districts: string[] }>> = {
  the_jounnte: {
    pt: {
      name: 'The Jounnte',
      subtitle: 'Metrópole de Concreto & Subúrbios',
      description: 'Arranha-céus, delegacia central, corpo de bombeiros, hospital, bairros residenciais com casas acessíveis e cais industrial.',
      districts: ['Centro Corporativo', 'Distrito Residencial', 'Porto Industrial', 'Penitenciária Leste']
    },
    en: {
      name: 'The Jounnte',
      subtitle: 'Concrete Metropolis & Suburbs',
      description: 'Glass skyscrapers, central police HQ, fire department, city hospital, walkable residential houses, and industrial docks.',
      districts: ['Downtown Core', 'Residential District', 'Industrial Port', 'East Penitentiary']
    },
    es: {
      name: 'The Jounnte',
      subtitle: 'Metrópolis de Concreto y Suburbios',
      description: 'Rascacielos, comisaría central, estación de bomberos, hospital, casas residenciales accesibles y muelles industriales.',
      districts: ['Centro Financiero', 'Distrito Residencial', 'Puerto Industrial', 'Penitenciaría Este']
    },
    ko: {
      name: 'The Jounnte',
      subtitle: '콘크리트 대도시와 교외 주택가',
      description: '초고층 빌딩, 중앙 경찰서, 소방서, 종합병원, 출입 가능한 주택가 및 산업 부두가 어우러진 도시입니다.',
      districts: ['도심 지구', '주거 단지', '산업 항구', '동부 교도소']
    },
    zh: {
      name: 'The Jounnte',
      subtitle: '钢筋都市与近郊住宅区',
      description: '摩天大楼、中央警局、消防局、综合医院、可步入的住宅房屋与工业码头汇集于此。',
      districts: ['商业中心', '住宅街区', '工业港区', '东区监狱']
    }
  },
  the_chamed: {
    pt: {
      name: 'The Chamed',
      subtitle: 'Serra dos Pinheiros & Vila Alpina',
      description: 'Vila com casas de madeira acessíveis, posto dos bombeiros e polícia florestal, clínica serrana e estradas sinuosas.',
      districts: ['Bosque dos Pinheiros', 'Vila da Serra', 'Mansão dos Fugitivos', 'Passagem Norte']
    },
    en: {
      name: 'The Chamed',
      subtitle: 'Pine Highlands & Alpine Town',
      description: 'Timber houses with furnished interiors, ranger police post, mountain fire station, medical clinic, and winding pine roads.',
      districts: ['Pine Highlands', 'Alpine Village', 'Fugitive Mansion', 'North Pass']
    },
    es: {
      name: 'The Chamed',
      subtitle: 'Sierra de Pinos y Villa Alpina',
      description: 'Pueblo de montaña con casas de madera accesibles, comisaría forestal, bomberos, clínica y curvas entre pinos.',
      districts: ['Bosque de Pinos', 'Villa Alpina', 'Mansión de Fugitivos', 'Paso Norte']
    },
    ko: {
      name: 'The Chamed',
      subtitle: '소나무 산악 지대와 알파인 마을',
      description: '실내 탐험이 가능한 목조 주택가, 산악 경찰서, 소방서, 클리닉과 굽이진 산악 도로가 펼쳐집니다.',
      districts: ['소나무 숲', '산악 마을', '은신처 대저택', '북부 고개']
    },
    zh: {
      name: 'The Chamed',
      subtitle: '松林高地与山地小镇',
      description: '拥有室内可探索木屋的小镇、护林警局、山地消防站、诊所与蜿蜒的林间公路。',
      districts: ['松林高地', '山地小镇', '逃亡者豪宅', '北境山口']
    }
  },
  the_laymed: {
    pt: {
      name: 'The Laymed',
      subtitle: 'Deserto Árido & Vila do Oásis',
      description: 'Povoamento com casas de adobe acessíveis, delegacia do xerife, brigada de incêndio, clínica do deserto e cânions largos.',
      districts: ['Vila do Oásis', 'Dunas Vermelhas', 'Cânion Sul', 'Bunker Subterrâneo']
    },
    en: {
      name: 'The Laymed',
      subtitle: 'Arid Desert & Oasis Town',
      description: 'Adobe residential homes with interiors, sheriff station, desert fire outpost, medical clinic, canyons, and open dunes.',
      districts: ['Oasis Town', 'Red Dunes', 'South Canyon', 'Underground Bunker']
    },
    es: {
      name: 'The Laymed',
      subtitle: 'Desierto Árido y Pueblo del Oasis',
      description: 'Casas de adobe accesibles, comisaría del sheriff, estación de bomberos, clínica, dunas abiertas y cañones largos.',
      districts: ['Pueblo del Oasis', 'Dunas Rojas', 'Cañón Sur', 'Búnker Subterráneo']
    },
    ko: {
      name: 'The Laymed',
      subtitle: '건조 사막과 오아시스 마을',
      description: '어도비 양식의 출입 가능 주택, 보안관 경찰서, 사막 소방초소, 진료소와 광활한 모래 협곡이 이어집니다.',
      districts: ['오아시스 마을', '붉은 사구', '남부 협곡', '지하 벙커']
    },
    zh: {
      name: 'The Laymed',
      subtitle: '荒漠戈壁与绿洲小镇',
      description: '土坯住宅区、治安官警局、荒漠消防前哨、诊所与辽阔的红色沙丘峡谷。',
      districts: ['绿洲小镇', '红色沙丘', '南境峡谷', '地下掩体']
    }
  }
};

export function localizeMapInfo(mapId: MapId, lang?: GameLanguage) {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return MAP_I18N[mapId]?.[safeLang] ?? MAP_I18N[mapId].pt;
}

const DIFFICULTY_I18N: Record<DifficultyLevel, Record<GameLanguage, { label: string; policeLabel: string; npcLabel: string; description: string }>> = {
  iniciante: {
    pt: { label: 'Iniciante', policeLabel: 'Patrulha Leve', npcLabel: 'Tráfego Calmo', description: 'Polícia paciente e ruas tranquilas para treinar curvas e explorar interiores.' },
    en: { label: 'Beginner', policeLabel: 'Light Patrol', npcLabel: 'Calm Traffic', description: 'Patient police units and lighter traffic for learning routes and interiors.' },
    es: { label: 'Principiante', policeLabel: 'Patrulla Ligera', npcLabel: 'Tráfico Calmo', description: 'Policía paciente y calles tranquilas para practicar.' },
    ko: { label: '입문', policeLabel: '경순찰', npcLabel: '한산한 교통', description: '경찰 추격이 완만하고 도심 탐험에 적합한 난이도입니다.' },
    zh: { label: '新手', policeLabel: '轻度巡逻', npcLabel: '平稳车流', description: '警察追击温和，适合熟悉路线与探索建筑室内。' }
  },
  amador: {
    pt: { label: 'Amador', policeLabel: 'Patrulha Padrão', npcLabel: 'Tráfego Moderado', description: 'Equilíbrio ideal entre perseguições urbanas, trânsito e fugas.' },
    en: { label: 'Amateur', policeLabel: 'Standard Patrol', npcLabel: 'Moderate Traffic', description: 'Balanced street pursuits, city traffic, and escape pacing.' },
    es: { label: 'Amateur', policeLabel: 'Patrulla Estándar', npcLabel: 'Tráfico Moderado', description: 'Equilibrio ideal entre persecuciones, tráfico y fugas.' },
    ko: { label: '아마추어', policeLabel: '표준 순찰', npcLabel: '보통 교통', description: '도심 추격전과 교통 흐름이 균형 잡힌 기본 난이도입니다.' },
    zh: { label: '业余', policeLabel: '标准巡逻', npcLabel: '中等车流', description: '街头追逐与交通密度保持均衡。' }
  },
  medio: {
    pt: { label: 'Médio', policeLabel: 'Cerco Tático', npcLabel: 'Tráfego Intenso', description: 'Viaturas mais rápidas e manobras de interceptação em cruzamentos.' },
    en: { label: 'Medium', policeLabel: 'Tactical Unit', npcLabel: 'Heavy Traffic', description: 'Faster patrol units attempting intersection blocks.' },
    es: { label: 'Medio', policeLabel: 'Cerco Táctico', npcLabel: 'Tráfico Intenso', description: 'Patrullas más rápidas con bloqueos en cruces.' },
    ko: { label: '보통', policeLabel: '전술 순찰대', npcLabel: '혼잡한 교통', description: '더 빠른 순찰차가 교차로 차단을 시도합니다.' },
    zh: { label: '中等', policeLabel: '战术围堵', npcLabel: '繁忙车流', description: '警车速度更快，并会在路口进行拦截。' }
  },
  alta: {
    pt: { label: 'Alta', policeLabel: 'Força Especial', npcLabel: 'Cidade Movimentada', description: 'Perseguição implacável com cercos coordenados e alto dano de impacto.' },
    en: { label: 'High', policeLabel: 'Task Force', npcLabel: 'Busy Streets', description: 'Relentless coordinated chases and heavy ramming damage.' },
    es: { label: 'Alta', policeLabel: 'Fuerza Especial', npcLabel: 'Calles Llenas', description: 'Persecuciones coordinadas y choques más duros.' },
    ko: { label: '높음', policeLabel: '특수 기동대', npcLabel: '혼잡한 도심', description: '조직적인 포위와 강한 충돌 피해를 가합니다.' },
    zh: { label: '高难', policeLabel: '特警出动', npcLabel: '拥挤街道', description: '警方协同包抄且撞击伤害大幅提升。' }
  },
  profissional: {
    pt: { label: 'Profissional', policeLabel: 'Caçada Total', npcLabel: 'Hora do Rush', description: 'Desafio máximo: escolta pesada, alta velocidade e margem zero para erros.' },
    en: { label: 'Pro', policeLabel: 'Full Lockdown', npcLabel: 'Rush Hour', description: 'Maximum heat: relentless interceptors and zero room for mistakes.' },
    es: { label: 'Profesional', policeLabel: 'Caza Total', npcLabel: 'Hora Pico', description: 'Máxima presión policial y velocidad extrema.' },
    ko: { label: '프로', policeLabel: '전면 봉쇄', npcLabel: '출퇴근 러시', description: '최고 수준의 경찰 포위망과 초고속 추격전입니다.' },
    zh: { label: '专家', policeLabel: '全面封锁', npcLabel: '高峰时段', description: '最高警力压迫与高速拦截，容错率极低。' }
  }
};

export function localizeDifficulty(id: DifficultyLevel, lang?: GameLanguage) {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return DIFFICULTY_I18N[id]?.[safeLang] ?? DIFFICULTY_I18N.amador.pt;
}

const LOCOMOTION_I18N: Record<LocomotionMode, Record<GameLanguage, string>> = {
  car: { pt: 'Carro', en: 'Car', es: 'Auto', ko: '자동차', zh: '汽车' },
  motorcycle: { pt: 'Moto', en: 'Motorcycle', es: 'Moto', ko: '오토바이', zh: '摩托车' },
  bicycle: { pt: 'Bicicleta', en: 'Bicycle', es: 'Bicicleta', ko: '자전거', zh: '自行车' },
  skateboard: { pt: 'Skate', en: 'Skateboard', es: 'Patineta', ko: '스케이트보드', zh: '滑板' },
  on_foot: { pt: 'A Pé', en: 'On Foot', es: 'A Pie', ko: '도보', zh: '步行' },
  train_steam: { pt: 'Trem a Vapor', en: 'Steam Train', es: 'Tren a Vapor', ko: '증기 기관차', zh: '蒸汽火车' },
  train_electric: { pt: 'Trem Elétrico', en: 'Electric Train', es: 'Tren Eléctrico', ko: '전기 열차', zh: '电力列车' }
};

export function localizeLocomotion(mode: LocomotionMode, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return LOCOMOTION_I18N[mode]?.[safeLang] ?? LOCOMOTION_I18N[mode]?.pt ?? mode;
}

const HUD_STYLE_I18N: Record<string, Record<GameLanguage, string>> = {
  tactical: { pt: 'Tático', en: 'Tactical', es: 'Táctico', ko: '전술형', zh: '战术风格' },
  racing_pro: { pt: 'Corrida Pro', en: 'Racing Pro', es: 'Carrera Pro', ko: '레이싱 프로', zh: '专业竞速' },
  minimal: { pt: 'Minimalista', en: 'Minimal', es: 'Minimalista', ko: '미니멀', zh: '极简风格' },
  retro_led: { pt: 'Retrô LED', en: 'Retro LED', es: 'Retro LED', ko: '레트로 LED', zh: '复古 LED' },
  manual: { pt: 'Manual', en: 'Custom', es: 'Manual', ko: '사용자 지정', zh: '自定义' }
};

export function localizeHudStyle(id: HudStyleId, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return HUD_STYLE_I18N[id]?.[safeLang] ?? HUD_STYLE_I18N[id]?.pt ?? String(id);
}

const TRAIT_I18N: Record<CareerTraitId, Record<GameLanguage, { label: string; desc: string }>> = {
  calm: {
    pt: { label: 'Calma', desc: 'Direção limpa e precisa em alta velocidade' },
    en: { label: 'Composure', desc: 'Clean, steady driving through busy streets' },
    es: { label: 'Calma', desc: 'Conducción limpia y precisa' },
    ko: { label: '침착함', desc: '안정적이고 정교한 주행 능력' },
    zh: { label: '冷静', desc: '平稳精准的高速驾驶控制' }
  },
  madness: {
    pt: { label: 'Insanidade', desc: 'Caos urbano, colisões e destruição de estruturas' },
    en: { label: 'Mayhem', desc: 'Urban chaos, heavy impacts, and structural destruction' },
    es: { label: 'Locura', desc: 'Caos urbano e impactos destructivos' },
    ko: { label: '광기', desc: '도심 충돌과 건물 파괴 성향' },
    zh: { label: '狂野', desc: '街头破坏与高强度冲撞倾向' }
  },
  technique: {
    pt: { label: 'Técnica', desc: 'Controle de ângulo em drifts prolongados' },
    en: { label: 'Technique', desc: 'Angle control during sustained drifts' },
    es: { label: 'Técnica', desc: 'Control de ángulo en derrapes largos' },
    ko: { label: '테크닉', desc: '연속 드리프트 각도 제어' },
    zh: { label: '技巧', desc: '长距离漂移的角度掌控' }
  },
  adrenaline: {
    pt: { label: 'Adrenalina', desc: 'Velocidade extrema e uso agressivo de nitro' },
    en: { label: 'Adrenaline', desc: 'Top-speed runs and aggressive nitro bursts' },
    es: { label: 'Adrenalina', desc: 'Velocidad máxima y uso de nitro' },
    ko: { label: '아드레날린', desc: '최고 속도와 공격적인 니트로 사용' },
    zh: { label: '肾上腺素', desc: '极速狂飙与氮气冲刺' }
  },
  endurance: {
    pt: { label: 'Resistência', desc: 'Fôlego a pé, saltos e resistência física' },
    en: { label: 'Endurance', desc: 'On-foot stamina, parkour, and toughness' },
    es: { label: 'Resistencia', desc: 'Aguante a pie y resistencia física' },
    ko: { label: '지구력', desc: '도보 이동력과 충격 저항력' },
    zh: { label: '耐力', desc: '步行体能与抗打击能力' }
  },
  stealth: {
    pt: { label: 'Furtividade', desc: 'Quebra de linha de visão policial sem confronto' },
    en: { label: 'Stealth', desc: 'Breaking police line of sight cleanly' },
    es: { label: 'Sigilo', desc: 'Escapar de la vista policial sin choques' },
    ko: { label: '은신', desc: '경찰 시야 회피 및 은밀한 탈출' },
    zh: { label: '潜行', desc: '无冲突摆脱警察视线追踪' }
  }
};

export function localizeCareerTrait(trait: CareerTraitId, lang?: GameLanguage) {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return TRAIT_I18N[trait]?.[safeLang] ?? TRAIT_I18N[trait].pt;
}

const PHOTO_FILTER_I18N: Record<PhotoFilterId, Record<GameLanguage, string>> = {
  none: { pt: 'Natural', en: 'Natural', es: 'Natural', ko: '기본', zh: '自然' },
  cyberpunk: { pt: 'Neon Urbano', en: 'Urban Neon', es: 'Neón Urbano', ko: '어반 네온', zh: '都市霓虹' },
  vintage: { pt: 'Vintage 80s', en: 'Vintage 80s', es: 'Vintage 80s', ko: '빈티지', zh: '复古胶片' },
  noir: { pt: 'Preto & Branco', en: 'Noir B&W', es: 'Noir B/N', ko: '흑백 누아르', zh: '黑白电影' },
  vibrant: { pt: 'Contraste Vivo', en: 'High Contrast', es: 'Contraste Vivo', ko: '고대비', zh: '鲜明对比' },
  dramatic: { pt: 'Dramático', en: 'Dramatic', es: 'Dramático', ko: '드라마틱', zh: '戏剧张力' }
};

export function localizePhotoFilter(filter: PhotoFilterId, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return PHOTO_FILTER_I18N[filter]?.[safeLang] ?? PHOTO_FILTER_I18N.none.pt;
}

const PED_BODY_I18N: Record<PedestrianBodyType, Record<GameLanguage, string>> = {
  magro: { pt: 'Esguio', en: 'Slim', es: 'Delgado', ko: '마름', zh: '偏瘦' },
  medio: { pt: 'Médio', en: 'Average', es: 'Medio', ko: '보통', zh: '中等' },
  gordo: { pt: 'Pesado', en: 'Heavy', es: 'Corpulento', ko: '건장', zh: '壮实' },
  musculoso: { pt: 'Musculoso', en: 'Muscular', es: 'Musculoso', ko: '근육질', zh: '健硕' },
  atletico: { pt: 'Atlético', en: 'Athletic', es: 'Atlético', ko: '운동선수형', zh: '运动型' },
  robusto: { pt: 'Robusto', en: 'Stocky', es: 'Robusto', ko: '다부짐', zh: '敦实' }
};

const PED_DISP_I18N: Record<PedestrianDisposition, Record<GameLanguage, string>> = {
  neutral: { pt: 'Neutro', en: 'Neutral', es: 'Neutral', ko: '중립', zh: '中立' },
  friendly: { pt: 'Amigável', en: 'Friendly', es: 'Amigable', ko: '우호적', zh: '友好' },
  hostile: { pt: 'Hostil', en: 'Hostile', es: 'Hostil', ko: '적대적', zh: '敌对' },
  scared: { pt: 'Assustado', en: 'Scared', es: 'Asustado', ko: '겁먹음', zh: '惊恐' },
  curious: { pt: 'Curioso', en: 'Curious', es: 'Curioso', ko: '호기심', zh: '好奇' }
};

export function localizePedBody(body: PedestrianBodyType, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return PED_BODY_I18N[body]?.[safeLang] ?? PED_BODY_I18N.medio.pt;
}

export function localizePedDisposition(disp: PedestrianDisposition, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return PED_DISP_I18N[disp]?.[safeLang] ?? PED_DISP_I18N.neutral.pt;
}

const DIALOGUE_TONE_I18N: Record<DialogueTone, Record<GameLanguage, string>> = {
  amigavel: { pt: 'Amigável', en: 'Friendly', es: 'Amigable', ko: '친절함', zh: '友好' },
  brincalhao: { pt: 'Brincalhão', en: 'Playful', es: 'Bromista', ko: '유쾌함', zh: '风趣' },
  pergunta: { pt: 'Pergunta', en: 'Question', es: 'Pregunta', ko: '질문', zh: '询问' },
  desculpa: { pt: 'Desculpa', en: 'Apology', es: 'Disculpa', ko: '사과', zh: '致歉' },
  grosseiro: { pt: 'Grosseiro', en: 'Rude', es: 'Rudo', ko: '무례함', zh: '粗鲁' },
  ameaca: { pt: 'Ameaça', en: 'Threat', es: 'Amenaza', ko: '위협', zh: '威胁' }
};

export function localizeDialogueTone(tone: DialogueTone, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return DIALOGUE_TONE_I18N[tone]?.[safeLang] ?? DIALOGUE_TONE_I18N.amigavel.pt;
}

const HOUSE_STYLE_SUBTITLE_I18N: Record<'modern' | 'forest' | 'adobe', Record<GameLanguage, string>> = {
  modern: {
    pt: 'Residência Urbana · Interior Completo',
    en: 'Urban Home · Full Interior',
    es: 'Casa Urbana · Interior Completo',
    ko: '도심 주택 · 실내 개방',
    zh: '都市住宅 · 完整室内'
  },
  forest: {
    pt: 'Casa da Serra · Interior Mobiliado',
    en: 'Alpine Home · Furnished Interior',
    es: 'Casa de Sierra · Interior Amueblado',
    ko: '산악 주택 · 가구 완비',
    zh: '山地住宅 · 全套家居'
  },
  adobe: {
    pt: 'Casa do Oásis · Interior Mobiliado',
    en: 'Oasis Adobe · Furnished Interior',
    es: 'Casa del Oasis · Interior Amueblado',
    ko: '오아시스 주택 · 실내 개방',
    zh: '绿洲民居 · 完整室内'
  }
};

export function localizeHouseSubtitle(style: 'modern' | 'forest' | 'adobe', lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return HOUSE_STYLE_SUBTITLE_I18N[style]?.[safeLang] ?? HOUSE_STYLE_SUBTITLE_I18N.modern.pt;
}

const ACTION_LABEL_I18N: Record<string, Record<GameLanguage, { label: string; description: string }>> = {
  nitro: {
    pt: { label: 'Recarregar Nitro Completo', description: 'Enche o cilindro de nitro para 100%.' },
    en: { label: 'Full Nitro Refill', description: 'Refills nitrous tank back to 100%.' },
    es: { label: 'Recargar Nitro Completo', description: 'Llena el tanque de nitro al 100%.' },
    ko: { label: '니트로 완충', description: '니트로 탱크를 100%로 채웁니다.' },
    zh: { label: '氮气全满补给', description: '将氮气罐补充至 100%。' }
  },
  repair: {
    pt: { label: 'Reparo Estrutural Completo', description: 'Restaura 100% da lataria e saúde.' },
    en: { label: 'Full Bodywork Repair', description: 'Restores 100% vehicle and player integrity.' },
    es: { label: 'Reparación Completa', description: 'Restaura el 100% de la carrocería y salud.' },
    ko: { label: '완전 수리 및 복구', description: '차량 외관과 내구도를 100% 복원합니다.' },
    zh: { label: '全车结构修复', description: '将车身变形与生命值恢复至 100%。' }
  },
  heal_and_nitro: {
    pt: { label: 'Atendimento & Suprimentos', description: 'Cura completa, remove sangramento e carrega energia.' },
    en: { label: 'Medical Aid & Supplies', description: 'Full health recovery plus energy refill.' },
    es: { label: 'Atención y Suministros', description: 'Curación completa y recarga de energía.' },
    ko: { label: '응급 치료 및 보급', description: '체력을 모두 회복하고 에너지를 보충합니다.' },
    zh: { label: '急救治疗与补给', description: '恢复全部生命值并补充状态。' }
  },
  clear_police: {
    pt: { label: 'Zerar Procurado & Despistar', description: 'Remove imediatamente o nível de perseguição policial.' },
    en: { label: 'Clear Wanted Level', description: 'Immediately drops active police pursuit.' },
    es: { label: 'Limpiar Nivel de Búsqueda', description: 'Elimina al instante la persecución policial.' },
    ko: { label: '수배 단계 해제', description: '현재 경찰 추적을 즉시 해제합니다.' },
    zh: { label: '清除通缉等级', description: '立即摆脱当前警察追捕。' }
  },
  payout: {
    pt: { label: 'Coletar Serviço / Contrato', description: 'Recebe pagamento e reputação no local.' },
    en: { label: 'Collect Contract Payout', description: 'Earn cash and local street reputation.' },
    es: { label: 'Cobrar Contrato', description: 'Recibe dinero y reputación local.' },
    ko: { label: '계약 보상 수령', description: '현장 자금과 명성을 획득합니다.' },
    zh: { label: '领取合约报酬', description: '获取现金与街头声望奖励。' }
  },
  combo_pack: {
    pt: { label: 'Pacote Completo (Reparo + Nitro + Bônus)', description: 'Revisão total do veículo e recarga completa.' },
    en: { label: 'Full Overhaul Pack', description: 'Complete repair, full nitro, and road supplies.' },
    es: { label: 'Paquete Completo', description: 'Reparación total, nitro lleno y suministros.' },
    ko: { label: '종합 정비 패키지', description: '완전 수리, 니트로 완충 및 보급을 제공합니다.' },
    zh: { label: '全套整备包', description: '全车修复、满格氮气与路边补给。' }
  }
};

export function localizeActionText(
  effect: 'nitro' | 'repair' | 'heal_and_nitro' | 'clear_police' | 'payout' | 'combo_pack',
  ptFallbackLabel: string,
  ptFallbackDesc: string,
  lang?: GameLanguage
): { label: string; description: string } {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  if (safeLang === 'pt') {
    return { label: ptFallbackLabel, description: ptFallbackDesc };
  }
  return ACTION_LABEL_I18N[effect]?.[safeLang] ?? { label: ptFallbackLabel, description: ptFallbackDesc };
}

const STORY_I18N: Record<number, Record<GameLanguage, { title: string; subtitle: string; briefing: string; objectiveText: string }>> = {
  1: {
    pt: {
      title: 'Fuga da Penitenciária',
      subtitle: 'Capítulo 1 · The Jounnte',
      briefing: 'Miguel e Luca rompem o primeiro bloqueio do Comandante Vargas nas avenidas de The Jounnte.',
      objectiveText: 'Faça 8.000 pontos de drift e escape da perseguição'
    },
    en: {
      title: 'Penitentiary Breakout',
      subtitle: 'Chapter 1 · The Jounnte',
      briefing: 'Miguel and Luca punch through Commander Vargas’s opening blockade in downtown The Jounnte.',
      objectiveText: 'Score 8,000 drift points and escape the pursuit'
    },
    es: {
      title: 'Fuga de la Penitenciaría',
      subtitle: 'Capítulo 1 · The Jounnte',
      briefing: 'Miguel y Luca rompen el primer bloqueo del Comandante Vargas en The Jounnte.',
      objectiveText: 'Consigue 8.000 puntos de drift y escapa'
    },
    ko: {
      title: '교도소 탈출',
      subtitle: '제1장 · The Jounnte',
      briefing: '미겔과 루카가 The Jounnte 대로에서 바르가스 사령관의 초기 봉쇄선을 돌파합니다.',
      objectiveText: '드리프트 8,000점 달성 및 추격 탈출'
    },
    zh: {
      title: '越狱突围',
      subtitle: '第一章 · The Jounnte',
      briefing: '米格尔与卢卡在 The Jounnte 大道冲破巴尔加斯指挥官的首道封锁线。',
      objectiveText: '达成 8,000 漂移积分并成功逃脱'
    }
  },
  2: {
    pt: {
      title: 'Refúgio na Serra',
      subtitle: 'Capítulo 2 · The Chamed',
      briefing: 'Alan recebe Miguel e Luca na Mansão L&M para reforçar os carros e decifrar a rede policial.',
      objectiveText: 'Visite a Mansão L&M em The Chamed e atinja 12.000 pts de drift'
    },
    en: {
      title: 'Highland Safehouse',
      subtitle: 'Chapter 2 · The Chamed',
      briefing: 'Veteran Alan shelters Miguel and Luca at Mansão L&M to tune chassis and crack police frequencies.',
      objectiveText: 'Reach Mansão L&M in The Chamed with 12,000 drift points'
    },
    es: {
      title: 'Refugio en la Sierra',
      subtitle: 'Capítulo 2 · The Chamed',
      briefing: 'Alan recibe a Miguel y Luca en Mansão L&M para reforzar los coches y descifrar la red policial.',
      objectiveText: 'Llega a la Mansión y logra 12.000 pts de drift'
    },
    ko: {
      title: '산악 은신처',
      subtitle: '제2장 · The Chamed',
      briefing: '알란이 L&M 저택에서 미겔과 루카를 맞이해 차량을 정비하고 경찰 주파수를 해독합니다.',
      objectiveText: '대저택 도달 및 드리프트 12,000점 달성'
    },
    zh: {
      title: '山地避风港',
      subtitle: '第二章 · The Chamed',
      briefing: '老将艾伦在 L&M 庄园接应米格尔与卢卡，整备车辆并破译警用频段。',
      objectiveText: '抵达豪宅并达成 12,000 漂移积分'
    }
  },
  3: {
    pt: {
      title: 'Linha do Horizonte',
      subtitle: 'Capítulo 3 · The Laymed',
      briefing: 'Com o sinal de rádio aberto por Helena "Nyx", atravesse as retas de The Laymed acima de 220 km/h.',
      objectiveText: 'Passe de 220 km/h e escape do cerco policial'
    },
    en: {
      title: 'Horizon Line',
      subtitle: 'Chapter 3 · The Laymed',
      briefing: 'With Helena "Nyx" jamming the desert radar, break 220 km/h across The Laymed straights.',
      objectiveText: 'Hit 220+ km/h and escape the police dragnet'
    },
    es: {
      title: 'Línea del Horizonte',
      subtitle: 'Capítulo 3 · The Laymed',
      briefing: 'Con la señal abierta por Helena "Nyx", supera los 220 km/h en las rectas del desierto.',
      objectiveText: 'Alcanza 220 km/h y escapa de la persecución'
    },
    ko: {
      title: '지평선 너머로',
      subtitle: '제3장 · The Laymed',
      briefing: '헬레나 "닉스"가 열어준 사막 주파수를 타고 The Laymed 직선 도로에서 220 km/h를 돌파하세요.',
      objectiveText: '220 km/h 돌파 및 경찰 포위망 탈출'
    },
    zh: {
      title: '地平线终点',
      subtitle: '第三章 · The Laymed',
      briefing: '在海伦娜“尼克斯”干扰沙漠雷达后，于 The Laymed 直道冲破 220 km/h。',
      objectiveText: '突破 220 km/h 并成功逃脱围捕'
    }
  },
  4: {
    pt: {
      title: 'Acerto no Cânion',
      subtitle: 'Capítulo Final · The Laymed',
      briefing: 'Comandante Vargas arma o cerco máximo no deserto. Quebre a escolta final com toda a equipe unida.',
      objectiveText: 'Sobreviva ao Nível 5 e despiste a força-tarefa final'
    },
    en: {
      title: 'Canyon Reckoning',
      subtitle: 'Final Chapter · The Laymed',
      briefing: 'Commander Vargas deploys a full Level 5 desert dragnet. Break the final task force together.',
      objectiveText: 'Survive Heat Level 5 and escape the final task force'
    },
    es: {
      title: 'Duelo en el Cañón',
      subtitle: 'Capítulo Final · The Laymed',
      briefing: 'El Comandante Vargas despliega el cerco máximo en el desierto. Rompe la escolta final en equipo.',
      objectiveText: 'Sobrevive al Nivel 5 y burla la fuerza final'
    },
    ko: {
      title: '협곡의 결판',
      subtitle: '최종장 · The Laymed',
      briefing: '바르가스 사령관이 사막에 최고 수준 포위망을 펼칩니다. 팀 전원이 함께 최종 저지선을 돌파하세요.',
      objectiveText: '수배 5단계 생존 및 최종 특수부대 탈출'
    },
    zh: {
      title: '峡谷决战',
      subtitle: '终章 · The Laymed',
      briefing: '巴尔加斯指挥官在荒漠布下最高警戒围捕网，全员集结冲破最终防线。',
      objectiveText: '在 5 级警戒下存活并甩开最终特遣队'
    }
  }
};

export function localizeStoryChapter(id: number, fallback: { title: string; subtitle: string; briefing: string; objectiveText: string }, lang?: GameLanguage) {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return STORY_I18N[id]?.[safeLang] ?? STORY_I18N[id]?.pt ?? fallback;
}

const CAREER_I18N: Record<number, Record<GameLanguage, { title: string; subtitle: string; briefing: string; objectiveText: string }>> = {
  1: {
    pt: { title: 'Estreia nas Ruas', subtitle: 'Etapa 1 · The Jounnte', briefing: 'Mostre controle de drift no centro comercial.', objectiveText: 'Faça 6.000 pts de drift' },
    en: { title: 'Street Debut', subtitle: 'Stage 1 · The Jounnte', briefing: 'Showcase your drift control around downtown.', objectiveText: 'Score 6,000 drift pts' },
    es: { title: 'Debut Callejero', subtitle: 'Etapa 1 · The Jounnte', briefing: 'Demuestra tu control de drift en el centro.', objectiveText: 'Consigue 6.000 pts de drift' },
    ko: { title: '거리의 데뷔전', subtitle: '1단계 · The Jounnte', briefing: '도심 지구에서 안정적인 드리프트 실력을 증명하세요.', objectiveText: '드리프트 6,000점 달성' },
    zh: { title: '街头首秀', subtitle: '第1阶段 · The Jounnte', briefing: '在商业中心展示你的漂移控车实力。', objectiveText: '达成 6,000 漂移积分' }
  },
  2: {
    pt: { title: 'Pressão Policial', subtitle: 'Etapa 2 · The Jounnte', briefing: 'Teste sua resistência contra cercos urbanos.', objectiveText: 'Escape de Nível 3 de Procurado' },
    en: { title: 'Police Heat', subtitle: 'Stage 2 · The Jounnte', briefing: 'Test your escape instincts against urban patrols.', objectiveText: 'Escape Heat Level 3' },
    es: { title: 'Presión Policial', subtitle: 'Etapa 2 · The Jounnte', briefing: 'Pon a prueba tus reflejos ante patrullas urbanas.', objectiveText: 'Escapa del Nivel 3' },
    ko: { title: '경찰의 압박', subtitle: '2단계 · The Jounnte', briefing: '도심 경찰 포위망에서 벗어날 실력을 증명하세요.', objectiveText: '수배 3단계 탈출' },
    zh: { title: '警力压境', subtitle: '第2阶段 · The Jounnte', briefing: '在城区警网围追中测试你的突围能力。', objectiveText: '摆脱 3 级通缉追捕' }
  },
  3: {
    pt: { title: 'Convite na Serra', subtitle: 'Etapa 3 · The Chamed', briefing: 'Navegue entre pinheiros até a Mansão.', objectiveText: 'Visite a Mansão e faça 10.000 pts de drift' },
    en: { title: 'Alpine Invitation', subtitle: 'Stage 3 · The Chamed', briefing: 'Carve the mountain hairpins up to the Mansion.', objectiveText: 'Reach Mansion & score 10,000 drift' },
    es: { title: 'Cita en la Sierra', subtitle: 'Etapa 3 · The Chamed', briefing: 'Recorre los caminos entre pinos hacia la Mansión.', objectiveText: 'Llega a la Mansión y suma 10.000 pts' },
    ko: { title: '산악 초청전', subtitle: '3단계 · The Chamed', briefing: '소나무 산악 도로를 달려 대저택까지 주행하세요.', objectiveText: '대저택 도달 및 드리프트 10,000점' },
    zh: { title: '山谷邀约', subtitle: '第3阶段 · The Chamed', briefing: '穿越松林弯道抵达山中豪宅。', objectiveText: '抵达豪宅并达成 10,000 漂移分' }
  },
  4: {
    pt: { title: 'Desafio no Cânion', subtitle: 'Etapa 4 · The Laymed', briefing: 'Alta velocidade pelo deserto e fuga final.', objectiveText: 'Atinja 210 km/h e despiste a polícia' },
    en: { title: 'Canyon Showdown', subtitle: 'Stage 4 · The Laymed', briefing: 'Full-throttle run across the desert canyon.', objectiveText: 'Hit 210 km/h and lose the cops' },
    es: { title: 'Duelo en el Cañón', subtitle: 'Etapa 4 · The Laymed', briefing: 'Acelera por el desierto y burla el cerco.', objectiveText: 'Llega a 210 km/h y escapa' },
    ko: { title: '협곡 결전', subtitle: '4단계 · The Laymed', briefing: '사막 협곡을 전속력으로 질주하며 경찰을 따돌리세요.', objectiveText: '210 km/h 돌파 후 탈출' },
    zh: { title: '峡谷对决', subtitle: '第4阶段 · The Laymed', briefing: '全速驰骋荒漠峡谷并甩掉警车。', objectiveText: '达到 210 km/h 并成功逃脱' }
  }
};

export function localizeCareerChapter(id: number, fallback: { title: string; subtitle: string; briefing: string; objectiveText: string }, lang?: GameLanguage) {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return CAREER_I18N[id]?.[safeLang] ?? CAREER_I18N[id]?.pt ?? fallback;
}

const INVENTORY_I18N: Record<string, Record<GameLanguage, string>> = {
  inventory: { pt: 'Inventário', en: 'Inventory', es: 'Inventario', ko: '인벤토리', zh: '背包' },
  exitInventory: { pt: 'Sair do Inventário', en: 'Close Inventory', es: 'Salir del Inventario', ko: '인벤토리 닫기', zh: '关闭背包' },
  spaces: { pt: 'Espaços', en: 'Slots', es: 'Espacios', ko: '칸', zh: '格' },
  slot1: { pt: 'Armas', en: 'Weapons', es: 'Armas', ko: '주무기', zh: '主武器' },
  slot2: { pt: 'Comuns', en: 'Common', es: 'Comunes', ko: '일반', zh: '常用物品' },
  slot3: { pt: 'Gasolina', en: 'Fuel Tank', es: 'Gasolina', ko: '연료통', zh: '汽油罐' },
  slot4: { pt: 'Nitro', en: 'Nitro Tank', es: 'Nitro', ko: '니트로', zh: '氮气罐' },
  slot5: { pt: 'Na Mão', en: 'Handheld', es: 'En Mano', ko: '손 장비', zh: '手持道具' },
  slot6: { pt: 'Mapa Físico', en: 'Paper Map', es: 'Mapa Físico', ko: '종이 지도', zh: '纸质地图' },
  slot7: { pt: 'Mais Armas', en: 'More Guns', es: 'Más Armas', ko: '보조무기', zh: '重武器' },
  slot8: { pt: 'Itens Arma', en: 'Weapon Mods', es: 'Accesorios', ko: '총기 부품', zh: '枪械配件' },
  slot9: { pt: 'Bolsa +1', en: 'Bag +1', es: 'Bolsa +1', ko: '가방 +1', zh: '扩展包 +1' },
  slot10: { pt: 'Bolsa +2', en: 'Bag +2', es: 'Bolsa +2', ko: '가방 +2', zh: '扩展包 +2' },
  pickupPrompt: { pt: 'Pegar Objeto [G]', en: 'Pick Up [G]', es: 'Recoger [G]', ko: '줍기 [G]', zh: '拾取 [G]' },
  bagLocked: { pt: 'Encontre uma Bolsa para liberar', en: 'Find a Bag to unlock', es: 'Busca una Bolsa para abrir', ko: '가방을 찾아 잠금 해제', zh: '寻找背包解锁' },
  bagUnlockedBadge: { pt: 'Bolsa +2 Ativa (10 Espaços)', en: 'Bag +2 Active (10 Slots)', es: 'Bolsa +2 Activa (10 Espacios)', ko: '가방 +2 활성 (10칸)', zh: '扩展包已生效 (10格)' },
  deadPhoneTitle: { pt: 'Celular Descarregado (0%)', en: 'Phone Battery Dead (0%)', es: 'Teléfono Sin Batería (0%)', ko: '휴대폰 배터리 방전 (0%)', zh: '手机电量耗尽 (0%)' },
  deadPhoneDesc: {
    pt: 'Use Bateria Portátil no Slot 2, entre na Mansão/veículo para recarregar ou abra o Mapa Físico no Slot 6!',
    en: 'Use a Power Bank in Slot 2, enter a vehicle/mansion to recharge, or open your Paper Map in Slot 6!',
    es: '¡Usa una Batería en el Espacio 2, entra a un vehículo/mansión o abre el Mapa Físico en el Espacio 6!',
    ko: '2번 슬롯의 보조 배터리를 쓰거나 차량/저택에서 충전하고, 6번 종이 지도를 열어 길을 찾으세요!',
    zh: '使用2号位充电宝、进入载具或豪宅充电，或打开6号位纸质地图导航！'
  },
  openPhysicalMap: { pt: 'Abrir Mapa Físico [N]', en: 'Open Paper Map [N]', es: 'Abrir Mapa Físico [N]', ko: '종이 지도 열기 [N]', zh: '打开纸质地图 [N]' },
  physicalMapTitle: { pt: 'Atlas Físico Impresso · Sem Bateria Necessária', en: 'Printed Field Atlas · Zero Battery Needed', es: 'Atlas Impreso · Sin Batería', ko: '인쇄형 필드 지도 · 배터리 불필요', zh: '纸质区域地图 · 无需电量' },
  useItem: { pt: 'Usar / Equipar', en: 'Use / Equip', es: 'Usar / Equipar', ko: '사용 / 장착', zh: '使用 / 装备' },
  fireWeapon: { pt: 'Disparar [V]', en: 'Fire [V]', es: 'Disparar [V]', ko: '사격 [V]', zh: '射击 [V]' },
  battery: { pt: 'Bateria', en: 'Battery', es: 'Batería', ko: '배터리', zh: '电量' },
  fuel: { pt: 'Combustível', en: 'Fuel', es: 'Combustible', ko: '연료', zh: '油量' },
  ammo: { pt: 'Balas', en: 'Ammo', es: 'Balas', ko: '탄약', zh: '弹药' }
};

export function getInventoryLabel(key: keyof typeof INVENTORY_I18N | string, lang?: GameLanguage): string {
  const safeLang = normalizeLanguage(lang ?? currentGlobalLanguage);
  return INVENTORY_I18N[key]?.[safeLang] ?? INVENTORY_I18N[key]?.pt ?? key;
}

