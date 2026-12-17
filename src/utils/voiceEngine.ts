import { VoiceCommandIntent, VoiceCommandResult, VoiceSourceLink } from '../types/launcher';

export interface VoiceCommandPreset {
  phrase: string;
  category:
    | 'IA & Dicionário'
    | 'Clima A/C'
    | 'YouTube & Rádio'
    | 'GPS & Mapas'
    | 'Veículo & Motor'
    | 'Sistema';
  description: string;
}

export const VOICE_COMMAND_PRESETS: VoiceCommandPreset[] = [
  {
    phrase: 'Ei Hilux, quero escutar música',
    category: 'YouTube & Rádio',
    description: 'Pergunta se você quer YouTube, rádio ou músicas do pendrive',
  },
  {
    phrase: 'Ei Hilux, tocar músicas do pendrive',
    category: 'YouTube & Rádio',
    description: 'Abre imediatamente o player padrão (Poweramp) em tela cheia',
  },
  {
    phrase: 'Ei Hilux, o que significa resiliência?',
    category: 'IA & Dicionário',
    description: 'Consulta o Dicionário do Google e responde de forma direta',
  },
  {
    phrase: 'Ei Hilux, como funciona o turbo diesel da Hilux?',
    category: 'IA & Dicionário',
    description: 'Conversa e tira dúvidas com o assistente de IA no carro',
  },
  {
    phrase: 'Ei Hilux, qual o sinônimo de prudente?',
    category: 'IA & Dicionário',
    description: 'Busca sinônimos e ortografia via Dicionário do Google',
  },
  {
    phrase: 'Ei Hilux, estou com calor',
    category: 'Clima A/C',
    description: 'Interpretação natural: liga e reduz a temperatura do A/C',
  },
  {
    phrase: 'Ei Hilux, colocar temperatura em 19 graus',
    category: 'Clima A/C',
    description: 'Ajusta a temperatura exata do A/C (16°C a 30°C)',
  },
  {
    phrase: 'Ei Hilux, ligar ar-condicionado',
    category: 'Clima A/C',
    description: 'Liga o ar-condicionado digital via CAN Box',
  },
  {
    phrase: 'Ei Hilux, desligar ar-condicionado',
    category: 'Clima A/C',
    description: 'Desliga o sistema de climatização',
  },
  {
    phrase: 'Ei Hilux, abrir YouTube',
    category: 'YouTube & Rádio',
    description: 'Abre o player do YouTube na tela vertical 9,7"',
  },
  {
    phrase: 'Ei Hilux, ligar rádio FM 98.3',
    category: 'YouTube & Rádio',
    description: 'Abre o sintonizador FM e sintoniza 98.3 MHz',
  },
  {
    phrase: 'Ei Hilux, qual minha localização?',
    category: 'GPS & Mapas',
    description: 'Informa apenas a sua localização GPS atual',
  },
  {
    phrase: 'Ei Hilux, quero ir para o centro',
    category: 'GPS & Mapas',
    description: 'Abre o Google Maps pronto para rota',
  },
  {
    phrase: 'Ei Hilux, usar mapa offline',
    category: 'GPS & Mapas',
    description: 'Ativa o modo de mapas vetoriais 100% offline',
  },
  {
    phrase: 'Ei Hilux, dar partida e acelerar turbina',
    category: 'Veículo & Motor',
    description: 'Liga alerta, partida 3.0 D-4D, aceleração e turbina VNT',
  },
  {
    phrase: 'Ei Hilux, quanto tem de combustível?',
    category: 'Veículo & Motor',
    description: 'Responde diretamente o nível de diesel atual',
  },
  {
    phrase: 'Ei Hilux, ligar faróis',
    category: 'Veículo & Motor',
    description: 'Aciona os faróis LED 6500K da Hilux Prata',
  },
  {
    phrase: 'Ei Hilux, que horas são?',
    category: 'Sistema',
    description: 'Informa imediatamente o horário atual',
  },
  {
    phrase: 'Ei Hilux, abrir Play Store',
    category: 'Sistema',
    description: 'Abre a Google Play Store para instalar aplicativos',
  },
  {
    phrase: 'Ei Hilux, abrir câmera de ré',
    category: 'Sistema',
    description: 'Exibe imediatamente a câmera de ré AHD',
  },
];

