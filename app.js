// Dashboard del gestionale: legge il database dopo il login e disegna le pagine. È pensata per il telefono.
// Senza configurazione (config.js vuoto) mostra dati di esempio, e lo dice in alto.
const PIATTAFORME = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };
// Le sezioni (Ettore, 11/11: «faccio fatica a trovare quello che cerco»): sul telefono stanno in basso, e ognuna ha
// dentro le sue pagine. Ogni pagina ha un nome solo suo, e l'indirizzo è #sezione/pagina. Matteo, 25/11: l'AI gratuita
// fra le sezioni principali, non più in Altro.
const SEZIONI = [
  { id: 'oggi', nome: 'Oggi', icona: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>', pagine: [['oggi', 'Oggi']] },
  { id: 'video', nome: 'Video', icona: '<rect x="5.5" y="3" width="13" height="18" rx="2.5"/><path d="M10.5 9.2v5.6l4.6-2.8z"/>',
    pagine: [['uscite', 'In uscita'], ['fatti', 'Da far uscire'], ['risultati', 'Come sono andati']] },
  { id: 'numeri', nome: 'Numeri', icona: '<path d="M3.5 20h17M6.5 20v-7M12 20V5M17.5 20v-10"/>', pagine: [['app', 'App'], ['utenti', 'Utenti'], ['social', 'Social']] },
  { id: 'direttore', nome: 'Direttore', icona: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20.5c.8-4.2 3.5-6.3 7-6.3s6.2 2.1 7 6.3"/>',
    pagine: [['resoconti', 'Resoconti'], ['esperimenti', 'Esperimenti'], ['decisioni', 'Decisioni']] },
  { id: 'ai', nome: 'AI', icona: '<path d="M11 3.5l1.8 4.7 4.7 1.8-4.7 1.8L11 16.5l-1.8-4.7L4.5 10l4.7-1.8z"/><path d="M18 14.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
    pagine: [['gratuita', 'Gratuita'], ['pagamento', 'A pagamento']] },
  // Ettore, 25/11: i problemi aperti dell'app, una cartella per problema, con le richieste e una chat.
  { id: 'problemi', nome: 'Problemi', icona: '<path d="M12 4.2 3.2 19.5h17.6z"/><path d="M12 10.2v4.6M12 17.1v.4"/>', pagine: [['problemi', 'Problemi']] },
  { id: 'altro', nome: 'Altro', icona: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
    pagine: [['commenti', 'Commenti'], ['richieste', 'Richieste'], ['sistema', 'Sistema']] },
];
// Gli indirizzi di prima del rifacimento, per chi li ha salvati («Trend» non c'è più: non è mai stata costruita).
const VECCHIE = { coda: 'uscite', strategia: 'resoconti', trend: 'oggi', modelli: 'gratuita' };
const sezioneDi = (pagina) => SEZIONI.find((s) => s.pagine.some(([id]) => id === pagina));

// L'ultima pagina guardata in ogni sezione, ricordata su questo dispositivo: è solo una comodità.
function ricorda(sezione, pagina) { try { localStorage.setItem(`gestionale.pagina.${sezione}`, pagina); } catch { /* fa niente */ } }
function ricordata(sezione) {
  let p = null;
  try { p = localStorage.getItem(`gestionale.pagina.${sezione.id}`); } catch { /* fa niente */ }
  return sezione.pagine.some(([id]) => id === p) ? p : sezione.pagine[0][0];
}

// Da un indirizzo (#video, #video/fatti, #coda…) alla pagina da mostrare.
function paginaDa(hash) {
  const [primo, secondo] = hash.replace(/^#/, '').split('/');
  const sezione = SEZIONI.find((s) => s.id === primo);
  if (sezione) return sezione.pagine.some(([id]) => id === secondo) ? secondo : ricordata(sezione);
  const pagina = VECCHIE[primo] || primo;
  return sezioneDi(pagina) ? pagina : 'oggi';
}

// Le fonti come le chiama Apple nei report, in italiano come sul sito di App Store Connect.
const FONTI = { 'App Store search': "Ricerca sull'App Store", 'App Store browse': "Navigazione sull'App Store",
  'App referrer': "Link da un'altra app", 'Web referrer': 'Link da un sito', Unavailable: 'Non disponibile',
  'Institutional purchase': 'Acquisti istituzionali' };
const TASTI = { verifica: 'Verifica', suggerimento: 'Suggerimento', domanda: 'Domanda' };
// Le voci della domanda «Come hai conosciuto NoteGuide?» che l'app fa alla prima apertura (dal 10/11/2026).
const CONOSCIUTO = { instagram: 'Instagram', store: 'App Store', tiktok: 'TikTok', youtube: 'YouTube', passaparola: 'Passaparola', altro: 'Altro' };
// Le prime aperture dell'app, per apparecchio: un +1 anonimo per dispositivo (Ettore, 22/11/2026).
const APPARECCHI = { ipad: 'iPad', iphone: 'iPhone', 'android-tablet': 'Tablet Android', 'android-telefono': 'Telefono Android', computer: 'Computer' };
// Le chiusure improvvise dell'app (dal 23/11): contano quelle a schermo, cioè mentre la persona la stava usando.
const STATI_CHIUSURA = { a_schermo: 'A schermo', in_sottofondo: 'In sottofondo', non_si_sa: 'Non si sa' };
const nomiPaesi = new Intl.DisplayNames(['it'], { type: 'region' });
const nomePaese = (codice) => { try { return nomiPaesi.of(codice); } catch { return codice; } };

const fmtNumero = new Intl.NumberFormat('it-IT', { notation: 'compact', maximumFractionDigits: 1 });
const fmtIntero = new Intl.NumberFormat('it-IT');
const fmtEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
const fmtDollari = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol' });
const fmtDollariPiccoli = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'USD', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 3 });
const numero = (n) => (n == null ? '–' : fmtNumero.format(n));
const euro = (n) => (n == null ? '–' : fmtEuro.format(n));
// I ricavi Apple li dà in dollari («Proceeds in USD»): si mostrano così, senza cambi inventati.
const dollari = (n) => (n == null ? '–' : fmtDollari.format(n));
const giorno = (d) => new Date(d).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
const css = (nome) => getComputedStyle(document.documentElement).getPropertyValue(`--${nome}`).trim();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const isoGiorno = (d) => d.toISOString().slice(0, 10);
const giorniFa = (n) => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - n); return d; };
// Il giorno e l'ora come li vede chi guarda (le uscite di «oggi» e «domani» vanno con l'orologio del telefono).
const giornoQui = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const oraQui = (d) => new Date(d).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
const fraGiorni = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return giornoQui(d); };

function fa(quando) {
  const minuti = Math.round((Date.now() - new Date(quando)) / 60000);
  if (minuti < 60) return `${minuti} min fa`;
  if (minuti < 48 * 60) return `${Math.round(minuti / 60)} ore fa`;
  return `${Math.round(minuti / 1440)} giorni fa`;
}

function mediana(valori) {
  const v = [...valori].sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// ---------------------------------------------------------------- dati

// Dati di esempio, sempre uguali (generatore con seme fisso), per vedere la dashboard prima del collegamento.
function datiEsempio() {
  let seme = 7;
  const caso = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
  const appGiorni = [];
  for (let i = 60; i >= 2; i--) {
    const d = giorniFa(i);
    const crescita = 1 + (60 - i) / 45;
    const settimana = [0.9, 1, 1, 1.05, 1.1, 1.25, 1.2][d.getUTCDay()];
    const download = Math.round(18 * crescita * settimana * (0.8 + caso() * 0.4));
    appGiorni.push({ giorno: isoGiorno(d), download, sessioni: Math.round(download * 6.5 * (0.85 + caso() * 0.3)),
      dispositivi: Math.round(120 * crescita + caso() * 25), ricavi: +(download * 0.21 * (0.6 + caso() * 0.8)).toFixed(2),
      durata: Math.round(120 * crescita * 60 * (6 + caso() * 6)) });
  }
  const fonti = [['TikTok', 410], ['Instagram', 260], ['Ricerca App Store', 220], ['YouTube', 90], ['Altro', 60]]
    .map(([fonte, download]) => ({ fonte, download }));
  const paesi = [['Italia', 640], ['Stati Uniti', 180], ['Regno Unito', 70], ['Germania', 40]].map(([paese, download]) => ({ paese, download }));
  const follower = {};
  for (const [p, base, passo] of [['instagram', 180, 9], ['tiktok', 240, 16], ['youtube', 40, 3]]) {
    follower[p] = [];
    let f = base;
    for (let i = 30; i >= 0; i--) { f += Math.round(passo * (0.4 + caso() * 1.2)); follower[p].push([isoGiorno(giorniFa(i)), f]); }
  }
  const imbuto = [];
  for (let i = 14; i >= 0; i--) {
    const igVis = Math.round(2000 + caso() * 7000);
    imbuto.push({ giorno: isoGiorno(giorniFa(i)), igVis, igVisite: Math.round(igVis * (0.002 + caso() * 0.003)),
      igTocchi: Math.round(caso() * 4), daFuori: i < 2 ? null : Math.round(caso() * 5), ricerca: i < 2 ? null : Math.round(35 + caso() * 30),
      download: i < 2 ? null : Math.round(3 + caso() * 7) });
  }
  const temi = ['animali', 'sport', 'cucina', 'scienza', 'film', 'gaming'];
  const post = [];
  for (let i = 14; i >= 1; i--) {
    for (const p of Object.keys(PIATTAFORME)) {
      for (let k = 0; k < 3; k++) {
        const scala = { instagram: 900, tiktok: 1600, youtube: 500 }[p];
        post.push({ piattaforma: p, data: isoGiorno(giorniFa(i)), titolo: `Gancio ${temi[(i + k) % temi.length]} + Verifica`,
          vis: Math.round(scala * Math.exp((caso() - 0.5) * 2.2)) });
      }
    }
  }
  const ora = Date.now();
  return {
    esempio: true,
    aggiornato: new Date(ora),
    uso: [8, 7, 6, 5, 4, 3, 2, 1, 0].flatMap((i) => Array.from({ length: 40 }, (_, n) => ({ giorno: isoGiorno(giorniFa(i)),
      dispositivo: (n * 7919 + 104729).toString(16).padStart(8, '0').repeat(4),
      apparecchio: ['ipad', 'ipad', 'iphone', 'android-tablet', 'ipad', 'computer', 'android-telefono'][n % 7], dove: 'app',
      secondi: Math.round(30 + caso() ** 3 * 3600), sessioni: 1 + Math.floor(caso() * 5) })).filter(() => caso() > 0.3)),
    app: { giorni: appGiorni, fonti, paesi, imbuto },
    tasti: [3, 2, 1].flatMap((i) => [['verifica', 40], ['suggerimento', 12], ['domanda', 7]]
      .map(([tasto, n]) => ({ giorno: isoGiorno(giorniFa(i)), tasto, quanti: Math.round(n * (0.7 + caso() * 0.6)) }))),
    conosciuto: [3, 2, 1].flatMap((i) => [['instagram', 3], ['store', 3], ['tiktok', 1], ['youtube', 1], ['passaparola', 0], ['altro', 1]]
      .map(([voce, n]) => ({ giorno: isoGiorno(giorniFa(i)), voce, quanti: Math.round(n * (0.5 + caso())),
        testi: voce === 'altro' ? ['un volantino a scuola'] : [] }))),
    aperture: [3, 2, 1].flatMap((i) => [['ipad', true, 5], ['ipad', false, 8], ['iphone', true, 2], ['iphone', false, 1], ['android-tablet', true, 1]]
      .map(([apparecchio, nuovo, n]) => ({ giorno: isoGiorno(giorniFa(i)), apparecchio, dove: 'app', nuovo, quanti: Math.round(n * (0.5 + caso())) }))),
    chiusure: [['ipad', 'a_schermo', 'scrivo: penna', 2], ['ipad', 'in_sottofondo', '', 3], ['android-tablet', 'a_schermo', 'tele NxN', 1]]
      .map(([apparecchio, stato, faceva, quanti]) => ({ giorno: isoGiorno(giorniFa(0)), apparecchio, dove: 'app', stato, faceva, versione: '1.0', quanti, tele_max: 12 })),
    catenaGiorni: [2, 1, 0].flatMap((i) => [['flex', 'ok', 40, 0.014, 1100], ['standard', 'ok', 6, 0.004, 700], ['gemma', 'ok', 1, 0.0022, null], ['gemma', 'errore', i === 0 ? 1 : 0, 0, null]]
      .filter((x) => x[2]).map(([gradino, esito, quanti, costo_usd, primo]) => ({ giorno: isoGiorno(giorniFa(i)), gradino, esito, quanti, costo_usd,
        primo_medio_ms: primo, primo_max_ms: primo && primo * 3, durata_media_ms: 7000, flex_in_coda: gradino === 'standard' ? 2 : 0 }))),
    catenaRichieste: [
      { quando: new Date(ora - 4 * 60000).toISOString(), gradino: 'flex', esito: 'ok', primo_ms: 1000, durata_ms: 6800, costo_usd: 0.00035, flex_in_coda: false, passi: [{ g: 'flex', esito: 'ok', primo: 1000, ms: 6800 }] },
      { quando: new Date(ora - 30 * 60000).toISOString(), gradino: 'standard', esito: 'ok', primo_ms: 700, durata_ms: 17100, costo_usd: 0.00064, flex_in_coda: true,
        passi: [{ g: 'flex', esito: 'coda', ms: 10000, errore: 'Particle-1 (flex) in coda: nessuna risposta in 10 s' }, { g: 'standard', esito: 'ok', primo: 700, ms: 7100 }] },
    ],
    aiPagamento: [...Array(25)].flatMap((_, i) => {
      const g = isoGiorno(giorniFa(i)), a = 1 + (i * 7) % 4, b = i % 3 ? 1 : 0;
      return [{ giorno: g, voce: 'spesa', modello: '', persone: a + b, richieste: 4 * a + 2 * b, euro: 0.03 * a + 0.09 * b },
        { giorno: g, voce: 'modello', modello: 'claude-sonnet-5-5', persone: a, richieste: 4 * a, euro: 0.03 * a },
        ...(b ? [{ giorno: g, voce: 'modello', modello: 'claude-opus-5-5', persone: 1, richieste: 2, euro: 0.09 }] : []),
        ...(i % 6 === 2 ? [{ giorno: g, voce: 'ricarica', modello: '', persone: 1, richieste: 1, euro: 0.99 }] : [])];
    }).concat([['', 5, 0, 0], ['claude-sonnet-5-5', 4, 61, 1.12], ['claude-opus-5-5', 1, 16, 0.72]]
      .map(([modello, persone, richieste, euro]) => ({ giorno: isoGiorno(giorniFa(0)), voce: 'periodo', modello, persone, richieste, euro }))),
    credito: [['caricato', '', 5], ['speso', '', 0.82], ['oggi', '', 0.11], ['banco', 'PC-ETTORE', 0.04]]
      .map(([voce, pc, usd]) => ({ giorno: isoGiorno(giorniFa(0)), voce, pc, usd }))
      .concat([...Array(20)].flatMap((_, i) => [{ giorno: isoGiorno(giorniFa(i + 1)), voce: 'oggi', pc: '', usd: 0.05 + ((i * 37) % 11) / 100 },
        { giorno: isoGiorno(giorniFa(i + 1)), voce: 'banco', pc: 'PC-ETTORE', usd: i % 3 ? 0.02 : 0 }])),
    strategie: [
      { id: 2, alle: new Date(ora - 40 * 60000).toISOString(), svolta: true, pc: 'PC-ETTORE', riassunto: 'Apro «Gag dopo l\'app»: Mago tiene il 63% di visione. Spostati a domani due reel di stasera.',
        testo: '# Resoconto di esempio\n\n## In 3 righe\n- Apro un esperimento: **gag dopo l\'app**.\n- Gli animati restano il formato di base.\n- Due reel di stasera passano a domani: oggi ne sono già usciti quattro.\n\n## Che cosa ho fatto\n- Chiusi 12 avvisi già risolti.\n- Tre storie di studio in testa alla fila dell\'Animatore.' },
      { id: 1, alle: new Date(ora - 6 * 3600000).toISOString(), svolta: false, pc: 'PC-ETTORE', riassunto: 'Niente da cambiare: la fila è piena e le uscite di oggi sono a posto.',
        testo: '# Resoconto di esempio\n\nNiente da cambiare in questo giro.' },
    ],
    domande: [
      { id: 3, alle: new Date(ora - 50 * 60000).toISOString(), per: 'Ettore', stato: 'aperta', testo: 'Il tetto di 20 $ al giorno mi basta per tre giri: ne servirebbe un quarto la sera. Lo alziamo a 25?',
        perche: 'Il giro delle 22:30 è quello che sistema le uscite del giorno dopo.' },
    ],
    quaderno: [{ alle: new Date(ora - 40 * 60000).toISOString(), giro: 'esempio', pc: 'PC-ETTORE',
      testo: '- Da ricontrollare domani: il voto download di «Mago».\n- La fila dell\'Animatore regge fino a giovedì.' }],
    fila: [
      { id: 226, per: 'Chiunque', creata_alle: new Date(ora - 4 * 3600000).toISOString(), testo: 'NUOVO «La verifica di domani»: storia di studio, 25 secondi.' },
      { id: 227, per: 'Chiunque', creata_alle: new Date(ora - 3 * 3600000).toISOString(), testo: 'NUOVO «Il compagno di banco»: storia di studio con la battuta finale.' },
      { id: 229, per: 'Chiunque', creata_alle: new Date(ora - 2 * 3600000).toISOString(), testo: 'NUOVO «Guido e la parabola»: Guido spiega dove sta l\'errore.' },
    ],
    usciteOggi: [
      { piattaforma: 'instagram', quando: new Date(ora - 5 * 3600000).toISOString(), titolo: 'NoteGuide-razzo', url: '#' },
      { piattaforma: 'youtube', quando: new Date(ora - 5 * 3600000).toISOString(), titolo: 'NoteGuide-razzo', url: '#' },
      { piattaforma: 'instagram', quando: new Date(ora - 2 * 3600000).toISOString(), titolo: 'NoteGuide-torta', url: '#' },
    ],
    esperimenti: [
      { id: 2, creato_alle: new Date(ora - 40 * 60000).toISOString(), nome: 'Gag dopo l\'app', formato: 'animato 3D', piattaforma: 'instagram', cosa_cambia: 'storia', stato: 'in_corso',
        ipotesi: 'Una battuta dopo il segno rosso tiene la gente fino in fondo.', quota: '2 video su 10', come_si_giudica: 'punteggio sui primi 3-5 video maturi' },
      { id: 1, creato_alle: new Date(ora - 4 * 86400000).toISOString(), nome: 'Meme «Prof / Io»', formato: 'meme', piattaforma: 'tiktok', cosa_cambia: 'formato e grafica', stato: 'perso',
        ipotesi: 'Un meme fermo da 7 secondi costa poco e gira.', verdetto: 'punteggio 0,4 su 4 video', sicurezza: 'media', chiuso_alle: new Date(ora - 86400000).toISOString() },
    ],
    commenti: [
      { id: 2, alle: new Date(ora - 3 * 3600000).toISOString(), piattaforma: 'instagram', autore: 'giulia', commento: 'Does it work with geometry too?', bozza: null, tipo: 'domanda', stato: 'a_persona', motivo: 'non è nei fatti dell’app', post_url: '#' },
      { id: 1, alle: new Date(ora - 5 * 3600000).toISOString(), piattaforma: 'instagram', autore: 'luca', commento: '🔥🔥🔥 the cake', bozza: 'Grandpa survived, the cake did not 😅 Thanks!', tipo: 'complimento', stato: 'bozza', post_url: '#' },
    ],
    lezioni: [
      { id: 1, alle: new Date(ora - 86400000).toISOString(), testo: 'La visione media finisce sul segno rosso di NoteGuide.', contesto: 'animati, Instagram, novembre', numeri: '4 video su 5', sicurezza: 'media' },
    ],
    richieste: [
      { id: 2, da: 'Ettore', per: 'Matteo', stato: 'nuova', testo: 'Prova la ricerca del Ricercatore con «homework hack».', creata_alle: new Date(ora - 3 * 60000).toISOString() },
      { id: 1, da: 'Matteo', per: 'Ettore', stato: 'fatta', pc: 'PC-ETTORE', testo: 'Dimmi quanti video sono in coda.', creata_alle: new Date(ora - 50 * 60000).toISOString(),
        risposta: '**4 video in coda**, il prossimo esce alle 19:30 su Instagram.\n\n- Torta: TikTok 21:00\n- Palestra: YouTube domani 17:00' },
    ],
    follower,
    post,
    avvisi: [
      { alle: new Date(ora - 25 * 60000).toISOString(), livello: 'grave', fonte: 'tiktok', messaggio: 'Captcha nella pagina di caricamento: TikTok in pausa, serve un vostro controllo.' },
      { alle: new Date(ora - 5 * 3600000).toISOString(), livello: 'attenzione', fonte: 'instagram', messaggio: 'La chiave scade fra 6 giorni: il rinnovo automatico non è riuscito.' },
    ],
    decisioni: [
      { alle: new Date(ora - 20 * 60000).toISOString(), agente: 'programmatore', decisione: '«NoteGuide-scuolaquattrocinque» su Instagram: dalle 08/12 12:30 alle 08/12 07:30, esce appena pronto',
        motivo: 'È fra i video che escono appena pronti.', dati: {} },
      { alle: new Date(ora - 30 * 60000).toISOString(), agente: 'programmatore', decisione: 'Su Instagram escono appena pronti: noteguide-bivioamicaradicedue, noteguide-scuolasette, noteguide-scuoladodicidue',
        motivo: 'Parte 2 di una storia che corre: chi commenta la aspetta', dati: { appena_pronto: ['noteguide-bivioamicaradicedue', 'noteguide-scuolasette', 'noteguide-scuoladodicidue'] } },
      { alle: new Date(ora - 35 * 60000).toISOString(), agente: 'direttore', decisione: 'Giro del Direttore del 08/12 09:37: che cosa ha deciso',
        motivo: '- **Una storia della notte corre:** 15.904 visualizzazioni in 3 ore; le altre sono sotto 8.000.\n- **Ho chiesto la Parte 2:** esce appena pronta.\n- **La prova 101 resta aperta.**', dati: {} },
      { alle: new Date(ora - 40 * 60000).toISOString(), agente: 'direttore', decisione: 'Due reel di stasera spostati a domani.', motivo: 'Oggi su Instagram ne sono già usciti quattro: gli ultimi della giornata prendono meno visualizzazioni.' },
      { alle: new Date(ora - 2 * 3600000).toISOString(), agente: 'direttore', decisione: 'Questa settimana si provano le storie di studio.', motivo: 'Mancano dati sul formato: è la cosa su cui si sa di meno.' },
      { alle: new Date(ora - 26 * 3600000).toISOString(), agente: 'programmatore', decisione: 'Instagram alle 13 e alle 19.', motivo: 'Sono le ore in cui negli ultimi 14 giorni un PC era acceso.' },
      { alle: new Date(ora - 50 * 3600000).toISOString(), agente: 'revisore', decisione: 'Bocciato un video: testo con «illimitato».', motivo: "L'AI gratuita ha 15 usi al giorno." },
    ],
    capo: [0.5, 1, 1.5].map((h) => ({ alle: new Date(ora - h * 3600000).toISOString(), decisione: 'fila del render: prima nessuno (ordine di arrivo)', motivo: '' })),
    scout: [
      { alle: new Date(ora - 5 * 86400000).toISOString(), agente: 'scout', decisione: 'Scout AI: una proposta da guardare',
        motivo: 'Un modello nuovo fa come quello di oggi e costa circa un settimo.',
        dati: { resoconto: '# Scout AI di esempio\n\n## In 3 righe\n- **Un modello nuovo per l\'AI gratuita**: sul banco trova gli stessi errori.\n- Costa circa un settimo.\n- Le altre fasce restano come sono.\n\n## Che cosa ho controllato\nIl listino e il banco.',
          controllati: ['esempio/modello-a', 'esempio/modello-b'],
          proposte: [{ titolo: 'AI gratuita: un modello di esempio costa un settimo', fascia: 'gratuita', tasto: 'tutti', al_posto_di: 'cf/modello-di-oggi',
            modello: 'esempio/modello-nuovo', provato_sul_banco: true, perche: '46 errori su 47, nessun falso allarme.', prezzi: '0,03 centesimi a verifica contro 0,20.',
            privacy: 'Fornitore negli USA, non addestra sui dati.', fonti: ['https://example.com/prezzi'] }] } },
      { alle: new Date(ora - 12 * 86400000).toISOString(), agente: 'scout', decisione: 'Scout AI: controllato, nessuna novità', motivo: 'I modelli di oggi restano i migliori.', dati: {} },
      { alle: new Date(ora - 6 * 86400000).toISOString(), agente: 'scout', decisione: 'Scout AI del 19/11 (a pagamento): controllato, nessuna novità', motivo: 'Le fasce a pagamento restano le migliori per quello che costano.',
        dati: { modo: 'pagamento', controllati: ['esempio/modello-caro'], resoconto: '# Scout AI di esempio\n\n## In 3 righe\nControllato, nessuna novità: i prezzi non sono cambiati.' } },
    ],
    pc: [
      { id: 'PC-ETTORE', persona: 'Ettore', ultimo_battito: new Date(ora - 4 * 60000).toISOString(),
        info: { crediti: { cinque_ore: 0.42, sblocco_cinque_ore: new Date(ora + 100 * 60000).toISOString(), settimana: 0.18,
          sblocco_settimana: new Date(ora + 2 * 86400000).toISOString() } } },
      { id: 'PC-MATTEO', persona: 'Matteo', ultimo_battito: new Date(ora - 9 * 3600000).toISOString() },
    ],
    attivi: [
      { agente: 'animatore', pc: 'PC-ETTORE', da: new Date(ora - 95 * 60000).toISOString(), cosa: 'Richiesta 108: video animato nuovo, dalla storia alla coda' },
      { agente: 'animatore', pc: 'PC-ETTORE', da: new Date(ora - 12 * 60000).toISOString(), cosa: 'Richiesta 111: «La piscina», esperimento 1' },
      { agente: 'direttore', pc: 'PC-ETTORE', da: new Date(ora - 2 * 60000).toISOString(), cosa: 'Giro delle 16:50' },
    ],
    coda: [['NoteGuide-esempio', 1.5, ['instagram', 'youtube']], ['NoteGuide-esempio', 3, ['tiktok']], ['NoteGuide-ponte', 20, ['instagram', 'youtube']],
      ['NoteGuide-mago', 26, ['instagram']]].map(([titolo, fraOre, social]) => (
      { titolo, copertina: null, url: null, uscite: social.map((p) => (
        { piattaforma: p, stato: 'programmata', quando: new Date(ora + fraOre * 3600000).toISOString(),
          didascalia: 'Wait for it… 🚀\n\nWrite it by hand, tap Check and NoteGuide shows you exactly where the mistake is.\n\n#math #noteguide' })) })),
    video: [
      { titolo: 'NoteGuide-esempio', stato: 'in_coda', creato: new Date(ora - 5 * 3600000).toISOString(), copertina: null, url: null,
        uscite: [{ piattaforma: 'instagram', stato: 'programmata', quando: new Date(ora + 3 * 3600000).toISOString(), url: null, vis: null }] },
      { titolo: 'NoteGuide-razzo', stato: 'uscito', creato: new Date(ora - 3 * 86400000).toISOString(), copertina: null, url: null,
        uscite: ['instagram', 'tiktok', 'youtube'].map((p, i) => (
          { piattaforma: p, stato: 'pubblicata', quando: new Date(ora - 2 * 86400000).toISOString(), url: '#', vis: [1400, 320, 85][i] })) },
      { titolo: 'NoteGuide-meme', stato: 'bocciato', creato: new Date(ora - 4 * 86400000).toISOString(), copertina: null, url: null, uscite: [] },
    ],
    // Problemi inventati: quelli veri stanno solo nel database, dietro il login.
    email: 'ettore@example.com',
    membri: [{ email: 'ettore@example.com', nome: 'Ettore' }, { email: 'matteo@example.com', nome: 'Matteo' }],
    problemiMancano: false,
    problemi: [
      { id: 'A1', area: 'I quaderni', gravita: 1, stato: 'corretto, in prova', aperto: true, posto: 1, titolo: 'Esempio: una copertina resta bianca',
        descrizione: 'Questo è un problema inventato, per far vedere com’è fatta la pagina. Dopo aver cambiato colore a un quaderno, a volte la copertina resta bianca finché non si riapre l’app.',
        richieste: [{ id: 'A1.1', a: 'Ettore', testo: 'Dire sì alla pubblicazione per tutti.' }, { id: 'A1.2', a: 'Ettore e Matteo', testo: 'Provarlo sul proprio tablet.' }],
        prossimo_passo: 'Pubblicare la correzione.', aggiornato_alle: new Date(ora - 2 * 3600000).toISOString() },
      { id: 'C2', area: 'Server e soldi', gravita: 2, stato: 'da decidere', aperto: true, posto: 2, titolo: 'Esempio: quanto spendere per le prove',
        descrizione: 'Un altro problema inventato, con una decisione da prendere.',
        richieste: [{ id: 'C2.1', a: 'Matteo', testo: 'Dire un tetto di spesa.' }], prossimo_passo: '', aggiornato_alle: new Date(ora - 26 * 3600000).toISOString() },
      { id: 'D4', area: 'Sicurezza della pagina', gravita: 4, stato: 'aperto', aperto: true, posto: 3, titolo: 'Esempio: una scritta va a capo male sul telefono',
        descrizione: 'Un problema piccolo e inventato, senza richieste.', richieste: [], prossimo_passo: 'Nelle fondamenta.', aggiornato_alle: new Date(ora - 50 * 3600000).toISOString() },
      { id: 'B3', area: 'Aggiornamenti', gravita: 3, stato: 'aperto', aperto: false, posto: 4, titolo: 'Esempio: un problema già risolto', descrizione: '', richieste: [],
        prossimo_passo: '', aggiornato_alle: new Date(ora - 80 * 3600000).toISOString(), chiuso_alle: new Date(ora - 30 * 3600000).toISOString() },
    ],
    messaggiProblemi: [
      { id: 1, problema: 'A1', da: 'Ettore', testo: 'Ma succede anche sul telefono?', richiesta: null, alle: new Date(ora - 5 * 3600000).toISOString(), letto_alle: new Date(ora - 4 * 3600000).toISOString(), risposto_alle: new Date(ora - 4 * 3600000).toISOString() },
      { id: 2, problema: 'A1', da: 'Claude', testo: 'No: **solo sul tablet**, e solo dopo aver cambiato colore.', richiesta: null, alle: new Date(ora - 4 * 3600000).toISOString(), letto_alle: null, risposto_alle: null },
      { id: 3, problema: 'A1', da: 'Matteo', testo: 'Fatto: Provarlo sul proprio tablet.', richiesta: 'A1.2', alle: new Date(ora - 40 * 60000).toISOString(), letto_alle: null, risposto_alle: null },
      { id: 4, problema: 'C2', da: 'Claude', testo: 'Mi serve un numero entro venerdì.', richiesta: null, alle: new Date(ora - 20 * 3600000).toISOString(), letto_alle: null, risposto_alle: null },
    ],
    interruttori: ['direttore', 'tutto', 'pubblicazione', 'risposte', 'dm', 'tiktok'].map((nome) => (
      { nome, attivo: nome !== 'tiktok', motivo: nome === 'tiktok' ? 'captcha' : null, cambiato_alle: new Date(ora - 25 * 60000).toISOString() })),
  };
}

// Supabase dà al massimo 1.000 righe per richiesta. Le tabelle che crescono ogni giorno si leggono a pagine, fino in
// fondo: il 10/11 le letture dei post erano 1.807 e la pagina si fermava alla millesima, cioè al 7 novembre.
// `domanda` costruisce la richiesta da capo a ogni pagina, con un ordine che non cambia (la chiave della tabella) e
// con `count: 'exact'`, che dice quante righe sono in tutto.
const PAGINA = 1000;
async function tutte(domanda) {
  const righe = [];
  for (;;) {
    const { data, error, count } = await domanda().range(righe.length, righe.length + PAGINA - 1);
    if (error) return { data: null, error };
    righe.push(...data);
    const finite = count != null ? righe.length >= count : data.length < PAGINA;
    if (!data.length || finite) return { data: righe, error: null };
  }
}

async function datiVeri(sb) {
  // Il tempo d'uso per dispositivo si legge a parte: se la tabella non c'è ancora, il resto si vede lo stesso.
  // Tutto, dal primo giorno (30/11): la pagina Utenti conta giorni, giorni di fila e tempo di ogni dispositivo da sempre.
  const usoInArrivo = tutte(() => sb.from('sessioni_app').select('giorno,dispositivo,apparecchio,dove,secondi,sessioni', { count: 'exact' })
    .order('giorno').order('dispositivo')).then((r) => r.data || [], () => []);
  const problemiInArrivo = leggiProblemi(sb);
  const da = isoGiorno(giorniFa(90));
  const conta = { count: 'exact' };
  const risposte = await Promise.all([
    tutte(() => sb.from('metriche_app').select('giorno,store,metrica,dimensione,valore', conta).gte('giorno', da)
      .order('giorno').order('store').order('metrica').order('dimensione')),
    tutte(() => sb.from('metriche_account').select('giorno,piattaforma,valore', conta).eq('metrica', 'follower').gte('giorno', da)
      .order('giorno').order('piattaforma')),
    // Ettore, 3/12: la pagina ci metteva troppo ad aprirsi. Delle letture dei post serve solo l'ultima di ogni post:
    // prima si leggevano tutte (23.316 righe, 24 pagine una dopo l'altra), ora viene solo l'ultima, insieme al post.
    tutte(() => sb.from('pubblicazioni').select('id,piattaforma,url,pubblicata_alle,didascalia,video(titolo),metriche_post(visualizzazioni)', conta)
      .eq('stato', 'pubblicata').gte('pubblicata_alle', da).order('pubblicata_alle').order('id')
      .order('rilevate_alle', { referencedTable: 'metriche_post', ascending: false }).limit(1, { referencedTable: 'metriche_post' })),
    sb.from('avvisi').select('*').is('risolto_alle', null).order('alle', { ascending: false }).limit(60),
    sb.from('decisioni').select('*').not('agente', 'in', '(capo,scout)').order('alle', { ascending: false }).limit(100),
    sb.from('pc').select('*').order('ultimo_battito', { ascending: false }),
    sb.from('interruttori').select('*').order('nome'),
    sb.from('pubblicazioni').select('piattaforma,stato,programmata_per,didascalia,video_id,video(titolo,anteprima,note,variabili,pubblicazioni(stato))')
      .in('stato', ['in_corso', 'programmata']).order('programmata_per'),
    tutte(() => sb.from('tasti_app').select('giorno,tasto,quanti', conta).gte('giorno', da).order('giorno').order('tasto')),
    sb.from('richieste').select('*').order('creata_alle', { ascending: false }).limit(30),
    sb.from('strategie').select('*').order('alle', { ascending: false }).limit(15),
    sb.from('esperimenti').select('*').order('creato_alle', { ascending: false }).limit(100),
    sb.from('lezioni').select('*').order('alle', { ascending: false }).limit(50),
    sb.from('risposte_commenti').select('*').order('alle', { ascending: false }).limit(300),
    sb.from('video').select('titolo,stato,anteprima,creato_alle,note,pubblicazioni(id,piattaforma,stato,url,programmata_per,pubblicata_alle)')
      .order('creato_alle', { ascending: false }).limit(60),
    sb.from('metriche_account').select('giorno,metrica,valore').eq('piattaforma', 'instagram')
      .in('metrica', ['visualizzazioni', 'visite_profilo', 'tocchi_link']).gte('giorno', isoGiorno(giorniFa(30))),
    sb.from('richieste').select('id,agente,per,pc,iniziata_alle,minuti,testo').eq('stato', 'in_corso'),
    sb.from('turni').select('lavoro,slot,pc,preso_alle').is('finito_alle', null).gt('scade_alle', new Date().toISOString())
      .like('lavoro', 'agente_%'),
    // Il Direttore: le domande ancora aperte, l'ultima pagina del suo quaderno e la fila dell'Animatore (va per
    // `creata_alle`, come la prende il gestionale).
    sb.from('domande').select('*').eq('stato', 'aperta').order('alle'),
    sb.from('quaderno').select('*').order('alle', { ascending: false }).limit(1),
    sb.from('richieste').select('id,per,testo,creata_alle').eq('stato', 'nuova').eq('agente', 'animatore').order('creata_alle').limit(30),
    tutte(() => sb.from('conosciuto_app').select('giorno,voce,quanti,testi', conta).order('giorno').order('voce')),
    tutte(() => sb.from('aperture_app').select('giorno,apparecchio,dove,nuovo,quanti', conta).order('giorno')),
    // Matteo, 22/11: le decisioni del Capo a parte (una ogni mezz'ora) e i giri dello Scout AI per la pagina Modelli AI.
    sb.from('decisioni').select('alle,decisione,motivo').eq('agente', 'capo').order('alle', { ascending: false }).limit(15),
    sb.from('decisioni').select('*').eq('agente', 'scout').order('alle', { ascending: false }).limit(12),
    // Ettore, 23/11: il credito OpenRouter (quaderno e banco dello Scout), le righe degli ultimi giorni.
    tutte(() => sb.from('chiusure_app').select('giorno,apparecchio,dove,stato,faceva,versione,quanti,tele_max', conta).gte('giorno', da).order('giorno')),
    // Matteo, 15/12: 30 giorni, per l'istogramma della spesa AI giorno per giorno.
    sb.from('credito_openrouter').select('giorno,voce,pc,usd').gte('giorno', isoGiorno(giorniFa(30))).order('giorno'),
    // Matteo, 24/11: la catena dell'AI gratuita (flex → standard → Gemma), per giorno e le ultime richieste.
    sb.from('catena_ai_giorni').select('*').gte('giorno', isoGiorno(giorniFa(14))).order('giorno'),
    sb.from('catena_ai_richieste').select('*').order('quando', { ascending: false }).limit(30),
    // Matteo, 25/11: i download totali dell'app, da sempre (una riga per giorno e store, senza dimensione).
    tutte(() => sb.from('metriche_app').select('giorno,store,valore', conta).eq('metrica', 'download').eq('dimensione', '').order('giorno').order('store')),
    // Matteo, 22/12: l'AI a pagamento dell'app (spesa, modelli, ricariche), 60 giorni.
    tutte(() => sb.from('ai_pagamento').select('giorno,voce,modello,persone,richieste,euro', conta).gte('giorno', isoGiorno(giorniFa(60))).order('giorno')),
  ]);
  const errore = risposte.find((r) => r.error);
  if (errore) throw new Error(errore.error.message);
  const [metriche, account, pubblicazioni, avvisi, decisioni, pc, interruttori, inCoda, tasti, richieste, strategie, esperimenti, lezioni, commenti, video, profiloIg, inCorso, turniAperti, domande, quaderno, fila, conosciuto, aperture, capo, scout, chiusure, credito, catenaGiorni, catenaRichieste, downloadTutti, aiPagamento] = risposte.map((r) => r.data);

  const perGiorno = new Map();
  const fonti = new Map();
  const campagne = new Map();
  const paesi = new Map();
  const nomiMetriche = { download: 'download', sessioni: 'sessioni', dispositivi: 'dispositivi', ricavi_usd: 'ricavi', durata_sessioni_s: 'durata' };
  for (const m of metriche) {
    for (const [prefisso, mappa] of [['fonte:', fonti], ['campagna:', campagne], ['paese:', paesi]]) {
      if (m.metrica === 'download' && m.dimensione.startsWith(prefisso)) {
        const k = m.dimensione.slice(prefisso.length);
        mappa.set(k, (mappa.get(k) || 0) + Number(m.valore));
      }
    }
    if (m.dimensione) continue;
    const g = perGiorno.get(m.giorno) || { giorno: m.giorno, download: 0, sessioni: 0, dispositivi: 0, ricavi: 0, durata: 0 };
    if (nomiMetriche[m.metrica]) g[nomiMetriche[m.metrica]] += Number(m.valore);
    perGiorno.set(m.giorno, g);
  }
  const follower = {};
  for (const a of account) (follower[a.piattaforma] ||= []).push([a.giorno, Number(a.valore)]);
  const ultimaVista = new Map();
  const imbuto = imbutoDai(metriche, profiloIg);
  for (const p of pubblicazioni) {
    const ultima = p.metriche_post?.[0];
    if (ultima) ultimaVista.set(p.id, Number(ultima.visualizzazioni));
  }
  const post = pubblicazioni.map((p) => ({ piattaforma: p.piattaforma, data: p.pubblicata_alle.slice(0, 10), url: p.url,
    titolo: p.video?.titolo || p.didascalia?.slice(0, 70) || 'Video senza titolo', vis: ultimaVista.get(p.id) ?? null })).filter((p) => p.vis != null);

  const uso = await usoInArrivo;
  return {
    uso,
    ...await problemiInArrivo,
    esempio: false,
    aggiornato: new Date(),
    // Se nelle bio ci sono i link con la campagna, si vede da quale piattaforma arrivano i download.
    app: { giorni: [...perGiorno.values()].sort((a, b) => a.giorno.localeCompare(b.giorno)),
      fonti: [...(campagne.size ? campagne : fonti)].map(([fonte, download]) => ({ fonte: FONTI[fonte] || fonte, download }))
        .filter((f) => f.download > 0).sort((a, b) => b.download - a.download),
      paesi: [...paesi].map(([codice, download]) => ({ paese: nomePaese(codice), download })).sort((a, b) => b.download - a.download),
      imbuto },
    downloadTotali: { quanti: downloadTutti.reduce((s, x) => s + Number(x.valore), 0), dal: downloadTutti[0]?.giorno },
    follower, post, avvisi, decisioni, pc, interruttori, tasti, richieste, strategie, esperimenti, lezioni, commenti,
    domande, quaderno, fila, conosciuto, aperture, capo, scout, chiusure, credito, catenaGiorni, catenaRichieste, aiPagamento,
    // Quello che è già uscito oggi, anche se i suoi numeri non sono ancora stati letti.
    usciteOggi: pubblicazioni.filter((p) => giornoQui(p.pubblicata_alle) === giornoQui(new Date())).map((p) => ({ piattaforma: p.piattaforma,
      quando: p.pubblicata_alle, url: p.url, titolo: p.video?.titolo || p.didascalia?.slice(0, 70) || 'Video senza titolo' })),
    attivi: agentiAttivi(inCorso, turniAperti),
    video: video.map((v) => ({ titolo: v.titolo || 'Video senza titolo', stato: v.stato, creato: v.creato_alle,
      copertina: v.anteprima, url: v.note?.url_video,
      uscite: v.pubblicazioni.map((p) => ({ piattaforma: p.piattaforma, stato: p.stato, quando: p.pubblicata_alle || p.programmata_per,
        url: p.url, vis: ultimaVista.get(p.id) ?? null })) })),
    coda: raggruppaCoda(inCoda.map((p) => ({ piattaforma: p.piattaforma, stato: p.stato, quando: p.programmata_per, didascalia: p.didascalia,
      video: p.video_id, titolo: p.video?.titolo, copertina: p.video?.anteprima, url: p.video?.note?.url_video,
      uscito: (p.video?.pubblicazioni || []).some((x) => x.stato === 'pubblicata'),
      esperimento: p.video?.variabili?.esperimento ?? null, materia: p.video?.variabili?.materia || '' }))),
  };
}

// Una scheda per video: le sue uscite (piattaforma, ora, descrizione), il video da guardare e la copertina.
function raggruppaCoda(righe) {
  const perVideo = new Map();
  for (const r of righe) {
    const v = perVideo.get(r.video) || { titolo: r.titolo || 'Video senza titolo', copertina: r.copertina, url: r.url, uscito: r.uscito,
      esperimento: r.esperimento, materia: r.materia, uscite: [] };
    v.uscite.push({ piattaforma: r.piattaforma, stato: r.stato, quando: r.quando, didascalia: r.didascalia });
    perVideo.set(r.video, v);
  }
  return [...perVideo.values()].map((v) => ({ ...v, uscite: primaInstagram(v.uscite) })).sort(ordineInstagram);
}

// Ettore, 23/11: «la priorità sia data a quelli su Instagram». Prima i video con un'uscita su Instagram, in ordine di
// ora su Instagram; poi gli altri, in ordine di prima uscita. Dentro ogni video, Instagram in cima.
const primaInstagram = (uscite) => [...uscite].sort((a, b) => (b.piattaforma === 'instagram') - (a.piattaforma === 'instagram')
  || String(a.quando || '9999').localeCompare(String(b.quando || '9999')));
function ordineInstagram(a, b) {
  const ig = (v) => v.uscite.filter((u) => u.piattaforma === 'instagram').map((u) => u.quando || '9999').sort()[0];
  const prima = (v) => v.uscite.map((u) => u.quando || '9999').sort()[0] || '9999';
  if (!!ig(a) !== !!ig(b)) return ig(a) ? -1 : 1;
  return (ig(a) || prima(a)).localeCompare(ig(b) || prima(b));
}

// ---------------------------------------------------------------- grafici

const grafici = new Set();

function base() {
  return {
    animation: false,
    textStyle: { fontFamily: '"Instrument Sans", system-ui, -apple-system, "Segoe UI", sans-serif' },
    tooltip: { backgroundColor: css('superficie'), borderColor: css('bordo'), textStyle: { color: css('testo'), fontSize: 13 } },
    xAxis: { axisLine: { lineStyle: { color: css('asse') } }, axisTick: { show: false }, axisLabel: { color: css('muto'), hideOverlap: true }, splitLine: { show: false } },
    yAxis: { axisLine: { show: false }, axisLabel: { color: css('muto') }, splitLine: { lineStyle: { color: css('griglia'), width: 1 } } },
  };
}

// Sul telefono una data sì e una no sull'asse, perché le etichette non si tocchino.
const etichetteDate = (el) => (v, i) => (el.clientWidth < 500 && i % 2 ? '' : giorno(v));

function disegna(el, opzioni) {
  const g = echarts.init(el, null, { renderer: 'svg' });
  g.setOption(opzioni);
  grafici.add(g);
}

// Conteggi da zero; i follower con la scala stretta, perché conta la crescita.
function linee(el, serie, formato = numero, daZero = true) {
  const b = base();
  disegna(el, {
    ...b,
    grid: { left: 4, right: serie.length > 1 ? 74 : 16, top: 12, bottom: 4, containLabel: true },
    tooltip: { ...b.tooltip, trigger: 'axis', axisPointer: { type: 'line', lineStyle: { color: css('asse') } }, valueFormatter: formato },
    xAxis: { ...b.xAxis, type: 'time', axisLabel: { ...b.xAxis.axisLabel, formatter: etichetteDate(el) } },
    yAxis: { ...b.yAxis, type: 'value', scale: !daZero, axisLabel: { ...b.yAxis.axisLabel, formatter: (v) => formato(v) } },
    series: serie.map((s) => ({
      name: s.nome, type: 'line', data: s.punti, showSymbol: false, symbolSize: 8, connectNulls: false,
      lineStyle: { width: 2, color: s.colore, cap: 'round', join: 'round' },
      itemStyle: { color: s.colore, borderColor: css('superficie'), borderWidth: 2 },
      endLabel: serie.length > 1 ? { show: true, formatter: s.nome, color: css('testo-2'), fontSize: 12 } : undefined,
      emphasis: { focus: 'series' },
      ...s.extra,
    })),
  });
}

// Colonne una sopra l'altra per giorno (una serie per piattaforma), con il bordo del fondo a staccare i pezzi.
function pile(el, giorni, serie, formato = numero) {
  const b = base();
  disegna(el, {
    ...b,
    grid: { left: 4, right: 8, top: 12, bottom: 4, containLabel: true },
    tooltip: { ...b.tooltip, trigger: 'axis', axisPointer: { type: 'shadow', shadowStyle: { color: css('griglia') } }, valueFormatter: formato },
    xAxis: { ...b.xAxis, type: 'category', data: giorni, axisLabel: { ...b.xAxis.axisLabel, formatter: etichetteDate(el) } },
    yAxis: { ...b.yAxis, type: 'value', axisLabel: { ...b.yAxis.axisLabel, formatter: (v) => formato(v) } },
    series: serie.map((s, i) => ({ name: s.nome, type: 'bar', stack: 'tot', data: s.valori, barMaxWidth: 24,
      itemStyle: { color: s.colore, borderColor: css('superficie'), borderWidth: 2,
        borderRadius: i === serie.length - 1 ? [4, 4, 0, 0] : 0 } })),
  });
}

// Valore in cima a ogni barra, oppure solo sull'ultima quando le barre sono tante e le etichette si toccano.
function colonne(el, categorie, valori, colore, formato = numero, orizzontali = false, soloUltima = false) {
  const b = base();
  const asseCategorie = { ...b.xAxis, type: 'category', data: categorie };
  const asseValori = { ...b.yAxis, type: 'value', axisLabel: { ...b.yAxis.axisLabel, formatter: (v) => formato(v) } };
  disegna(el, {
    ...b,
    grid: { left: 4, right: orizzontali ? 48 : 8, top: 18, bottom: 4, containLabel: true },
    tooltip: { ...b.tooltip, trigger: 'item', valueFormatter: formato },
    xAxis: orizzontali ? { ...asseValori, splitLine: { show: false }, axisLabel: { show: false } } : asseCategorie,
    yAxis: orizzontali ? { ...asseCategorie, inverse: true, axisLine: { show: false }, splitLine: { show: false } } : asseValori,
    series: [{ type: 'bar', data: valori, barMaxWidth: 24, itemStyle: { color: colore, borderRadius: orizzontali ? [0, 4, 4, 0] : [4, 4, 0, 0] },
      label: { show: true, position: orizzontali ? 'right' : 'top', color: css('testo-2'), fontSize: 12,
        formatter: (p) => (!soloUltima || p.dataIndex === valori.length - 1 ? formato(p.value) : '') } }],
  });
}

// Un punto per video: quante volte ha fatto la mediana della sua piattaforma (1 = nella media).
function punteggi(el, post) {
  const b = base();
  const serie = Object.entries(PIATTAFORME).map(([p, nome]) => ({
    name: nome, type: 'scatter', symbolSize: 9,
    itemStyle: { color: css(p), borderColor: css('superficie'), borderWidth: 2 },
    data: post.filter((x) => x.piattaforma === p).map((x) => ({ value: [x.data, x.punteggio], titolo: x.titolo, vis: x.vis })),
  }));
  serie[0].markLine = { silent: true, symbol: 'none', lineStyle: { color: css('asse'), type: 'dashed' },
    label: { formatter: 'mediana', color: css('muto'), position: 'insideEndTop' }, data: [{ yAxis: 1 }] };
  disegna(el, {
    ...b,
    grid: { left: 4, right: 16, top: 16, bottom: 4, containLabel: true },
    tooltip: { ...b.tooltip, trigger: 'item', formatter: (p) => `${esc(p.data.titolo)}<br>${p.seriesName}, ${giorno(p.data.value[0])}<br>`
      + `${fmtIntero.format(p.data.vis)} visualizzazioni · ${p.data.value[1].toFixed(1).replace('.', ',')}× la mediana` },
    xAxis: { ...b.xAxis, type: 'time', axisLabel: { ...b.xAxis.axisLabel, formatter: etichetteDate(el) } },
    yAxis: { ...b.yAxis, type: 'log', logBase: 2, axisLabel: { ...b.yAxis.axisLabel, formatter: (v) => `${String(v).replace('.', ',')}×` } },
    series: serie,
  });
}

// ---------------------------------------------------------------- pagine

const legenda = (voci) => `<div class="legenda">${voci.map(([nome, colore]) => `<span><i style="background:${colore}"></i>${esc(nome)}</span>`).join('')}</div>`;

function tabella(intestazioni, righe) {
  return `<div class="tabella-scorre"><table><thead><tr>${intestazioni.map(([t, n]) => `<th${n ? ' class="num"' : ''}>${esc(t)}</th>`).join('')}</tr></thead>`
    + `<tbody>${righe.map((r) => `<tr>${r.map((c, i) => `<td${intestazioni[i][1] ? ' class="num"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// Una scheda con grafico e, a richiesta, la stessa cosa in tabella.
function schedaGrafico(id, titolo, sotto, extra = '', spiega = '') {
  return `<section class="scheda"><div class="scheda-testa"><div><h2>${esc(titolo)}</h2><p class="sotto">${esc(sotto)}</p></div>`
    + `<button class="bottone-tabella" data-tabella="${id}" aria-pressed="false">Tabella</button></div>`
    + `${spiega ? `<details class="spiega"><summary>Come si legge</summary><p>${esc(spiega)}</p></details>` : ''}${extra}`
    + `<div id="g-${id}" class="grafico" role="img" aria-label="${esc(titolo)}"></div><div id="t-${id}" hidden></div></section>`;
}

// Matteo, 25/11: «da telefono più cliccabile». Ogni cosa è una scheda corta (titolo, una riga, un numero a destra);
// si tocca e si apre il dettaglio. Quelle aperte restano aperte quando la pagina si rilegge o si torna indietro.
const aperte = new Set();
function apri(id, titolo, riga, valore, dentro, classe = '') {
  return `<details class="apri${classe ? ` ${classe}` : ''}" data-apri="${esc(id)}"${aperte.has(id) ? ' open' : ''}><summary>`
    + `<span class="apri-testa"><span class="apri-titolo">${titolo}</span>${riga ? `<span class="apri-riga">${riga}</span>` : ''}</span>`
    + `${valore != null && valore !== '' ? `<span class="apri-valore">${valore}</span>` : ''}</summary><div class="apri-dentro">${dentro}</div></details>`;
}
// Un grafico dentro una scheda corta: il grafico si disegna subito e si rimisura quando la scheda si apre.
function graficoCorto(id, titolo, riga, valore, sotto = '', extra = '', spiega = '') {
  const dentro = `<div class="apri-barra"><p class="sotto">${esc(sotto)}</p><button class="bottone-tabella" data-tabella="${id}" aria-pressed="false">Tabella</button></div>`
    + `${spiega ? `<details class="spiega"><summary>Come si legge</summary><p>${esc(spiega)}</p></details>` : ''}${extra}`
    + `<div id="g-${id}" class="grafico" role="img" aria-label="${esc(titolo)}"></div><div id="t-${id}" hidden></div>`;
  return apri(`grafico-${id}`, esc(titolo), esc(riga), valore, dentro);
}
document.addEventListener('toggle', (e) => {
  const x = e.target;
  if (!x.dataset?.apri) return;
  if (x.open) aperte.add(x.dataset.apri); else aperte.delete(x.dataset.apri);
  if (x.open) x.querySelectorAll('.grafico').forEach((el) => echarts.getInstanceByDom(el)?.resize());
}, true);
const titoloSezione = (testo, nota = '') => `<h2 class="titolo-sezione">${esc(testo)}${nota ? ` <span class="quando">${esc(nota)}</span>` : ''}</h2>`;
const tessera = (etichetta, valore, delta = '') => `<section class="scheda tessera"><div class="etichetta">${etichetta}</div><div class="valore">${valore}</div>${delta ? `<div class="delta">${delta}</div>` : ''}</section>`;

function statoAvviso(livello) {
  const nome = { info: 'Info', attenzione: 'Attenzione', grave: 'Grave' }[livello] || livello;
  return `<span class="stato ${livello === 'info' ? 'bene' : esc(livello)}">${esc(nome)}</span>`;
}

// ------------------------------------------------------------- Oggi
// La pagina che si apre per prima, pensata per il telefono (Ettore, 11/11): in cima quello che c'è da guardare, poi
// che cosa esce oggi e domani, che cosa ha fatto il Direttore, chi sta lavorando e i numeri.

// Domande aperte del Direttore e avvisi: prima le domande, poi i gravi, poi il resto. Le prime cinque in vista.
function daGuardare(d) {
  const domande = (d.domande || []).map((q) => `<li><span class="tipo">Domanda${q.per && q.per !== 'tutti' ? ` per ${esc(q.per)}` : ''}</span><span class="quando">${fa(q.alle)}</span>`
    + `<div>${mdRiga(q.testo)}</div>${q.perche ? `<div class="motivo">${mdRiga(q.perche)}</div>` : ''}`
    + '<div class="quando">Si risponde dalla chat con Claude, non da qui.</div></li>');
  const peso = { grave: 0, attenzione: 1 };
  const nome = { grave: 'Grave', attenzione: 'Attenzione', info: 'Nota' };
  const avvisi = [...d.avvisi].sort((a, b) => (peso[a.livello] ?? 2) - (peso[b.livello] ?? 2))
    .map((a) => `<li><span class="tipo${a.livello === 'grave' ? '' : ' attenzione'}">${esc(nome[a.livello] || a.livello)}</span><b>${esc(PIATTAFORME[a.fonte] || a.fonte || '')}</b> `
      + `<span class="quando">${fa(a.alle)}</span><div>${esc(a.messaggio)}</div></li>`);
  const voci = [...domande, ...avvisi];
  if (!voci.length) {
    return '<section class="margine pulito"><h2>Niente da guardare</h2><p class="vuoto">Nessuna domanda del Direttore e nessun avviso aperto.</p></section>';
  }
  const gravi = d.avvisi.filter((a) => a.livello === 'grave').length;
  const titolo = domande.length || gravi ? 'Da guardare' : 'Avvisi aperti';
  const resto = voci.slice(5);
  return `<section class="margine${domande.length || gravi ? '' : ' quieto'}"><h2>${titolo}</h2><ul>${voci.slice(0, 5).join('')}</ul>`
    + (resto.length ? `<details><summary>Altri ${resto.length}</summary><ul>${resto.join('')}</ul></details>` : '') + '</section>';
}

// Le uscite di un giorno in ordine d'ora. Lo stesso video alla stessa ora su più social sta su una riga sola.
function elencoUscite(uscite) {
  const gruppi = new Map();
  for (const u of [...uscite].sort((a, b) => new Date(a.quando) - new Date(b.quando))) {
    const k = `${oraQui(u.quando)}|${u.titolo}|${u.fatta ? 1 : 0}`;
    if (!gruppi.has(k)) gruppi.set(k, { ...u, social: [] });
    gruppi.get(k).social.push(u);
  }
  return `<ul class="uscite-giorno">${[...gruppi.values()].map((g) => {
    const social = g.social.map((u) => `<span><span class="punto" style="background:${css(u.piattaforma)}"></span>`
      + (u.url ? `<a href="${esc(u.url)}" target="_blank" rel="noopener">${esc(PIATTAFORME[u.piattaforma])}</a>` : esc(PIATTAFORME[u.piattaforma] || u.piattaforma)) + '</span>').join('');
    const stato = g.fatta ? '<span>uscito</span>' : g.stato === 'in_corso' ? '<span>in caricamento</span>' : '';
    return `<li${g.fatta ? ' class="fatta"' : ''}><time>${oraQui(g.quando)}</time><div><span class="titolo">${esc(g.titolo)}</span><span class="dove">${social}${stato}</span></div></li>`;
  }).join('')}</ul>`;
}

function bloccoUscite(d) {
  const oggi = giornoQui(new Date());
  const domani = fraGiorni(1);
  const programmate = d.coda.flatMap((v) => v.uscite.filter((u) => u.quando).map((u) => ({ ...u, titolo: v.titolo })));
  const diOggi = [...(d.usciteOggi || []).map((u) => ({ ...u, fatta: true })), ...programmate.filter((u) => giornoQui(u.quando) === oggi)];
  const diDomani = programmate.filter((u) => giornoQui(u.quando) === domani);
  const dopo = programmate.filter((u) => giornoQui(u.quando) > domani).sort((a, b) => new Date(a.quando) - new Date(b.quando));
  let dentro = '';
  if (diOggi.length) dentro += `<p class="nome-giorno">Oggi</p>${elencoUscite(diOggi)}`;
  if (diDomani.length) dentro += `<p class="nome-giorno">Domani</p>${elencoUscite(diDomani)}`;
  if (!dentro) {
    dentro = `<p class="vuoto">Niente in programma per oggi e domani.${dopo.length ? ` La prossima uscita è ${esc(ora(dopo[0].quando))}.` : ''}</p>`;
  } else if (dopo.length) {
    dentro += `<p class="quando" style="margin:8px 0 0">Poi altre ${dopo.length} nei giorni dopo.</p>`;
  }
  return `<section class="blocco"><div class="blocco-testa"><h2>In uscita</h2><a href="#video/uscite">Tutte, con le descrizioni</a></div>
    <div class="scheda">${dentro}</div></section>`;
}

// Chi decide: il Direttore se il suo interruttore è acceso, altrimenti tornano Stratega, Analista e Ricercatore.
const direttoreAcceso = (d) => d.interruttori.find((i) => i.nome === 'direttore')?.attivo === true;

// Le righe che ripetono il resoconto («Giro del Direttore …: che cosa ha deciso») stanno già in Resoconti.
const doppione = (x) => /^Giro del (Direttore|lo Stratega|Stratega)/i.test(x.decisione || '');
function bloccoDirettore(d) {
  const acceso = direttoreAcceso(d);
  const ultimo = d.strategie[0];
  const sue = d.decisioni.filter((x) => ['direttore', 'stratega'].includes(String(x.agente).toLowerCase()) && !doppione(x)).slice(0, 3);
  const stato = `<span class="stato ${acceso ? 'bene' : 'attenzione'}">${acceso ? 'Acceso' : 'Spento'}</span>`;
  const giro = ultimo
    ? `<p class="sotto">${stato} · ultimo giro ${fa(ultimo.alle)}</p><div>${mdRiga(ultimo.riassunto || 'Giro senza riassunto.')}</div>`
    : `<p class="sotto">${stato}</p><p class="vuoto">Ancora nessun giro.</p>`;
  const decisioni = sue.length ? `<ul class="elenco" style="margin-top:6px;border-top:1px solid var(--griglia)">${sue.map((x) => `<li>${esc(x.decisione)} <span class="quando">${fa(x.alle)}</span></li>`).join('')}</ul>` : '';
  return `<section class="blocco"><div class="blocco-testa"><h2>Il Direttore</h2><a href="#direttore/resoconti">Il resoconto</a></div>
    <div class="scheda">${giro}${acceso ? '' : '<p class="sotto" style="margin:8px 0 0">Da spento decidono Stratega, Analista e Ricercatore.</p>'}${decisioni}</div></section>`;
}

// Gli agenti al lavoro adesso, la fila dell'Animatore e il credito di Claude su ogni PC.
function bloccoLavoro(d) {
  const persona = Object.fromEntries(d.pc.map((p) => [p.id, p.persona || p.id]));
  const attivi = (d.attivi || []).map((a) => `<li><b>${esc(nomeAgente(a.agente))}</b> <span class="quando">PC di ${esc(persona[a.pc] || a.pc || '?')}${a.da ? ` · partito ${fa(a.da)}` : ''}</span>`
    + `<div class="cosa">${esc(a.cosa)}</div></li>`).join('');
  const fila = d.fila || [];
  const inFila = fila.length
    ? `<details class="resoconto"><summary>In fila per l'Animatore: ${fila.length} ${fila.length === 1 ? 'video' : 'video'}</summary><ol>${fila.map((r) => `<li>${esc((r.testo || '').replace(/\s+/g, ' ').slice(0, 130))} <span class="quando">richiesta ${r.id}</span></li>`).join('')}</ol></details>`
    : '<p class="sotto" style="margin:8px 0 0">Nessun video in fila per l\'Animatore.</p>';
  const pct = (v) => (v == null ? '?' : `${Math.round(v * 100)}%`);
  const quando = (v) => (v ? new Date(v).toLocaleString('it-IT', { weekday: 'short', hour: '2-digit', minute: '2-digit' }) : '?');
  const metro = (nome, v, sblocco) => `<div class="metro"><div class="riga"><span>${esc(nome)}${sblocco ? `, si rinnova ${esc(quando(sblocco))}` : ''}</span><strong>${pct(v)}</strong></div>
    <div class="barretta"><i${v >= 0.9 ? ' class="pieno"' : ''} style="width:${Math.min(100, Math.round((v || 0) * 100))}%"></i></div></div>`;
  const metri = d.pc.filter((p) => p.info?.crediti).map((p) => {
    const c = p.info.crediti;
    return metro(`Claude di ${p.persona || p.id}: sessione`, c.cinque_ore, c.sblocco_cinque_ore) + metro(`Claude di ${p.persona || p.id}: settimana`, c.settimana, c.sblocco_settimana)
      + (c.ritmo ? `<p class="quando" style="margin:0">${esc(c.ritmo)}</p>` : '');
  }).join('');
  return `<section class="blocco"><div class="blocco-testa"><h2>Al lavoro adesso</h2><a href="#video/fatti">I video fatti</a></div>
    <div class="scheda">${attivi ? `<ul class="al-lavoro">${attivi}</ul>` : '<p class="vuoto">Nessun agente al lavoro in questo momento.</p>'}
      ${inFila}${metri ? `<div class="metri">${metri}</div>` : ''}</div></section>`;
}

// Una riga sola di grafico, senza assi: l'andamento degli ultimi giorni di fianco al numero.
function scintilla(valori) {
  if (valori.length < 2) return '';
  const max = Math.max(...valori, 1);
  const x = (i) => (i / (valori.length - 1)) * 116 + 2;
  const y = (v) => 40 - (v / max) * 36;
  const punti = valori.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return `<svg class="scintilla" viewBox="0 0 120 44" role="img" aria-label="Download degli ultimi ${valori.length} giorni"><path d="${punti}"/>`
    + `<circle cx="${x(valori.length - 1).toFixed(1)}" cy="${y(valori.at(-1)).toFixed(1)}" r="3"/></svg>`;
}

function bloccoNumeri(d) {
  const giorni = d.app.giorni;
  const ultimo = giorni.at(-1);
  const prima = giorni.slice(-8, -1);
  const media = prima.length ? prima.reduce((s, g) => s + g.download, 0) / prima.length : null;
  const delta = ultimo && media ? Math.round(((ultimo.download - media) / media) * 100) : null;
  const da7 = isoGiorno(giorniFa(7));
  const recenti = d.post.filter((p) => p.data >= da7);
  const vis7 = recenti.reduce((s, p) => s + p.vis, 0);
  const follower = Object.entries(PIATTAFORME).filter(([p]) => d.follower[p]?.length).map(([p, nome]) => {
    const punti = d.follower[p];
    const cresce = punti.length > 7 ? punti.at(-1)[1] - punti.at(-8)[1] : null;
    return `<li><span><span class="punto" style="background:${css(p)}"></span>${esc(nome)}</span><span><strong>${fmtIntero.format(punti.at(-1)[1])}</strong>`
      + `${cresce == null ? '' : ` <span class="quando">${cresce >= 0 ? '+' : ''}${fmtIntero.format(cresce)}</span>`}</span></li>`;
  }).join('');
  return `<section class="blocco"><div class="blocco-testa"><h2>Numeri</h2><a href="#numeri/app">Tutti i numeri</a></div>
    <div class="numeri-oggi">
      <div class="scheda grande"><div>
          <div class="etichetta">Download${ultimo ? ` del ${giorno(ultimo.giorno)}` : ''}</div>
          <div class="valore">${ultimo ? fmtIntero.format(ultimo.download) : '–'}</div>
          <div class="delta ${delta > 0 ? 'su' : ''}">${delta == null ? 'Servono almeno 8 giorni di dati' : `${delta > 0 ? '+' : ''}${delta}% sulla media dei 7 giorni prima`}</div>
          <div class="delta">Totali: <strong>${fmtIntero.format(d.downloadTotali?.quanti ?? giorni.reduce((s, g) => s + g.download, 0))}</strong></div>
        </div>${scintilla(giorni.slice(-14).map((g) => g.download))}
        <p class="quando" style="grid-column:1 / -1;margin:0">Apple dà i download dopo circa 2 giorni: questo è l'ultimo giorno che esiste.</p></div>
      <div class="scheda"><div class="etichetta">Visualizzazioni dei video usciti negli ultimi 7 giorni</div><div class="valore">${numero(vis7)}</div>
        <div class="delta">${recenti.length} uscite</div></div>
      <div class="scheda"><div class="etichetta">Follower, e quanti in più in 7 giorni</div>${follower ? `<ul class="follower-oggi">${follower}</ul>` : '<p class="vuoto">Ancora nessun numero.</p>'}</div>
    </div></section>`;
}

function paginaOggi(d) {
  const adesso = new Date();
  const data = adesso.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const oggi = giornoQui(adesso);
  const fatte = (d.usciteOggi || []).length;
  const daFare = d.coda.reduce((s, v) => s + v.uscite.filter((u) => u.quando && giornoQui(u.quando) === oggi).length, 0);
  const domani = d.coda.reduce((s, v) => s + v.uscite.filter((u) => u.quando && giornoQui(u.quando) === fraGiorni(1)).length, 0);
  const conto = (n, una, tante) => `${n} ${n === 1 ? una : tante}`;
  return `
    <header class="data-oggi"><h1>${esc(data[0].toUpperCase() + data.slice(1))}</h1>
      <p>${d.esempio ? 'Dati di esempio: il database non è collegato. ' : ''}Oggi ${conto(fatte, 'uscita fatta', 'uscite fatte')} e ${daFare} ancora da fare. Domani ${domani}.</p></header>
    <div class="oggi-colonne">
      <div>${daGuardare(d)}${bloccoUscite(d)}${bloccoDirettore(d)}</div>
      <div>${bloccoLavoro(d)}${bloccoNumeri(d)}</div>
    </div>`;
}

// Gli agenti al lavoro adesso (Ettore, 9/11): le richieste in corso (Animatore e Claude in sottofondo) e i giri del
// calendario o del rifornimento non ancora finiti. Una richiesta oltre il suo tempo non conta: è un giro morto.
const NOMI_AGENTI = { direttore: 'Direttore', capo: 'Capo operativo', animatore: 'Animatore', stratega: 'Stratega', analista: 'Analista', ricercatore: 'Ricercatore',
  community: 'Community manager', programmatore: 'Programmatore', revisore: 'Revisore', supervisore: 'Supervisore' };
const nomeAgente = (a) => NOMI_AGENTI[String(a).toLowerCase()] || (a ? String(a)[0].toUpperCase() + String(a).slice(1) : '?');
function agentiAttivi(inCorso, turniAperti) {
  const vivi = inCorso.filter((r) => !r.iniziata_alle || Date.now() - new Date(r.iniziata_alle) < ((r.minuti || 60) + 30) * 60000);
  return [
    ...vivi.map((r) => ({ agente: r.agente || `claude di ${r.per}`, pc: r.pc, da: r.iniziata_alle,
      cosa: `Richiesta ${r.id}: ${(r.testo || '').replace(/\s+/g, ' ').slice(0, 90)}` })),
    ...turniAperti.map((t) => ({ agente: t.lavoro.replace('agente_', ''), pc: t.pc, da: t.preso_alle,
      cosa: t.slot.startsWith('rif-') ? 'Rifornimento: video nuovi per l\'Animatore' : `Giro del ${t.slot}` })),
  ].sort((a, b) => String(a.da).localeCompare(String(b.da)));
}

// Matteo, 8/12: le schede «Dal video al download» e «Download portati dai social» sono tolte dalla pagina App («numeri
// che non servono a niente a noi»). I dati restano (la stima disegna ancora la media prima dei social sul grafico dei
// download, l'imbuto si rimette con una scheda se serve).
// Dal video al download, giorno per giorno (9/11): visualizzazioni, visite al profilo e tocchi sul link di Instagram;
// visite alla pagina dell'App Store arrivate da fuori (link da un'altra app o dal web, più la pagina web
// dell'App Store), volte in cui NoteGuide compare nella ricerca, download. Un numero non ancora letto resta vuoto.
const DA_FUORI = ['fonte:App referrer', 'fonte:Web referrer'];
function imbutoDai(metriche, profiloIg) {
  const giorni = new Map();
  const g = (k) => giorni.get(k) || giorni.set(k, { giorno: k, igVis: null, igVisite: null, igTocchi: null, daFuori: null, ricerca: null, download: null }).get(k);
  const somma = (x, campo, v) => { x[campo] = (x[campo] ?? 0) + v; };
  for (const a of profiloIg) {
    const campo = { visualizzazioni: 'igVis', visite_profilo: 'igVisite', tocchi_link: 'igTocchi' }[a.metrica];
    if (campo) g(a.giorno)[campo] = Number(a.valore);
  }
  for (const m of metriche) {
    const v = Number(m.valore);
    if (m.metrica === 'download' && !m.dimensione) g(m.giorno).download = v;
    else if (m.metrica === 'impressioni' && !m.dimensione) { const x = g(m.giorno); x.daFuori ??= 0; x.ricerca ??= 0; }
    if (m.metrica === 'impressioni' && m.dimensione === 'fonte:App Store search') g(m.giorno).ricerca = v;
    if ((m.metrica === 'visite_pagina' && DA_FUORI.includes(m.dimensione)) || (m.metrica === 'visite_web' && !m.dimensione)) somma(g(m.giorno), 'daFuori', v);
  }
  const da = isoGiorno(giorniFa(30));
  return [...giorni.values()].filter((x) => x.giorno >= da).sort((a, b) => a.giorno.localeCompare(b.giorno));
}

// Download portati dai social, stimati: dai social non arrivano link (chi vede un video cerca NoteGuide sull'App
// Store), quindi si confrontano i download dal primo video uscito con la media dei 28 giorni prima. Il margine è
// quanto variano da soli i download in quel numero di giorni. I giorni di Apple sono completi dopo 2.
function stimaSocial(d) {
  const inizio = d.post.map((p) => p.data).sort()[0];
  const fine = isoGiorno(giorniFa(2));
  const prima = d.app.giorni.filter((x) => x.giorno < inizio).slice(-28);
  const dopo = d.app.giorni.filter((x) => x.giorno >= inizio && x.giorno <= fine);
  if (!inizio || prima.length < 14 || !dopo.length) return null;
  const media = prima.reduce((s, x) => s + x.download, 0) / prima.length;
  const scarto = Math.sqrt(prima.reduce((s, x) => s + (x.download - media) ** 2, 0) / prima.length);
  const fatti = dopo.reduce((s, x) => s + x.download, 0);
  const attesi = media * dopo.length;
  const vis = d.post.filter((p) => p.data >= inizio && p.data <= fine).reduce((s, p) => s + p.vis, 0);
  return { inizio, fine: dopo.at(-1).giorno, media, fatti, attesi, extra: Math.round(fatti - attesi),
    margine: Math.round(scarto * Math.sqrt(dopo.length)), vis };
}


// Il credito OpenRouter (Ettore, 23/11/2026): la stessa chiave per l'AI gratuita del quaderno e per il banco dello
// Scout. Giorno di OpenRouter = UTC, quindi «oggi» parte all'1:00 (le 2:00 d'estate). Sotto 1 $ il gestionale avvisa.
function schedaCredito(righe) {
  const testa = '<section class="scheda tessera"><div class="etichetta">Credito OpenRouter';
  const giorni = [...new Set((righe || []).filter((r) => r.voce === 'caricato').map((r) => r.giorno))].sort();
  const g = giorni.at(-1);
  if (!g) return `${testa}</div><div class="valore">–</div><div class="delta">Si legge ogni mezz'ora: ancora nessuna lettura</div></section>`;
  const di = (voce) => righe.filter((r) => r.giorno === g && r.voce === voce).reduce((s, r) => s + Number(r.usd), 0);
  const resta = di('caricato') - di('speso');
  const banco = di('banco');
  const quaderno = Math.max(0, di('oggi') - banco);
  const piccoli = (n) => fmtDollariPiccoli.format(n);
  return `${testa}, resta</div><div class="valore">${dollari(resta)}</div>
      <div class="delta">${resta < 1 ? '<strong>Basso: sotto 1 $.</strong> ' : ''}Caricati ${dollari(di('caricato'))}, spesi ${dollari(di('speso'))}.
        Oggi: quaderno ${piccoli(quaderno)}, banco ${piccoli(banco)}</div></section>`;
}

// Numeri → App (Matteo, 25/11): in cima i numeri fondamentali, poi i grafici come schede corte da aprire, divisi in
// Download, Uso dell'app e Soldi. Il credito OpenRouter è passato in AI → Gratuita, i costi del mese sono tolti (la
// tabella è vuota). Tutto quello che ha chiesto Ettore resta: aperture, «Come hai conosciuto», chiusure, tasti.
function paginaApp(d) {
  const g = d.app.giorni;
  const ultimo = g.at(-1);
  const tot = d.downloadTotali?.quanti ?? g.reduce((s, x) => s + x.download, 0);
  const dal = d.downloadTotali?.dal || g[0]?.giorno;
  const ricavi30 = g.slice(-30).reduce((s, x) => s + x.ricavi, 0);
  const settimana = g.slice(-7).reduce((s, x) => s + x.download, 0);
  const prima = g.slice(-14, -7).reduce((s, x) => s + x.download, 0);
  const nuoviAperture = d.aperture.filter((x) => x.nuovo).reduce((s, x) => s + x.quanti, 0);
  const totConosciuto = d.conosciuto.reduce((s, x) => s + x.quanti, 0);
  const daIg = d.conosciuto.filter((x) => x.voce === 'instagram').reduce((s, x) => s + x.quanti, 0);
  const usoGiorniApp = usoPerGiorno(d.uso || []);
  const usoOggi = [...usoGiorniApp].reverse().find((x) => x.giorno < isoGiorno(new Date())) || usoGiorniApp.at(-1);  // l'ultimo giorno intero
  const aSchermo = d.chiusure.filter((x) => x.stato === 'a_schermo' && x.giorno >= isoGiorno(giorniFa(7))).reduce((s, x) => s + x.quanti, 0);
  const tasti = d.tasti.reduce((s, x) => s + x.quanti, 0);
  const paese = d.app.paesi[0];
  const tablet = usoOggi ? (d.uso || []).filter((r) => r.giorno === usoOggi.giorno && GRUPPI_UTENTI.tablet.apparecchi.includes(r.apparecchio)).length : null;
  const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');
  return `<div class="tessere">
      <section class="scheda tessera eroe" style="grid-column: 1 / -1"><div class="etichetta">Download totali dell'app</div>
        <div class="valore">${fmtIntero.format(tot)}</div>
        <div class="delta">App Store${dal ? ` dal ${giorno(dal)}` : ''}${ultimo ? `, fino al ${giorno(ultimo.giorno)}` : ''} (Apple li dà dopo circa 2 giorni).
          Ultimi 7 giorni ${fmtIntero.format(settimana)}${prima ? `, ${settimana >= prima ? '+' : ''}${pct(settimana - prima, prima)} sui 7 prima` : ''}.</div></section>
      ${tessera(`Download${ultimo ? ` del ${giorno(ultimo.giorno)}` : ''}`, ultimo ? fmtIntero.format(ultimo.download) : '–')}
      ${tessera(`iPad e tablet attivi${usoOggi ? ` (${giorno(usoOggi.giorno)})` : ''}`, tablet == null ? '–' : fmtIntero.format(tablet), '<a href="#numeri/utenti">Ogni dispositivo in Utenti</a>')}
      ${tessera(`Utenti attivi${ultimo ? ` (${giorno(ultimo.giorno)})` : ''}`, ultimo ? numero(ultimo.dispositivi) : '–')}
      ${tessera('Ricavi netti, 30 giorni', dollari(ricavi30))}
    </div>
    ${titoloSezione('Download')}
    <div class="schede-corte">
    ${graficoCorto('download', 'Download al giorno', 'Primi download dall\'App Store', ultimo ? fmtIntero.format(ultimo.download) : '–', 'Apple dà i numeri dopo circa 2 giorni', '',
      'Tratteggio: la media prima dei social. Zona grigia: da quando escono i video.')}
    ${graficoCorto('conosciuto', 'Come hanno conosciuto NoteGuide', `Instagram ${pct(daIg, totConosciuto)} delle risposte`, numero(totConosciuto), `La domanda alla prima apertura${d.conosciuto.length ? `, dal ${giorno(d.conosciuto[0].giorno)}` : ''}. Nella tabella, per giorno, con le frasi scritte in «Altro»`)}
    ${graficoCorto('aperture', 'Prime aperture dell\'app', 'Tutti i dispositivi, anche Android e computer', numero(nuoviAperture), `Ogni dispositivo conta una volta${d.aperture.length ? `, dal ${giorno(d.aperture[0].giorno)}` : ''}. Nella tabella: nuovi / già in uso`)}
    ${graficoCorto('paesi', 'Da quali paesi', paese ? `Primo: ${paese.paese}` : 'Ultimi 90 giorni', paese ? pct(paese.download, d.app.paesi.reduce((s, x) => s + x.download, 0)) : '–', 'Primi download degli ultimi 90 giorni')}
    ${graficoCorto('fonti', 'Da dove li trova Apple', 'Ricerca, navigazione, link', '', 'Ultimi 90 giorni', '', 'Per campagna se i link nelle bio la indicano, altrimenti per fonte di Apple. Dai social non arrivano link: chi vede un video cerca NoteGuide, e Apple lo conta come ricerca.')}
    </div>
    ${titoloSezione("Uso dell'app")}
    <div class="schede-corte">
    ${graficoCorto('attivi', 'Utenti attivi', 'Dispositivi che aprono l\'app, per giorno', ultimo ? numero(ultimo.dispositivi) : '–')}
    ${graficoCorto('minuti', 'Minuti per utente attivo', 'Tempo nell\'app diviso utenti attivi, per giorno', ultimo && ultimo.dispositivi ? minutiPerUtente(ultimo) : '–', 'Apple dà i numeri dopo circa 2 giorni', '',
      'Il tempo totale delle sessioni del giorno diviso i dispositivi che hanno aperto l\'app. Lo dà Apple, solo per chi condivide i dati con gli sviluppatori: è una media, non il tempo di ogni persona.')}
    ${graficoCorto('uso', 'Tempo d\'uso per utente', 'Mediana al giorno, contata dall\'app', usoOggi ? minuti(usoOggi.mediana) : '–', usoOggi ? `${giorno(usoOggi.giorno)}: ${fmtIntero.format(usoOggi.utenti)} dispositivi, media ${minuti(usoOggi.media)}` : 'Ancora nessun dato', schedaUso(d.uso || []),
      'Lo conta l\'app dal 30/11: i secondi con l\'app davanti e un tocco negli ultimi 5 minuti, per ogni dispositivo. La mediana è il tempo dell\'utente di mezzo: metà usa l\'app di più, metà di meno. Ogni utente è un codice a caso del dispositivo, senza nome. Con «Tabella» si vede giorno per giorno; ogni dispositivo, da sempre, è nella pagina Utenti.')}
    ${graficoCorto('tasti', 'I tasti dell\'app', 'Verifica, Suggerimento, Domanda', numero(tasti), `Le volte che si sceglie una voce${d.tasti.length ? `, dal ${giorno(d.tasti[0].giorno)}` : ''}. Il tutorial non conta`)}
    ${graficoCorto('chiusure', 'Chiusure improvvise', 'A schermo, ultimi 7 giorni', numero(aSchermo), 'Per giorno, quelle a schermo: la persona la stava usando', '',
      "A schermo: è morta mentre la si usava, sono quelle che contano. In sottofondo: di solito l'ha chiusa il sistema. Non si sa: le scatole nere di prima del 23/11. Quando quelle a schermo crescono arriva un avviso.")}
    </div>
    ${titoloSezione('Soldi')}
    <div class="schede-corte">
    ${graficoCorto('ricavi', 'Ricavi netti per settimana', 'Crediti venduti, tolta la quota di Apple', dollari(ricavi30), 'Solo settimane intere, in dollari come li dà Apple')}
    </div>`;
}

function disegnaApp(d) {
  const g = d.app.giorni;
  const colore = css('app');
  const st = stimaSocial(d);
  linee(document.getElementById('g-download'), [{ nome: 'Download', colore, punti: g.map((x) => [x.giorno, x.download]), extra: st ? {
    markLine: { silent: true, symbol: 'none', lineStyle: { color: css('asse'), type: 'dashed' },
      label: { formatter: 'media prima', color: css('muto'), position: 'insideStartTop' }, data: [{ yAxis: +st.media.toFixed(1) }] },
    markArea: { silent: true, itemStyle: { color: css('griglia') }, data: [[{ xAxis: st.inizio }, { xAxis: g.at(-1).giorno }]] } } : undefined }]);
  const paesi = d.app.paesi.slice(0, 8);
  colonne(document.getElementById('g-paesi'), paesi.map((x) => x.paese), paesi.map((x) => x.download), colore, numero, true);
  const totTasti = Object.entries(TASTI).map(([k, nome]) => [nome, d.tasti.filter((x) => x.tasto === k).reduce((s, x) => s + x.quanti, 0)])
    .sort((a, b) => b[1] - a[1]);
  colonne(document.getElementById('g-tasti'), totTasti.map((x) => x[0]), totTasti.map((x) => x[1]), colore, numero, true);
  const giorniTasti = [...new Set(d.tasti.map((x) => x.giorno))].sort().reverse();
  tabelle.tasti = () => tabella([['Giorno'], ...Object.values(TASTI).map((n) => [n, 1])], giorniTasti.map((gt) => [giorno(gt),
    ...Object.keys(TASTI).map((k) => fmtIntero.format(d.tasti.find((x) => x.giorno === gt && x.tasto === k)?.quanti ?? 0))]));
  const totConosciuto = Object.entries(CONOSCIUTO).map(([k, nome]) => [nome, d.conosciuto.filter((x) => x.voce === k).reduce((s, x) => s + x.quanti, 0)])
    .sort((a, b) => b[1] - a[1]);
  colonne(document.getElementById('g-conosciuto'), totConosciuto.map((x) => x[0]), totConosciuto.map((x) => x[1]), colore, numero, true);
  const giorniConosciuto = [...new Set(d.conosciuto.map((x) => x.giorno))].sort().reverse();
  const rigaConosciuto = (gc, k) => d.conosciuto.find((x) => x.giorno === gc && x.voce === k);
  tabelle.conosciuto = () => tabella([['Giorno'], ...Object.values(CONOSCIUTO).map((n) => [n, 1]), ['Frasi in «Altro»']], giorniConosciuto.map((gc) => [giorno(gc),
    ...Object.keys(CONOSCIUTO).map((k) => fmtIntero.format(rigaConosciuto(gc, k)?.quanti ?? 0)),
    esc((rigaConosciuto(gc, 'altro')?.testi || []).join(' · '))]));
  const quanteAperture = (filtro) => d.aperture.filter(filtro).reduce((s, x) => s + x.quanti, 0);
  const totAperture = Object.entries(APPARECCHI).map(([k, nome]) => [nome, quanteAperture((x) => x.apparecchio === k && x.nuovo)]);
  colonne(document.getElementById('g-aperture'), totAperture.map((x) => x[0]), totAperture.map((x) => x[1]), colore, numero, true);
  const giorniAperture = [...new Set(d.aperture.map((x) => x.giorno))].sort().reverse();
  tabelle.aperture = () => tabella([['Giorno'], ...Object.values(APPARECCHI).map((n) => [n, 1])], giorniAperture.map((ga) => [giorno(ga),
    ...Object.keys(APPARECCHI).map((k) => `${fmtIntero.format(quanteAperture((x) => x.giorno === ga && x.apparecchio === k && x.nuovo))} / `
      + fmtIntero.format(quanteAperture((x) => x.giorno === ga && x.apparecchio === k && !x.nuovo)))]));
  const giorniChiusure = [...new Set(d.chiusure.map((x) => x.giorno))].sort();
  colonne(document.getElementById('g-chiusure'), giorniChiusure.map(giorno),
    giorniChiusure.map((gc) => d.chiusure.filter((x) => x.giorno === gc && x.stato === 'a_schermo').reduce((s, x) => s + x.quanti, 0)), colore, numero);
  tabelle.chiusure = () => tabella([['Giorno'], ['Apparecchio'], ['Dove'], ['Quando'], ['Stava facendo'], ['Versione'], ['Quante', 1], ['MB di disegno', 1]],
    [...d.chiusure].sort((a, b) => b.giorno.localeCompare(a.giorno) || a.stato.localeCompare(b.stato)).map((x) => [giorno(x.giorno),
      esc(APPARECCHI[x.apparecchio] || x.apparecchio), esc(x.dove), STATI_CHIUSURA[x.stato] || esc(x.stato), esc(x.faceva || '–'), esc(x.versione || '–'),
      fmtIntero.format(x.quanti), x.tele_max == null ? '–' : fmtIntero.format(Math.round(Number(x.tele_max)))]));
  tabelle.paesi = () => tabella([['Paese'], ['Download', 1]], d.app.paesi.map((x) => [esc(x.paese), fmtIntero.format(x.download)]));
  linee(document.getElementById('g-attivi'), [{ nome: 'Utenti attivi', colore, punti: g.map((x) => [x.giorno, x.dispositivi]) }]);
  // Solo settimane complete (da lunedì a domenica), così la prima e l'ultima non sembrano un calo.
  const tutte = new Map();
  for (const x of g) {
    const d0 = new Date(x.giorno); d0.setUTCDate(d0.getUTCDate() - ((d0.getUTCDay() + 6) % 7));
    const k = isoGiorno(d0);
    const s = tutte.get(k) || { ricavi: 0, giorni: 0 };
    s.ricavi += x.ricavi; s.giorni += 1;
    tutte.set(k, s);
  }
  const settimane = new Map([...tutte].filter(([, s]) => s.giorni === 7).map(([k, s]) => [k, +s.ricavi.toFixed(2)]));
  colonne(document.getElementById('g-ricavi'), [...settimane.keys()].map(giorno), [...settimane.values()], colore, dollari, false, true);
  colonne(document.getElementById('g-fonti'), d.app.fonti.map((f) => f.fonte), d.app.fonti.map((f) => f.download), colore, numero, true);
  tabelle.download = () => tabella([['Giorno'], ['Download', 1]], g.map((x) => [giorno(x.giorno), fmtIntero.format(x.download)]));
  tabelle.attivi = () => tabella([['Giorno'], ['Utenti attivi', 1]], g.map((x) => [giorno(x.giorno), fmtIntero.format(x.dispositivi)]));
  const conMinuti = g.filter((x) => x.dispositivi > 0 && x.durata > 0);
  linee(document.getElementById('g-minuti'), [{ nome: 'Minuti per utente attivo', colore, punti: conMinuti.map((x) => [x.giorno, +(x.durata / x.dispositivi / 60).toFixed(1)]) }]);
  const usoGiorni = usoPerGiorno(d.uso || []);
  linee(document.getElementById('g-uso'), [{ nome: 'Mediana (minuti)', colore, punti: usoGiorni.map((x) => [x.giorno, +(x.mediana / 60).toFixed(1)]) },
    { nome: 'Media (minuti)', colore: css('inchiostro-chiaro') || '#999', punti: usoGiorni.map((x) => [x.giorno, +(x.media / 60).toFixed(1)]) }]);
  tabelle.uso = () => tabella([['Giorno'], ['Dispositivi', 1], ['Mediana', 1], ['Media', 1], ['Sessioni', 1]],
    [...usoGiorni].reverse().map((x) => [giorno(x.giorno), fmtIntero.format(x.utenti), minuti(x.mediana), minuti(x.media), fmtIntero.format(x.sessioni)]));
  tabelle.minuti = () => tabella([['Giorno'], ['Utenti attivi', 1], ['Ore nell\'app', 1], ['Minuti per utente', 1]],
    conMinuti.map((x) => [giorno(x.giorno), fmtIntero.format(x.dispositivi), fmtIntero.format(Math.round(x.durata / 3600)), minutiPerUtente(x)]));
  tabelle.ricavi = () => tabella([['Settimana dal'], ['Ricavi', 1]], [...settimane].map(([k, v]) => [giorno(k), dollari(v)]));
  tabelle.fonti = () => tabella([['Fonte'], ['Download', 1]], d.app.fonti.map((f) => [esc(f.fonte), fmtIntero.format(f.download)]));
}

// Il tempo d'uso contato dall'app (sessioni_app): per giorno, quanti dispositivi, mediana e media dei secondi.
const minuti = (secondi) => `${(secondi / 60).toLocaleString('it-IT', { maximumFractionDigits: 1 })} min`;
function usoPerGiorno(uso) {
  const per = new Map();
  for (const r of uso) (per.get(r.giorno) || per.set(r.giorno, []).get(r.giorno)).push(r);
  return [...per].sort(([a], [b]) => (a < b ? -1 : 1)).map(([g, righe]) => {
    const secondi = righe.map((r) => Number(r.secondi));
    return { giorno: g, utenti: righe.length, mediana: mediana(secondi), media: secondi.reduce((s, x) => s + x, 0) / righe.length,
      sessioni: righe.reduce((s, r) => s + Number(r.sessioni), 0), secondi };
  });
}
const FASCE_USO = [['meno di 1 min', 0, 60], ['1-5 min', 60, 300], ['5-15 min', 300, 900], ['15-60 min', 900, 3600], ['più di 1 ora', 3600, Infinity]];
// Dentro la scheda: come si distribuiscono gli utenti dell'ultimo giorno intero. Ogni dispositivo sta in Utenti.
function schedaUso(uso) {
  const giorni = usoPerGiorno(uso);
  if (!giorni.length) return '<p class="vuoto">Ancora nessun dato: l\'app conta il tempo dal 30/11.</p>';
  const oggi = isoGiorno(new Date());
  const intero = [...giorni].reverse().find((g) => g.giorno < oggi) || giorni.at(-1);
  const pct = (n, su) => (su ? `${Math.round((n / su) * 100)}%` : '–');
  const fasce = FASCE_USO.map(([nome, da, a]) => [nome, intero.secondi.filter((x) => x >= da && x < a).length]);
  return `<p class="sotto">Come si dividono i ${fmtIntero.format(intero.utenti)} dispositivi del ${giorno(intero.giorno)}:</p>`
    + tabella([['Tempo nel giorno'], ['Dispositivi', 1], ['Quota', 1]], fasce.map(([nome, n]) => [nome, fmtIntero.format(n), pct(n, intero.utenti)]))
    + '<p class="sotto"><a href="#numeri/utenti">Ogni dispositivo, da sempre, in Utenti</a></p>';
}

// ---------------------------------------------------------------- Utenti
// Matteo, 8/12: per ogni dispositivo gli accessi, i giorni, i giorni di fila e il tempo, da sempre (l'app conta dal
// 30/11), ordinabili; e una parte solo per iPad e tablet, «quelli che interessano di più». Un dispositivo è il codice a
// caso dell'app: senza nome, e se si cancellano i dati dell'app ne nasce uno nuovo.
const GRUPPI_UTENTI = {
  tablet: { nome: 'iPad e tablet', apparecchi: ['ipad', 'android-tablet'] },
  telefoni: { nome: 'Telefoni', apparecchi: ['iphone', 'android-telefono'] },
  computer: { nome: 'Computer', apparecchi: ['computer'] },
  tutti: { nome: 'Tutti', apparecchi: null },
};
const ORDINI_UTENTI = {
  tempo: ['Tempo in tutto', (u) => u.secondi],
  giorni: ['Giorni di uso', (u) => u.giorni],
  fila: ['Giorni di fila', (u) => u.fila],
  accessi: ['Accessi', (u) => u.sessioni],
  algiorno: ['Tempo al giorno', (u) => u.secondi / u.giorni],
  recenti: ['Ultimo accesso', (u) => u.ultimo],
  nuovi: ['Arrivati da poco', (u) => u.primo],
};
const vistaUtenti = { gruppo: 'tablet', ordine: 'tempo', quanti: 50 };
const ore = (secondi) => (secondi < 3600 ? minuti(secondi) : `${(secondi / 3600).toLocaleString('it-IT', { maximumFractionDigits: 1 })} h`);
const giornoDopo = (g) => { const x = new Date(`${g}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + 1); return isoGiorno(x); };

// Da una riga per giorno e dispositivo a una scheda per dispositivo. «Di fila»: il numero più alto di giorni uno dopo
// l'altro; «di fila adesso»: quelli che finiscono nell'ultimo giorno dei dati o in quello prima (oggi può non essere arrivato).
function perDispositivo(uso) {
  const per = new Map();
  for (const r of uso) {
    const u = per.get(r.dispositivo) || per.set(r.dispositivo, { codice: r.dispositivo, apparecchio: r.apparecchio, dove: r.dove,
      giorniUsati: [], secondi: 0, sessioni: 0 }).get(r.dispositivo);
    u.giorniUsati.push(r.giorno); u.secondi += Number(r.secondi); u.sessioni += Number(r.sessioni);
    u.apparecchio = r.apparecchio || u.apparecchio; u.dove = r.dove || u.dove;
  }
  const fine = uso.reduce((m, r) => (r.giorno > m ? r.giorno : m), '');
  return [...per.values()].map((u) => {
    const giorni = [...new Set(u.giorniUsati)].sort();
    let fila = 1; let corsa = 1;
    for (let i = 1; i < giorni.length; i++) { corsa = giorni[i] === giornoDopo(giorni[i - 1]) ? corsa + 1 : 1; fila = Math.max(fila, corsa); }
    const ultimo = giorni.at(-1);
    const adesso = ultimo === fine || giornoDopo(ultimo) === fine ? corsa : 0;
    return { ...u, giorni: giorni.length, primo: giorni[0], ultimo, fila, adesso };
  });
}

function paginaUtenti(d) {
  const uso = d.uso || [];
  if (!uso.length) return '<p class="vuoto">Ancora nessun dato: l\'app conta il tempo dal 30/11.</p>';
  const tutti = perDispositivo(uso);
  const gruppo = GRUPPI_UTENTI[vistaUtenti.gruppo];
  const utenti = gruppo.apparecchi ? tutti.filter((u) => gruppo.apparecchi.includes(u.apparecchio)) : tutti;
  const [, chiave] = ORDINI_UTENTI[vistaUtenti.ordine];
  utenti.sort((a, b) => (chiave(b) > chiave(a) ? 1 : chiave(b) < chiave(a) ? -1 : b.secondi - a.secondi));
  const oggi = isoGiorno(new Date());
  const ieri = [...new Set(uso.map((r) => r.giorno))].sort().reverse().find((g) => g < oggi);
  const codici = new Set(utenti.map((u) => u.codice));
  const attiviIeri = ieri ? uso.filter((r) => r.giorno === ieri && codici.has(r.dispositivo)).length : 0;
  const tornati = utenti.filter((u) => u.giorni >= 2).length;
  const inFila = utenti.filter((u) => u.adesso >= 2).length;
  const pct = (n, su) => (su ? `${Math.round((n / su) * 100)}%` : '–');
  const inizio = uso.reduce((m, r) => (r.giorno < m ? r.giorno : m), uso[0].giorno);
  const scelte = Object.entries(GRUPPI_UTENTI).map(([k, g]) => {
    const n = g.apparecchi ? tutti.filter((u) => g.apparecchi.includes(u.apparecchio)).length : tutti.length;
    return `<button data-utenti-gruppo="${k}" aria-pressed="${k === vistaUtenti.gruppo}">${esc(g.nome)} <span class="quanti">${fmtIntero.format(n)}</span></button>`;
  }).join('');
  const ordine = `<label class="ordine">Ordina per <select data-utenti-ordine>${Object.entries(ORDINI_UTENTI)
    .map(([k, [nome]]) => `<option value="${k}"${k === vistaUtenti.ordine ? ' selected' : ''}>${esc(nome)}</option>`).join('')}</select></label>`;
  const scheda = (u, i) => {
    const giorniTesto = `${u.giorni} ${u.giorni === 1 ? 'giorno' : 'giorni'}`;
    const fila = u.fila >= 2 ? ` · ${u.fila} di fila` : '';
    const ancora = u.adesso >= 2 ? ` · <b>${u.adesso} di fila fino all'ultimo giorno</b>` : '';
    return `<li class="utente"><div class="utente-testa"><span class="utente-nome"><span class="posto">${i + 1}</span>`
      + `${esc(APPARECCHI[u.apparecchio] || u.apparecchio || 'Non si sa')}${u.dove && u.dove !== 'app' ? ` <span class="quando">(${esc(u.dove)})</span>` : ''}`
      + ` <code>${esc(u.codice.slice(0, 6))}</code></span><span class="utente-tempo">${ore(u.secondi)}</span></div>`
      + `<div class="utente-riga">${giorniTesto}${fila} · ${fmtIntero.format(u.sessioni)} ${u.sessioni === 1 ? 'accesso' : 'accessi'} · ${ore(u.secondi / u.giorni)} al giorno</div>`
      + `<div class="quando">${u.primo === u.ultimo ? `solo il ${giorno(u.primo)}` : `dal ${giorno(u.primo)} al ${giorno(u.ultimo)}`}${ancora}</div></li>`;
  };
  const mostrati = utenti.slice(0, vistaUtenti.quanti);
  return `<p class="intro-coda">Ogni dispositivo che ha usato l'app dal ${giorno(inizio)}: accessi, giorni, giorni di fila e tempo. Il tempo conta solo con l'app davanti e toccata negli ultimi 5 minuti.</p>
    <div class="scelte" role="group" aria-label="Quali dispositivi">${scelte}</div>
    <div class="tessere">
      ${tessera('Dispositivi', fmtIntero.format(utenti.length), `dal ${giorno(inizio)}`)}
      ${tessera(`Attivi${ieri ? ` il ${giorno(ieri)}` : ''}`, fmtIntero.format(attiviIeri), "l'ultimo giorno intero")}
      ${tessera('Tornati', pct(tornati, utenti.length), `${fmtIntero.format(tornati)} in almeno 2 giorni diversi`)}
      ${tessera('Di fila adesso', fmtIntero.format(inFila), "da almeno 2 giorni, fino all'ultimo giorno")}
    </div>
    <div class="barra-utenti">${ordine}</div>
    <ol class="utenti">${mostrati.map(scheda).join('')}</ol>
    ${utenti.length > mostrati.length ? `<button class="bottone-tabella altri" data-utenti-altri>Mostra altri ${Math.min(50, utenti.length - mostrati.length)} di ${fmtIntero.format(utenti.length - mostrati.length)}</button>` : ''}
    <details class="spiega"><summary>Come si legge</summary><p>Accessi: le volte che l'app è stata aperta, o ripresa dopo essere andata in sottofondo, e usata.
      Giorni di fila: il numero più alto di giorni uno dopo l'altro. «Fino all'ultimo giorno»: la fila arriva all'ultimo giorno dei dati (o al giorno prima, se oggi non è ancora arrivato).
      Un dispositivo è un codice a caso nato nell'app, senza nome: chi cancella i dati dell'app o la reinstalla diventa un dispositivo nuovo.</p></details>`;
}
document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-utenti-gruppo]');
  const altri = e.target.closest('[data-utenti-altri]');
  if (!g && !altri) return;
  if (g) { vistaUtenti.gruppo = g.dataset.utentiGruppo; vistaUtenti.quanti = 50; }
  if (altri) vistaUtenti.quanti += 50;
  mostra('utenti');
});
document.addEventListener('change', (e) => {
  const s = e.target.closest('[data-utenti-ordine]');
  if (!s) return;
  vistaUtenti.ordine = s.value; vistaUtenti.quanti = 50;
  mostra('utenti');
});