export type PendingVoiceChoice = 'music_source' | null;

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.,?\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strict wake-word detector: ONLY activates on "Ei Hilux"
 * (accepting direct pt-BR speech recognition phonetic spellings of "ei hilux").
 */
const STRICT_EI_HILUX_REGEX =
  /(?:^|\s)(?:ei|ey|hey|e)\s+(?:hilux|hylux|railux|hailux|rylux|hi\s+lux)\b/;

export function stripWakeWord(text: string): { hadWakeWord: boolean; cleaned: string } {
  const norm = normalizeText(text).replace(/[.,?]/g, ' ').replace(/\s+/g, ' ').trim();
  const match = STRICT_EI_HILUX_REGEX.exec(norm);
  if (!match) {
    return { hadWakeWord: false, cleaned: norm };
  }
  const afterWake = norm.slice(match.index + match[0].length).trim();
  return { hadWakeWord: true, cleaned: afterWake };
}

/**
 * Resolves follow-up replies when the Hilux assistant asked a direct choice question
 * (e.g. "YouTube, rádio ou pendrive?").
 */
export function parsePendingChoiceResponse(
  pendingChoice: PendingVoiceChoice,
  rawTranscript: string
): VoiceCommandResult | null {
  if (!pendingChoice) return null;
  const { cleaned } = stripWakeWord(rawTranscript);
  const text = cleaned || normalizeText(rawTranscript).replace(/[.,?]/g, ' ').trim();

  const make = (
    intent: VoiceCommandIntent,
    matchedPhrase: string,
    responseText: string,
    param?: string | number
  ): VoiceCommandResult => ({
    intent,
    transcript: rawTranscript,
    confidence: 0.98,
    param,
    responseText,
    matchedPhrase,
  });

  if (pendingChoice === 'music_source') {
    if (
      text.includes('pendrive') ||
      text.includes('pen drive') ||
      text.includes('pen drave') ||
      text.includes('pendrave') ||
      text.includes('usb') ||
      text.includes('poweramp') ||
      text.includes('padrao') ||
      text.includes('player') ||
      text.includes('minhas musicas') ||
      text.includes('memoria')
    ) {
      return make('OPEN_USB_PENDRIVE', 'Músicas do Pendrive', 'Abrindo músicas do pendrive.');
    }
    if (text.includes('youtube') || text.includes('you tube') || text.includes('video')) {
      return make('OPEN_YOUTUBE', 'Abrir YouTube', 'Abrindo YouTube.');
    }
    if (text.includes('radio') || text.includes('fm') || text.includes('estacao')) {
      return make('OPEN_FM_RADIO', 'Abrir Rádio FM', 'Abrindo rádio FM.');
    }
    if (
      text.includes('cancel') ||
      text.includes('deixa') ||
      text.includes('nada') ||
      text.includes('esquece')
    ) {
      return make('GREETING_REPLY', 'Cancelado', 'Certo.');
    }
  }

  return null;
}

/**
 * Hybrid pt-BR voice command parser for Assistant "Hilux":
 * - Executes local/offline CAN Bus, climate, media, GPS, pendrive, and natural comfort intents instantly (<1ms).
 * - Routes Google Dictionary lookups, doubts, and open conversation to Gemini AI + Google Search (`ASK_GOOGLE_AI`).
 */
export function parseOfflineVoiceCommand(
  rawTranscript: string,
  confidence = 0.96
): VoiceCommandResult {
  const rawNorm = normalizeText(rawTranscript);
  const { hadWakeWord, cleaned } = stripWakeWord(rawTranscript);
  const text = cleaned || rawNorm.replace(/[.,?]/g, ' ').replace(/\s+/g, ' ').trim();

  const make = (
    intent: VoiceCommandIntent,
    matchedPhrase: string,
    responseText: string,
    param?: string | number
  ): VoiceCommandResult => ({
    intent,
    transcript: rawTranscript,
    confidence,
    param,
    responseText,
    matchedPhrase,
  });

  // Only wake word ("Ei Hilux") -> responds "Estou aqui."
  if (hadWakeWord && !cleaned) {
    return make('UNKNOWN', 'Ei Hilux', 'Estou aqui.');
  }

  // 0. Explicit Google Dictionary & Knowledge/AI questions ALWAYS go to Gemini + Google Search first
  const isDictionaryOrAiQuestion =
    text.includes('dicionario') ||
    text.includes('significa') ||
    text.includes('significado') ||
    text.includes('sinonimo') ||
    text.includes('antonimo') ||
    text.includes('como se escreve') ||
    text.includes('como escreve') ||
    text.includes('definicao') ||
    text.includes('me explica') ||
    text.includes('explique') ||
    text.includes('o que e ') ||
    text.startsWith('o que e') ||
    text.includes('quem e ') ||
    text.startsWith('quem e') ||
    text.includes('quem foi') ||
    text.includes('como funciona') ||
    text.includes('por que ') ||
    text.startsWith('por que') ||
    text.includes('qual a capital') ||
    text.includes('quanto e ') ||
    text.includes('quantos ') ||
    text.includes('curiosidade') ||
    text.includes('conversa comigo') ||
    text.includes('vamos conversar') ||
    text.includes('tirar uma duvida') ||
    text.includes('tenho uma duvida') ||
    text.includes('pesquisa no google') ||
    text.includes('pesquisar no google');

  if (isDictionaryOrAiQuestion) {
    return make('ASK_GOOGLE_AI', 'IA & Dicionário Google', 'Consultando...', text);
  }

  // 1. Direct Pendrive / USB default music player command
  if (
    text.includes('pendrive') ||
    text.includes('pen drive') ||
    text.includes('pen drave') ||
    text.includes('pendrave') ||
    text.includes('musica do usb') ||
    text.includes('musicas do usb') ||
    text.includes('tocar usb') ||
    text.includes('abrir usb') ||
    text.includes('player padrao')
  ) {
    return make('OPEN_USB_PENDRIVE', 'Músicas do Pendrive', 'Abrindo músicas do pendrive.');
  }

  // 2. YouTube (with optional search phrase)
  if (text.includes('youtube') || text.includes('you tube') || text.includes('video')) {
    const searchMatch = text.match(
      /(?:pesquisar|buscar|colocar|tocar|ver|procurar)\s+(.+?)(?:\s+no\s+youtube)?$/
    );
    const searchQ =
      searchMatch && !searchMatch[1].includes('youtube') ? searchMatch[1].trim() : '';
    return make(
      'OPEN_YOUTUBE',
      searchQ ? `YouTube: ${searchQ}` : 'Abrir YouTube',
      searchQ ? `Buscando ${searchQ}.` : 'Abrindo YouTube.',
      searchQ || undefined
    );
  }

  // 3. FM Radio & Frequency Tuning (e.g., "rádio 98.3", "sintonizar 100 virgula 5")
  const freqRaw = rawNorm.replace(/virgula|ponto/g, '.');
  const freqMatch = freqRaw.match(/\b(8[7-9]|9\d|10[0-8])\s*[.,]\s*(\d)\b/);
  if (
    freqMatch &&
    (text.includes('radio') ||
      text.includes('fm') ||
      text.includes('sintoniz') ||
      text.includes('estacao'))
  ) {
    const freqVal = Number(`${freqMatch[1]}.${freqMatch[2]}`);
    return make(
      'FM_TUNE',
      `FM ${freqVal.toFixed(1)} MHz`,
      `FM ${freqVal.toFixed(1)}.`,
      freqVal
    );
  }

  if (text.includes('radio') || text.includes('fm') || text.includes('sintoniz')) {
    return make('OPEN_FM_RADIO', 'Rádio FM', 'Abrindo rádio FM.');
  }

  // 4. General "I want to listen to music" -> Interactive disambiguation ("YouTube, rádio ou pendrive?")
  if (
    text.includes('escutar musica') ||
    text.includes('ouvir musica') ||
    text.includes('quero musica') ||
    text.includes('coloca musica') ||
    text.includes('colocar musica') ||
    text.includes('coloca uma musica') ||
    text.includes('bota musica') ||
    text.includes('botar musica') ||
    text.includes('bota uma musica') ||
    text.includes('poe musica') ||
    text.includes('poe uma musica') ||
    text.includes('toca uma musica') ||
    text.includes('tocar uma musica') ||
    text.includes('ouvir som') ||
    text.includes('escutar som') ||
    text.includes('botar um som') ||
    text.includes('coloca um som')
  ) {
    return make(
      'ASK_MUSIC_SOURCE',
      'Escolher fonte de música',
      'YouTube, rádio ou pendrive?'
    );
  }

  // 5. Instant Time & Date Queries
  if (
    text.includes('que horas') ||
    text.includes('qual a hora') ||
    text.includes('me diz a hora') ||
    text.includes('me diga a hora') ||
    text === 'horas'
  ) {
    return make('GET_TIME', 'Horário atual', 'Consultando hora.');
  }
  if (
    text.includes('que dia e hoje') ||
    text.includes('qual e a data') ||
    text.includes('qual a data') ||
    text.includes('data de hoje')
  ) {
    return make('GET_DATE', 'Data de hoje', 'Consultando data.');
  }

  // 6. Real GPS Location Access
  if (
    text.includes('onde estou') ||
    text.includes('onde eu estou') ||
    text.includes('localizacao') ||
    text.includes('minha posicao') ||
    text.includes('coordenadas') ||
    text.includes('meu gps') ||
    text.includes('qual cidade')
  ) {
    return make('GET_LOCATION', 'Localização GPS', 'Verificando localização.');
  }

  // 7. Hazard Alert, Startup & Turbo Sequence
  if (
    text.includes('partida') ||
    text.includes('acelerar') ||
    text.includes('acelera') ||
    text.includes('ronco') ||
    (text.includes('turbina') && !text.includes('obd'))
  ) {
    return make('ENGINE_START_TURBO', 'Partida e Turbina', 'Ligando motor.');
  }

  if (
    (text.includes('desligar') ||
      text.includes('desliga') ||
      text.includes('apagar') ||
      text.includes('parar')) &&
    (text.includes('alerta') || text.includes('pisca'))
  ) {
    return make('HAZARD_OFF', 'Alerta desligado', 'Alerta desligado.');
  }

  if (text.includes('alerta') || text.includes('pisca')) {
    return make('HAZARD_ON', 'Alerta ligado', 'Alerta ligado.');
  }

  // 8. 360° Camera Movement Control
  if (
    text.includes('360') ||
    text.includes('girar carro') ||
    text.includes('girar hilux') ||
    text.includes('camera 360')
  ) {
    return make('TOGGLE_360_CAMERA', 'Câmera 360°', 'Câmera 360.');
  }

  // 9. Natural Comfort & Full CAN Box Air Conditioning Controls
  if (
    text.includes('gelar tudo') ||
    text.includes('esfriar tudo') ||
    text.includes('ar no maximo') ||
    text.includes('frio no maximo')
  ) {
    return make('AC_MAX_COOL', 'Ar no máximo (16°C)', 'Ar no máximo, 16 graus.');
  }

  if (
    text.includes('estou com calor') ||
    text.includes('to com calor') ||
    text.includes('ta muito quente') ||
    text.includes('esta muito quente') ||
    text.includes('ta quente aqui') ||
    text.includes('calor demais')
  ) {
    return make('AC_COOL_DOWN', 'Esfriar cabine', 'Esfriando o ar.');
  }

  if (
    text.includes('estou com frio') ||
    text.includes('to com frio') ||
    text.includes('ta muito frio') ||
    text.includes('esta muito frio') ||
    text.includes('ta gelado') ||
    text.includes('frio demais')
  ) {
    return make('AC_WARM_UP', 'Aumentar temperatura', 'Subindo a temperatura.');
  }

  const tempMatch = text.match(
    /(?:ar|temperatura|clima|colocar|ajustar|regular|definir|em|para)\s*(?:em|para)?\s*(1[6-9]|2\d|30)\s*(?:grau|graus)?/
  );
  if (tempMatch) {
    const val = Math.min(30, Math.max(16, Number(tempMatch[1])));
    return make('AC_SET_TEMP', `${val}°C`, `${val} graus.`, val);
  }

  if (text.includes('ventilador') || text.includes('ventilacao') || text.includes('vento')) {
    if (text.includes('maximo') || text.includes('forte') || text.includes('tudo')) {
      return make('AC_FAN_SPEED', 'Ventilação máxima', 'Ventilação máxima.', 7);
    }
    if (text.includes('minimo') || text.includes('fraco') || text.includes('baixo')) {
      return make('AC_FAN_SPEED', 'Ventilação mínima', 'Ventilação mínima.', 1);
    }
    const fanNum = text.match(/\b([1-7])\b/);
    if (fanNum) {
      const lvl = Number(fanNum[1]);
      return make('AC_FAN_SPEED', `Ventilador ${lvl}`, `Ventilador ${lvl}.`, lvl);
    }
    return make('AC_FAN_SPEED', 'Ventilação nível 5', 'Ventilador 5.', 5);
  }

  if (text.includes('desembac')) {
    return make('AC_DEFROST', 'Desembaçador', 'Desembaçador ligado.');
  }

  if (text.includes('recircul')) {
    return make('AC_RECIRCULATE', 'Recirculação', 'Recirculação alternada.');
  }

  if (
    text.includes('ar automatico') ||
    (text.includes('automatico') && (text.includes('ar') || text.includes('clima')))
  ) {
    return make('AC_AUTO', 'Ar automático', 'Ar automático.');
  }

  if (
    (text.includes('desligar') ||
      text.includes('desliga') ||
      text.includes('apagar') ||
      text.includes('fechar')) &&
    (text.includes('ar') || text.includes('clima') || text.includes('condicionado'))
  ) {
    return make('AC_OFF', 'Ar desligado', 'Ar desligado.');
  }

  if (
    (text.includes('aumentar') ||
      text.includes('subir') ||
      text.includes('mais quente') ||
      text.includes('esquentar')) &&
    (text.includes('ar') || text.includes('temperatura') || text.includes('calor'))
  ) {
    return make('AC_TEMP_UP', 'Aumentar temperatura', 'Aumentando temperatura.');
  }

  if (
    (text.includes('diminuir') ||
      text.includes('baixar') ||
      text.includes('mais frio') ||
      text.includes('gelar') ||
      text.includes('esfriar')) &&
    (text.includes('ar') ||
      text.includes('temperatura') ||
      text.includes('frio') ||
      text.includes('gelar'))
  ) {
    return make('AC_TEMP_DOWN', 'Diminuir temperatura', 'Diminuindo temperatura.');
  }

  if (
    (text.includes('ligar') ||
      text.includes('liga') ||
      text.includes('ativar') ||
      text.includes('acender')) &&
    (text.includes('ar') || text.includes('condicionado') || text.includes('clima'))
  ) {
    return make('AC_ON', 'Ar ligado', 'Ar ligado.');
  }

  // 10. Volume & Brightness Controls
  const volNum = text.match(/volume\s*(?:em|para|no)?\s*(\d{1,3})/);
  if (volNum) {
    const val = Math.min(100, Math.max(0, Number(volNum[1])));
    return make('VOLUME_SET', `Volume ${val}%`, `Volume ${val}.`, val);
  }
  if (text.includes('mudo') || text.includes('silenciar') || text.includes('tirar o som')) {
    return make('VOLUME_MUTE', 'Mudo', 'Mudo.');
  }
  if (
    (text.includes('aumentar') || text.includes('subir') || text.includes('mais alto')) &&
    (text.includes('volume') || text.includes('som'))
  ) {
    return make('VOLUME_UP', 'Volume +', 'Volume aumentado.');
  }
  if (
    (text.includes('diminuir') ||
      text.includes('baixar') ||
      text.includes('abaixar') ||
      text.includes('mais baixo')) &&
    (text.includes('volume') || text.includes('som'))
  ) {
    return make('VOLUME_DOWN', 'Volume −', 'Volume reduzido.');
  }

  const brightNum = text.match(/brilho\s*(?:em|para|no)?\s*(\d{1,3})/);
  if (brightNum) {
    const val = Math.min(100, Math.max(20, Number(brightNum[1])));
    return make('SET_BRIGHTNESS', `Brilho ${val}%`, `Brilho ${val}.`, val);
  }
  if (
    text.includes('tela mais clara') ||
    text.includes('clarear tela') ||
    text.includes('aumentar brilho')
  ) {
    return make('SCREEN_BRIGHT_MAX', 'Brilho máximo', 'Brilho máximo.');
  }
  if (
    text.includes('noturno') ||
    text.includes('escurecer tela') ||
    text.includes('tela muito clara') ||
    text.includes('ofuscando')
  ) {
    return make('NIGHT_MODE_TOGGLE', 'Modo noturno', 'Modo noturno.');
  }

  // 11. Navigation & Offline Maps (including natural "quero ir para ..." / "me leva para ...")
  if (
    text.includes('baixar mapa') ||
    text.includes('mapas offline') ||
    text.includes('gerenciar mapa')
  ) {
    return make('OPEN_OFFLINE_MANAGER', 'Mapas Offline', 'Abrindo mapas offline.');
  }
  if (
    text.includes('offline') &&
    (text.includes('mapa') || text.includes('naveg') || text.includes('gps'))
  ) {
    return make('OPEN_OFFLINE_MAP', 'Mapa Offline', 'Mapa offline ativado.');
  }
  const navDestMatch = text.match(
    /(?:quero ir para|me leva para|me leve para|como chego em|como chegar em|rota para|navegar para|ir para)\s+(.+)$/
  );
  if (navDestMatch) {
    const dest = navDestMatch[1].trim();
    return make('OPEN_GOOGLE_MAPS', `Rota: ${dest}`, `Abrindo Maps para ${dest}.`, dest);
  }
  if (
    text.includes('google maps') ||
    text.includes('mapa') ||
    text.includes('navegacao') ||
    text.includes('rota')
  ) {
    return make('OPEN_GOOGLE_MAPS', 'Google Maps', 'Abrindo Maps.');
  }

  // 12. OBD2 & Direct Engine Telemetry Questions
  if (
    (text.includes('limpar') || text.includes('apagar') || text.includes('resetar')) &&
    (text.includes('erro') ||
      text.includes('dtc') ||
      text.includes('falha') ||
      text.includes('obd') ||
      text.includes('codigo'))
  ) {
    return make('CLEAR_OBD2', 'Limpar DTC', 'Falhas limpas.');
  }
  if (text.includes('escanear') || text.includes('varredura')) {
    return make('SCAN_OBD2', 'Escanear ECU', 'Escaneando motor.');
  }
  if (
    text.includes('obd') ||
    text.includes('diagnostico') ||
    text.includes('dtc') ||
    text.includes('scanner')
  ) {
    return make('OPEN_OBD2', 'OBD2 GR', 'Abrindo OBD2.');
  }
  if (text.includes('combustivel') || text.includes('diesel') || text.includes('tanque')) {
    return make('SHOW_ENGINE_STATUS', 'Combustível', 'Verificando combustível.', 'fuel');
  }
  if (text.includes('bateria') || text.includes('voltagem')) {
    return make('SHOW_ENGINE_STATUS', 'Bateria', 'Verificando bateria.', 'battery');
  }
  if (text.includes('temperatura') && text.includes('motor')) {
    return make('SHOW_ENGINE_STATUS', 'Temperatura do motor', 'Verificando temperatura.', 'temp');
  }
  if (text.includes('velocidade') || text.includes('quantos km')) {
    return make('SHOW_ENGINE_STATUS', 'Velocidade', 'Verificando velocidade.', 'speed');
  }
  if (text.includes('rpm') || text.includes('giro')) {
    return make('SHOW_ENGINE_STATUS', 'RPM', 'Verificando rotação.', 'rpm');
  }
  if (text.includes('status') || text.includes('telemetria')) {
    return make('SHOW_ENGINE_STATUS', 'Status do motor', 'Consultando motor.', 'all');
  }

  // 13. Poweramp Music Controls
  if (
    text.includes('poweramp') ||
    text.includes('player de musica') ||
    text.includes('abrir musica')
  ) {
    return make('OPEN_POWERAMP', 'Poweramp', 'Abrindo Poweramp.');
  }
  if (
    text.includes('proxima') ||
    text.includes('avancar') ||
    text.includes('pular musica') ||
    text.includes('passa a musica') ||
    text.includes('passar musica')
  ) {
    return make('MUSIC_NEXT', 'Próxima', 'Próxima.');
  }
  if (text.includes('anterior') || text.includes('voltar musica')) {
    return make('MUSIC_PREV', 'Anterior', 'Anterior.');
  }
  if (text.includes('pausar') || text.includes('parar musica') || text.includes('pausa')) {
    return make('MUSIC_PAUSE', 'Pausar', 'Pausado.');
  }
  if (text.includes('tocar') || text.includes('play') || text.includes('continuar musica')) {
    return make('MUSIC_PLAY', 'Tocar', 'Tocando.');
  }

  // 14. Vehicle Headlights (including natural "tá escuro")
  if (
    (text.includes('desligar') || text.includes('apagar')) &&
    (text.includes('farol') || text.includes('farois') || text.includes('led') || text.includes('luz'))
  ) {
    return make('HEADLIGHTS_OFF', 'Faróis desligados', 'Faróis desligados.');
  }
  if (
    text.includes('ta escuro') ||
    text.includes('esta escuro') ||
    text.includes('escuro aqui') ||
    ((text.includes('ligar') || text.includes('acender')) &&
      (text.includes('farol') || text.includes('farois') || text.includes('led') || text.includes('luz')))
  ) {
    return make('HEADLIGHTS_ON', 'Faróis ligados', 'Faróis ligados.');
  }
  if (text.includes('farol') || text.includes('farois') || text.includes('led')) {
    return make('TOGGLE_HEADLIGHTS', 'Faróis LED', 'Faróis alternados.');
  }

  // 15. System Screens, Cameras, Play Store & Controls
  if (text.includes('camera de re') || text.includes('camera re') || text.includes('dar re')) {
    return make('OPEN_REVERSE_CAM', 'Câmera de Ré', 'Câmera de ré.');
  }
  if (
    text.includes('play store') ||
    text.includes('loja') ||
    text.includes('baixar app') ||
    text.includes('instalar app')
  ) {
    return make('OPEN_PLAY_STORE', 'Play Store', 'Abrindo Play Store.');
  }
  if (text.includes('volante') || text.includes('swc')) {
    return make('OPEN_SWC_CONFIG', 'Volante SWC', 'Comandos do volante.');
  }
  if (
    text.includes('configuracao') ||
    text.includes('configuracoes') ||
    text.includes('calibracao') ||
    text.includes('fabrica')
  ) {
    return make('OPEN_CONFIG', 'Configurações', 'Configurações.');
  }
  if (
    text.includes('menu do sistema') ||
    text.includes('opcoes do sistema') ||
    text.includes('painel rapido')
  ) {
    return make('OPEN_SYSTEM_MENU', 'Menu do Sistema', 'Menu do sistema.');
  }
  if (text.includes('gaveta') || text.includes('aplicativos') || text.includes('apps')) {
    return make('OPEN_APP_DRAWER', 'Apps OS', 'Abrindo apps.');
  }
  if (text.includes('bloquear')) {
    return make('LOCK_SCREEN', 'Bloquear tela', 'Tela bloqueada.');
  }
  if (text.includes('voltar') || text.includes('fechar') || text.includes('tela inicial')) {
    return make('NAVIGATE_BACK', 'Voltar', 'Voltando.');
  }

  // 16. Fast natural greetings & thanks
  if (text === 'obrigado' || text === 'obrigada' || text === 'valeu' || text === 'muito obrigado') {
    return make('GREETING_REPLY', 'Agradecimento', 'De nada.');
  }
  if (text === 'bom dia') {
    return make('GREETING_REPLY', 'Bom dia', 'Bom dia.');
  }
  if (text === 'boa tarde') {
    return make('GREETING_REPLY', 'Boa tarde', 'Boa tarde.');
  }
  if (text === 'boa noite') {
    return make('GREETING_REPLY', 'Boa noite', 'Boa noite.');
  }

  // 17. Everything else: route to the in-car Google AI Assistant & Google Dictionary!
  return make('ASK_GOOGLE_AI', 'Assistente IA Google', 'Consultando...', text);
}