function minutiPerUtente(x) {
  return `${(x.durata / x.dispositivi / 60).toLocaleString('it-IT', { maximumFractionDigits: 1 })} min`;
}

function conPunteggi(post) {
  const mediane = {};
  for (const p of Object.keys(PIATTAFORME)) mediane[p] = mediana(post.filter((x) => x.piattaforma === p).map((x) => x.vis));
  return post.map((x) => ({ ...x, punteggio: mediane[x.piattaforma] ? Math.max(x.vis, 1) / mediane[x.piattaforma] : null }));
}

// Come sono andati i video: ognuno rispetto al solito della sua piattaforma, e l'elenco degli ultimi usciti.
function paginaRisultati(d) {
  const voci = Object.entries(PIATTAFORME).map(([p, nome]) => [nome, css(p)]);
  const post = conPunteggi(d.post).sort((a, b) => b.data.localeCompare(a.data));
  const righe = post.slice(0, 30).map((x) => [
    `${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titolo)}</a>` : esc(x.titolo)}`
      + `<div class="quando"><span class="punto" style="background:${css(x.piattaforma)}"></span>${esc(PIATTAFORME[x.piattaforma])}, ${giorno(x.data)}</div>`,
    fmtIntero.format(x.vis), x.punteggio == null ? '–' : `${x.punteggio.toFixed(1).replace('.', ',')}×`]);
  return `<div class="griglia">
    ${schedaGrafico('punteggi', 'Ogni video rispetto alla sua piattaforma', 'Visualizzazioni divise per la mediana dell\'account: 2× vuol dire il doppio del solito', legenda(voci))}
    <section class="scheda"><h2>Video usciti</h2><p class="sotto">Gli ultimi 30, con il punteggio rispetto alla mediana</p>
      ${post.length ? tabella([['Video'], ['Viste', 1], ['Punteggio', 1]], righe) : '<p class="vuoto">Ancora nessun video.</p>'}
    </section></div>`;
}

function disegnaRisultati(d) {
  const post = conPunteggi(d.post).filter((x) => x.punteggio != null);
  punteggi(document.getElementById('g-punteggi'), post);
  tabelle.punteggi = () => tabella([['Piattaforma'], ['Video'], ['Uscito'], ['Punteggio', 1]],
    post.map((x) => [esc(PIATTAFORME[x.piattaforma]), esc(x.titolo), giorno(x.data), `${x.punteggio.toFixed(1).replace('.', ',')}×`]));
}

// I numeri degli account: follower e visualizzazioni per giorno di uscita.
function paginaSocial(d) {
  const voci = Object.entries(PIATTAFORME).map(([p, nome]) => [nome, css(p)]);
  const tessere = Object.entries(PIATTAFORME).filter(([p]) => d.follower[p]?.length).map(([p, nome]) => {
    const punti = d.follower[p];
    const cresce = punti.length > 7 ? punti.at(-1)[1] - punti.at(-8)[1] : null;
    return tessera(`<span class="punto" style="background:${css(p)}"></span>Follower ${esc(nome)}`, fmtIntero.format(punti.at(-1)[1]),
      cresce == null ? '' : `${cresce >= 0 ? '+' : ''}${fmtIntero.format(cresce)} in 7 giorni`);
  }).join('');
  const vis7 = d.post.filter((x) => x.data >= isoGiorno(giorniFa(7))).reduce((s, x) => s + x.vis, 0);
  return `<div class="tessere">${tessere}${tessera('Visualizzazioni, video degli ultimi 7 giorni', numero(vis7))}</div>
    <div class="schede-corte">
    ${graficoCorto('follower', 'Follower', 'Per piattaforma', '', 'Ultimi 90 giorni', legenda(voci))}
    ${graficoCorto('visual', 'Visualizzazioni dei video', 'Per giorno di uscita', numero(vis7), 'Tutti i social, ultimi numeri letti', legenda(voci))}
    </div>`;
}

function disegnaSocial(d) {
  linee(document.getElementById('g-follower'), Object.entries(PIATTAFORME)
    .filter(([p]) => d.follower[p]?.length).map(([p, nome]) => ({ nome, colore: css(p), punti: d.follower[p] })), numero, false);
  tabelle.follower = () => tabella([['Piattaforma'], ['Giorno'], ['Follower', 1]],
    Object.entries(d.follower).flatMap(([p, punti]) => punti.slice(-7).map(([g, v]) => [esc(PIATTAFORME[p]), giorno(g), fmtIntero.format(v)])));
  const giorniVideo = [...new Set(d.post.map((p) => p.data))].sort();
  const visual = Object.entries(PIATTAFORME).map(([p, nome]) => ({ nome, colore: css(p),
    valori: giorniVideo.map((gv) => d.post.filter((x) => x.piattaforma === p && x.data === gv).reduce((s, x) => s + x.vis, 0)) }));
  pile(document.getElementById('g-visual'), giorniVideo, visual);
  tabelle.visual = () => tabella([['Giorno'], ...visual.map((v) => [v.nome, 1])],
    giorniVideo.map((gv, i) => [giorno(gv), ...visual.map((v) => fmtIntero.format(v.valori[i]))]));
}

const ora = (d) => new Date(d).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Ettore, 23/11: i video da pubblicare in cartelle. Prima il social (Instagram, YouTube, TikTok); dentro, una cartella
// per esperimento (o per materia, se un video non ha esperimento); dentro, i video in ordine di uscita. In ogni social
// c'è solo quello che lì deve ancora uscire. «Semplice da leggere, senza troppe cose complicate.»
const cartelleAperte = new Set(['instagram']);
document.addEventListener('toggle', (e) => {
  const id = e.target.dataset?.cartella;
  if (!id) return;
  if (e.target.open) cartelleAperte.add(id); else cartelleAperte.delete(id);
}, true);

const nomeMateria = (m) => {
  const t = String(m || '').split('(')[0].trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Altro';
};

function schedaCoda({ v, u }) {
  const player = v.url
    ? `<video class="video-coda" controls playsinline preload="none" ${v.copertina ? `poster="${esc(v.copertina)}"` : ''} src="${esc(v.url)}"></video>`
    : '<div class="video-coda vuoto">Video non ancora caricato</div>';
  const argomento = String(v.materia || '').trim();
  return `<section class="scheda voce-coda"><div class="media-coda">${player}</div>
    <div class="testo-coda"><h2>${esc(v.titolo.replace(/^NoteGuide-/, ''))}</h2>
      <div class="uscita"><div class="quando"><strong>${u.quando ? esc(ora(u.quando)) : 'in caricamento'}</strong>${argomento ? ` · ${esc(argomento)}` : ''}</div>
      ${u.didascalia ? `<details><summary>Leggi la descrizione</summary><p class="didascalia">${esc(u.didascalia)}</p></details>` : ''}</div></div></section>`;
}

function paginaCoda(d) {
  const esperimenti = new Map((d.esperimenti || []).map((e) => [Number(e.id), e]));
  const cartelle = ['instagram', 'youtube', 'tiktok'].map((p) => {
    const voci = d.coda.flatMap((v) => v.uscite.filter((u) => u.piattaforma === p).map((u) => ({ v, u })))
      .sort((a, b) => String(a.u.quando || '9999').localeCompare(String(b.u.quando || '9999')));
    if (!voci.length) return '';
    const gruppi = new Map();
    for (const x of voci) {
      const e = x.v.esperimento != null ? esperimenti.get(Number(x.v.esperimento)) : null;
      const id = e ? `e${e.id}` : `m-${nomeMateria(x.v.materia)}`;
      if (!gruppi.has(id)) {
        gruppi.set(id, { id, nome: e ? e.nome : nomeMateria(x.v.materia),
          sotto: e ? (e.stato === 'in_corso' ? 'Esperimento in corso' : 'Esperimento chiuso') : 'Senza esperimento', voci: [] });
      }
      gruppi.get(id).voci.push(x);
    }
    const sotto = [...gruppi.values()].map((g) => {
      const chiave = `${p}-${g.id}`;
      return `<details class="cartella sotto-cartella" data-cartella="${esc(chiave)}"${cartelleAperte.has(chiave) ? ' open' : ''}>
        <summary><span class="nome-cartella">${esc(g.nome)}</span><span class="info-cartella">${esc(g.sotto)} · ${g.voci.length} video ${g.voci[0].u.quando ? ` · il primo ${esc(ora(g.voci[0].u.quando))}` : ''}</span></summary>
        <div class="dentro-cartella">${g.voci.map(schedaCoda).join('')}</div></details>`;
    }).join('');
    return `<details class="cartella" data-cartella="${p}"${cartelleAperte.has(p) ? ' open' : ''}>
      <summary><span class="nome-cartella"><span class="punto" style="background:${css(p)}"></span>${esc(PIATTAFORME[p])}</span><span class="info-cartella">${voci.length} video${voci.some((x) => x.u.quando) ? ` · fino al ${esc(giorno(voci.filter((x) => x.u.quando).at(-1).u.quando))}` : ''}</span></summary>
      <div class="dentro-cartella">${sotto}</div></details>`;
  }).join('');
  if (!cartelle) return '<section class="scheda"><h2>In uscita</h2><p class="vuoto">Nessun video in programma.</p></section>';
  return `<p class="sotto intro-coda">I video in programma, divisi per social e per esperimento. Tocca una cartella per aprirla. Escono da soli all'ora scritta; appena un video esce su un social sparisce da quella cartella.</p>${cartelle}`;
}

// I video prodotti, dal più nuovo: la copertina, a che punto sono e come sono andati su ogni social.
const STATI_VIDEO = { idea: 'Idea', in_lavorazione: 'In lavorazione', in_revisione: 'Da rivedere', bocciato: 'Bocciato',
  in_coda: 'In coda', uscito: 'Uscito', analizzato: 'Analizzato' };
const USCITE = { pubblicata: ['bene', 'Uscito'], programmata: ['attenzione', 'Programmato'], in_corso: ['attenzione', 'In caricamento'], errore: ['grave', 'Errore'] };

// Ettore, 23/11: «voglio vedere solo quelli» che non sono ancora usciti (compresi quelli degli esperimenti); i video già
// usciti, anche su un solo social, e i bocciati non si vedono più. I numeri dei video usciti restano in Risultati.
function paginaVideo(d) {
  // Un video resta «in_coda» anche dopo le prime uscite: se è già uscito da qualche parte non si mostra.
  const statoVero = (v) => (v.stato === 'in_coda' && v.uscite.some((u) => u.stato === 'pubblicata') ? 'uscito' : v.stato);
  const daUscire = d.video.filter((v) => !['uscito', 'analizzato', 'bocciato'].includes(statoVero(v)))
    .map((v) => ({ ...v, uscite: primaInstagram(v.uscite) })).sort(ordineInstagram);
  if (!daUscire.length) return '<section class="scheda"><h2>Video</h2><p class="vuoto">Nessun video da far uscire.</p></section>';
  const schede = daUscire.map((v) => {
    const stato = statoVero(v);
    const colore = { bocciato: 'grave', uscito: 'bene', analizzato: 'bene', in_revisione: 'attenzione' }[stato] || '';
    const uscite = v.uscite.map((u) => {
      const [classe, nome] = USCITE[u.stato] || ['', u.stato];
      const social = u.url ? `<a href="${esc(u.url)}" target="_blank" rel="noopener">${esc(PIATTAFORME[u.piattaforma])}</a>` : esc(PIATTAFORME[u.piattaforma]);
      return `<li><span class="punto" style="background:${css(u.piattaforma)}"></span><strong>${social}</strong>
        <span class="stato ${classe}">${nome}</span>${u.quando ? ` ${esc(giorno(u.quando))}` : ''}${u.vis != null ? ` · ${numero(u.vis)} visualizzazioni` : ''}</li>`;
    }).join('');
    // La copertina, se è ancora nel bucket; altrimenti un riquadro vuoto (vedi il gestore degli errori delle immagini).
    const copertina = v.copertina
      ? `<img class="anteprima-video" src="${esc(v.copertina)}" alt="Copertina di ${esc(v.titolo)}" loading="lazy">`
      : '<div class="anteprima-video vuoto">Senza copertina</div>';
    const guarda = v.url && !v.uscite.length ? `<a class="sotto" href="${esc(v.url)}" target="_blank" rel="noopener">Guarda il video</a>` : '';
    return `<section class="scheda voce-video">${copertina}
      <div><h2>${esc(v.titolo)}</h2>
        <p class="sotto"><span class="stato ${colore}">${esc(STATI_VIDEO[stato] || stato)}</span> · fatto il ${esc(giorno(v.creato))}</p>
        ${uscite ? `<ul class="uscite-video">${uscite}</ul>` : '<p class="vuoto">Non ancora dato ai social.</p>'}${guarda}</div></section>`;
  }).join('');
  return `<p class="sotto intro-coda">I ${daUscire.length} video non ancora usciti, compresi quelli degli esperimenti: prima quelli che escono su Instagram, in ordine di ora. Appena un video esce sparisce da qui.</p><div class="griglia-video">${schede}</div>`;
}

// Le copertine dei video già usciti dappertutto possono non esserci più nel bucket: al posto dell'immagine rotta, il riquadro vuoto.
document.addEventListener('error', (e) => {
  if (!e.target.matches?.('img.anteprima-video')) return;
  const vuoto = document.createElement('div');
  vuoto.className = 'anteprima-video vuoto';
  vuoto.textContent = 'Copertina non più disponibile';
  e.target.replaceWith(vuoto);
}, true);

// Grassetto, corsivo e codice dentro una riga di markdown, dopo aver tolto l'HTML.
const mdRiga = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*?)\*/g, '$1<i>$2</i>');