// ---------------------------------------------------------------------------
// Server-side Gemini + Google Search / Google Dictionary Client Call
// ---------------------------------------------------------------------------

export interface HiluxAiQueryPayload {
  query: string;
  history: Array<{ role: 'user' | 'assistant'; text: string }>;
  vehicleContext: {
    rpm: number;
    speed: number;
    engineTemp: number;
    fuelLevel: number;
    voltage: number;
    gear: string;
    acPower: boolean;
    acTemp: number;
    headlightsOn: boolean;
    fmFrequency: number;
    locationLabel: string | null;
  };
}

export interface HiluxAiResponsePayload {
  reply: string;
  sources: VoiceSourceLink[];
}

export async function queryHiluxGoogleAi(
  payload: HiluxAiQueryPayload
): Promise<HiluxAiResponsePayload> {
  const res = await fetch('/api/hilux-ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    reply?: string;
    sources?: VoiceSourceLink[];
    error?: string;
  };

  if (!res.ok) {
    throw new Error(data.error || `Erro ${res.status} ao consultar IA Google.`);
  }

  return {
    reply: (data.reply || '').trim() || 'Não encontrei resposta agora.',
    sources: Array.isArray(data.sources) ? data.sources : [],
  };
}

// ---------------------------------------------------------------------------
// Google Female Natural pt-BR Voice Selection ("Voz da mulher do Google")
// ---------------------------------------------------------------------------

const MALE_VOICE_TOKENS = [
  'daniel',
  'antonio',
  'antônio',
  'ricardo',
  'tiago',
  'felipe',
  'carlos',
  'paulo',
  'fabio',
  'fábio',
  'humberto',
  'julio',
  'júlio',
  'nicolau',
  'valerio',
  'valério',
  'male',
  'masculin',
  'homem',
];

const FEMALE_NATURAL_TOKENS = [
  'francisca',
  'thalita',
  'raquel',
  'luciana',
  'maria',
  'fernanda',
  'vitoria',
  'vitória',
  'camila',
  'leticia',
  'letícia',
  'heloisa',
  'heloísa',
  'yara',
  'brenda',
  'elza',
  'giovanna',
  'leila',
  'manuela',
  'female',
  'feminin',
  'mulher',
];

let cachedGoogleFemaleVoice: SpeechSynthesisVoice | null = null;

function isMaleVoice(nameLower: string): boolean {
  return MALE_VOICE_TOKENS.some((tok) => nameLower.includes(tok));
}

function scorePtBrFemaleVoice(v: SpeechSynthesisVoice): number {
  const lang = v.lang.toLowerCase().replace('_', '-');
  const name = v.name.toLowerCase();

  if (!lang.startsWith('pt')) return -1;

  let score = lang.startsWith('pt-br') ? 100 : 30;

  if (isMaleVoice(name)) {
    score -= 80;
  }

  // Highest priority: exact Google Portuguese (Brazil) natural female voice
  if (name.includes('google') && lang.startsWith('pt-br')) {
    score += 120;
  } else if (name.includes('google')) {
    score += 70;
  }

  // Neural / Natural female voices (e.g. Microsoft Francisca Online Natural, Apple Luciana)
  if (name.includes('natural') || name.includes('neural') || name.includes('wavenet')) {
    score += 45;
  }

  if (FEMALE_NATURAL_TOKENS.some((tok) => name.includes(tok))) {
    score += 35;
  }

  return score;
}

export function selectGoogleFemalePtBrVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return cachedGoogleFemaleVoice;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const v of voices) {
    const sc = scorePtBrFemaleVoice(v);
    if (sc > bestScore) {
      bestScore = sc;
      best = v;
    }
  }

  if (best) {
    cachedGoogleFemaleVoice = best;
  }
  return cachedGoogleFemaleVoice;
}

export function getActiveGoogleFemaleVoiceLabel(): string {
  const voice = selectGoogleFemalePtBrVoice();
  if (!voice) return 'Google Português do Brasil (Feminina Natural)';
  const lower = voice.name.toLowerCase();
  if (lower.includes('google')) {
    return `${voice.name} · Feminina Natural`;
  }
  return `${voice.name} (pt-BR Feminina)`;
}

export function initGoogleFemaleVoice(onVoiceReady?: (label: string) => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return () => {};
  }
  const update = () => {
    selectGoogleFemalePtBrVoice();
    onVoiceReady?.(getActiveGoogleFemaleVoiceLabel());
  };
  update();
  window.speechSynthesis.addEventListener?.('voiceschanged', update);
  return () => {
    window.speechSynthesis.removeEventListener?.('voiceschanged', update);
  };
}

/**
 * Natural human Google Female pt-BR spoken voice feedback.
 * Brief, calm, natural cadence — answers only what was asked.
 */
export function speakOfflinePtBr(text: string, enabled: boolean): void {
  if (!enabled || !text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.trim());
    utter.lang = 'pt-BR';
    utter.rate = 1.0;
    utter.pitch = 1.02;
    utter.volume = 1.0;
    const googleFemale = selectGoogleFemalePtBrVoice();
    if (googleFemale) {
      utter.voice = googleFemale;
    }
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore synthesis errors in restricted environments
  }
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: {
    resultIndex: number;
    results: {
      length: number;
      [idx: number]: {
        isFinal: boolean;
        [altIdx: number]: { transcript: string; confidence: number };
      };
    };
  }) => void) | null;
}

export function createBrowserSpeechRecognition(): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.lang = 'pt-BR';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  return rec;
}