// Il markdown dei resoconti degli agenti: titoli, elenchi, tabelle e paragrafi. Basta questo, niente librerie.
function markdown(testo) {
  const out = [];
  let elenco = null;
  let tab = null;
  const chiudi = () => {
    if (elenco) out.push(`<${elenco.tipo}>${elenco.voci.map((v) => `<li>${v}</li>`).join('')}</${elenco.tipo}>`);
    if (tab) out.push(tabella(tab[0].map((t) => [t]), tab.slice(1).map((r) => r.map(mdRiga))));
    elenco = tab = null;
  };
  for (const riga of String(testo).split('\n')) {
    const t = riga.trim();
    const voce = t.match(/^(-|\d+\.)\s+(.*)/);
    if (t.startsWith('|')) {
      if (elenco) chiudi();
      const celle = t.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (!celle.every((c) => /^:?-+:?$/.test(c))) (tab ||= []).push(celle);
    } else if (voce && !(riga.startsWith(' ') && elenco)) {
      const tipo = voce[1] === '-' ? 'ul' : 'ol';
      if (tab || (elenco && elenco.tipo !== tipo)) chiudi();
      (elenco ||= { tipo, voci: [] }).voci.push(mdRiga(voce[2]));
    } else if (t && elenco && riga.startsWith(' ')) {
      // Riga rientrata: continua la voce di prima (anche un sotto-punto).
      elenco.voci[elenco.voci.length - 1] += (voce ? '<br>• ' + mdRiga(voce[2]) : ' ' + mdRiga(t));
    } else {
      chiudi();
      const titolo = t.match(/^(#{1,4})\s+(.*)/);
      if (titolo) out.push(`<h${Math.min(titolo[1].length + 2, 5)}>${mdRiga(titolo[2])}</h${Math.min(titolo[1].length + 2, 5)}>`);
      else if (t) out.push(`<p>${mdRiga(t)}</p>`);
    }
  }
  chiudi();
  return out.join('');
}

// I resoconti di Direttore e Scout sono lunghi (9-11 mila caratteri). Sul telefono si legge la parte «In 3 righe»;
// il resto si apre con «Leggi tutto» (Matteo, 22/11: «i testi sono un po' troppo lunghi»).
function inBreve(testo) {
  const righe = String(testo || '').split('\n');
  const da = righe.findIndex((t) => /^#{1,4}\s+in (3|tre) righe/i.test(t.trim()));
  if (da < 0) return '';
  const fine = righe.findIndex((t, i) => i > da && /^#{1,4}\s/.test(t.trim()));
  return righe.slice(da + 1, fine < 0 ? undefined : fine).join('\n').trim();
}
function resocontoCorto(testo, apri = 'Leggi tutto') {
  const breve = inBreve(testo);
  if (!breve) return `<details class="resoconto"><summary>${apri}</summary>${markdown(testo || '')}</details>`;
  return `<div class="resoconto">${markdown(breve)}</div><details class="resoconto"><summary>${apri}</summary>${markdown(testo)}</details>`;
}
// Solo il segno dell'elenco o del titolo: un «**» all'inizio resta, se no il grassetto si apre e non si chiude.
const primaRiga = (testo) => String(testo || '').split(/\r?\n/).map((t) => t.replace(/^\s*(?:[>#]+|[-*]|\d+\.)\s+/, '').trim()).find(Boolean) || '';

// «Azioni del Direttore»: il motivo è una riga sola, ma in `dati.azioni` ci sono le azioni una per una.
function schedaDecisione(x, i) {
  const lista = Array.isArray(x.dati?.azioni) && x.dati.azioni.length ? x.dati.azioni : null;
  const riga = lista ? `${lista.length} ${lista.length === 1 ? 'azione' : 'azioni'}` : primaRiga(x.motivo);
  const dentro = lista ? `<ul class="elenco">${lista.map((a) => `<li>${mdRiga(a)}</li>`).join('')}</ul>`
    : `<div class="resoconto">${markdown(x.motivo || '')}${x.dati?.resoconto ? markdown(x.dati.resoconto) : ''}</div>`;
  const testo = lista ? String(lista[0]) : riga;
  return apri(`decisione-${x.alle}-${i}`, `${esc(x.decisione)}`, `<b>${esc(nomeAgente(x.agente))}</b> · ${fa(x.alle)} · ${mdRiga(testo.slice(0, 110))}${testo.length > 110 ? '…' : ''}`,
    lista ? riga : '', dentro);
}

// Matteo, 8/12: «la sezione del Direttore per noi è illeggibile». I giri del Direttore diventano «Giro delle 09:37»
// con le sue 3 righe; i cambi d'orario del Programmatore (uno per video, con i nomi lunghi dei file) stanno tutti in una
// scheda sola, scritti come «anticipato» o «spostato»; le liste di video si contano e si aprono.
const nomeVideo = (t) => String(t || '').replace(/^noteguide-/i, '');
const quandoProgramma = (s) => { const m = String(s).match(/(\d{2})\/(\d{2}) (\d{2}):(\d{2})/); return m ? `${m[2]}${m[1]}${m[3]}${m[4]}` : s; };
function rigaOrario(x) {
  const m = String(x.decisione).match(/^«(.+?)» su (\w+): dalle (\d{2}\/\d{2} \d{2}:\d{2}) alle (\d{2}\/\d{2} \d{2}:\d{2})(?:, (.+))?$/);
  if (!m) return `<li>${esc(x.decisione)} <span class="quando">${fa(x.alle)}</span></li>`;
  const [, video, social, da, a, nota] = m;
  const verso = quandoProgramma(a) < quandoProgramma(da) ? 'anticipato' : 'spostato più avanti';
  const bello = (s) => s.replace(/(\d{2}\/\d{2}) (\d{2}:\d{2})/, '$1 alle $2');
  return `<li><b>${esc(nomeVideo(video))}</b> (${esc(PIATTAFORME[social.toLowerCase()] || social)}): ${verso}, esce il ${esc(bello(a))} invece del ${esc(bello(da))}`
    + `${nota ? ` <span class="quando">(${esc(nota)})</span>` : ''}<div class="quando">${fa(x.alle)}</div></li>`;
}
function schedaGiro(x, i) {
  const m = String(x.decisione).match(/(\d{2}\/\d{2}) (\d{2}:\d{2})/);
  const titolo = m ? `Giro del Direttore, ${m[1]} alle ${m[2]}` : esc(x.decisione);
  const prima = primaRiga(x.motivo).replace(/\*\*/g, '');
  return apri(`decisione-${x.alle}-${i}`, titolo, `${fa(x.alle)} · ${mdRiga(prima.slice(0, 140))}${prima.length > 140 ? '…' : ''}`, '',
    `<div class="resoconto">${markdown(x.motivo || '')}</div><p class="sotto"><a href="#direttore/resoconti">Il resoconto intero è in Resoconti</a></p>`);
}
function schedaAppenaPronti(x, i) {
  const lista = Array.isArray(x.dati?.appena_pronto) ? x.dati.appena_pronto : [];
  const social = (String(x.decisione).match(/^Su (\w+)/) || [])[1] || '';
  return apri(`decisione-${x.alle}-${i}`, `${lista.length} video escono appena pronti${social ? ` su ${esc(social)}` : ''}`,
    `${fa(x.alle)}${x.motivo ? ` · ${esc(x.motivo)}` : ''}`, '',
    `<ul class="elenco stretto">${lista.map((v) => `<li>${esc(nomeVideo(v))}</li>`).join('')}</ul>`);
}
function paginaDecisioni(d) {
  // Il Capo controlla la fila ogni mezz'ora: le sue righe stanno chiuse in fondo, se no coprono tutto il resto.
  const capo = (d.capo || []).length ? apri('capo', 'Il Capo: controlli automatici', `Ultimi ${d.capo.length}`, '',
    `<ul class="elenco">${d.capo.map((x) => `<li>${esc(x.decisione)} <span class="quando">${fa(x.alle)}</span></li>`).join('')}</ul>`) : '';
  // I giri del Direttore qui si vedono (prima stavano solo in Resoconti): sono le sue scelte, in 3 righe.
  const decisioni = d.decisioni;
  const eOrario = (x) => x.agente === 'programmatore' && /^«.+?» su \w+: dalle /.test(x.decisione);
  const orari = decisioni.filter(eOrario);
  const altre = decisioni.filter((x) => !eOrario(x));
  const scheda = (x, i) => (/^Giro del Direttore/.test(x.decisione) ? schedaGiro(x, i)
    : Array.isArray(x.dati?.appena_pronto) ? schedaAppenaPronti(x, i) : schedaDecisione(x, i));
  const cambi = orari.length ? apri('orari', 'Orari di uscita cambiati', `${orari.length} ${orari.length === 1 ? 'cambio' : 'cambi'}, l'ultimo ${fa(orari[0].alle)}. Li fa il Programmatore`, String(orari.length),
    `<ul class="elenco">${orari.map(rigaOrario).join('')}</ul>`) : '';
  return `<p class="intro-coda">Le scelte prese dagli agenti, le più nuove in cima. Tocca per leggerle. Gli esperimenti e cosa hanno insegnato sono in Esperimenti.</p>
    <div class="schede-corte">${cambi}${altre.length ? altre.map(scheda).join('') : '<p class="vuoto">Ancora nessuna decisione.</p>'}${capo}</div>`;
}

// Lo Scout AI (Ettore, 16/11; due giri dal 25/11, Matteo): l'AI gratuita ogni 3 giorni, con il banco; le fasce a
// pagamento ogni 2 settimane, solo ricerca. Qui per ognuno l'ultimo controllo, le proposte e i giri prima.
const FASCE = { gratuita: 'AI gratuita', economico: 'Economico', bilanciato: 'Bilanciato', preciso: 'Preciso' };
const GIRI_SCOUT = {
  gratuita: { ogni: 3, nome: 'AI gratuita', cosa: 'Ogni 3 giorni la sera: i numeri della catena, i modelli poco costosi provati sul banco e i fogli del banco' },
  pagamento: { ogni: 14, nome: 'A pagamento', cosa: 'Ogni 2 settimane la sera: le fasce che gli studenti pagano, solo ricerca online' },
};
// Come il gestionale (`agenti.giri`): i giorni dall'anno 1 divisi per N; il giro è dovuto una sera per periodo.
function prossimoGiro(ogni, ultimo) {
  const oggi = new Date();
  const ordinale = (x) => Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5) + 719163;
  const periodo = Math.floor(ordinale(oggi) / ogni);
  const fatto = ultimo && Math.floor(ordinale(new Date(ultimo.alle)) / ogni) === periodo;
  if (!fatto) return oggi.getHours() < 21 ? 'stasera dalle 21' : "appena il PC con l'app è acceso, entro pochi giorni";
  const x = new Date(oggi);
  x.setDate(x.getDate() + (periodo + 1) * ogni - ordinale(oggi));
  return `${x.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} dalle 21`;
}
function schedaSoglia(p) {
  return `<li><b>${mdRiga(p.titolo)}</b><div class="cambio">${esc(p.soglia)}: ${esc(p.oggi)} → <b>${esc(p.proposta)}</b></div>
    <div class="motivo">${mdRiga(p.perche)}</div></li>`;
}
function schedaGiroScout(giri, modo) {
  const g = GIRI_SCOUT[modo];
  const [ultimo, ...prima] = giri;
  const prossimo = `<p class="sotto" style="margin:8px 0 0">Prossimo giro: ${prossimoGiro(g.ogni, ultimo)}, sul PC con la cartella dell'app.</p>`;
  if (!ultimo) return apri(`scout-${modo}`, `Scout AI: ${g.nome}`, 'Non ha ancora fatto il primo giro', '', `<p class="sotto">${g.cosa}</p>${prossimo}`);
  const proposte = ultimo.dati?.proposte || [];
  const soglie = ultimo.dati?.soglie || [];
  const n = proposte.length + soglie.length;
  const novita = n ? `<span class="stato attenzione">${n === 1 ? 'Una proposta' : `${n} proposte`}</span>` : '<span class="stato bene">Nessuna novità</span>';
  return apri(`scout-${modo}`, `Scout AI: ${g.nome}`, `Ultimo giro ${fa(ultimo.alle)}`, novita, `<p class="sotto">${g.cosa}</p>
      ${n ? `<ul class="elenco">${proposte.map(schedaProposta).join('')}${soglie.map(schedaSoglia).join('')}</ul>
      <p class="sotto" style="margin:8px 0 0">Se una proposta vi convince, ditelo alla chat dell'app: lo Scout non tocca mai l'app.</p>` : ''}
      ${ultimo.dati?.resoconto ? resocontoCorto(ultimo.dati.resoconto, 'Leggi il resoconto') : `<p>${mdRiga(ultimo.motivo)}</p>`}
      ${(ultimo.dati?.controllati || []).length ? `<details class="resoconto"><summary>Modelli controllati (${ultimo.dati.controllati.length})</summary><p>${ultimo.dati.controllati.map((m) => `<code>${esc(m)}</code>`).join(' ')}</p></details>` : ''}
      ${prima.length ? `<details class="resoconto"><summary>Giri prima (${prima.length})</summary><ul class="elenco">${prima.map((x) => `<li>${esc(x.decisione)} <span class="quando">${fa(x.alle)}</span>`
        + [...(x.dati?.proposte || []), ...(x.dati?.soglie || [])].map((p) => `<div class="motivo">${mdRiga(p.titolo)}</div>`).join('')
        + (x.dati?.resoconto ? `<details class="resoconto"><summary>Leggi</summary>${markdown(x.dati.resoconto)}</details>` : '') + '</li>').join('')}</ul></details>` : ''}
      ${prossimo}`);
}
function schedaProposta(p) {
  const tasto = p.tasto && p.tasto !== 'tutti' ? ` · ${esc(p.tasto[0].toUpperCase() + p.tasto.slice(1))}` : '';
  return `<li><b>${mdRiga(p.titolo)}</b>
    <div class="cambio"><code>${esc(p.al_posto_di)}</code> → <code>${esc(p.modello)}</code></div>
    <div class="motivo">${esc(FASCE[p.fascia] || p.fascia)}${tasto} · ${p.provato_sul_banco ? '<span class="stato bene">Provato sul banco</span>' : '<span class="stato attenzione">Non provato</span>'}</div>
    <details class="resoconto"><summary>Prezzi, privacy e fonti</summary>
      <p><b>Perché.</b> ${mdRiga(p.perche)}</p><p><b>Prezzi.</b> ${mdRiga(p.prezzi)}</p><p><b>Dove vanno le foto.</b> ${mdRiga(p.privacy)}</p>
      ${(p.fonti || []).length ? `<ul>${p.fonti.map((f) => `<li><a href="${esc(f)}" target="_blank" rel="noopener">${esc(String(f).replace(/^https?:\/\/(www\.)?/, '').slice(0, 60))}</a></li>`).join('')}</ul>` : ''}
    </details></li>`;
}
// La catena dell'AI gratuita (Matteo, 24/11): chi ha risposto (Particle-1 flex, standard, Gemma), i tempi e il costo.
const GRADINI = { flex: 'Particle flex', standard: 'Particle standard', gemma: 'Gemma (riserva)' };
const ESITI_PASSO = { ok: 'ok', coda: 'in coda', fermo: 'fermo a metà', vuoto: 'vuoto', credito: 'credito finito', errore: 'errore', tetto: 'tetto del giorno' };
function schedaCatena(d) {
  const giorni = d.catenaGiorni || [];
  const ultime = d.catenaRichieste || [];
  if (!giorni.length && !ultime.length) {
    return { tessere: '', dettagli: '<p class="vuoto">Catena: ancora nessun dato. Arrivano quando il server con flex → standard → Gemma è pubblicato.</p>' };
  }
  const oggi = giorni.at(-1)?.giorno;
  const diOggi = giorni.filter((g) => g.giorno === oggi);
  const conta = (righe, f) => righe.filter(f).reduce((s, g) => s + g.quanti, 0);
  const tot = conta(diOggi, () => true);
  const quota = (n) => (tot ? `${Math.round((n / tot) * 100)}%` : '–');
  const costo = diOggi.reduce((s, g) => s + Number(g.costo_usd), 0);
  const primo = (gr) => { const g = diOggi.find((x) => x.gradino === gr && x.esito === 'ok' && x.primo_medio_ms != null); return g ? `${(g.primo_medio_ms / 1000).toFixed(1).replace('.', ',')} s` : '–'; };
  const errori = conta(diOggi, (g) => g.esito !== 'ok');
  const tessere = `
      <section class="scheda tessera"><div class="etichetta">Richieste ${giorno(oggi)}</div><div class="valore">${numero(tot)}</div>
        <div class="delta">Flex ${quota(conta(diOggi, (g) => g.gradino === 'flex' && g.esito === 'ok'))}, standard ${quota(conta(diOggi, (g) => g.gradino === 'standard' && g.esito === 'ok'))}, Gemma ${quota(conta(diOggi, (g) => g.gradino === 'gemma' && g.esito === 'ok'))}${errori ? `, <strong>errori ${errori}</strong>` : ''}</div></section>
      <section class="scheda tessera"><div class="etichetta">Spesa ${giorno(oggi)}</div><div class="valore">${fmtDollariPiccoli.format(costo)}</div>
        <div class="delta">Tetto 2 $ al giorno: oltre risponde solo Gemma</div></section>
      <section class="scheda tessera"><div class="etichetta">Primo pezzo, in media</div><div class="valore">${primo('flex')}</div>
        <div class="delta">Flex; standard ${primo('standard')}. «In coda» oggi: ${numero(diOggi.reduce((s, g) => s + (g.flex_in_coda || 0), 0))}</div></section>`;
  const perGiorno = [...new Set(giorni.map((g) => g.giorno))].sort().reverse().map((gg) => {
    const r = giorni.filter((g) => g.giorno === gg);
    return [giorno(gg), numero(conta(r, (g) => g.gradino === 'flex' && g.esito === 'ok')), numero(conta(r, (g) => g.gradino === 'standard' && g.esito === 'ok')),
      numero(conta(r, (g) => g.gradino === 'gemma' && g.esito === 'ok')), numero(conta(r, (g) => g.esito !== 'ok')),
      fmtDollariPiccoli.format(r.reduce((s, g) => s + Number(g.costo_usd), 0))];
  });
  const passi = (x) => (x.passi || []).map((p) => `${esc(GRADINI[p.g] || p.g)}: ${esc(ESITI_PASSO[p.esito] || p.esito)}`).join(' → ');
  const centesimi = (usd) => (Number(usd) * 100).toFixed(3).replace('.', ',');
  const secondi = (ms) => (ms == null ? '–' : `${(ms / 1000).toFixed(1).replace('.', ',')} s`);
  return { tessere, dettagli: `
      ${apri('catena-giorni', 'Chi risponde, per giorno', 'Flex, standard, Gemma, errori e spesa degli ultimi 14 giorni', '', `<p class="sotto">Ogni richiesta gratuita prova Particle flex (costa metà), poi standard, poi Gemma. Si aggiorna ogni mezz'ora.</p><div style="overflow-x:auto">${tabella([['Giorno'], ['Flex', 1], ['Std', 1], ['Gemma', 1], ['Err.', 1], ['Spesa', 1]], perGiorno)}</div>`)}
      ${apri('catena-ultime', 'Ultime richieste', 'I passi di ognuna, i tempi e il costo', String(ultime.length), `<div style="overflow-x:auto">${tabella([['Passi'], ['Primo', 1], ['Durata', 1], ['Cent.', 1]],
        ultime.map((x) => [`${passi(x) || esc(GRADINI[x.gradino] || x.gradino)}<div class="quando">${fa(x.quando)}</div>`, secondi(x.primo_ms), secondi(x.durata_ms), centesimi(x.costo_usd)]))}</div>
      <p class="sotto" style="margin:8px 0 0">Costo in centesimi di dollaro: una verifica su flex ne costa circa 0,035, su standard 0,064.</p>`)}` };
}

// AI (Matteo, 25/11: fra le sezioni principali). Gratuita: il credito, chi risponde nella catena e lo Scout dei
// modelli gratuiti. A pagamento: lo Scout delle fasce e i modelli nell'app oggi.
const giriScout = (d, modo) => (d.scout || []).filter((g) => (g.dati?.modo || 'gratuita') === modo);
function paginaGratuita(d) {
  const catena = schedaCatena(d);
  const sp = spesaAIGiorni(d.credito);
  const tot = sp.reduce((s, x) => s + x.tasti + x.banco, 0);
  const istogramma = graficoCorto('spesa-ai', 'Spesa AI per giorno', 'Tasti dell\'app e prove dei modelli, ultimi 30 giorni',
    sp.length ? fmtDollariPiccoli.format(tot) : '–',
    sp.length ? `Dal ${giorno(sp[0].giorno)}. Giorno di OpenRouter (UTC): parte all'1:00. Tocca una colonna per i numeri.` : 'Ancora nessuna lettura del conto OpenRouter.',
    legenda([['Tasti dell\'app (AI gratuita)', css('app')], ['Prove dei modelli (banco)', css('attenzione')]]),
    'Ogni colonna è un giorno. In viola quanto hanno speso i tasti dell\'app con l\'AI gratuita (Particle e Gemma), in giallo le prove dei modelli dello Scout sul banco. Il conto è lo stesso, quello di OpenRouter: la parte dei tasti è la spesa del giorno meno quella del banco.');
  return `<div class="tessere">${schedaCredito(d.credito)}${catena.tessere}</div>
    <div class="schede-corte">${istogramma}${schedaGiroScout(giriScout(d, 'gratuita'), 'gratuita')}${catena.dettagli}</div>`;
}
// La spesa AI per giorno (Matteo, 15/12): dal conto OpenRouter, «oggi» è la spesa del giorno della chiave e «banco»
// quella delle prove dei modelli (una riga per PC); i tasti dell'app sono la differenza.
function spesaAIGiorni(righe) {
  const giorni = [...new Set((righe || []).filter((r) => r.voce === 'oggi' || r.voce === 'banco').map((r) => r.giorno))].sort();
  return giorni.map((g) => {
    const di = (voce) => righe.filter((r) => r.giorno === g && r.voce === voce).reduce((s, r) => s + Number(r.usd), 0);
    const banco = di('banco');
    return { giorno: g, banco, tasti: Math.max(0, di('oggi') - banco) };
  });
}
function disegnaGratuita(d) {
  const sp = spesaAIGiorni(d.credito);
  const el = document.getElementById('g-spesa-ai');
  if (!el || !sp.length) return;
  pile(el, sp.map((x) => x.giorno), [
    { nome: 'Tasti dell\'app', colore: css('app'), valori: sp.map((x) => +x.tasti.toFixed(4)) },
    { nome: 'Prove dei modelli', colore: css('attenzione'), valori: sp.map((x) => +x.banco.toFixed(4)) }], (v) => fmtDollariPiccoli.format(v));
  tabelle['spesa-ai'] = () => tabella([['Giorno'], ['Tasti', 1], ['Prove', 1], ['Totale', 1]],
    [...sp].reverse().map((x) => [giorno(x.giorno), fmtDollariPiccoli.format(x.tasti), fmtDollariPiccoli.format(x.banco), fmtDollariPiccoli.format(x.tasti + x.banco)]));
}
// L'AI a pagamento dell'app (Matteo, 22/12: «quanta gente usa i modelli e quali, e quanto consuma»). Dal server
// dell'app (/api/conti → ai_pagamento): la spesa per giorno c'è da sempre, i modelli dal 22/12, le ricariche vere di
// App Store e Play. Gli euro della spesa sono quello che costa a noi il modello; quelli delle ricariche il prezzo pagato.
const nomeModello = (id) => String(id || '?').replace(/^claude-/, 'Claude ').replace(/-(\d+)-(\d+)$/, ' $1.$2').replace(/-(\d+)$/, ' $1')
  .replace(/\b(sonnet|opus|haiku)\b/, (m) => m[0].toUpperCase() + m.slice(1)).replace(/^gemini/, 'Gemini');
const COLORI_MODELLI = ['app', 'bene', 'attenzione', 'instagram', 'tiktok'];
const fmtEuroPiccoli = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 3 });
function quadroPagamento(d, giorni = 30) {
  const da = isoGiorno(giorniFa(giorni - 1));
  const righe = (d.aiPagamento || []).filter((r) => r.giorno >= da);
  const di = (voce) => righe.filter((r) => r.voce === voce);
  const modelli = [...new Set(di('modello').map((r) => r.modello))].sort();
  const giorniTutti = [...new Set(righe.filter((r) => r.voce !== 'periodo').map((r) => r.giorno))].sort();
  const ultimaLettura = (d.aiPagamento || []).filter((r) => r.voce === 'periodo').map((r) => r.giorno).sort().pop();
  const periodo = (d.aiPagamento || []).filter((r) => r.voce === 'periodo' && r.giorno === ultimaLettura);
  const somma = (rr, k) => rr.reduce((s, r) => s + Number(r[k]), 0);
  return { giorni: giorniTutti, modelli, spesa: di('spesa'), perModello: di('modello'), ricariche: di('ricarica'), periodo, somma };
}
function paginaPagamento(d) {
  const q = quadroPagamento(d);
  const tutti = q.periodo.find((r) => !r.modello);
  const spesaTot = q.somma(q.spesa, 'euro');
  const tessere = `<div class="tessere">
    ${tessera('Ricariche, 30 giorni', numero(q.somma(q.ricariche, 'richieste')), q.ricariche.length ? `${euro(q.somma(q.ricariche, 'euro'))} pagati` : 'nessuna')}
    ${tessera('Persone che la usano', tutti ? numero(tutti.persone) : '–', 'diverse, ultimi 60 giorni')}
    ${tessera('Risposte, 30 giorni', numero(q.somma(q.spesa, 'richieste')), `${numero(q.spesa.length)} giorni con uso`)}
    ${tessera('Spesa modelli, 30 giorni', q.spesa.length ? euro(spesaTot) : '–', 'quanto costa a noi')}</div>`;
  const leg = q.modelli.length
    ? legenda(q.modelli.map((m, i) => [esc(nomeModello(m)), css(COLORI_MODELLI[i % COLORI_MODELLI.length])]))
    : legenda([['Modello non segnato', '#9a9a9a']]);
  const primaDel22 = q.spesa.some((r) => r.giorno < '2026-12-22');
  const legTutta = q.modelli.length && primaDel22 ? legenda([...q.modelli.map((m, i) => [esc(nomeModello(m)), css(COLORI_MODELLI[i % COLORI_MODELLI.length])]), ['Modello non segnato', '#9a9a9a']]) : leg;
  const grafico = graficoCorto('pagamento', 'Spesa AI a pagamento per giorno', 'Per modello, ultimi 30 giorni',
    q.spesa.length ? euro(spesaTot) : '–',
    q.modelli.length ? 'I modelli si contano dal 22/12: prima c\'è solo il totale. Tocca per i numeri.' : 'Il modello si conta dal 22/12: per ora c\'è solo il totale del giorno.',
    legTutta, 'Ogni colonna è un giorno: quanto è costato a noi rispondere a chi usa l\'AI a pagamento, diviso per modello. Prima del 22/12 il server non segnava il modello, quindi quei giorni sono in grigio come «modello non segnato».');
  const persone = graficoCorto('pagamento-persone', 'Persone al giorno', 'Quante persone diverse hanno usato l\'AI a pagamento',
    q.spesa.length ? numero(Math.max(...q.spesa.map((r) => r.persone))) : '–', 'Il numero grande è il giorno con più persone.', '',
    'Ogni colonna è un giorno: le persone diverse che quel giorno hanno avuto almeno una risposta dall\'AI a pagamento.');
  const tabModelli = q.periodo.filter((r) => r.modello).sort((a, b) => b.euro - a.euro);
  const modelli = `<section class="scheda"><h2>Modelli usati</h2><p class="sotto">Ultimi 60 giorni, dal 22/12${q.periodo.length ? `, letto il ${giorno(q.periodo[0].giorno)}` : ''}</p>
    ${tabModelli.length ? tabella([['Modello'], ['Persone', 1], ['Risposte', 1], ['Spesa', 1], ['A risposta', 1]],
      tabModelli.map((r) => [esc(nomeModello(r.modello)), numero(r.persone), numero(r.richieste), euro(Number(r.euro)), r.richieste ? fmtEuroPiccoli.format(r.euro / r.richieste) : '–']))
      : '<p class="vuoto">Ancora nessuna risposta a pagamento con il modello segnato.</p>'}</section>`;
  const ric = `<section class="scheda"><h2>Ricariche</h2><p class="sotto">App Store e Play, prezzo pagato (senza il benvenuto)</p>
    ${q.ricariche.length ? tabella([['Giorno'], ['Ricariche', 1], ['Persone', 1], ['Pagato', 1]],
      [...q.ricariche].reverse().map((r) => [giorno(r.giorno), numero(r.richieste), numero(r.persone), euro(Number(r.euro))]))
      : '<p class="vuoto">Nessuna ricarica negli ultimi 30 giorni.</p>'}</section>`;
  const giri = d.scout || [];
  const conApp = giri.find((g) => g.dati?.app);
  const app = conApp?.dati.app;
  const inUso = app ? `<section class="scheda"><h2>Nell'app oggi</h2><p class="sotto">Letto dai file dell'app ${fa(conApp.alle)}</p>
      ${tabella([['Fascia'], ['Modello']], (app.a_pagamento || []).map((m) => [esc(m.nome || m.id) + (m.id === app.predefinito ? ' <span class="quando">(di base)</span>' : ''), `<code>${esc(m.id)}</code>`]))}</section>`
    : '';
  return `${tessere}<div class="schede-corte" style="margin-top:12px">${grafico}${persone}${schedaGiroScout(giriScout(d, 'pagamento'), 'pagamento')}</div>
    <div class="griglia" style="margin-top:12px">${modelli}${ric}${inUso}</div>`;
}
function disegnaPagamento(d) {
  const q = quadroPagamento(d);
  const el = document.getElementById('g-pagamento');
  if (el && q.giorni.length) {
    const serie = q.modelli.map((m, i) => ({ nome: nomeModello(m), colore: css(COLORI_MODELLI[i % COLORI_MODELLI.length]),
      valori: q.giorni.map((g) => +q.somma(q.perModello.filter((r) => r.giorno === g && r.modello === m), 'euro').toFixed(4)) }));
    // La parte del giorno senza modello segnato (prima del 22/12): il totale meno i modelli.
    const senza = q.giorni.map((g) => +Math.max(0, q.somma(q.spesa.filter((r) => r.giorno === g), 'euro')
      - q.somma(q.perModello.filter((r) => r.giorno === g), 'euro')).toFixed(4));
    if (senza.some((v) => v > 0.00005)) serie.push({ nome: 'Modello non segnato', colore: '#9a9a9a', valori: senza });
    pile(el, q.giorni, serie, (v) => fmtEuroPiccoli.format(v));
    tabelle.pagamento = () => tabella([['Giorno'], ['Persone', 1], ['Risposte', 1], ['Spesa', 1]],
      [...q.spesa].reverse().map((r) => [giorno(r.giorno), numero(r.persone), numero(r.richieste), euro(Number(r.euro))]));
  }
  const ep = document.getElementById('g-pagamento-persone');
  if (ep && q.spesa.length) {
    pile(ep, q.spesa.map((r) => r.giorno), [{ nome: 'Persone', colore: css('app'), valori: q.spesa.map((r) => r.persone) }]);
    tabelle['pagamento-persone'] = () => tabella([['Giorno'], ['Persone', 1]], [...q.spesa].reverse().map((r) => [giorno(r.giorno), numero(r.persone)]));
  }
}

function paginaSistema(d) {
  const pc = d.pc.map((p) => {
    const acceso = Date.now() - new Date(p.ultimo_battito) < 20 * 60000;
    return [esc(p.id), esc(p.persona || '?'), `<span class="stato ${acceso ? 'bene' : 'attenzione'}">${acceso ? 'Acceso' : 'Spento'}</span>`, fa(p.ultimo_battito)];
  });
  const interruttori = d.interruttori.map((i) => [esc(i.nome),
    `<span class="stato ${i.attivo ? 'bene' : 'grave'}">${i.attivo ? 'Acceso' : 'Spento'}</span>`,
    i.attivo ? '' : `${esc(i.motivo || '')} · ${fa(i.cambiato_alle)}`]);
  return `<div class="griglia">
    <section class="scheda"><h2>PC</h2><p class="sotto">Battito ogni 10 minuti</p>${tabella([['PC'], ['Di'], ['Stato'], ['Ultimo battito']], pc)}</section>
    <section class="scheda"><h2>Interruttori</h2><p class="sotto">Si cambiano dal terminale: gestionale pausa, gestionale tiktok riprendi</p>${tabella([['Nome'], ['Stato'], ['Perché']], interruttori)}</section>
    <section class="scheda"><h2>La tua password</h2><p class="sotto">Scegline una e falla salvare al telefono: poi si entra senza email</p>
      <form id="modulo-password" class="modulo-password">
        <input type="email" autocomplete="username" value="${esc(d.email || '')}" hidden>
        <input id="nuova-password" type="password" autocomplete="new-password" minlength="8" required placeholder="Almeno 8 caratteri">
        <button type="submit" class="bottone-tabella"${sb ? '' : ' disabled'}>Salva</button>
      </form>
      <p id="esito-password" class="sotto" role="status"></p></section>
  </div>`;
}

// Richieste fra i due Claude: chi scrive qui fa lavorare il Claude in sottofondo sul PC della persona scelta.
const STATI_RICHIESTA = { nuova: ['In attesa', 'attenzione'], in_corso: ['In corso', 'attenzione'], fatta: ['Fatta', 'bene'],
  errore: ['Errore', 'grave'], annullata: ['Annullata', ''] };

// Il Direttore (o lo Stratega, quando il Direttore è spento): l'ultimo resoconto, le sue domande aperte, il quaderno,
// i giri prima e le lezioni. Lavora da solo; Ettore e Matteo lo fermano.
const STATI_ESPERIMENTO = { in_corso: ['In corso', 'attenzione'], vinto: ['Vinto', 'bene'], perso: ['Perso', 'grave'], fermato: ['Fermato', ''] };

function paginaResoconti(d) {
  const chi = direttoreAcceso(d) ? 'Il Direttore' : 'Lo Stratega';
  if (!d.strategie.length) return `<section class="scheda"><h2>Resoconti</h2><p class="vuoto">${chi} non ha ancora fatto il primo giro.</p></section>`;
  const [ultimo, ...prima] = d.strategie;
  const svolta = (s) => (s.svolta ? ' <span class="stato attenzione">Svolta</span>' : '');
  const domande = (d.domande || []).length;
  const quaderno = (d.quaderno || [])[0];
  const quando = (s) => new Date(s.alle).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const corto = (s, n = 120) => { const r = String(s || 'Giro senza riassunto.'); return r.length > n ? `${r.slice(0, n).replace(/\s+\S*$/, '')}…` : r; };
  return `<section class="scheda"><h2>Ultimo giro${svolta(ultimo)}</h2><p class="sotto">${chi}, ${fa(ultimo.alle)}${ultimo.pc ? `, dal ${esc(ultimo.pc)}` : ''}</p>
      ${resocontoCorto(ultimo.testo)}</section>
    ${domande ? `<p class="intro-coda" style="margin-top:12px"><a href="#oggi">${domande === 1 ? 'Una domanda aperta' : `${domande} domande aperte`} per voi: sono in Oggi</a></p>` : ''}
    <div class="schede-corte" style="margin-top:12px">
    ${quaderno ? apri('quaderno', 'Il suo quaderno', `Gli appunti fra un giro e l'altro, ${fa(quaderno.alle)}`, '', `<div class="resoconto">${markdown(quaderno.testo || '')}</div>`) : ''}
    </div>
    ${prima.length ? titoloSezione('Giri prima') : ''}
    <div class="schede-corte">${prima.map((s) => apri(`giro-${s.alle}`, `${esc(quando(s))}${svolta(s)}`, mdRiga(corto(s.riassunto)), '', resocontoCorto(s.testo))).join('')}</div>`;
}

const primaFrase = (s, n = 110) => { const f = String(s || '').split(/(?<=[.!?])\s/)[0]; return f.length > n ? `${f.slice(0, n).replace(/\s+\S*$/, '')}…` : f; };
function paginaEsperimenti(d) {
  const voce = (e) => {
    const [nome, classe] = STATI_ESPERIMENTO[e.stato] || [e.stato, ''];
    const campo = (titolo, testo) => (testo ? `<p><b>${titolo}.</b> ${mdRiga(testo)}</p>` : '');
    const dentro = `<div class="resoconto">${campo('Che cosa voleva capire', e.ipotesi)}${campo('Che cosa cambiava nei video', e.cosa_cambia)}${campo('Quanti video', e.quota)}`
      + `${campo('Quando vince e quando perde', e.come_si_giudica)}${campo('Com\'è finito', e.verdetto ? `${e.verdetto}${e.sicurezza ? ` (sicurezza ${e.sicurezza})` : ''}` : '')}`
      + `${e.fermato_da ? `<p>Fermato da ${esc(e.fermato_da)}</p>` : ''}</div>`
      + `<p class="quando">${esc(PIATTAFORME[e.piattaforma] || 'Tutti i social')} · ${esc(e.formato || '')} · aperto ${fa(e.creato_alle)}${e.chiuso_alle ? `, chiuso ${fa(e.chiuso_alle)}` : ''}</p>`
      + (e.stato === 'in_corso' && sb ? `<button class="bottone-tabella" data-ferma="${e.id}">Ferma</button>` : '');
    const riga = e.stato === 'in_corso' ? `${primaFrase(e.cosa_cambia || e.ipotesi)}${e.quota ? ` · ${e.quota}` : ''}` : primaFrase(e.verdetto || e.ipotesi);
    return apri(`esperimento-${e.id}`, `${e.id}. ${esc(e.nome)}`, mdRiga(riga), `<span class="stato ${classe}">${esc(nome)}</span>`, dentro);
  };
  // Matteo, 8/12: «non riesco a capire quali sono gli esperimenti vinti e quale sia la conseguenza». In cima quello che
  // si è imparato (le lezioni, che il Direttore rilegge a ogni giro), poi i vinti; i persi e i fermati stanno in fondo.
  const inCorso = d.esperimenti.filter((e) => e.stato === 'in_corso');
  const vinti = d.esperimenti.filter((e) => e.stato === 'vinto');
  const altri = d.esperimenti.filter((e) => e.stato !== 'in_corso' && e.stato !== 'vinto');
  const lezioni = d.lezioni.map((l) => `<li>${mdRiga(l.testo)} <span class="quando">${fa(l.alle)}${l.sicurezza ? `, sicurezza ${esc(l.sicurezza)}` : ''}</span>`
    + `${l.contesto || l.numeri ? `<div class="motivo">${esc([l.contesto, l.numeri].filter(Boolean).join(' · '))}</div>` : ''}</li>`).join('');
  const chiusi = vinti.length + altri.length;
  return `<p class="intro-coda">${direttoreAcceso(d) ? 'Il Direttore' : 'Lo Stratega'} li apre e li chiude da solo. Finora ${fmtIntero.format(vinti.length)} vinti su ${fmtIntero.format(chiusi)} chiusi. Tocca per i dettagli; se uno in corso è sbagliato, fermalo.</p>
    <div class="schede-corte">
    ${lezioni ? apri('lezioni', 'Che cosa abbiamo imparato', 'Le scrive il Direttore e le rilegge a ogni giro', String(d.lezioni.length), `<ul class="elenco">${lezioni}</ul>`) : ''}
    </div>
    ${titoloSezione('In corso', String(inCorso.length))}
    <div class="schede-corte">${inCorso.length ? inCorso.map(voce).join('') : '<p class="vuoto">Nessuno.</p>'}</div>
    ${titoloSezione('Vinti', String(vinti.length))}
    <div class="schede-corte">${vinti.length ? vinti.map(voce).join('') : '<p class="vuoto">Nessuno.</p>'}</div>
    ${titoloSezione('Persi e fermati', String(altri.length))}
    <div class="schede-corte">${altri.length ? apri('persi', 'Gli esperimenti che non hanno funzionato', 'Tocca per vederli tutti', String(altri.length), `<div class="schede-corte">${altri.map(voce).join('')}</div>`) : '<p class="vuoto">Nessuno.</p>'}
    ${apri('giudizio', 'Come si giudica una prova', 'Punteggio e voto download', '', '<p class="sotto">Punteggio: 40% visualizzazioni, 20% tenuta, 40% interesse (like, commenti, salvati, condivisioni). Se punteggio e voto download non vanno d\'accordo, vince il voto download.</p>')}
    </div>`;
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-ferma]');
  if (!b || !sb) return;
  b.disabled = true;
  await sb.rpc('ferma_esperimento', { p_id: Number(b.dataset.ferma) });
  const { data, error } = await sb.from('esperimenti').select('*').order('creato_alle', { ascending: false }).limit(100);
  if (!error) dati.esperimenti = data;
  if (attiva === 'esperimenti') mostra('esperimenti');
});

const STATI_RISPOSTA = { bozza: ['In uscita', 'attenzione'], a_persona: ['A voi', 'grave'], approvata: ['In uscita', 'attenzione'], inviata: ['Mandata', 'bene'], scartata: ['Scartata', ''] };
const TIPI_COMMENTO = { complimento: 'Complimento', domanda: 'Domanda', critica: 'Critica', spam: 'Spam', delicato: 'Delicato', altro: 'Altro' };
const ATTESA_RISPOSTA_MS = 30 * 60000;  // come community.ATTESA
const RECENTI_MS = 3 * 86400000;        // come community.RECENTI

// Risposte ai commenti (Matteo, 25/11: «Tutto automatico»). Il Community manager scrive, il battito manda: le risposte
// escono da sole mezz'ora dopo, e in quella mezz'ora si fermano o si cambiano da qui. I commenti delicati restano a voi.
function paginaCommenti(d) {
  const commenti = d.commenti || [];
  const adesso = Date.now();
  const recente = (c) => adesso - new Date(c.alle) < RECENTI_MS;
  const aVoi = commenti.filter((c) => c.stato === 'a_persona' && recente(c));
  const inUscita = commenti.filter((c) => (c.stato === 'approvata' || (c.stato === 'bozza' && recente(c))) && (c.bozza || '').trim());
  const daScrivere = commenti.filter((c) => c.stato === 'bozza' && !(c.bozza || '').trim() && recente(c)).length;
  const mandate = commenti.filter((c) => c.stato === 'inviata').sort((a, b) => new Date(b.inviata_alle) - new Date(a.inviata_alle));
  const oggi = giornoQui(new Date());
  const mandateOggi = mandate.filter((c) => c.inviata_alle && giornoQui(c.inviata_alle) === oggi).length;
  const vecchie = commenti.filter((c) => ['bozza', 'a_persona'].includes(c.stato) && !recente(c)).length;
  const spente = d.interruttori.some((i) => ['risposte', 'tutto'].includes(i.nome) && !i.attivo);
  const quandoEsce = (c) => {
    if (c.stato === 'approvata' || !c.decisa_alle) return 'al prossimo giro';
    const ms = new Date(c.decisa_alle).getTime() + ATTESA_RISPOSTA_MS - adesso;
    return ms > 60000 ? `fra ${Math.ceil(ms / 60000)} min` : 'al prossimo giro';
  };
  const testa = (c) => `@${esc(c.autore || '?')}`;
  const commento = (c) => `<p>«${esc(c.commento)}»${c.post_url ? ` <a href="${esc(c.post_url)}" target="_blank" rel="noopener">post</a>` : ''}</p>`
    + `<p class="quando">${esc(TIPI_COMMENTO[c.tipo] || c.tipo || '')} · ${fa(c.alle)}${c.motivo ? ` · ${esc(c.motivo)}` : ''}</p>`;
  const modulo = (c, manda, ferma) => (sb
    ? `<textarea class="bozza" data-testo="${c.id}" rows="2" placeholder="Scrivete la risposta">${esc(c.bozza || '')}</textarea>`
      + `<button class="bottone-tabella" data-risposta="${c.id}" data-approva="1">${manda}</button> <button class="bottone-tabella" data-risposta="${c.id}" data-approva="0">${ferma}</button>`
    : '');
  const voceAVoi = (c) => apri(`commento-${c.id}`, testa(c), `«${esc(primaFrase(c.commento, 70))}»`, `<span class="stato grave">${esc(TIPI_COMMENTO[c.tipo] || 'A voi')}</span>`,
    commento(c) + modulo(c, 'Manda', 'Scarta'));
  const voceInUscita = (c) => apri(`commento-${c.id}`, testa(c), esc(primaFrase(c.bozza, 80)), `<span class="quando">${quandoEsce(c)}</span>`,
    commento(c) + (c.stato === 'bozza' ? modulo(c, 'Cambia e manda', 'Ferma') : `<p><b>Risposta:</b> ${esc(c.bozza)}</p><p class="quando">Approvata da ${esc(c.decisa_da || '?')}</p>`));
  const voceMandata = (c) => apri(`commento-${c.id}`, testa(c), esc(primaFrase(c.bozza, 80)), `<span class="quando">${c.inviata_alle ? fa(c.inviata_alle) : ''}</span>`,
    `${commento(c)}<p><b>Risposta:</b> ${esc(c.bozza || '')}</p><p class="quando">${c.decisa_da === 'automatico' || !c.decisa_da ? 'Uscita da sola' : `Approvata da ${esc(c.decisa_da)}`}</p>`);
  return `${spente ? '<section class="margine"><h2>Risposte spente</h2><p>L\'interruttore «risposte» (o «tutto») è spento: non esce niente finché non si riaccende.</p></section>' : ''}
    <div class="tessere tre">${tessera('A voi', numero(aVoi.length), 'commenti delicati')}${tessera('In uscita', numero(inUscita.length), 'escono da sole')}${tessera('Mandate oggi', numero(mandateOggi), `${numero(mandate.length)} in tutto`)}</div>
    ${titoloSezione('A voi')}
    <p class="intro-coda">Critiche, rimborsi, domande senza risposta nei fatti: li decidete voi. «Manda» la fa uscire al prossimo giro.</p>
    <div class="schede-corte">${aVoi.length ? aVoi.map(voceAVoi).join('') : '<p class="vuoto">Nessuno.</p>'}</div>
    ${titoloSezione('In uscita')}
    <p class="intro-coda">Le scrive il Community manager alle 12:30 e alle 19:30; escono mezz'ora dopo, 5 alla volta. Fin lì si possono cambiare o fermare.${daScrivere ? ` Altri ${daScrivere} commenti aspettano il suo prossimo giro.` : ''}</p>
    <div class="schede-corte">${inUscita.length ? inUscita.map(voceInUscita).join('') : '<p class="vuoto">Niente in uscita.</p>'}</div>
    ${titoloSezione('Mandate')}
    <div class="schede-corte">${mandate.length ? mandate.slice(0, 30).map(voceMandata).join('') : '<p class="vuoto">Ancora nessuna.</p>'}</div>
    ${vecchie ? `<p class="quando" style="margin-top:12px">${vecchie} commenti più vecchi di 3 giorni sono nascosti: lì rispondere non serve più, e non escono.</p>` : ''}`;
}

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-risposta]');
  if (!b || !sb) return;
  b.disabled = true;
  const testo = document.querySelector(`[data-testo="${b.dataset.risposta}"]`)?.value || null;
  await sb.rpc('decidi_risposta', { p_id: Number(b.dataset.risposta), p_approva: b.dataset.approva === '1', p_testo: testo });
  const { data, error } = await sb.from('risposte_commenti').select('*').order('alle', { ascending: false }).limit(300);
  if (!error) dati.commenti = data;
  if (attiva === 'commenti') mostra('commenti');
});

function paginaRichieste(d) {
  const modulo = `<form id="modulo-richiesta" class="modulo-richiesta">
      <label for="richiesta-per">Per chi</label>
      <select id="richiesta-per"><option>Ettore</option><option>Matteo</option></select>
      <label for="richiesta-testo">Cosa deve fare il suo Claude</label>
      <textarea id="richiesta-testo" rows="4" maxlength="4000" required placeholder="Per esempio: dimmi quanti video sono in coda"></textarea>
      <button type="submit"${sb ? '' : ' disabled'}>Invia</button>
      <p id="esito-richiesta" class="sotto" role="status">${sb ? '' : 'Con i dati di esempio non si inviano richieste.'}</p>
    </form>`;
  const voci = d.richieste.map((r) => {
    const [nome, classe] = STATI_RICHIESTA[r.stato] || [r.stato, ''];
    return `<li><span class="stato ${classe}">${esc(nome)}</span> <b>${esc(r.da)} → ${esc(r.per)}</b> <span class="quando">${fa(r.creata_alle)}${r.pc ? ` · ${esc(r.pc)}` : ''}</span>`
      + `<div>${esc(r.testo)}</div>`
      + (r.risposta ? `<div class="resoconto">${markdown(r.risposta)}</div>` : '')
      + (r.stato === 'nuova' && sb ? `<button class="bottone-tabella" data-annulla="${r.id}">Annulla</button>` : '')
      + '</li>';
  }).join('');
  return `<div class="griglia"><section class="scheda"><h2>Nuova richiesta</h2><p class="sotto">La fa il Claude in sottofondo sul PC di quella persona, se lì le richieste sono accese. La risposta torna qui.</p>${modulo}</section>
    <section class="scheda"><h2>Ultime richieste</h2>${voci ? `<ul class="elenco">${voci}</ul>` : '<p class="vuoto">Ancora nessuna richiesta.</p>'}</section></div>`;
}

async function ricaricaRichieste() {
  const { data, error } = await sb.from('richieste').select('*').order('creata_alle', { ascending: false }).limit(30);
  if (!error) dati.richieste = data;
  if (attiva === 'richieste') mostra('richieste');
}

// Con una password salvata nel telefono si entra senza aspettare l'email (Matteo, 8/11: «senza troppi sbattimenti»).
document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'modulo-password') return;
  e.preventDefault();
  const esito = document.getElementById('esito-password');
  const { error } = await sb.auth.updateUser({ password: document.getElementById('nuova-password').value });
  esito.textContent = error ? `Non è andata: ${error.message}` : 'Salvata. La prossima volta entri con email e password.';
});

document.addEventListener('submit', async (e) => {
  if (e.target.id !== 'modulo-richiesta') return;
  e.preventDefault();
  const esito = document.getElementById('esito-richiesta');
  const testo = document.getElementById('richiesta-testo').value.trim();
  if (!testo || !sb) return;
  e.target.querySelector('button').disabled = true;
  const { error } = await sb.rpc('nuova_richiesta', { p_per: document.getElementById('richiesta-per').value, p_testo: testo });
  if (error) {
    esito.textContent = `Non è andata: ${error.message}`;
    e.target.querySelector('button').disabled = false;
    return;
  }
  await ricaricaRichieste();
});

document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-annulla]');
  if (!b || !sb) return;
  b.disabled = true;
  await sb.rpc('annulla_richiesta', { p_id: Number(b.dataset.annulla) });
  await ricaricaRichieste();
});

// ------------------------------------------------------------- Problemi aperti dell'app
// Ettore, 25/11: «una parte con le problematiche aperte […] suddivisa in cartelle, in cui ogni cartella è un problema
// che non abbiamo ancora risolto. Entrando nella cartella c'è la descrizione del problema, le eventuali richieste
// tue di un'azione da parte nostra, e una chat dove noi possiamo scrivere e il messaggio arriva direttamente a te»
// (te = il Claude che lavora sull'app). La lista la carica la chat dell'app (`gestionale problemi carica`) e risponde
// con `gestionale problemi rispondi`. I testi stanno solo nel database, dietro il login: descrivono buchi ancora
// aperti, e questi file sono pubblici.
const GRAVITA_PROBLEMI = { 1: 'Letali', 2: 'Gravi', 3: 'Medi', 4: 'Bassi' };
let soloMiei = false;

// Si leggono a parte: `datiVeri` si ferma al primo errore, e una tabella che manca (la migrazione 018 non ancora
// applicata, un giro andato male) spegnerebbe tutta la dashboard per una pagina sola.
async function leggiProblemi(sb) {
  const niente = { problemiMancano: true, problemi: [], messaggiProblemi: [], membri: [] };
  try {
    const [p, m, chi] = await Promise.all([
      sb.from('problemi').select('*').order('gravita').order('posto'),
      tutte(() => sb.from('problemi_messaggi').select('id,problema,da,testo,richiesta,alle,letto_alle,risposto_alle', { count: 'exact' }).order('id')),
      sb.from('membri').select('email,nome'),
    ]);
    if (p.error || m.error) return { ...niente, membri: chi.data || [] };
    return { problemiMancano: false, problemi: p.data, messaggiProblemi: m.data, membri: chi.data || [] };
  } catch {
    return niente;
  }
}

// Chi sta guardando (Ettore o Matteo), dall'email del login: serve per contare le richieste «per te».
const chiSono = (d) => (d.membri || []).find((m) => String(m.email).toLowerCase() === String(d.email || '').toLowerCase())?.nome || null;
const perMe = (r, chi) => !chi || String(r.a || '').includes(chi);      // «Ettore e Matteo» vale per tutti e due

// Fin dove si è letta la chat di ogni problema, su questo dispositivo: è solo per il segno «Risposta nuova».
function vistiProblemi() {
  try { return JSON.parse(localStorage.getItem('gestionale.problemi.visti') || '{}') || {}; } catch { return {}; }
}
function segnaVisto(sigla, ultimo) {
  const v = vistiProblemi();
  if ((v[sigla] || 0) >= ultimo) return;
  v[sigla] = ultimo;
  try { localStorage.setItem('gestionale.problemi.visti', JSON.stringify(v)); } catch { /* fa niente */ }
}

// I problemi aperti con la loro chat: le richieste già segnate «fatte» (la spunta è un messaggio), quante ne
// restano per chi guarda, e se Claude ha scritto dopo l'ultima volta che la cartella è stata aperta.
function quadroProblemi(d) {
  const chi = chiSono(d);
  const visti = vistiProblemi();
  const chat = new Map();
  for (const m of d.messaggiProblemi || []) {
    if (!chat.has(m.problema)) chat.set(m.problema, []);
    chat.get(m.problema).push(m);
  }
  return (d.problemi || []).filter((p) => p.aperto).map((p) => {
    const messaggi = chat.get(p.id) || [];
    const spunte = new Map(messaggi.filter((m) => m.richiesta).map((m) => [m.richiesta, m]));
    const richieste = (p.richieste || []).map((r) => ({ ...r, fatta: spunte.get(r.id) || null }));
    const ultima = messaggi.filter((m) => m.da === 'Claude').reduce((n, m) => Math.max(n, Number(m.id)), 0);
    return { ...p, messaggi, richieste, ultima, daFare: richieste.filter((r) => !r.fatta && perMe(r, chi)).length,
      nuova: ultima > (visti[p.id] || 0) };
  });
}
// Una cartella aperta è una chat letta.
function vediLeAperte(d) {
  for (const p of quadroProblemi(d)) if (aperte.has(`problema-${p.id}`)) segnaVisto(p.id, p.ultima);
}

function cartellaProblema(p) {
  const segno = p.nuova ? '<span class="stato grave nuova-risposta">Risposta nuova</span>'
    : p.daFare ? `<span class="stato attenzione">${p.daFare === 1 ? 'Una richiesta' : `${p.daFare} richieste`}</span>` : '';
  const richieste = p.richieste.map((r) => `<li><span class="per">Per ${esc(r.a)}</span><span>${esc(r.testo)}</span>`
    + (r.fatta ? `<span class="stato bene">Fatto da ${esc(r.fatta.da)}, ${fa(r.fatta.alle)}</span>`
      : `<button class="bottone-tabella" data-fatta="${esc(r.id)}"${sb ? '' : ' disabled'}>Fatto</button>`) + '</li>').join('');
  const chat = p.messaggi.map((m) => {
    const diClaude = m.da === 'Claude';
    const attesa = diClaude || m.risposto_alle ? '' : `<div class="attesa">${m.letto_alle ? 'Letto: la risposta arriva qui' : 'Non ancora letto'}</div>`;
    return `<li class="${diClaude ? 'di-claude' : 'di-persona'}"><div class="chi">${esc(m.da)} <span class="quando">${fa(m.alle)}</span></div>`
      + `<div class="resoconto">${diClaude ? markdown(m.testo) : `<p>${esc(m.testo).replace(/\n/g, '<br>')}</p>`}</div>${attesa}</li>`;
  }).join('');
  const dentro = `<p class="problema-testo">${esc(p.descrizione)}</p>`
    + (richieste ? `<h3 class="problema-capo">Cosa vi chiedo</h3><ul class="elenco richieste-problema">${richieste}</ul>` : '')
    + (p.prossimo_passo ? `<h3 class="problema-capo">Prossimo passo</h3><p class="problema-testo">${esc(p.prossimo_passo)}</p>` : '')
    + '<h3 class="problema-capo">Chat</h3>'
    + (chat ? `<ol class="chat">${chat}</ol>` : '<p class="vuoto">Ancora nessun messaggio.</p>')
    + `<form class="modulo-richiesta modulo-problema" data-problema="${esc(p.id)}">
        <label for="messaggio-${esc(p.id)}">Scrivi su questo problema</label>
        <textarea id="messaggio-${esc(p.id)}" rows="3" maxlength="4000" required placeholder="Una domanda, una decisione, un sì"></textarea>
        <button type="submit"${sb ? '' : ' disabled'}>Invia</button>
        <p class="sotto esito" role="status">${sb ? 'Lo legge il Claude dell’app quando una sua chat è aperta al computer, e risponde qui.' : 'Con i dati di esempio non si inviano messaggi.'}</p>
      </form>`;
  return apri(`problema-${p.id}`, esc(p.titolo), `${esc(p.id)} · ${esc(p.area)} · ${esc(p.stato)}`, segno, dentro, 'problema');
}

function paginaProblemi(d) {
  if (d.problemiMancano) {
    return '<section class="scheda"><h2>Problemi aperti</h2><p class="vuoto">Non riesco a leggerli: nel database manca ancora la loro parte, oppure la lettura non è andata. Riprova fra poco.</p></section>';
  }
  const tutti = quadroProblemi(d);
  if (!tutti.length) return '<section class="scheda"><h2>Problemi aperti</h2><p class="vuoto">La lista non è ancora stata caricata.</p></section>';
  const mie = tutti.reduce((s, p) => s + p.daFare, 0);
  const nuove = tutti.filter((p) => p.nuova).length;
  const perTe = [mie ? (mie === 1 ? 'una richiesta' : `${mie} richieste`) : '', nuove ? (nuove === 1 ? 'una risposta nuova' : `${nuove} risposte nuove`) : ''].filter(Boolean).join(' e ');
  const mostrati = soloMiei ? tutti.filter((p) => p.daFare || p.nuova || aperte.has(`problema-${p.id}`)) : tutti;
  const gruppi = [1, 2, 3, 4].map((g) => {
    const voci = mostrati.filter((p) => p.gravita === g);
    return voci.length ? `${titoloSezione(GRAVITA_PROBLEMI[g], String(voci.length))}<div class="schede-corte">${voci.map(cartellaProblema).join('')}</div>` : '';
  }).join('');
  const risolti = (d.problemi || []).filter((p) => !p.aperto).sort((a, b) => String(b.chiuso_alle || '').localeCompare(String(a.chiuso_alle || '')));
  return `<p class="intro-coda">${tutti.length === 1 ? 'Un problema aperto' : `${tutti.length} problemi aperti`} dell’app, dal più grave. ${perTe ? `Per te: ${perTe}.` : 'Niente aspetta te.'}</p>`
    + `<p class="filtro-problemi"><button class="bottone-tabella" data-solo-miei aria-pressed="${soloMiei}">${soloMiei ? 'Mostra tutti' : 'Solo quelli che aspettano me'}</button></p>`
    + (gruppi || '<p class="vuoto">Niente aspetta te.</p>')
    + (risolti.length ? `${titoloSezione('Risolti', String(risolti.length))}<div class="schede-corte">${apri('problemi-risolti', 'Quelli chiusi', 'Dal più recente', '',
      `<ul class="elenco">${risolti.map((p) => `<li><b>${esc(p.titolo)}</b> <span class="quando">${esc(p.id)}${p.chiuso_alle ? ` · chiuso ${fa(p.chiuso_alle)}` : ''}</span></li>`).join('')}</ul>`)}</div>` : '');
}

// Rilegge solo i problemi (dopo un messaggio, e ogni mezzo minuto mentre la pagina è in vista: è una chat). Se non è
// cambiato niente non ridisegna, così chi sta leggendo non si vede muovere la pagina.
async function ricaricaProblemi() {
  if (!sb || !dati) return;
  const nuovi = await leggiProblemi(sb);
  if (nuovi.problemiMancano) return;
  const firma = (x) => JSON.stringify([x.problemi, x.messaggiProblemi]);
  if (firma(nuovi) === firma(dati)) return;
  Object.assign(dati, nuovi);
  if (attiva === 'problemi') { const giu = scrollY; mostra('problemi'); scrollTo(0, giu); } else disegnaBarra();
}

document.addEventListener('submit', async (e) => {
  const modulo = e.target.closest?.('.modulo-problema');
  if (!modulo) return;
  e.preventDefault();
  const campo = modulo.querySelector('textarea');
  const testo = campo.value.trim();
  if (!testo || !sb) return;
  const bottone = modulo.querySelector('button');
  bottone.disabled = true;
  const { error } = await sb.rpc('scrivi_al_problema', { p_problema: modulo.dataset.problema, p_testo: testo });
  if (error) {
    modulo.querySelector('.esito').textContent = `Non è andata: ${error.message}`;
    bottone.disabled = false;
    return;
  }
  campo.value = '';
  await ricaricaProblemi();
});

document.addEventListener('click', async (e) => {
  if (e.target.closest('[data-solo-miei]')) {
    soloMiei = !soloMiei;
    mostra('problemi');
    return;
  }
  const b = e.target.closest('[data-fatta]');
  if (!b || !sb) return;
  b.disabled = true;
  const { error } = await sb.rpc('segna_richiesta_fatta', { p_richiesta: b.dataset.fatta });
  if (error) { b.disabled = false; b.textContent = 'Non è andata: riprova'; return; }
  await ricaricaProblemi();
});

// Aprire una cartella vuol dire aver letto la sua chat: il segno «Risposta nuova» se ne va, da lì e dalla barra.
document.addEventListener('toggle', (e) => {
  const id = e.target.dataset?.apri || '';
  if (!id.startsWith('problema-') || !e.target.open || !dati) return;
  const p = quadroProblemi(dati).find((x) => `problema-${x.id}` === id);
  if (!p || !p.nuova) return;
  segnaVisto(p.id, p.ultima);
  e.target.querySelector('.nuova-risposta')?.remove();
  disegnaBarra();
}, true);

// ---------------------------------------------------------------- avvio

const tabelle = {};
let dati = null;
let attiva = 'oggi';
let sb = null;

const PAGINE = { oggi: paginaOggi, uscite: paginaCoda, fatti: paginaVideo, risultati: paginaRisultati, app: paginaApp, utenti: paginaUtenti, social: paginaSocial,
  resoconti: paginaResoconti, esperimenti: paginaEsperimenti, decisioni: paginaDecisioni, gratuita: paginaGratuita, pagamento: paginaPagamento,
  commenti: paginaCommenti, richieste: paginaRichieste, sistema: paginaSistema, problemi: paginaProblemi };
const DISEGNI = { app: disegnaApp, social: disegnaSocial, risultati: disegnaRisultati, gratuita: disegnaGratuita, pagamento: disegnaPagamento };

// I segni rossi sulla barra: quello che aspetta una persona (domande del Direttore e avvisi gravi; i commenti delicati
// degli ultimi 3 giorni: gli altri escono da soli dal 25/11).
function segni(d) {
  return { oggi: (d.domande || []).length + d.avvisi.filter((a) => a.livello === 'grave').length,
    altro: (d.commenti || []).filter((c) => c.stato === 'a_persona' && Date.now() - new Date(c.alle) < RECENTI_MS).length,
    // Problemi dell'app: le richieste per chi guarda non ancora segnate «fatte» e le risposte di Claude non lette.
    problemi: quadroProblemi(d).reduce((s, p) => s + p.daFare + (p.nuova ? 1 : 0), 0) };
}

// La barra delle sezioni, con i segni. Sta a parte perché i segni cambiano anche senza cambiare pagina (una cartella
// dei problemi aperta, un messaggio arrivato).
function disegnaBarra() {
  const sezione = sezioneDi(attiva);
  const n = segni(dati);
  document.getElementById('schede').innerHTML = SEZIONI.map((s) => `<button data-sezione="${s.id}" aria-current="${s.id === sezione.id ? 'page' : 'false'}">`
    + `<svg viewBox="0 0 24 24" aria-hidden="true">${s.icona}</svg><span>${esc(s.nome)}</span>`
    + (n[s.id] ? `<span class="segno" aria-label="${n[s.id]} da guardare">${n[s.id]}</span>` : '') + '</button>').join('');
}

// Mostra una pagina: barra delle sezioni, pagine della sezione, contenuto e indirizzo. `daCapo` riporta in cima,
// e si usa quando è la persona a cambiare pagina (non quando la pagina si rilegge da sola).
function mostra(id, daCapo = false) {
  attiva = id;
  for (const g of grafici) g.dispose();
  grafici.clear();
  for (const k of Object.keys(tabelle)) delete tabelle[k];
  const sezione = sezioneDi(id);
  ricorda(sezione.id, id);
  const fuoco = document.activeElement?.dataset || {};
  if (id === 'problemi') vediLeAperte(dati);
  disegnaBarra();
  const viste = document.getElementById('viste');
  viste.hidden = sezione.pagine.length < 2;
  viste.innerHTML = sezione.pagine.map(([p, nome]) => `<button data-pagina="${p}" aria-current="${p === id ? 'page' : 'false'}">${esc(nome)}</button>`).join('');
  document.getElementById('contenuto').innerHTML = PAGINE[id](dati);
  DISEGNI[id]?.(dati);
  if (fuoco.sezione) document.querySelector(`[data-sezione="${fuoco.sezione}"]`)?.focus();
  if (fuoco.pagina) document.querySelector(`[data-pagina="${fuoco.pagina}"]`)?.focus();
  const indirizzo = sezione.pagine.length < 2 ? `#${sezione.id}` : `#${sezione.id}/${id}`;
  if (location.hash !== indirizzo) history.replaceState(null, '', indirizzo);
  if (daCapo) scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tabella]');
  if (!b) return;
  const id = b.dataset.tabella;
  const grafico = document.getElementById(`g-${id}`);
  const tab = document.getElementById(`t-${id}`);
  const apri = tab.hidden;
  if (apri && tabelle[id]) tab.innerHTML = tabelle[id]();
  tab.hidden = !apri;
  grafico.hidden = apri;
  b.setAttribute('aria-pressed', String(apri));
  b.textContent = apri ? 'Grafico' : 'Tabella';
  if (!apri) echarts.getInstanceByDom(grafico)?.resize();
});

window.addEventListener('resize', () => grafici.forEach((g) => g.resize()));
window.addEventListener('hashchange', () => {
  const id = paginaDa(location.hash);
  if (dati && id !== attiva) mostra(id, true);
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => dati && mostra(attiva));

const scrittaAggiornato = (d) => `Aggiornato alle ${d.aggiornato.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}`;

// La pagina si rilegge da sola (Ettore, 10/11: «dovrebbe essere sempre aggiornata»): ogni 5 minuti se è in vista, e
// appena ci si torna dopo averla lasciata aperta. Non lo fa mentre qualcuno sta scrivendo, per non cancellargli il testo.
const RILEGGI_OGNI_MS = 5 * 60000;
let rileggendo = false;
function staScrivendo() {
  const a = document.activeElement;
  if (a && ['INPUT', 'TEXTAREA', 'SELECT'].includes(a.tagName)) return true;
  return [...document.querySelectorAll('#contenuto textarea, #contenuto input[type=password]')].some((c) => c.value !== c.defaultValue);
}
async function rileggi() {
  if (rileggendo || !sb || !dati || dati.esempio || document.hidden || staScrivendo()) return;
  if (Date.now() - dati.aggiornato.getTime() < RILEGGI_OGNI_MS) return;
  rileggendo = true;
  try {
    const nuovi = await datiVeri(sb);
    if (staScrivendo()) return;
    nuovi.email = dati.email;
    dati = nuovi;
    const aperti = [...document.querySelectorAll('#contenuto details')].map((x) => x.open);
    const giu = scrollY;
    mostra(attiva);
    document.querySelectorAll('#contenuto details').forEach((x, i) => { if (aperti[i] != null) x.open = aperti[i]; });
    scrollTo(0, giu);
    document.getElementById('stato-dati').textContent = scrittaAggiornato(dati);
  } catch (err) {
    // Un giro andato male non tocca la pagina: resta l'ora dell'ultima lettura riuscita, e si riprova al prossimo.
  } finally {
    rileggendo = false;
  }
}

async function avvia() {
  document.getElementById('schede').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || !dati) return;
    const sezione = SEZIONI.find((s) => s.id === b.dataset.sezione);
    // Toccare la sezione in cui si è già riporta alla sua prima pagina, in cima.
    mostra(sezione === sezioneDi(attiva) ? sezione.pagine[0][0] : ricordata(sezione), true);
  });
  document.getElementById('viste').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && dati) mostra(b.dataset.pagina, true); });
  document.getElementById('contenuto').innerHTML = '<p class="vuoto">Leggo i dati…</p>';

  const { supabaseUrl, supabaseChiavePubblica } = window.GESTIONALE || {};
  const pillola = document.getElementById('stato-dati');
  if (!supabaseUrl || !supabaseChiavePubblica) {
    dati = datiEsempio();
    pillola.textContent = 'Dati di esempio';
    pillola.classList.add('esempio');
  } else {
    sb = window.supabase.createClient(supabaseUrl, supabaseChiavePubblica);
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return chiediAccesso(sb);
    try {
      dati = await datiVeri(sb);
      dati.email = session.user.email;
      pillola.textContent = scrittaAggiornato(dati);
    } catch (err) {
      document.getElementById('contenuto').innerHTML = `<section class="scheda"><h2>Non riesco a leggere i dati</h2><p class="sotto">${esc(err.message)}</p></section>`;
      return;
    }
    setInterval(rileggi, 60000);
    // La chat dei problemi: mentre la pagina è in vista si rilegge ogni mezzo minuto (solo le sue due tabelle).
    setInterval(() => { if (attiva === 'problemi' && !document.hidden && !staScrivendo()) ricaricaProblemi(); }, 30000);
    document.addEventListener('visibilitychange', rileggi);
  }
  mostra(paginaDa(location.hash));
}

function chiediAccesso(sb) {
  document.getElementById('schede').hidden = true;
  document.getElementById('contenuto').innerHTML = '';
  const sezione = document.getElementById('accesso');
  sezione.hidden = false;
  const esito = document.getElementById('esito-accesso');
  const email = () => document.getElementById('email').value.trim();
  document.getElementById('modulo-accesso').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('password').value;
    if (!password) { esito.textContent = 'Scrivi la password, oppure chiedi il link per email.'; return; }
    const { error } = await sb.auth.signInWithPassword({ email: email(), password });
    if (error) { esito.textContent = `Non è andata: ${error.message === 'Invalid login credentials' ? 'email o password sbagliate' : error.message}`; return; }
    location.reload();
  });
  document.getElementById('manda-link').addEventListener('click', async () => {
    if (!email()) { esito.textContent = 'Scrivi prima la tua email.'; return; }
    const { error } = await sb.auth.signInWithOtp({ email: email(), options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname } });
    esito.textContent = !error ? 'Fatto: controlla la posta e apri il link in questo stesso browser. Poi scegli una password in «Altro», pagina «Sistema».'
      : /rate limit/i.test(error.message) ? 'Troppe email in poco tempo (Supabase gratis ne manda 2 all’ora): riprova fra un’ora.'
      : `Non è andata: ${error.message}`;
  });
}

avvia();
