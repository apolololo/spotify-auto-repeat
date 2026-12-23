// Auto Repeat - Smart repeat for Spotify
// VERSION: 1.1.1
// Dev by justttapo (https://x.com/justttapo) - https://github.com/apolololo/spotify-auto-repeat
// Copyright (c) 2026 justttapo. All rights reserved. See LICENSE.

(function autoRepeat() {
  "use strict";
  if (autoRepeat.src === void 0) autoRepeat.src = document.currentScript && document.currentScript.src || "";
  const S = window.Spicetify;
  if (!S?.Player?.addEventListener || !document.body) {
    setTimeout(autoRepeat, 300);
    return;
  }
  const VERSION = "1.1.1";
  const BUILD = 1797845719;
  const isNewerVersion = (a, b) => {
    const x = String(a).split(".").map(Number), y = String(b).split(".").map(Number);
    for (let k = 0; k < 3; k++) {
      if ((x[k] || 0) !== (y[k] || 0)) return (x[k] || 0) > (y[k] || 0);
    }
    return false;
  };
  let suspended = false;
  let stopEngine = null;
  let ownTop = null, ownApi = null, watching = 0, mountGen = 0;
  const BOOT_KEY_EARLY = "auto-repeat:boot";
  const rivalVisible = () => [...document.querySelectorAll(".ar-topbar")].some((x) => {
    if (x === ownTop?.element) return false;
    const r = x.getBoundingClientRect(), cs = getComputedStyle(x);
    return r.width > 8 && r.height > 8 && cs.display !== "none" && cs.visibility !== "hidden";
  });
  const rivalAlive = () => window.autoRepeatBeat && Date.now() - window.autoRepeatBeat < 2e4 || rivalVisible();
  let uiNodes = null;
  function uiFind(selector) {
    return uiNodes?.box.querySelector(selector) || null;
  }
  function uiFindAll(selector) {
    return uiNodes ? [...uiNodes.box.querySelectorAll(selector)] : [];
  }
  const SOURCE = /\/extensions\/auto-repeat\.js/i.test(autoRepeat.src || document.currentScript && document.currentScript.src || "") ? "manual" : "marketplace";
  const myCopy = { version: VERSION, build: BUILD, source: SOURCE };
  window.autoRepeatCopies = [...window.autoRepeatCopies || [], myCopy];
  if (window.AutoRepeat) {
    window.autoRepeatOther = true;
    const first = window.AutoRepeat;
    const rank = (source) => source === "manual" ? 0 : 1;
    const sameVersion = String(first.version || "") === VERSION;
    const firstBuild = Number(first.build || 0);
    const firstIsNewer = first.version && isNewerVersion(String(first.version), VERSION) || sameVersion && firstBuild > BUILD;
    const sameBuild = sameVersion && firstBuild === BUILD;
    if (!window.autoRepeatForce && (firstIsNewer || sameBuild && rank(first.source) >= rank(SOURCE))) {
      setTimeout(() => {
        if (!rivalAlive() && !window.autoRepeatForce) {
          window.autoRepeatForce = true;
          autoRepeat();
        }
      }, 2e4);
      return;
    }
    first.suspend?.();
    window.autoRepeatTakeover = "owner";
  }
  const rankOf = (source) => source === "manual" ? 0 : 1;
  const claim = { version: VERSION, build: BUILD, source: SOURCE, denied: false, replaced: false };
  document.dispatchEvent(new CustomEvent("auto-repeat:claim", { detail: claim }));
  if (claim.denied && !window.autoRepeatForce) return;
  if (claim.replaced) window.autoRepeatTakeover = "owner";
  const onClaim = (e) => {
    const d = e.detail;
    if (!d || suspended || d === claim) return;
    const same = String(d.version) === VERSION, theirs = Number(d.build || 0);
    const mineWins = isNewerVersion(VERSION, String(d.version)) || same && (BUILD > theirs || BUILD === theirs && rankOf(SOURCE) >= rankOf(d.source));
    if (mineWins) {
      d.denied = true;
      return;
    }
    d.replaced = true;
    suspendSelf();
  };
  document.addEventListener("auto-repeat:claim", onClaim);
  const handOff = (run) => {
    document.removeEventListener("auto-repeat:claim", onClaim);
    window.autoRepeatCopies = (window.autoRepeatCopies || []).filter((c) => c !== myCopy);
    try {
      run();
      return true;
    } catch (e) {
      document.addEventListener("auto-repeat:claim", onClaim);
      window.autoRepeatCopies = [...window.autoRepeatCopies || [], myCopy];
      throw e;
    }
  };
  function suspendSelf() {
    if (suspended) return;
    suspended = true;
    try {
      window.autoRepeatMenu?.deregister?.();
      window.autoRepeatMenu = null;
    } catch {
    }
    stopEngine?.();
    try {
      if (ownTop) {
        ownTop.deleteButton?.();
        ownTop.element?.remove();
      }
    } catch {
    }
    uiFindAll(".ar-overlay, .ar-hit").forEach((o) => o.remove());
    if (!watching) watching = setInterval(() => {
      if (!suspended || !ownApi || rivalAlive()) return;
      clearInterval(watching);
      watching = 0;
      suspended = false;
      window.AutoRepeat = ownApi;
      window.autoRepeatBeat = Date.now();
      startEngine();
      addButton();
    }, 1e4);
  }
  const LOG = [];
  const logLine = (level, args) => {
    try {
      const text = args.map((a) => {
        if (a instanceof Error) return `${a.name}: ${a.message}${a.stack ? " @ " + String(a.stack).split("\n")[1]?.trim() : ""}`;
        if (typeof a === "string") return a;
        try {
          return JSON.stringify(a);
        } catch {
          return String(a);
        }
      }).join(" ").slice(0, 260);
      LOG.push(`${( new Date()).toISOString().slice(11, 19)} ${level} ${text}`);
      if (LOG.length > 40) LOG.shift();
    } catch {
    }
  };
  const log = { error: (...a) => {
    logLine("ERROR", a);
    console.error(...a);
  }, warn: (...a) => {
    logLine("WARN", a);
    console.warn(...a);
  } };
  if (!window.autoRepeatListen) {
    window.autoRepeatListen = true;
    const onFail = (e) => {
      const m = String(e.error?.stack || e.reason?.stack || e.filename || "");
      if (/auto-?repeat|openDashboard|openMini|startEngine/i.test(m)) logLine("UNCAUGHT", [e.error || e.reason || e.message]);
    };
    window.addEventListener("error", onFail);
    window.addEventListener("unhandledrejection", onFail);
  }
  const AUTHOR = "@justttapo";
  const AUTHOR_URL = "https://x.com/justttapo";
  const REPO_URL = "https://github.com/apolololo/spotify-auto-repeat";
  const RAW_URL = "https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/";
  const RELEASE = {
    version: VERSION,
    changelog: {
      en: [],
      fr: []
    },
    fixes: {
      en: ["Small fixes for the repeat button"],
      fr: ["Petites corrections du bouton répétition"]
    }
  };
  const APP_KEY = "auto-repeat:app";
  const releaseUrl = () => RAW_URL + "auto-repeat.js";
  const mirrorUrl = () => "https://cdn.jsdelivr.net/gh/apolololo/spotify-auto-repeat@main/auto-repeat.js";
  const hasVersion = (code, v) => new RegExp(`^// VERSION: ${String(v).replace(/\./g, "\\.")}\\s*$`, "m").test(code);
  const STATUS_KEY = "auto-repeat:status", BOOT_KEY = "auto-repeat:boot", BAD_KEY = "auto-repeat:bad", SWITCH_KEY = "auto-repeat:switch";
  const NOTICE_CODES = ["update", "fixed", "stay", "rollback", "maintenance"];
  const okVersion = (v) => /^\d+\.\d+\.\d+$/.test(String(v || ""));
  const tagUrl = (v) => `https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/v${v}/auto-repeat.js`;
  const tagMirror = (v) => `https://cdn.jsdelivr.net/gh/apolololo/spotify-auto-repeat@v${v}/auto-repeat.js`;
  const readJson = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  function cleanStatus(raw) {
    if (!raw || typeof raw !== "object") return null;
    const stable = okVersion(raw.stable) ? raw.stable : "";
    const blocked = Array.isArray(raw.blocked) ? raw.blocked.filter(okVersion).slice(0, 30) : [];
    const n = raw.notice && typeof raw.notice === "object" ? raw.notice : null;
    const notice = n && NOTICE_CODES.includes(n.code) && Number.isFinite(Number(n.id)) ? {
      id: Number(n.id),
      code: n.code,
      version: okVersion(n.version) ? n.version : "",
      bad: okVersion(n.bad) ? n.bad : "",
      show: ["banner", "toast"].includes(n.show) ? n.show : "both",
      sticky: n.sticky === true,
      until: /^\d{4}-\d{2}-\d{2}$/.test(String(n.until || "")) ? n.until : "",
      below: okVersion(n.below) ? n.below : ""
    } : null;
    const stats = /^https:\/\/[a-z0-9.-]+(:\d+)?\/?$/i.test(String(raw.stats || "")) ? String(raw.stats).replace(/\/$/, "") : "";
    return { stable, blocked, auto: raw.auto !== false, stats, notice };
  }
  const savedStatus = () => cleanStatus(readJson(STATUS_KEY)?.status);
  const badLocal = () => {
    const b = readJson(BAD_KEY);
    return b && okVersion(b.version) && Date.now() - Number(b.at || 0) < 6 * 36e5 ? b : null;
  };
  setTimeout(() => refreshStatus().catch(() => {
  }), 2500);
  setInterval(() => refreshStatus().catch(() => {
  }), 4 * 36e5);
  let accepted = readJson(APP_KEY);
  const known = savedStatus();
  if (accepted?.pinned && accepted.version !== VERSION && !(known && known.auto && known.blocked.includes(VERSION) && known.stable === accepted.version && !known.blocked.includes(accepted.version) && isNewerVersion(VERSION, accepted.version))) {
    try {
      localStorage.removeItem(APP_KEY);
    } catch {
    }
    accepted = null;
  }
  if (accepted?.version && (accepted.pinned || !isNewer(VERSION, accepted.version)) && (accepted.code || isNewer(accepted.version, VERSION)) && window.autoRepeatSkip !== accepted.version) {
    const boot = readJson(BOOT_KEY);
    const tries = boot?.v === accepted.version ? Number(boot.n || 0) + 1 : 1;
    if (tries > 3) {
      try {
        localStorage.removeItem(APP_KEY);
        localStorage.removeItem(BOOT_KEY);
        localStorage.setItem(BAD_KEY, JSON.stringify({ version: accepted.version, at: Date.now() }));
      } catch {
      }
      accepted = null;
    } else {
      try {
        localStorage.setItem(BOOT_KEY, JSON.stringify({ v: accepted.version, n: tries }));
      } catch {
      }
      setTimeout(() => {
        if (window.AutoRepeat) {
          try {
            localStorage.removeItem(BOOT_KEY);
          } catch {
          }
        }
      }, 9e3);
    }
  }
  if (accepted?.version && (accepted.pinned || !isNewer(VERSION, accepted.version)) && (accepted.code || isNewer(accepted.version, VERSION)) && window.autoRepeatSkip !== accepted.version) {
    window.autoRepeatSkip = accepted.version;
    if (accepted.code) {
      try {
        return void handOff(() => new Function(accepted.code)());
      } catch (e) {
        if (!(e instanceof EvalError)) log.warn("[AutoRepeat] saved update ignored", e);
        else return handOff(() => loadRelease(accepted.version));
      }
    } else return handOff(() => loadRelease(accepted.version));
  }
  function loadRelease(v) {
    const script = document.createElement("script");
    script.src = mirrorUrl();
    script.onerror = () => {
      script.remove();
      autoRepeat();
    };
    document.head.append(script);
  }
  const remoteCode = () => fetchText(releaseUrl()).catch(() => fetchText(mirrorUrl()));
  async function codeFor(v) {
    for (const url of [releaseUrl(), tagUrl(v), tagMirror(v), mirrorUrl()]) {
      try {
        const code = await fetchText(url);
        if (hasVersion(code, v)) return code;
      } catch {
      }
    }
    throw new Error("Version unavailable");
  }
  async function installRelease(v) {
    if (!okVersion(v)) throw new Error("Invalid version");
    const code = await codeFor(v);
    new Function(code);
    const record = { version: v, code, pinned: isNewerVersion(VERSION, v) };
    try {
      localStorage.setItem(APP_KEY, JSON.stringify(record));
    } catch {
      localStorage.setItem(APP_KEY, JSON.stringify({ version: v, pinned: record.pinned }));
    }
  }
  async function refreshStatus() {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9e3);
    let raw;
    try {
      const res = await fetch(`${RAW_URL}status.json?time=${Math.floor(Date.now() / 3e5)}`, { cache: "no-store", signal: controller.signal });
      if (!res.ok) return;
      raw = await res.json();
    } catch {
      return;
    } finally {
      clearTimeout(timer);
    }
    const status = cleanStatus(raw);
    if (!status) return;
    try {
      localStorage.setItem(STATUS_KEY, JSON.stringify({ at: Date.now(), status }));
    } catch {
    }
    document.dispatchEvent(new Event("auto-repeat:status"));
    const held = readJson(APP_KEY);
    if (held?.pinned && held.version !== status.stable && held.version !== VERSION) {
      try {
        localStorage.removeItem(APP_KEY);
      } catch {
      }
    }
    if (held?.pinned && held.version === status.stable) return;
    if (!status.auto || !status.blocked.includes(VERSION) || !status.stable || status.stable === VERSION || status.blocked.includes(status.stable)) return;
    const last = readJson(SWITCH_KEY);
    if (last && last.v === status.stable && Date.now() - Number(last.at || 0) < 18e5) return;
    try {
      await installRelease(status.stable);
      localStorage.setItem(SWITCH_KEY, JSON.stringify({ v: status.stable, at: Date.now(), from: VERSION }));
      window.location.reload();
    } catch (e) {
      log.warn("[AutoRepeat] safety switch failed", e);
    }
  }
  const LANGS = [["fr", "Français"], ["en", "English"], ["es", "Español"], ["pt", "Português (Brasil)"], ["de", "Deutsch"], ["hi", "हिन्दी"]];
  const LOCALES = { fr: "fr-FR", en: "en-US", es: "es-ES", pt: "pt-BR", de: "de-DE", hi: "hi-IN" };
  const I18N = { "es": { "Since {0}": "Desde el {0}", "songs": "canciones", "artists": "artistas", "music": "música", "audiobooks": "audiolibros", "podcasts": "pódcast", "plays": "reproducciones", "Your {0}": "Tu {0}", "minutes": "minutos", "Songs": "Canciones", "Song": "Canción", "Close": "Cerrar", "by": "por", "Copy": "Copiar", "Could not copy: select the command by hand.": "No se pudo copiar: selecciona el comando a mano.", "Command copied ✔": "Comando copiado ✔", "Open": "Abrir", "Later": "Más tarde", "Choose your language": "Elige tu idioma", "Continue": "Continuar", "You're all set": "Todo listo", "Finish": "Terminar", "What's new": "Novedades", "Bug fixes": "Correcciones", "The update failed, your current version is kept.": "La actualización falló, se conserva tu versión actual.", "A new update is available": "Hay una actualización disponible", "Version {0}: code update": "Versión {0}: actualización de código", "Small improvements and fixes.": "Pequeñas mejoras y correcciones.", "Nothing is installed without your consent.": "No se instala nada sin tu consentimiento.", "Update": "Actualizar", "Installing…": "Instalando…", "Updated to version {0}": "Actualizado a la versión {0}", "Paused": "En pausa", "Change": "Cambiar", "Choose": "Elegir", "Update ({0})": "Actualizar ({0})", "What's new in version {0}": "Novedades de la versión {0}", "See what's new": "Ver novedades", "New version {0} available": "Nueva versión {0} disponible", "Update available": "Actualización disponible", "✓ You're up to date (version {0})": "✓ Estás al día (versión {0})", "Could not check right now, please try again later": "No se pudo comprobar ahora, inténtalo más tarde", "Check": "Comprobar", "Checking…": "Comprobando…", "Updates": "Actualizaciones", "Show": "Ver", "Year": "Año", "Windows (other)": "Windows (otro)", "Linux (other)": "Linux (otro)", "Menu": "Menú", "Settings": "Ajustes", "Other": "Otro", "Every time": "Siempre", "Sometimes": "A veces", "Only once": "Solo una vez", "Manual": "Manual", "Not sure": "No estoy seguro/a", "Message copied: paste it into the GitHub page ✔": "Mensaje copiado: pégalo en la página de GitHub ✔", "Open on GitHub": "Abrir en GitHub", " · detected": " · detectado", " · optional": " · opcional", "What you did, what you saw, what you expected.": "Qué hiciste, qué viste, qué esperabas.", "What you would like to see, and why.": "Qué te gustaría ver, y por qué.", "Detected: ": "Detectado: ", "Report a bug": "Reportar un error", "Suggest an idea": "Sugerir una idea", "Fill it in, then open GitHub: everything is already organised for you.": "Rellénalo y abre GitHub: todo viene ya organizado.", "Describe your idea, the rest is prepared for you.": "Describe tu idea, el resto lo preparamos nosotros.", "Short title": "Título corto", "Your message": "Tu mensaje", "Where does it happen?": "¿Dónde ocurre?", "Not specified": "Sin especificar", "How often": "Con qué frecuencia", "Your system": "Tu sistema", "Extension install": "Instalación de la extensión", "E.g. 1.2.60": "P. ej.: 1.2.60", "E.g. 2.40.0": "P. ej.: 2.40.0", "Console / errors": "Consola / errores", " · filled automatically, editable": " · se rellena solo, editable", "Paste the console text here if you have it.": "Pega aquí el texto de la consola si lo tienes.", "How to copy Spotify's console": "Cómo copiar la consola de Spotify", "1. In a terminal, run: spicetify enable-devtools. 2. In Spotify, press {0}. 3. Open the Console tab, redo the action that fails, select the red lines, copy, and paste them above. Nothing is recorded continuously: only the last 40 extension errors are kept in memory.": "1. En una terminal, ejecuta: spicetify enable-devtools. 2. En Spotify, pulsa {0}. 3. Abre la pestaña Console, repite la acción que falla, selecciona las líneas rojas, cópialas y pégalas arriba. No se graba nada de forma continua: solo se guardan en memoria los últimos 40 errores de la extensión.", "Extension {0}. Detected info is locked. If a version could not be read, type it if you know it, otherwise leave it empty.": "Extensión {0}. Los datos detectados están bloqueados. Si no se pudo leer una versión, escríbela si la conoces; si no, déjala vacía.", "See the message that will be sent": "Ver el mensaje que se enviará", "A free GitHub account is needed. On the GitHub page, paste a screenshot with Ctrl+V.": "Hace falta una cuenta gratuita de GitHub. En la página de GitHub, pega una captura de pantalla con Ctrl+V.", "Copy the message": "Copiar el mensaje", "Message copied ✔": "Mensaje copiado ✔", "No GitHub account? ": "¿Sin cuenta de GitHub? ", "Message me on X": "Escríbeme en X", "a terminal": "una terminal", "Language": "Idioma", "Setup": "Configuración", "Support the project": "Apoya el proyecto", "Free and ad-free. If you enjoy it, a small coffee is appreciated.": "Gratis y sin anuncios. Si te gusta, un cafecito se agradece.", "Buy me a coffee": "Invítame a un café", "Developed by ": "Desarrollado por ", "A form prepares a tidy message with your versions and system, to send on GitHub.": "Un formulario prepara un mensaje ordenado con tus versiones y tu sistema, para enviarlo en GitHub.", "manual": "manual", "Watch": "Ver", "podcast": "pódcast", "audiobook": "audiolibro", "h": "h", "min": "min", "Please update: the newer version brings fixes and improvements.": "Actualiza, por favor: la versión más reciente trae correcciones y mejoras.", "The problem is fixed in the newer version. Please update.": "El problema está corregido en la versión más reciente. Actualiza, por favor.", "This is the recommended version. A newer one has a known problem, nothing to do.": "Esta es la versión recomendada. Una más reciente tiene un problema conocido, no tienes que hacer nada.", "This version has a known problem. Please switch to the recommended version until it is fixed.": "Esta versión tiene un problema conocido. Cambia a la versión recomendada mientras se arregla.", "A problem is being fixed. Your data is safe, nothing to do on your side.": "Estamos arreglando un problema. Tus datos están a salvo, no tienes que hacer nada.", "Switch to this version": "Cambiar a esta versión", "Hide": "Ocultar", "Switched to a previous version because of a known problem.": "Volviste a una versión anterior por un problema conocido.", "Fill in the title and the message first.": "Rellena primero el título y el mensaje.", "Fill in the title and the message first": "Rellena primero el título y el mensaje", "Automatic: follows the light or dark look of Spotify, or of mcloud.": "Automático: sigue el aspecto claro u oscuro de Spotify, o el de mcloud.", "Appearance": "Apariencia", "Auto": "Auto", "Automatic": "Automático", "Automatic: the mcloud style applies only when the mcloud theme is installed.": "Automático: el estilo mcloud solo se aplica cuando el tema mcloud está instalado.", "Dark": "Oscuro", "Default": "Predeterminado", "Light": "Claro", "Light or dark mode": "Modo claro u oscuro", "Loading the theme, a few seconds…": "Cargando el tema, unos segundos…", "Menu style": "Estilo del menú", "Modern": "Moderno", "Theme applied": "Tema aplicado", "Version {0} is ready. Nothing is installed without your consent.": "La versión {0} está lista. No se instala nada sin tu consentimiento.", "An update is ready. Nothing is installed without your consent.": "Hay una actualización lista. No se instala nada sin tu consentimiento.", "View": "Ver", "in {0} s": "en {0} s", "online": "en línea", "users": "usuarios", "Soft": "Suave", "My other extensions": "Mis otras extensiones", "More Spicetify extensions from the same developer.": "Más extensiones de Spicetify del mismo desarrollador.", "Open the Marketplace and show justttapo's extensions": "Abrir el Marketplace y mostrar las extensiones de justttapo", "Repeat": "Repetir", "Repeat mode": "Modo de repetición", "Off": "Desactivada", "Whole list": "Toda la lista", "“Whole list” repeats what is playing: playlist, album, mix, artist or radio.": "«Toda la lista» repite lo que suena: playlist, álbum, mix, artista o radio.", "Song on loop": "Canción en bucle", "12 plays + stop": "12 repr. + parada", "Pick a mode first": "Elige un modo primero", "None": "Ninguna", "Your own Spotify Wrapped, all year long: stats, top artists and songs, animated stories.": "Tu propio Spotify Wrapped, todo el año: estadísticas, artistas y canciones top, historias animadas.", "Keep for next songs": "Mantener en la siguiente", "Auto-stop": "Parada auto", "Puts your last repeat mode back when Spotify starts.": "Recupera tu último modo de repetición al iniciar Spotify.", "If Spotify resets your repeat when you skip a song, it is put back.": "Si Spotify reinicia la repetición al saltar una canción, se vuelve a poner.", "Plays per song": "Veces por canción", "Repeat is off": "Repetición desactivada", "Song mode only": "Solo modo Canción", "Never": "Nunca", "Remember at startup": "Recordar al iniciar", "kept": "conservada", "Auto Repeat is on": "Auto Repeat está activado", "Auto Repeat is off": "Auto Repeat está desactivado", "Spotify's repeat button opens the mini-menu and your repeat follows you from song to song.": "El botón de repetir de Spotify abre el minimenú y tu repetición te sigue de canción en canción.", "Spotify's repeat button works as usual, nothing is changed.": "El botón de repetir de Spotify funciona como siempre, no se cambia nada.", "Repeat options": "Opciones de repetición", "All repeat options are in the mini-menu: click Spotify's repeat button in the player bar.": "Todas las opciones de repetición están en el minimenú: haz clic en el botón de repetir de Spotify, en la barra del reproductor.", "Custom icon on the button": "Icono personalizado en el botón", "Welcome to Auto Repeat": "Te damos la bienvenida a Auto Repeat", "Click the repeat button in the player bar: a mini-menu opens. Pick a mode and it follows you from song to song, even when you skip.": "Haz clic en el botón de repetir de la barra del reproductor: se abre un minimenú. Elige un modo y te sigue de canción en canción, incluso cuando saltas.", "General settings are in the round menu at the top of Spotify.": "Los ajustes generales están en el menú redondo de la parte superior de Spotify.", "E.g. the mini-menu does not open": "P. ej.: el minimenú no se abre", "E.g. stop the repeat after a while": "P. ej.: detener la repetición pasado un tiempo", "3 plays": "3 reproducciones", "Custom": "Otro", "Custom value": "Valor personalizado", "Minutes": "Minutos", "After some time or a number of songs, the repeat turns itself off.": "Pasado un tiempo o un número de canciones, la repetición se desactiva sola.", "Each song plays this many times, then the next one starts. ∞ = on loop until you skip.": "Cada canción suena este número de veces y luego empieza la siguiente. ∞ = en bucle hasta que saltes.", "Replaces Spotify's repeat icon with one that shows your setting at a glance.": "Sustituye el icono de repetir de Spotify por uno que muestra tu ajuste de un vistazo.", "stops in {0} min": "se detiene en {0} min", "stops after {0} songs": "se detiene tras {0} canciones", "stops after {0} song": "se detiene tras {0} canción" }, "pt": { "Since {0}": "Desde {0}", "songs": "músicas", "artists": "artistas", "music": "música", "audiobooks": "audiolivros", "podcasts": "podcasts", "plays": "reproduções", "Your {0}": "Seu {0}", "minutes": "minutos", "Songs": "Músicas", "Song": "Música", "Close": "Fechar", "by": "por", "Copy": "Copiar", "Could not copy: select the command by hand.": "Não foi possível copiar: selecione o comando manualmente.", "Command copied ✔": "Comando copiado ✔", "Open": "Abrir", "Later": "Depois", "Choose your language": "Escolha seu idioma", "Continue": "Continuar", "You're all set": "Tudo pronto", "Finish": "Concluir", "What's new": "Novidades", "Bug fixes": "Correções", "The update failed, your current version is kept.": "A atualização falhou, sua versão atual foi mantida.", "A new update is available": "Há uma nova atualização", "Version {0}: code update": "Versão {0}: atualização de código", "Small improvements and fixes.": "Pequenas melhorias e correções.", "Nothing is installed without your consent.": "Nada é instalado sem o seu consentimento.", "Update": "Atualizar", "Installing…": "Instalando…", "Updated to version {0}": "Atualizado para a versão {0}", "Paused": "Pausado", "Change": "Alterar", "Choose": "Escolher", "Update ({0})": "Atualizar ({0})", "What's new in version {0}": "Novidades da versão {0}", "See what's new": "Ver novidades", "New version {0} available": "Nova versão {0} disponível", "Update available": "Atualização disponível", "✓ You're up to date (version {0})": "✓ Você está em dia (versão {0})", "Could not check right now, please try again later": "Não foi possível verificar agora, tente mais tarde", "Check": "Verificar", "Checking…": "Verificando…", "Updates": "Atualizações", "Show": "Ver", "Year": "Ano", "Windows (other)": "Windows (outro)", "Linux (other)": "Linux (outro)", "Menu": "Menu", "Settings": "Configurações", "Other": "Outro", "Every time": "Sempre", "Sometimes": "Às vezes", "Only once": "Só uma vez", "Manual": "Manual", "Not sure": "Não tenho certeza", "Message copied: paste it into the GitHub page ✔": "Mensagem copiada: cole na página do GitHub ✔", "Open on GitHub": "Abrir no GitHub", " · detected": " · detectado", " · optional": " · opcional", "What you did, what you saw, what you expected.": "O que você fez, o que viu, o que esperava.", "What you would like to see, and why.": "O que você gostaria de ver, e por quê.", "Detected: ": "Detectado: ", "Report a bug": "Relatar um bug", "Suggest an idea": "Sugerir uma ideia", "Fill it in, then open GitHub: everything is already organised for you.": "Preencha e abra o GitHub: tudo já vai organizado.", "Describe your idea, the rest is prepared for you.": "Descreva sua ideia, o resto a gente prepara.", "Short title": "Título curto", "Your message": "Sua mensagem", "Where does it happen?": "Onde acontece?", "Not specified": "Não especificado", "How often": "Com que frequência", "Your system": "Seu sistema", "Extension install": "Instalação da extensão", "E.g. 1.2.60": "Ex.: 1.2.60", "E.g. 2.40.0": "Ex.: 2.40.0", "Console / errors": "Console / erros", " · filled automatically, editable": " · preenchido automaticamente, editável", "Paste the console text here if you have it.": "Cole aqui o texto do console, se tiver.", "How to copy Spotify's console": "Como copiar o console do Spotify", "1. In a terminal, run: spicetify enable-devtools. 2. In Spotify, press {0}. 3. Open the Console tab, redo the action that fails, select the red lines, copy, and paste them above. Nothing is recorded continuously: only the last 40 extension errors are kept in memory.": "1. Num terminal, rode: spicetify enable-devtools. 2. No Spotify, pressione {0}. 3. Abra a aba Console, refaça a ação que falha, selecione as linhas vermelhas, copie e cole acima. Nada é gravado continuamente: só os últimos 40 erros da extensão ficam na memória.", "Extension {0}. Detected info is locked. If a version could not be read, type it if you know it, otherwise leave it empty.": "Extensão {0}. As informações detectadas ficam bloqueadas. Se uma versão não pôde ser lida, digite-a se souber; senão, deixe em branco.", "See the message that will be sent": "Ver a mensagem que será enviada", "A free GitHub account is needed. On the GitHub page, paste a screenshot with Ctrl+V.": "É preciso ter uma conta gratuita no GitHub. Na página do GitHub, cole uma captura de tela com Ctrl+V.", "Copy the message": "Copiar a mensagem", "Message copied ✔": "Mensagem copiada ✔", "No GitHub account? ": "Sem conta no GitHub? ", "Message me on X": "Me chame no X", "a terminal": "um terminal", "Language": "Idioma", "Setup": "Configuração", "Support the project": "Apoie o projeto", "Free and ad-free. If you enjoy it, a small coffee is appreciated.": "Grátis e sem anúncios. Se você curtir, um cafezinho é muito bem-vindo.", "Buy me a coffee": "Me pague um café", "Developed by ": "Desenvolvido por ", "A form prepares a tidy message with your versions and system, to send on GitHub.": "Um formulário prepara uma mensagem organizada com suas versões e seu sistema, para enviar no GitHub.", "manual": "manual", "Watch": "Ver", "podcast": "podcast", "audiobook": "audiolivro", "h": "h", "min": "min", "Please update: the newer version brings fixes and improvements.": "Atualize, por favor: a versão mais recente traz correções e melhorias.", "The problem is fixed in the newer version. Please update.": "O problema foi corrigido na versão mais recente. Atualize, por favor.", "This is the recommended version. A newer one has a known problem, nothing to do.": "Esta é a versão recomendada. Uma mais nova tem um problema conhecido, você não precisa fazer nada.", "This version has a known problem. Please switch to the recommended version until it is fixed.": "Esta versão tem um problema conhecido. Troque para a versão recomendada até a correção.", "A problem is being fixed. Your data is safe, nothing to do on your side.": "Estamos corrigindo um problema. Seus dados estão seguros, você não precisa fazer nada.", "Switch to this version": "Trocar para esta versão", "Hide": "Ocultar", "Switched to a previous version because of a known problem.": "Voltamos para uma versão anterior por causa de um problema conhecido.", "Fill in the title and the message first.": "Preencha primeiro o título e a mensagem.", "Fill in the title and the message first": "Preencha primeiro o título e a mensagem", "Automatic: follows the light or dark look of Spotify, or of mcloud.": "Automático: segue o visual claro ou escuro do Spotify, ou o do mcloud.", "Appearance": "Aparência", "Auto": "Auto", "Automatic": "Automático", "Automatic: the mcloud style applies only when the mcloud theme is installed.": "Automático: o estilo mcloud só se aplica quando o tema mcloud está instalado.", "Dark": "Escuro", "Default": "Padrão", "Light": "Claro", "Light or dark mode": "Modo claro ou escuro", "Loading the theme, a few seconds…": "Carregando o tema, alguns segundos…", "Menu style": "Estilo do menu", "Modern": "Moderno", "Theme applied": "Tema aplicado", "Version {0} is ready. Nothing is installed without your consent.": "A versão {0} está pronta. Nada é instalado sem o seu consentimento.", "An update is ready. Nothing is installed without your consent.": "Há uma atualização pronta. Nada é instalado sem o seu consentimento.", "View": "Ver", "in {0} s": "em {0} s", "online": "online", "users": "usuários", "Soft": "Suave", "My other extensions": "Minhas outras extensões", "More Spicetify extensions from the same developer.": "Mais extensões do Spicetify do mesmo desenvolvedor.", "Open the Marketplace and show justttapo's extensions": "Abrir o Marketplace e mostrar as extensões de justttapo", "Repeat": "Repetir", "Repeat mode": "Modo de repetição", "Off": "Desativada", "Whole list": "Lista inteira", "“Whole list” repeats what is playing: playlist, album, mix, artist or radio.": "“Lista inteira” repete o que está tocando: playlist, álbum, mix, artista ou rádio.", "Song on loop": "Música em loop", "12 plays + stop": "12 reprod. + parada", "Pick a mode first": "Escolha um modo primeiro", "None": "Nenhuma", "Your own Spotify Wrapped, all year long: stats, top artists and songs, animated stories.": "O teu próprio Spotify Wrapped, o ano todo: estatísticas, top de artistas e músicas, stories animados.", "Keep for next songs": "Manter nas próximas", "Auto-stop": "Parada auto", "Puts your last repeat mode back when Spotify starts.": "Recupera o último modo de repetição ao iniciar o Spotify.", "If Spotify resets your repeat when you skip a song, it is put back.": "Se o Spotify zerar a repetição quando você pular uma música, ela é recolocada.", "Plays per song": "Reproduções por música", "Repeat is off": "Repetição desativada", "Song mode only": "Só no modo Música", "Never": "Nunca", "Remember at startup": "Lembrar ao iniciar", "kept": "mantida", "Auto Repeat is on": "Auto Repeat está ativado", "Auto Repeat is off": "Auto Repeat está desativado", "Spotify's repeat button opens the mini-menu and your repeat follows you from song to song.": "O botão de repetir do Spotify abre o minimenu e sua repetição acompanha você de música em música.", "Spotify's repeat button works as usual, nothing is changed.": "O botão de repetir do Spotify funciona como sempre, nada é alterado.", "Repeat options": "Opções de repetição", "All repeat options are in the mini-menu: click Spotify's repeat button in the player bar.": "Todas as opções de repetição estão no minimenu: clique no botão de repetir do Spotify, na barra do player.", "Custom icon on the button": "Ícone personalizado no botão", "Welcome to Auto Repeat": "Boas-vindas ao Auto Repeat", "Click the repeat button in the player bar: a mini-menu opens. Pick a mode and it follows you from song to song, even when you skip.": "Clique no botão de repetir na barra do player: um minimenu se abre. Escolha um modo e ele acompanha você de música em música, mesmo quando você pula.", "General settings are in the round menu at the top of Spotify.": "Os ajustes gerais estão no menu redondo no topo do Spotify.", "E.g. the mini-menu does not open": "Ex.: o minimenu não abre", "E.g. stop the repeat after a while": "Ex.: parar a repetição depois de um tempo", "3 plays": "3 reproduções", "Custom": "Outro", "Custom value": "Valor personalizado", "Minutes": "Minutos", "After some time or a number of songs, the repeat turns itself off.": "Depois de um tempo ou de um número de músicas, a repetição se desativa sozinha.", "Each song plays this many times, then the next one starts. ∞ = on loop until you skip.": "Cada música toca esse número de vezes e depois começa a próxima. ∞ = em loop até você pular.", "Replaces Spotify's repeat icon with one that shows your setting at a glance.": "Substitui o ícone de repetir do Spotify por um que mostra seu ajuste num relance.", "stops in {0} min": "para em {0} min", "stops after {0} songs": "para após {0} músicas", "stops after {0} song": "para após {0} música" }, "de": { "Since {0}": "Seit dem {0}", "songs": "Songs", "artists": "Künstler", "music": "Musik", "audiobooks": "Hörbücher", "podcasts": "Podcasts", "plays": "Wiedergaben", "Your {0}": "Dein {0}", "minutes": "Minuten", "Songs": "Songs", "Song": "Titel", "Close": "Schließen", "by": "von", "Copy": "Kopieren", "Could not copy: select the command by hand.": "Kopieren nicht möglich: Markiere den Befehl von Hand.", "Command copied ✔": "Befehl kopiert ✔", "Open": "Öffnen", "Later": "Später", "Choose your language": "Wähle deine Sprache", "Continue": "Weiter", "You're all set": "Alles bereit", "Finish": "Fertig", "What's new": "Neuigkeiten", "Bug fixes": "Fehlerbehebungen", "The update failed, your current version is kept.": "Das Update ist fehlgeschlagen, deine aktuelle Version bleibt erhalten.", "A new update is available": "Ein neues Update ist verfügbar", "Version {0}: code update": "Version {0}: Code-Update", "Small improvements and fixes.": "Kleine Verbesserungen und Fehlerbehebungen.", "Nothing is installed without your consent.": "Ohne deine Zustimmung wird nichts installiert.", "Update": "Aktualisieren", "Installing…": "Wird installiert…", "Updated to version {0}": "Auf Version {0} aktualisiert", "Paused": "Pausiert", "Change": "Ändern", "Choose": "Auswählen", "Update ({0})": "Aktualisieren ({0})", "What's new in version {0}": "Neuigkeiten in Version {0}", "See what's new": "Neuigkeiten ansehen", "New version {0} available": "Neue Version {0} verfügbar", "Update available": "Update verfügbar", "✓ You're up to date (version {0})": "✓ Du bist auf dem neuesten Stand (Version {0})", "Could not check right now, please try again later": "Prüfung gerade nicht möglich, bitte später erneut versuchen", "Check": "Prüfen", "Checking…": "Wird geprüft…", "Updates": "Updates", "Show": "Anzeigen", "Year": "Jahr", "Windows (other)": "Windows (andere)", "Linux (other)": "Linux (andere)", "Menu": "Menü", "Settings": "Einstellungen", "Other": "Sonstiges", "Every time": "Jedes Mal", "Sometimes": "Manchmal", "Only once": "Nur einmal", "Manual": "Manuell", "Not sure": "Nicht sicher", "Message copied: paste it into the GitHub page ✔": "Nachricht kopiert: Füge sie auf der GitHub-Seite ein ✔", "Open on GitHub": "Auf GitHub öffnen", " · detected": " · erkannt", " · optional": " · optional", "What you did, what you saw, what you expected.": "Was du getan hast, was du gesehen hast, was du erwartet hast.", "What you would like to see, and why.": "Was du gern sehen würdest und warum.", "Detected: ": "Erkannt: ", "Report a bug": "Fehler melden", "Suggest an idea": "Idee vorschlagen", "Fill it in, then open GitHub: everything is already organised for you.": "Ausfüllen, dann GitHub öffnen: Alles ist schon für dich vorbereitet.", "Describe your idea, the rest is prepared for you.": "Beschreibe deine Idee, den Rest bereiten wir vor.", "Short title": "Kurzer Titel", "Your message": "Deine Nachricht", "Where does it happen?": "Wo tritt es auf?", "Not specified": "Nicht angegeben", "How often": "Wie oft", "Your system": "Dein System", "Extension install": "Installation der Erweiterung", "E.g. 1.2.60": "Z. B. 1.2.60", "E.g. 2.40.0": "Z. B. 2.40.0", "Console / errors": "Konsole / Fehler", " · filled automatically, editable": " · automatisch ausgefüllt, bearbeitbar", "Paste the console text here if you have it.": "Füge hier den Konsolentext ein, falls vorhanden.", "How to copy Spotify's console": "So kopierst du die Konsole von Spotify", "1. In a terminal, run: spicetify enable-devtools. 2. In Spotify, press {0}. 3. Open the Console tab, redo the action that fails, select the red lines, copy, and paste them above. Nothing is recorded continuously: only the last 40 extension errors are kept in memory.": "1. Führe in einem Terminal aus: spicetify enable-devtools. 2. Drücke in Spotify {0}. 3. Öffne den Tab Console, wiederhole die fehlerhafte Aktion, markiere die roten Zeilen, kopiere sie und füge sie oben ein. Es wird nichts dauerhaft aufgezeichnet: Nur die letzten 40 Fehler der Erweiterung bleiben im Speicher.", "Extension {0}. Detected info is locked. If a version could not be read, type it if you know it, otherwise leave it empty.": "Erweiterung {0}. Erkannte Angaben sind gesperrt. Falls eine Version nicht gelesen werden konnte, gib sie ein, wenn du sie kennst, sonst lass das Feld leer.", "See the message that will be sent": "Die Nachricht ansehen, die gesendet wird", "A free GitHub account is needed. On the GitHub page, paste a screenshot with Ctrl+V.": "Ein kostenloses GitHub-Konto ist nötig. Füge auf der GitHub-Seite einen Screenshot mit Strg+V ein.", "Copy the message": "Nachricht kopieren", "Message copied ✔": "Nachricht kopiert ✔", "No GitHub account? ": "Kein GitHub-Konto? ", "Message me on X": "Schreib mir auf X", "a terminal": "ein Terminal", "Language": "Sprache", "Setup": "Einrichtung", "Support the project": "Das Projekt unterstützen", "Free and ad-free. If you enjoy it, a small coffee is appreciated.": "Kostenlos und werbefrei. Wenn es dir gefällt, freue ich mich über einen kleinen Kaffee.", "Buy me a coffee": "Spendier mir einen Kaffee", "Developed by ": "Entwickelt von ", "A form prepares a tidy message with your versions and system, to send on GitHub.": "Ein Formular bereitet eine übersichtliche Nachricht mit deinen Versionen und deinem System vor, die du auf GitHub senden kannst.", "manual": "manuell", "Watch": "Ansehen", "podcast": "Podcast", "audiobook": "Hörbuch", "h": "Std.", "min": "Min.", "Please update: the newer version brings fixes and improvements.": "Bitte aktualisieren: Die neuere Version bringt Korrekturen und Verbesserungen.", "The problem is fixed in the newer version. Please update.": "Das Problem ist in der neueren Version behoben. Bitte aktualisieren.", "This is the recommended version. A newer one has a known problem, nothing to do.": "Das ist die empfohlene Version. Eine neuere hat ein bekanntes Problem, du musst nichts tun.", "This version has a known problem. Please switch to the recommended version until it is fixed.": "Diese Version hat ein bekanntes Problem. Wechsle bitte zur empfohlenen Version, bis es behoben ist.", "A problem is being fixed. Your data is safe, nothing to do on your side.": "Ein Problem wird gerade behoben. Deine Daten sind sicher, du musst nichts tun.", "Switch to this version": "Zu dieser Version wechseln", "Hide": "Ausblenden", "Switched to a previous version because of a known problem.": "Wegen eines bekannten Problems wurde auf eine frühere Version gewechselt.", "Fill in the title and the message first.": "Fülle zuerst Titel und Nachricht aus.", "Fill in the title and the message first": "Fülle zuerst Titel und Nachricht aus", "Automatic: follows the light or dark look of Spotify, or of mcloud.": "Automatisch: folgt dem hellen oder dunklen Look von Spotify oder von mcloud.", "Appearance": "Erscheinungsbild", "Auto": "Auto", "Automatic": "Automatisch", "Automatic: the mcloud style applies only when the mcloud theme is installed.": "Automatisch: Der mcloud-Stil gilt nur, wenn das mcloud-Theme installiert ist.", "Dark": "Dunkel", "Default": "Standard", "Light": "Hell", "Light or dark mode": "Heller oder dunkler Modus", "Loading the theme, a few seconds…": "Theme wird geladen, ein paar Sekunden…", "Menu style": "Menüstil", "Modern": "Modern", "Theme applied": "Theme angewendet", "Version {0} is ready. Nothing is installed without your consent.": "Version {0} ist bereit. Ohne deine Zustimmung wird nichts installiert.", "An update is ready. Nothing is installed without your consent.": "Ein Update ist bereit. Ohne deine Zustimmung wird nichts installiert.", "View": "Ansehen", "in {0} s": "in {0} Sek.", "online": "online", "users": "Nutzer", "Soft": "Sanft", "My other extensions": "Meine anderen Erweiterungen", "More Spicetify extensions from the same developer.": "Weitere Spicetify-Erweiterungen vom selben Entwickler.", "Open the Marketplace and show justttapo's extensions": "Marketplace öffnen und die Erweiterungen von justttapo zeigen", "Repeat": "Wiederholen", "Repeat mode": "Wiederholungsmodus", "Off": "Aus", "Whole list": "Ganze Liste", "“Whole list” repeats what is playing: playlist, album, mix, artist or radio.": "„Ganze Liste“ wiederholt, was läuft: Playlist, Album, Mix, Künstler oder Radio.", "Song on loop": "Titel in Endlosschleife", "12 plays + stop": "12× + Stopp", "Pick a mode first": "Erst einen Modus wählen", "None": "Keine", "Your own Spotify Wrapped, all year long: stats, top artists and songs, animated stories.": "Dein eigenes Spotify Wrapped, das ganze Jahr: Statistiken, Top-Künstler und -Songs, animierte Stories.", "Keep for next songs": "Für die nächsten behalten", "Auto-stop": "Auto-Stopp", "Puts your last repeat mode back when Spotify starts.": "Stellt beim Start von Spotify deinen letzten Wiederholungsmodus wieder her.", "If Spotify resets your repeat when you skip a song, it is put back.": "Setzt Spotify die Wiederholung beim Überspringen zurück, wird sie wieder gesetzt.", "Plays per song": "Wiedergaben pro Titel", "Repeat is off": "Wiederholung aus", "Song mode only": "Nur im Titelmodus", "Never": "Nie", "Remember at startup": "Beim Start merken", "kept": "beibehalten", "Auto Repeat is on": "Auto Repeat ist an", "Auto Repeat is off": "Auto Repeat ist aus", "Spotify's repeat button opens the mini-menu and your repeat follows you from song to song.": "Die Wiederholen-Taste von Spotify öffnet das Minimenü und deine Wiederholung folgt dir von Titel zu Titel.", "Spotify's repeat button works as usual, nothing is changed.": "Die Wiederholen-Taste von Spotify funktioniert wie gewohnt, nichts wird verändert.", "Repeat options": "Wiederholungsoptionen", "All repeat options are in the mini-menu: click Spotify's repeat button in the player bar.": "Alle Wiederholungsoptionen sind im Minimenü: Klicke in der Player-Leiste auf die Wiederholen-Taste von Spotify.", "Custom icon on the button": "Eigenes Symbol auf der Taste", "Welcome to Auto Repeat": "Willkommen bei Auto Repeat", "Click the repeat button in the player bar: a mini-menu opens. Pick a mode and it follows you from song to song, even when you skip.": "Klicke in der Player-Leiste auf die Wiederholen-Taste: Ein Minimenü öffnet sich. Wähle einen Modus und er folgt dir von Titel zu Titel, auch wenn du überspringst.", "General settings are in the round menu at the top of Spotify.": "Die allgemeinen Einstellungen findest du im runden Menü oben in Spotify.", "E.g. the mini-menu does not open": "Z. B. das Minimenü öffnet sich nicht", "E.g. stop the repeat after a while": "Z. B. die Wiederholung nach einer Weile beenden", "3 plays": "3 Wiedergaben", "Custom": "Andere", "Custom value": "Eigener Wert", "Minutes": "Minuten", "After some time or a number of songs, the repeat turns itself off.": "Nach einer Zeit oder einer Anzahl Titel schaltet sich die Wiederholung selbst aus.", "Each song plays this many times, then the next one starts. ∞ = on loop until you skip.": "Jeder Titel läuft so oft, dann startet der nächste. ∞ = in Dauerschleife, bis du überspringst.", "Replaces Spotify's repeat icon with one that shows your setting at a glance.": "Ersetzt das Wiederholen-Symbol von Spotify durch eines, das deine Einstellung auf einen Blick zeigt.", "stops in {0} min": "stoppt in {0} Min.", "stops after {0} songs": "stoppt nach {0} Titeln", "stops after {0} song": "stoppt nach {0} Titel" }, "hi": { "Since {0}": "{0} से", "songs": "गाने", "artists": "कलाकार", "music": "संगीत", "audiobooks": "ऑडियोबुक", "podcasts": "पॉडकास्ट", "plays": "बार सुना", "Your {0}": "आपका {0}", "minutes": "मिनट", "Songs": "गाने", "Song": "गाना", "Close": "बंद करें", "by": "द्वारा", "Copy": "कॉपी करें", "Could not copy: select the command by hand.": "कॉपी नहीं हो सका: कमांड को हाथ से चुनिए।", "Command copied ✔": "कमांड कॉपी हो गया ✔", "Open": "खोलें", "Later": "बाद में", "Choose your language": "अपनी भाषा चुनें", "Continue": "आगे बढ़ें", "You're all set": "सब तैयार है", "Finish": "पूरा करें", "What's new": "नया क्या है", "Bug fixes": "बग फ़िक्स", "The update failed, your current version is kept.": "अपडेट नहीं हो सका, आपका मौजूदा वर्शन सुरक्षित है।", "A new update is available": "नया अपडेट उपलब्ध है", "Version {0}: code update": "वर्शन {0}: कोड अपडेट", "Small improvements and fixes.": "छोटे सुधार और बग फ़िक्स।", "Nothing is installed without your consent.": "आपकी मंज़ूरी के बिना कुछ भी इंस्टॉल नहीं होता।", "Update": "अपडेट करें", "Installing…": "इंस्टॉल हो रहा है…", "Updated to version {0}": "वर्शन {0} पर अपडेट हो गया", "Paused": "रुका हुआ", "Change": "बदलें", "Choose": "चुनें", "Update ({0})": "अपडेट करें ({0})", "What's new in version {0}": "वर्शन {0} में नया क्या है", "See what's new": "नया क्या है देखें", "New version {0} available": "नया वर्शन {0} उपलब्ध है", "Update available": "अपडेट उपलब्ध है", "✓ You're up to date (version {0})": "✓ आप अप-टू-डेट हैं (वर्शन {0})", "Could not check right now, please try again later": "अभी जाँच नहीं हो सकी, कृपया बाद में कोशिश करें", "Check": "जाँचें", "Checking…": "जाँच हो रही है…", "Updates": "अपडेट", "Show": "दिखाएँ", "Year": "साल", "Windows (other)": "Windows (दूसरा)", "Linux (other)": "Linux (दूसरा)", "Menu": "मेन्यू", "Settings": "सेटिंग", "Other": "अन्य", "Every time": "हर बार", "Sometimes": "कभी-कभी", "Only once": "सिर्फ़ एक बार", "Manual": "मैन्युअल", "Not sure": "पक्का नहीं पता", "Message copied: paste it into the GitHub page ✔": "संदेश कॉपी हो गया: उसे GitHub के पेज पर पेस्ट करें ✔", "Open on GitHub": "GitHub पर खोलें", " · detected": " · पता चला", " · optional": " · वैकल्पिक", "What you did, what you saw, what you expected.": "आपने क्या किया, क्या देखा, क्या उम्मीद थी।", "What you would like to see, and why.": "आप क्या देखना चाहेंगे, और क्यों।", "Detected: ": "पता चला: ", "Report a bug": "बग रिपोर्ट करें", "Suggest an idea": "सुझाव दें", "Fill it in, then open GitHub: everything is already organised for you.": "भरिए और GitHub खोलिए: सब कुछ पहले से सजा हुआ मिलेगा।", "Describe your idea, the rest is prepared for you.": "अपना आइडिया बताइए, बाक़ी हम तैयार कर देंगे।", "Short title": "छोटा शीर्षक", "Your message": "आपका संदेश", "Where does it happen?": "यह कहाँ होता है?", "Not specified": "बताया नहीं गया", "How often": "कितनी बार", "Your system": "आपका सिस्टम", "Extension install": "एक्सटेंशन इंस्टॉल", "E.g. 1.2.60": "जैसे: 1.2.60", "E.g. 2.40.0": "जैसे: 2.40.0", "Console / errors": "कंसोल / एरर", " · filled automatically, editable": " · अपने आप भरा गया, बदला जा सकता है", "Paste the console text here if you have it.": "अगर आपके पास कंसोल का टेक्स्ट है तो यहाँ पेस्ट करें।", "How to copy Spotify's console": "Spotify का कंसोल कैसे कॉपी करें", "1. In a terminal, run: spicetify enable-devtools. 2. In Spotify, press {0}. 3. Open the Console tab, redo the action that fails, select the red lines, copy, and paste them above. Nothing is recorded continuously: only the last 40 extension errors are kept in memory.": "1. टर्मिनल में चलाएँ: spicetify enable-devtools। 2. Spotify में {0} दबाएँ। 3. Console टैब खोलें, जो काम फ़ेल हो रहा है उसे दोबारा करें, लाल लाइनें चुनें, कॉपी करें और ऊपर पेस्ट करें। लगातार कुछ रिकॉर्ड नहीं होता: मेमोरी में सिर्फ़ एक्सटेंशन की आख़िरी 40 एरर रहती हैं।", "Extension {0}. Detected info is locked. If a version could not be read, type it if you know it, otherwise leave it empty.": "एक्सटेंशन {0}। पता चली जानकारी लॉक है। अगर कोई वर्शन पढ़ा नहीं जा सका, तो पता हो तो लिखें, नहीं तो ख़ाली छोड़ दें।", "See the message that will be sent": "जो संदेश भेजा जाएगा उसे देखें", "A free GitHub account is needed. On the GitHub page, paste a screenshot with Ctrl+V.": "एक मुफ़्त GitHub खाता चाहिए। GitHub के पेज पर Ctrl+V से स्क्रीनशॉट पेस्ट करें।", "Copy the message": "संदेश कॉपी करें", "Message copied ✔": "संदेश कॉपी हो गया ✔", "No GitHub account? ": "GitHub खाता नहीं है? ", "Message me on X": "मुझे X पर लिखें", "a terminal": "एक टर्मिनल", "Language": "भाषा", "Setup": "सेटअप", "Support the project": "प्रोजेक्ट का साथ दें", "Free and ad-free. If you enjoy it, a small coffee is appreciated.": "मुफ़्त और बिना विज्ञापन। पसंद आए तो एक कप चाय-कॉफ़ी का सहयोग बहुत अच्छा लगेगा।", "Buy me a coffee": "मुझे एक कॉफ़ी पिलाएँ", "Developed by ": "बनाने वाले: ", "A form prepares a tidy message with your versions and system, to send on GitHub.": "एक फ़ॉर्म आपके वर्शन और सिस्टम के साथ एक करीने से तैयार संदेश बनाता है, जिसे आप GitHub पर भेज सकते हैं।", "manual": "मैन्युअल", "Watch": "देखें", "podcast": "पॉडकास्ट", "audiobook": "ऑडियोबुक", "h": "घंटे", "min": "मिनट", "Please update: the newer version brings fixes and improvements.": "कृपया अपडेट करें: नए वर्शन में सुधार और बेहतरी है।", "The problem is fixed in the newer version. Please update.": "समस्या नए वर्शन में ठीक हो गई है। कृपया अपडेट करें।", "This is the recommended version. A newer one has a known problem, nothing to do.": "यही सुझाया गया वर्शन है। नए वर्शन में एक ज्ञात समस्या है, आपको कुछ करने की ज़रूरत नहीं।", "This version has a known problem. Please switch to the recommended version until it is fixed.": "इस वर्शन में एक ज्ञात समस्या है। ठीक होने तक कृपया सुझाए गए वर्शन पर जाएँ।", "A problem is being fixed. Your data is safe, nothing to do on your side.": "एक समस्या ठीक की जा रही है। आपका डेटा सुरक्षित है, आपको कुछ करने की ज़रूरत नहीं।", "Switch to this version": "इस वर्शन पर जाएँ", "Hide": "छिपाएँ", "Switched to a previous version because of a known problem.": "एक ज्ञात समस्या के कारण पिछले वर्शन पर लौटा गया।", "Fill in the title and the message first.": "पहले शीर्षक और संदेश भरो।", "Fill in the title and the message first": "पहले शीर्षक और संदेश भरो", "Automatic: follows the light or dark look of Spotify, or of mcloud.": "ऑटोमैटिक: Spotify या mcloud का हल्का या गहरा रूप अपनाता है।", "Appearance": "रूप-रंग", "Auto": "ऑटो", "Automatic": "स्वचालित", "Automatic: the mcloud style applies only when the mcloud theme is installed.": "स्वचालित: mcloud शैली केवल तभी लागू होती है जब mcloud थीम इंस्टॉल हो।", "Dark": "डार्क", "Default": "डिफ़ॉल्ट", "Light": "लाइट", "Light or dark mode": "लाइट या डार्क मोड", "Loading the theme, a few seconds…": "थीम लोड हो रही है, कुछ सेकंड…", "Menu style": "मेनू शैली", "Modern": "मॉडर्न", "Theme applied": "थीम लागू हुई", "Version {0} is ready. Nothing is installed without your consent.": "वर्शन {0} तैयार है। आपकी सहमति के बिना कुछ भी इंस्टॉल नहीं होता।", "An update is ready. Nothing is installed without your consent.": "अपडेट तैयार है। आपकी सहमति के बिना कुछ भी इंस्टॉल नहीं होता।", "View": "देखें", "in {0} s": "{0} सेकंड में", "online": "ऑनलाइन", "users": "यूज़र", "Soft": "सॉफ्ट", "My other extensions": "मेरे अन्य एक्सटेंशन", "More Spicetify extensions from the same developer.": "उसी डेवलपर के और Spicetify एक्सटेंशन।", "Open the Marketplace and show justttapo's extensions": "Marketplace खोलें और justttapo के एक्सटेंशन दिखाएँ", "Repeat": "रिपीट", "Repeat mode": "रिपीट मोड", "Off": "बंद", "Whole list": "पूरी लिस्ट", "“Whole list” repeats what is playing: playlist, album, mix, artist or radio.": "“पूरी लिस्ट” वही दोहराती है जो चल रहा है: प्लेलिस्ट, एल्बम, मिक्स, कलाकार या रेडियो।", "Song on loop": "गाना लूप में", "12 plays + stop": "12 प्ले + स्टॉप", "Pick a mode first": "पहले मोड चुनें", "None": "कोई नहीं", "Your own Spotify Wrapped, all year long: stats, top artists and songs, animated stories.": "पूरे साल आपका अपना Spotify Wrapped: आँकड़े, टॉप कलाकार और गाने, एनिमेटेड स्टोरीज़।", "Keep for next songs": "अगले गानों पर रखें", "Auto-stop": "ऑटो-स्टॉप", "Puts your last repeat mode back when Spotify starts.": "Spotify शुरू होने पर आपका पिछला रिपीट मोड वापस लाता है।", "If Spotify resets your repeat when you skip a song, it is put back.": "अगर गाना स्किप करने पर Spotify रिपीट रीसेट कर दे, तो उसे वापस लगा दिया जाता है।", "Plays per song": "हर गाने के प्ले", "Repeat is off": "रिपीट बंद है", "Song mode only": "सिर्फ गाना मोड में", "Never": "कभी नहीं", "Remember at startup": "शुरू होने पर याद रखें", "kept": "बना रहेगा", "Auto Repeat is on": "Auto Repeat चालू है", "Auto Repeat is off": "Auto Repeat बंद है", "Spotify's repeat button opens the mini-menu and your repeat follows you from song to song.": "Spotify का रिपीट बटन मिनी-मेन्यू खोलता है और आपका रिपीट एक गाने से दूसरे पर साथ चलता है।", "Spotify's repeat button works as usual, nothing is changed.": "Spotify का रिपीट बटन पहले की तरह काम करता है, कुछ नहीं बदलता।", "Repeat options": "रिपीट विकल्प", "All repeat options are in the mini-menu: click Spotify's repeat button in the player bar.": "सभी रिपीट विकल्प मिनी-मेन्यू में हैं: प्लेयर बार में Spotify के रिपीट बटन पर क्लिक करें।", "Custom icon on the button": "बटन पर कस्टम आइकन", "Welcome to Auto Repeat": "Auto Repeat में आपका स्वागत है", "Click the repeat button in the player bar: a mini-menu opens. Pick a mode and it follows you from song to song, even when you skip.": "प्लेयर बार में रिपीट बटन पर क्लिक करें: एक मिनी-मेन्यू खुलेगा। एक मोड चुनें, वह स्किप करने पर भी एक गाने से दूसरे पर साथ चलेगा।", "General settings are in the round menu at the top of Spotify.": "सामान्य सेटिंग्स Spotify के ऊपर गोल मेन्यू में हैं।", "E.g. the mini-menu does not open": "जैसे: मिनी-मेन्यू नहीं खुलता", "E.g. stop the repeat after a while": "जैसे: कुछ समय बाद रिपीट रोकना", "3 plays": "3 प्ले", "Custom": "अन्य", "Custom value": "कस्टम मान", "Minutes": "मिनट", "After some time or a number of songs, the repeat turns itself off.": "कुछ समय या कुछ गानों के बाद रिपीट अपने आप बंद हो जाता है।", "Each song plays this many times, then the next one starts. ∞ = on loop until you skip.": "हर गाना इतनी बार चलता है, फिर अगला शुरू होता है। ∞ = जब तक आप स्किप न करें, लगातार।", "Replaces Spotify's repeat icon with one that shows your setting at a glance.": "Spotify के रिपीट आइकन की जगह ऐसा आइकन लगाता है जो आपकी सेटिंग एक नज़र में दिखाता है।", "stops in {0} min": "{0} मिनट में रुकेगा", "stops after {0} songs": "{0} गानों के बाद रुकेगा", "stops after {0} song": "{0} गाने के बाद रुकेगा" } };
  function defaultLanguage() {
    const locale = (S.Locale?.getLocale?.() || navigator.language || "en").toLowerCase();
    const hit = LANGS.find(([code]) => locale.startsWith(code));
    return hit ? hit[0] : "en";
  }
  let lang = (() => {
    try {
      return localStorage.getItem("auto-repeat:lang");
    } catch {
      return null;
    }
  })();
  if (!LANGS.some(([code]) => code === lang)) lang = defaultLanguage();
  const COMPILED = {};
  function patternsFor(code) {
    if (COMPILED[code]) return COMPILED[code];
    const list = [];
    for (const [key, tx] of Object.entries(I18N[code] || {})) {
      if (!/\{\d\}/.test(key)) continue;
      const parts = key.split(/\{\d\}/);
      const re = new RegExp("^" + parts.map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("([\\s\\S]*?)") + "$");
      list.push({ re, tx, weight: parts.join("").length });
    }
    list.sort((a, b) => b.weight - a.weight);
    return COMPILED[code] = list;
  }
  function translate(en) {
    const dict = I18N[lang];
    if (!dict) return en;
    if (Object.prototype.hasOwnProperty.call(dict, en)) return dict[en];
    for (const p of patternsFor(lang)) {
      const m = p.re.exec(en);
      if (m) return p.tx.replace(/\{(\d)\}/g, (_, n) => {
        const v = m[Number(n) + 1];
        return v === void 0 ? "" : Object.prototype.hasOwnProperty.call(dict, v) ? dict[v] : v;
      });
    }
    return en;
  }
  const dateLocale = () => LOCALES[lang] || "en-US";
  const t = (fr, en) => lang === "fr" ? fr : lang === "en" ? en : translate(en);
  const num = (n) => new Intl.NumberFormat(dateLocale()).format(Math.round(n));
  const store = {
    get(k) {
      try {
        return localStorage.getItem("auto-repeat:" + k);
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem("auto-repeat:" + k, v);
      } catch (e) {
        log.warn("[AutoRepeat]", e);
      }
    },
    del(k) {
      try {
        localStorage.removeItem("auto-repeat:" + k);
      } catch {
      }
    }
  };
  const RAW_PLATFORM = String(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || "");
  const OS = /mac|darwin/i.test(RAW_PLATFORM) ? "mac" : /win/i.test(RAW_PLATFORM) ? "win" : "linux";
  const timeout = (promise, ms = 6e3) => Promise.race([promise, new Promise((_, r) => setTimeout(() => r(new Error("timeout")), ms))]);
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "style") node.style.cssText = v;
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (v !== null && v !== void 0 && v !== false) node.setAttribute(k, v);
    }
    node.append(...children.flat().filter((c) => c !== null && c !== void 0 && c !== false));
    return node;
  }
  const div = (cls, ...c) => el("div", { class: cls }, ...c);
  const CSS = `
.ar-overlay{position:fixed;inset:0;z-index:99999;background:rgba(5,4,12,.55);backdrop-filter:blur(28px) saturate(1.5);display:flex;align-items:center;justify-content:center;color:#fff;color-scheme:dark;font-family:-apple-system,"SF Pro Display","Segoe UI Variable Display",var(--font-family,system-ui),sans-serif}
.ar-overlay *{box-sizing:border-box}
.ar-panel{position:relative;width:min(780px,94vw);height:min(660px,90vh);display:flex;flex-direction:column;overflow:hidden;border-radius:32px;padding:28px;background:radial-gradient(120% 90% at 0% 0%,rgba(130,80,255,.34),transparent 55%),radial-gradient(100% 90% at 100% 100%,rgba(255,80,160,.24),transparent 55%),radial-gradient(80% 60% at 100% 0%,rgba(40,200,220,.18),transparent 60%),rgba(28,28,38,.66);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -1px 0 rgba(255,255,255,.06),0 40px 100px rgba(0,0,0,.55);backdrop-filter:blur(40px) saturate(1.8);animation:ar-up .4s cubic-bezier(.2,.8,.2,1) both}
.ar-panel h1{font-size:30px;font-weight:800;letter-spacing:-.025em;margin:0;color:#fff}
.ar-muted{color:rgba(235,235,245,.62);font-size:13px;line-height:1.5}
.ar-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px;align-items:center}
.ar-btn{border:1px solid rgba(255,255,255,.16);border-radius:999px;background:rgba(255,255,255,.1);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.2);font:600 14px inherit;font-family:inherit;transition:background .2s,transform .2s}
.ar-btn{padding:10px 18px;cursor:pointer}
.ar-btn:hover{background:rgba(255,255,255,.18)}
.ar-btn:active{transform:scale(.96)}
.ar-primary,.ar-primary:hover{background:linear-gradient(180deg,#4cf08a,#1ed760);color:#04210f;border-color:rgba(255,255,255,.4)}
.ar-primary:hover{filter:brightness(1.08)}
.ar-card,.ar-box{background:linear-gradient(160deg,rgba(255,255,255,.13),rgba(255,255,255,.05));border:1px solid rgba(255,255,255,.12);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 8px 24px rgba(0,0,0,.18);border-radius:20px;min-width:0}
.ar-card{padding:14px 16px}
.ar-card b{display:block;font-size:26px;font-weight:800;letter-spacing:-.02em}
.ar-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.ar-tabs{display:inline-flex;gap:4px;margin-top:16px;padding:4px;border-radius:999px;background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.1)}
.ar-tab{background:none;border:0;border-radius:999px;color:rgba(235,235,245,.65);font-weight:600;font-size:13px;padding:8px 16px;cursor:pointer}
.ar-tab[aria-selected=true]{color:#fff;background:rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 2px 10px rgba(0,0,0,.25)}
.ar-head,.ar-tabs{flex:none}
.ar-tabs{display:grid!important;grid-template-columns:repeat(3,1fr);width:100%}
.ar-body{flex:1;min-height:0;overflow-y:auto;scrollbar-gutter:stable;margin-top:4px;padding-right:4px}
.ar-body .ar-actions .ar-btn{min-width:118px}
.ar-dialog{width:min(480px,92vw);max-height:90vh;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding:30px;border-radius:30px;background:radial-gradient(120% 90% at 0% 0%,rgba(130,80,255,.34),transparent 60%),rgba(30,30,42,.88);border:1px solid rgba(255,255,255,.16);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 40px 100px rgba(0,0,0,.55);animation:ar-up .35s ease both}
.ar-dialog{position:relative}
.ar-dx{position:absolute;top:12px;right:12px;width:40px;height:40px;padding:10px;-webkit-app-region:no-drag;touch-action:manipulation;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;z-index:2}
.ar-dx:hover{background:rgba(255,255,255,.2)}
.ar-dx svg{width:100%;height:100%}
.ar-dialog h2{margin:0;font-size:22px;font-weight:800;color:#fff}
.ar-icon{font-size:40px;line-height:1}
.ar-setup{height:min(520px,92vh);justify-content:safe center}
.ar-steps{display:flex;gap:6px;margin-top:6px}
.ar-steps i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.25)}
.ar-steps i.on{background:#4cf08a}
.ar-actions.center{justify-content:center}
.ar-selected,.ar-selected:hover{background:rgba(76,240,138,.22);border-color:#4cf08a}
.ar-seg .ar-btn.ar-selected,.ar-seg .ar-btn.ar-selected:hover{background:rgba(76,240,138,.2)!important;border-color:#4cf08a!important;box-shadow:0 0 0 2px #4cf08a!important;font-weight:800}
:host(.ar-mc) .ar-seg .ar-btn.ar-selected,:host(.ar-mc) .ar-seg .ar-btn.ar-selected:hover{background:rgb(var(--am-ink,255 255 255)/.12)!important;border-color:var(--am-accent,#4cf08a)!important;box-shadow:0 0 0 2px var(--am-accent,#4cf08a)!important}
.ar-instant,.ar-instant *{animation:none!important}
.ar-themebox{align-items:stretch;text-align:left}
.ar-themebox h2{text-align:center}
.ar-tcol{display:flex;flex-direction:column;gap:8px;align-items:stretch}
.ar-seg{display:flex;flex-wrap:wrap;gap:8px}
.ar-seg.ar-five{display:grid;grid-template-columns:repeat(6,minmax(0,1fr))}
.ar-seg.ar-five .ar-btn{grid-column:span 2}
.ar-seg.ar-five .ar-btn:nth-child(n+4){grid-column:span 3}
.ar-seg .ar-btn{flex:1 1 90px;min-width:0;padding:9px 10px}
.ar-seg.off{opacity:.45}
.ar-seg.off .ar-btn{cursor:not-allowed}
.ar-danger,.ar-danger:hover{background:linear-gradient(180deg,#ff5b50,#e0352b);border-color:rgba(255,255,255,.35);color:#fff}
.ar-danger:hover{filter:brightness(1.1)}
.ar-btn:disabled{opacity:.4;cursor:not-allowed;filter:none}
.ar-confirm{position:absolute;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;background:rgba(8,6,14,.72);backdrop-filter:blur(10px);border-radius:inherit}
.ar-confirm .ar-dialog{max-width:92%;max-height:94%}
.ar-changes{align-self:stretch;padding:12px 14px;text-align:left;font-size:13px;line-height:1.6;border-radius:16px;background:rgba(255,255,255,.08);max-height:34vh;overflow:auto;flex:none}
.ar-changes{display:flex;flex-direction:column;gap:16px}
.ar-chg{display:grid;grid-template-columns:104px minmax(0,1fr);gap:12px;align-items:start;--c:#b69cff;--cb:rgba(182,156,255,.16)}
.ar-chg.fix{--c:#ffa14a;--cb:rgba(255,161,74,.16)}
.ar-kind{justify-self:start;padding:3px 11px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.04em;line-height:1.5;white-space:nowrap;color:var(--c);background:var(--cb)}
.ar-rail{list-style:none;margin:0;padding:0 0 0 20px;position:relative;display:flex;flex-direction:column;gap:12px}
.ar-rail::before{content:"";position:absolute;left:3px;top:.75em;bottom:.75em;width:1px;background:var(--c);opacity:.35}
.ar-rail li{position:relative}
.ar-rail li::before{content:"";position:absolute;left:-20px;top:.5em;width:7px;height:7px;border-radius:50%;background:var(--c)}
.ar-foot{flex:none;display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;min-height:34px}
.ar-version{background:none;border:0;padding:0;color:rgba(235,235,245,.55);font:600 12px inherit;font-family:inherit;cursor:pointer}
.ar-version:hover{color:#fff;text-decoration:underline}
.ar-update{padding:7px 14px!important;font-size:13px!important}
.ar-update,.ar-update:hover{background:#ffc542!important;color:#2a1c00!important;border-color:transparent!important}
.ar-update[hidden]{display:none}
.ar-notes{z-index:6}
a.ar-btn{text-decoration:none;display:inline-block}
a.ar-primary,a.ar-primary:hover{color:#04210f}
@keyframes ar-spin{to{transform:rotate(360deg)}}
.ar-box{padding:16px}
.ar-box h3{margin:0 0 8px;font-size:15px;color:#fff}
.ar-box>h3{height:22px;line-height:22px;margin-bottom:8px}
.ar-hide{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin-top:-6px;padding:7px 14px;border-radius:999px;background:rgba(7,5,13,.82);border:1px solid rgba(255,255,255,.28);font-size:12px;font-weight:800;white-space:nowrap}
.ar-card.ar-veiled{position:relative;min-height:84px}
.ar-card.ar-veiled .ar-hide{top:42%}
.ar-pos{width:14px;color:#4cf08a;font-weight:800;flex:none}
.ar-line .ar-muted{white-space:nowrap}
.ar-entry{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-top:10px}
.ar-entry h3{margin-bottom:2px}
.ar-entry>div:first-child{flex:1 1 260px;min-width:0}
.ar-entry .ar-actions{flex:none}
.ar-others{display:flex;flex-direction:column;gap:12px}
.ar-otherlist{display:flex;flex-direction:column;gap:12px}
.ar-other{display:flex;gap:14px;align-items:flex-start}
.ar-otherimg{width:72px;height:72px;border-radius:12px;object-fit:cover;flex:none;box-shadow:0 2px 10px rgba(0,0,0,.35)}
.ar-othertext{display:flex;flex-direction:column;gap:4px;min-width:0;align-items:flex-start}
.ar-othername{all:unset;cursor:pointer;font-weight:700;font-size:14px;color:inherit;text-decoration:underline;text-decoration-color:currentColor;text-underline-offset:3px}
.ar-othername:hover{opacity:.8}
.ar-spaced{margin-top:10px}
.ar-spaced>.ar-entry{margin-top:0}
*::-webkit-scrollbar{width:11px!important;height:11px!important;background:transparent!important}
*::-webkit-scrollbar-track{background:transparent!important;margin:6px 0}
*::-webkit-scrollbar-corner{background:transparent!important}
*::-webkit-scrollbar-thumb{background:var(--ar-sb)!important;border:3.5px solid transparent!important;background-clip:padding-box!important;border-radius:10px!important;min-height:34px;transition:background .15s}
*::-webkit-scrollbar-thumb:hover,*::-webkit-scrollbar-thumb:active{background:var(--ar-sbh)!important;background-clip:padding-box!important}
:host{--ar-sb:rgba(255,255,255,.2);--ar-sbh:rgba(255,255,255,.42)}
:host(.ar-light){--ar-sb:rgba(60,30,130,.26);--ar-sbh:rgba(60,30,130,.5)}
:host(.ar-md){--ar-sb:rgba(255,255,255,.16);--ar-sbh:rgba(255,255,255,.38)}
:host(.ar-md.ar-light){--ar-sb:rgba(34,28,66,.24);--ar-sbh:rgba(34,28,66,.48)}
:host(.ar-sf){--ar-sb:rgba(160,170,255,.3);--ar-sbh:rgba(160,170,255,.55)}
:host(.ar-sf.ar-light){--ar-sb:rgba(70,50,30,.28);--ar-sbh:rgba(70,50,30,.5)}
:host(.ar-mc){--ar-sb:rgb(var(--am-ink,255 255 255)/.2);--ar-sbh:rgb(var(--am-ink,255 255 255)/.42)}
.ar-btn.ar-off{opacity:.4;cursor:not-allowed}
.ar-statsline{display:flex;align-items:center;gap:7px;margin-top:6px;font-size:12.5px;color:rgba(255,255,255,.62)}
.ar-statsline i{width:8px;height:8px;border-radius:50%;background:#7a7a86;flex:none}
.ar-statsline.ok i{background:#4cf08a}
.ar-statsline.bad i{background:#ff6b6b}
.ar-statsline.bad{color:#ff9b9b}
.ar-actions{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.ar-about{margin-top:16px}
.ar-link{color:#4cf08a;font-weight:600;font-size:13px;text-decoration:none}
.ar-link:hover{text-decoration:underline}
.ar-slide{position:absolute;inset:0;overflow:hidden;background:linear-gradient(165deg,var(--a),var(--b) 75%)}
.ar-bar{flex:1;height:3px;background:rgba(255,255,255,.3);border-radius:2px;overflow:hidden}
.ar-bar i{display:block;height:100%;width:0;background:#fff}
.ar-sub{font-size:4.2cqw;font-weight:600;opacity:.88;line-height:1.35}
.ar-stat{background:linear-gradient(160deg,rgba(255,255,255,.18),rgba(255,255,255,.07));border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 1px 0 rgba(255,255,255,.22);backdrop-filter:blur(14px);border-radius:3.5cqw;padding:1.4cqh 3cqw;min-width:0}
.ar-stat b{display:block;font-size:6cqw;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar-stat span{font-size:3cqw;opacity:.75}
.ar-stat.wide{grid-column:1/-1}
.ar-in{animation:ar-up .7s cubic-bezier(.2,.8,.2,1) both}
.ar-pop{animation:ar-pop .9s cubic-bezier(.2,1.3,.4,1) both}
@keyframes ar-up{from{opacity:0;transform:translateY(4cqh)}to{opacity:1;transform:none}}
@keyframes ar-pop{from{opacity:0;transform:scale(.6) rotate(-6deg)}to{opacity:1;transform:none}}
.ar-sum3 .ar-stat{padding:.9cqh 2cqw}
.ar-sum3 .ar-stat b{font-size:4.4cqw}
.ar-mini{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);border-radius:3.5cqw;padding:1.2cqh 3cqw;min-width:0}
.ar-mini h4{margin:0 0 .5cqh;font-size:2.8cqw;letter-spacing:.12em;text-transform:uppercase;opacity:.7;color:#fff}
.ar-mini div{margin-top:.6cqh}
.ar-mini b,.ar-mini span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar-mini b{font-size:3.4cqw}
.ar-mini span{font-size:2.8cqw;opacity:.7}
.ar-toast.update{background:#17131f;border:1px solid rgba(255,197,66,.6);backdrop-filter:none}
.ar-topbar.ar-has-update::before{content:"";position:absolute;top:-3px;right:-3px;z-index:2;width:14px;height:14px;border-radius:50%;background:#ffc542;border:2px solid #0c0916;box-shadow:0 0 0 2px rgba(255,197,66,.35)}
.ar-snack{font-family:-apple-system,"SF Pro Display","Segoe UI Variable Display",var(--font-family,system-ui),sans-serif;position:fixed;left:50%;bottom:32px;transform:translateX(-50%);z-index:100001;max-width:min(520px,92vw);padding:12px 20px;border-radius:999px;font-size:14px;font-weight:600;text-align:center;color:#04210f;background:#4cf08a;box-shadow:0 12px 40px rgba(0,0,0,.5);animation:ar-fade .25s ease both}
.ar-snack.error{background:#ff6961;color:#2b0503}
.ar-chip{display:flex;align-items:center;gap:7px;margin-left:auto;padding:7px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:rgba(235,235,245,.75);font:600 12px inherit;font-family:inherit;cursor:pointer}
.ar-chip:hover{background:rgba(255,255,255,.14)}
.ar-dot.warn{background:#ffb347}
.ar-new{color:#ffc542!important;font-weight:700}
.ar-noticebox{flex:none}
.ar-notice{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:12px;padding:10px 14px;border-radius:12px;border-left:3px solid #ffc542;background:rgba(255,197,66,.08);font-size:13px;line-height:1.4}
.ar-notice.urgent{border-left-color:#ff6b6b;background:rgba(255,107,107,.1)}
.ar-notice-text{flex:1 1 220px;min-width:0}
.ar-notice-text b{color:#ffc542}
.ar-notice.urgent .ar-notice-text b{color:#ff6b6b}
.ar-notice-actions{display:flex;gap:8px;flex:none}
.ar-bad-btn,.ar-bad-btn:hover{background:#ff6b6b;color:#2a0707;border-color:transparent}
.ar-ok{color:#4cf08a!important}
.ar-bad{color:#ff6b6b!important}
.ar-textlink{background:none;border:0;padding:0;color:#4cf08a;font:600 12.5px inherit;font-family:inherit;text-decoration:underline;cursor:pointer}
.ar-textlink[hidden]{display:none}
.ar-switch{flex:none;width:50px;height:29px;border-radius:99px;border:0;padding:3px;background:rgba(255,255,255,.2);cursor:pointer;transition:background .2s}
.ar-switch i{display:block;width:23px;height:23px;border-radius:50%;background:#fff;transition:transform .2s}
.ar-switch[aria-checked="true"]{background:#1ed760}
.ar-switch[aria-checked="true"] i{transform:translateX(21px)}
.ar-switch:focus-visible,.ar-textlink:focus-visible{outline:2px solid #4cf08a;outline-offset:2px}
.ar-confirm .ar-repair{flex:none;border:0;background:none;padding:0;box-shadow:none}
.ar-btn:focus-visible,.ar-tab:focus-visible,.ar-chip:focus-visible,.ar-version:focus-visible,.ar-menu button:focus-visible{outline:2px solid #4cf08a;outline-offset:2px}
.ar-dropdown{position:relative;flex:none}
.ar-drop{display:inline-flex;align-items:center;justify-content:space-between;gap:14px;min-width:112px}
.ar-drop i{width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);transition:transform .2s}
.ar-drop[aria-expanded=true] i{transform:translateY(2px) rotate(225deg)}
.ar-menu{position:absolute;top:calc(100% + 6px);left:0;min-width:100%;max-height:216px;overflow-y:auto;z-index:20;padding:6px;border-radius:18px;background:#26253a;border:1px solid rgba(255,255,255,.18);box-shadow:0 18px 40px rgba(0,0,0,.55)}
.ar-menu[hidden]{display:none}
.ar-menu button{display:flex;justify-content:space-between;align-items:center;gap:14px;width:100%;padding:9px 12px;border:0;border-radius:12px;background:none;color:#fff;font:600 14px inherit;font-family:inherit;text-align:left;white-space:nowrap;cursor:pointer}
.ar-menu button:hover{background:rgba(255,255,255,.12)}
.ar-menu button[aria-selected=true]{background:rgba(76,240,138,.18)}
.ar-menu button[aria-selected=true]::after{content:"✓";color:#4cf08a}
.ar-toolbar,.ar-over{position:relative;z-index:10}
.ar-over .ar-menu{left:auto;right:0}
.ar-box.ar-off{opacity:.38;filter:grayscale(1)}
.ar-off .ar-btn{cursor:not-allowed}
.ar-slide{animation:ar-fade .45s ease both}
@keyframes ar-fade{from{opacity:0}to{opacity:1}}
.ar-legend{font-size:2.9cqw;opacity:.65}
.ar-unit{margin-top:-1.6cqh;font-size:5.4cqw;font-weight:800}
.ar-toast{position:fixed;right:24px;bottom:110px;z-index:99998;width:320px;padding:20px;border-radius:16px;color:#fff;background:linear-gradient(135deg,rgba(91,43,224,.82),rgba(224,51,138,.78));backdrop-filter:blur(24px) saturate(1.6);border:1px solid rgba(255,255,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 12px 40px rgba(0,0,0,.5)}
.ar-status{display:flex;align-items:center;gap:8px;margin-top:12px;font-size:12px;color:#aaa;min-width:0}
.ar-status span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.ar-dot{width:8px;height:8px;border-radius:50%;background:#777;flex:none}
.ar-dot.on{background:#1ed760}
.ar-sub{overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ar-headbtns{display:flex;align-items:center;gap:8px}
.ar-titlebox{display:flex;flex-direction:column;gap:3px;min-width:0}
.ar-live{display:flex;align-items:center;gap:6px;font-size:11.5px;color:rgba(235,235,245,.6);font-weight:500}
.ar-live i{width:6px;height:6px;border-radius:50%;background:#1ed760;flex:none}
.ar-live[hidden]{display:none}
.ar-bugbtn{display:inline-flex;align-items:center;justify-content:center;padding:0;width:36px;height:36px;border-radius:50%}
.ar-bugbtn svg{width:18px;height:18px}
.ar-rbox>label.ar-rcheck{font-weight:500;display:flex;align-items:center;gap:7px;font-size:12px;font-weight:500;opacity:.85;cursor:pointer}
.ar-rfield:disabled{opacity:.45}
.ar-rform{align-items:stretch;text-align:left;gap:10px;width:min(560px,94vw)}
.ar-rform h2{text-align:center}
.ar-rform>.ar-muted{text-align:center}
.ar-rbox{display:flex;flex-direction:column;gap:5px;min-width:0}
.ar-rbox>label{font-size:12px;font-weight:700;opacity:.8}
.ar-rfield{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(0,0,0,.35);color:#fff;font:13px/1.4 inherit;outline:none}
.ar-rfield:focus{border-color:#4cf08a}
.ar-rarea{resize:vertical;min-height:90px}
.ar-rlog{font:12px/1.4 ui-monospace,Consolas,monospace;min-height:70px;white-space:pre}
.ar-rpreview{font:11px/1.45 Consolas,monospace;opacity:.85;min-height:150px}
.ar-rcount{align-self:flex-end;opacity:.6;font-size:11px}
.ar-rtwin{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ar-rnote{font-size:11px;opacity:.7}
.ar-langs{flex-wrap:wrap}
.ar-about .ar-rnote{text-align:center;line-height:1.5;padding:2px 14px;text-wrap:balance}
.ar-about>h3,.ar-about>.ar-muted,.ar-about>.ar-row{text-align:center;justify-content:center}
.ar-rprev summary{cursor:pointer;font-size:12px;font-weight:600;opacity:.8;margin-bottom:6px}
.ar-rform .ar-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}
.ar-confirm{z-index:60}
@keyframes ar-ring{from{transform:scale(.55);opacity:.9}to{transform:scale(1.6);opacity:0}}
.ar-logo{width:46px;height:46px;color:#4cf08a;flex:none}
.ar-logo svg{width:100%;height:100%}
.ar-icon.ar-warn{display:flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:50%;background:rgba(255,69,58,.18);color:#ff6961;font-size:26px;font-weight:800}
.ar-input{width:100%;margin:6px 0;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font:12px Consolas,monospace}
.ar-path .ar-muted{font-size:12px}
.ar-path .ar-actions{margin-top:4px}
.ar-panel{border-radius:20px;padding:24px;background:rgba(27,28,34,.84);border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 70px rgba(0,0,0,.5);backdrop-filter:blur(30px) saturate(1.3)}
.ar-dialog{border-radius:18px;background:rgba(31,32,39,.95);border:1px solid rgba(255,255,255,.1);box-shadow:0 24px 70px rgba(0,0,0,.55)}
.ar-btn{border-radius:10px;background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.12);box-shadow:none}
.ar-btn:hover{background:rgba(255,255,255,.15)}
.ar-primary,.ar-primary:hover{background:#1ed760;color:#08150c;border-color:transparent}
.ar-primary:hover{filter:brightness(1.1)}
.ar-danger,.ar-danger:hover{background:#e5493f;border-color:transparent}
.ar-tabs{background:none;border:0;border-bottom:1px solid rgba(255,255,255,.1);border-radius:0;padding:0;gap:0;margin-top:14px}
.ar-tab{border-radius:0;padding:10px 4px;background:none;border-bottom:2px solid transparent;margin-bottom:-1px}
.ar-tab[aria-selected=true]{background:none;box-shadow:none;border-bottom-color:#1ed760;color:#fff}
.ar-tabwarn{color:#ff6b6b!important}
.ar-tabwarn::after{content:"";display:inline-block;width:7px;height:7px;margin-left:7px;border-radius:50%;background:#ff6b6b;vertical-align:middle}
.ar-tabwarn::before{content:"";display:inline-block;width:7px;height:7px;margin-right:7px;vertical-align:middle;visibility:hidden}
.ar-card,.ar-box{background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08);box-shadow:none;border-radius:14px}
.ar-chip{border-radius:10px}
.ar-menu{border-radius:12px}
.ar-menu button{border-radius:8px}
.ar-stat,.ar-mini{background:rgba(255,255,255,.08);border:0;box-shadow:none;backdrop-filter:none;border-radius:12px}
.ar-slide{background:linear-gradient(170deg,var(--a),var(--b))}
@keyframes ar-ring{0%{opacity:.55;transform:scale(.35)}100%{opacity:0;transform:scale(.85)}}
.ar-topbar{display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:none!important;position:relative!important;overflow:visible!important;width:34px!important;min-width:34px!important;max-width:34px!important;height:34px!important;padding:0!important;margin:0 8px!important;border-radius:50%!important;border:1px solid rgba(255,255,255,.18)!important;cursor:pointer;box-sizing:border-box!important;color:#fff!important;background:radial-gradient(90% 90% at 10% 0,#8b5cff,transparent 62%),radial-gradient(80% 80% at 100% 100%,#2ee6ff,transparent 62%),radial-gradient(60% 60% at 100% 0,#ff5e7a,transparent 70%),#0c0916!important}
.ar-topbar{position:relative!important;align-self:center!important}
.ar-topbar::after{content:"";position:absolute;inset:0;border-radius:50%;pointer-events:none;opacity:.16;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.5 0 0 0 -.5'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.ar-topbar:hover{filter:brightness(1.18)}
.ar-themepill{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:100000;display:flex;align-items:center;gap:10px;padding:9px 16px;border-radius:999px;background:rgba(20,16,36,.94);color:#fff;font:600 13px/1.2 -apple-system,"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.14);pointer-events:none;white-space:nowrap}
.ar-themespin{width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.25);border-top-color:#4cf08a;animation:ar-spin .8s linear infinite}
.ar-themepill.done .ar-themespin{animation:none;border-color:#4cf08a;background:#4cf08a}
:host(.ar-light) .ar-themepill{background:#fff;color:#1d1830;border-color:rgba(34,28,66,.14);box-shadow:0 8px 28px rgba(34,28,66,.22)}
:host(.ar-light) .ar-themespin{border-color:rgba(34,28,66,.18);border-top-color:#14a84e}
:host(.ar-light) .ar-themepill.done .ar-themespin{border-color:#14a84e;background:#14a84e}
.ar-chip.ar-bk{width:292px;max-width:100%;flex:none}
.ar-chip.ar-bk .ar-chipbox{min-width:0;flex:1}
.ar-chip.ar-bk .ar-chiptext,.ar-chip.ar-bk small{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}
.ar-topbar.ar-env-light{border-color:rgba(34,28,66,.2)!important;color:#2a2150!important;background:radial-gradient(90% 90% at 10% 0,rgba(139,92,255,.5),transparent 62%),radial-gradient(80% 80% at 100% 100%,rgba(46,230,255,.5),transparent 62%),radial-gradient(60% 60% at 100% 0,rgba(255,94,122,.35),transparent 70%),#fff!important}
.ar-topbar.ar-env-light::after{display:none}
.ar-topbar.ar-env-light.ar-has-update::before{border-color:#fff}
.ar-topbar.ar-env-mc{border-color:rgb(var(--am-ink,255 255 255)/.16)!important;color:rgb(var(--am-ink,255 255 255)/.92)!important;background:rgb(var(--am-ink,255 255 255)/.1)!important}
.ar-topbar.ar-env-mc::after{display:none}
.ar-topbar.ar-env-mc.ar-has-update::before{border-color:var(--am-settings-window,#2c2c2c)}
.ar-top{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;width:100%;height:100%;line-height:0}
.ar-top svg{width:20px;height:20px;stroke-width:2.2}
.ar-top b{font-weight:800;letter-spacing:-.01em;white-space:nowrap}
.ar-sec .ar-unit{font:700 4.4cqw var(--disp);letter-spacing:.3em;text-transform:uppercase;opacity:.8;margin-top:-1cqh}
@keyframes ar-slide{from{background-position:0 0}to{background-position:62cqw 30cqw}}
@keyframes ar-bar{from{height:25%}to{height:100%}}

.ar-stamp .ar-logo{position:absolute;inset:27%;width:46%;height:46%;color:currentColor}
@keyframes ar-spin{to{transform:rotate(360deg)}}
.ar-overlay{--grain:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 1.5 0 0 0 -.5'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
.ar-panel,.ar-dialog{background:radial-gradient(70% 50% at 0% 0%,rgba(139,92,255,.30),transparent 70%),radial-gradient(60% 45% at 100% 100%,rgba(46,230,255,.16),transparent 70%),radial-gradient(40% 30% at 85% 0%,rgba(255,94,122,.14),transparent 70%),#0a0812;border:1px solid rgba(255,255,255,.1);box-shadow:0 30px 90px rgba(0,0,0,.65),inset 0 1px 0 rgba(255,255,255,.08);backdrop-filter:none}
.ar-panel{border-radius:22px}
.ar-dialog{position:relative;border-radius:20px}
.ar-panel::after,.ar-dialog::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:inherit;opacity:.2;background-image:var(--grain);z-index:0;-webkit-mask-image:radial-gradient(70% 45% at 0 0,#000,transparent),radial-gradient(55% 40% at 100% 100%,#000,transparent);mask-image:radial-gradient(70% 45% at 0 0,#000,transparent),radial-gradient(55% 40% at 100% 100%,#000,transparent)}
.ar-panel>*,.ar-dialog>*{position:relative;z-index:1}
.ar-primary,.ar-primary:hover{background:linear-gradient(100deg,#b6ff3b,#4cf0a8 55%,#2ee6ff);color:#05140c;border-color:transparent;font-weight:700}
.ar-tab[aria-selected=true]{border-image:linear-gradient(90deg,#8b5cff,#2ee6ff,#b6ff3b) 1;border-bottom-width:2px}
.ar-card,.ar-box,.ar-stat,.ar-mini{background:rgba(14,11,26,.78);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(12px)}
.ar-btn{background:rgba(24,19,42,.88);backdrop-filter:blur(10px);border-color:rgba(255,255,255,.16);color:#fff}
.ar-btn:hover{background:rgba(52,42,92,.92)}
.ar-muted,.ar-sub{color:rgba(242,240,252,.82)}
.ar-chip{background:rgba(20,16,36,.9);backdrop-filter:blur(10px);color:rgba(245,243,255,.92)}
.ar-primary,.ar-primary:hover{background:linear-gradient(100deg,#b6ff3b,#4cf0a8 55%,#2ee6ff);color:#05140c;border-color:transparent}
@property --ba{syntax:"<color>";inherits:true;initial-value:#07050d}
@property --bb{syntax:"<color>";inherits:true;initial-value:#07050d}
@property --bc{syntax:"<color>";inherits:true;initial-value:#07050d}
.ar-overlay.ar-ambient{backdrop-filter:none;background:radial-gradient(75% 65% at 12% 8%,color-mix(in srgb,var(--ba) 75%,transparent),transparent 72%),radial-gradient(65% 60% at 92% 92%,color-mix(in srgb,var(--bc) 70%,transparent),transparent 72%),radial-gradient(55% 55% at 85% 8%,color-mix(in srgb,var(--bb) 55%,transparent),transparent 72%),rgba(5,4,12,.9);transition:--ba .6s,--bb .6s,--bc .6s}
.ar-rwstage .ar-stat,.ar-rwstage .ar-card,.ar-rwstage .ar-box,.ar-rwstage .ar-mini,.ar-rwstage .ar-btn,.ar-rwstage .ar-chip,.ar-rwframe .ar-nowplaying{backdrop-filter:none}
.ar-muted,.ar-sub{font-weight:500}
.ar-ractions{display:flex;flex-direction:column;gap:12px;width:100%;margin-top:4px}
.ar-rmain{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ar-rmain .ar-btn{display:inline-flex;align-items:center;justify-content:center;min-height:46px;width:100%;text-align:center;box-sizing:border-box}
.ar-rsub{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)}
.ar-rhelp{font-size:12px;opacity:.85;text-align:left}
.ar-overlay{backdrop-filter:none!important;background:rgba(5,4,12,.8)}
.ar-confirm{backdrop-filter:none!important;background:rgba(8,6,14,.82)}
.ar-card,.ar-box,.ar-stat,.ar-mini,.ar-btn,.ar-chip{backdrop-filter:none!important}
.ar-rselect{appearance:auto;cursor:pointer}
.ar-rselect option{background:#14101f;color:#fff}
.ar-rbox>label em{font-style:normal;font-weight:500;opacity:.65}
.ar-rfield:disabled{opacity:.7;cursor:not-allowed}
.ar-cpick .ar-btn.on{background:#fff;color:#12101c}
.ar-locked .ar-tabs{box-shadow:inset 0 -3px 0 #ff5e7a}
.ar-notesdlg{align-items:stretch;text-align:left;width:min(540px,92vw);padding:30px 26px 26px;gap:12px}
.ar-dialog:has(>.ar-dbar){overflow:hidden}
.ar-dbar{position:relative;z-index:2;flex:none;align-self:stretch;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;padding:8px 10px 8px 24px;border-bottom:1px solid transparent;text-align:left;transition:border-color .2s ease}
.ar-dbar.on{border-bottom-color:rgba(255,255,255,.1)}
.ar-dbar.solo{position:absolute;top:0;right:0;left:auto;align-self:auto;min-height:0;padding:10px;border:0;z-index:3}
.ar-dbar-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px;font-weight:800;color:#fff}
.ar-dbar .ar-dx{position:static;margin-left:auto;flex:none}
.ar-dbody{flex:1 1 auto;min-height:0;align-self:stretch;overflow:auto;display:flex;flex-direction:column;overscroll-behavior:contain}

.ar-overlay:not(.ar-ambient):not(.ar-ambient):not(.ar-ambient):not(.ar-ambient):not(.ar-ambient):not(.ar-ambient),.ar-overlay:not(.ar-ambient):not(.ar-ambient):not(.ar-ambient):not(.ar-ambient):not(.ar-ambient):not(.ar-ambient)>.ar-confirm{background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.ar-hit{display:none;position:fixed;inset:0;z-index:99998;background:transparent;-webkit-app-region:drag;clip-path:polygon(84px 0,calc(100% - 160px) 0,calc(100% - 160px) 44px,100% 44px,100% 100%,0 100%,0 44px,84px 44px)}
.ar-root:has(.ar-overlay.ar-ambient)>.ar-hit{display:block}
.ar-overlay :is(.ar-btn,.ar-tab,.ar-version):not(.ar-bugbtn):not(.ar-dx){white-space:nowrap;min-width:0;max-width:100%;overflow:hidden}
.ar-mqin{display:inline-flex;align-items:center;gap:inherit;white-space:nowrap;will-change:transform}
.ar-mq .ar-mqin{animation:ar-mq var(--mqd,6s) ease-in-out infinite alternate}
@keyframes ar-mq{0%,18%{transform:translateX(0)}82%,100%{transform:translateX(calc(var(--mqx,0px) * -1))}}
@media (prefers-reduced-motion:reduce){.ar-mq .ar-mqin{animation:none}}
.ar-overlay{pointer-events:none}
.ar-overlay>*{pointer-events:auto}
.ar-overlay>.ar-confirm{pointer-events:none}
.ar-overlay>.ar-confirm>*{pointer-events:auto}
.ar-overlay>:not(.ar-confirm){transition:opacity .12s}
.ar-overlay:has(>.ar-confirm)>:not(.ar-confirm){opacity:.6}
.ar-chip.ar-bk{position:relative}
.ar-chip.ar-bk:hover .ar-bktip,.ar-chip.ar-bk:focus-visible .ar-bktip{opacity:1;visibility:visible;transform:none}
.ar-overlay.ar-ambient{pointer-events:auto}
.ar-overlay *{-webkit-app-region:no-drag}
.ar-notesdlg h2{font-size:20px;line-height:1.25;margin-top:0}
.ar-notesdlg .ar-changes{max-height:none;overflow:visible;background:none;padding:0;font-size:14px;line-height:1.55}
@media (prefers-reduced-motion:reduce){.ar-sec.on .ar-rib{animation:none}}
@media (prefers-reduced-motion:reduce){.ar-in,.ar-pop,.ar-col i,.ar-blob,.ar-fill{animation:none}}
`;
  const AR_CSS = `.ar-overlay.ar-minipop{background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;display:block!important}
.ar-overlay.ar-minipop .ar-dialog.ar-rpop{position:fixed!important;width:min(var(--ar-w,410px),calc(100vw - 16px));max-width:none;max-height:calc(100vh - 24px);padding:16px!important;gap:10px!important;border-radius:22px!important;align-items:stretch!important;text-align:left!important;overflow:auto;animation:ar-minin .22s ease both}
.ar-minihead{display:flex;flex-direction:column;gap:4px}
.ar-minihead h2{font-size:19px!important;text-align:left}
.ar-minihead .ar-status{margin-top:0}
.ar-rpop .ar-box{padding:10px 12px;margin:0;border-radius:16px}
.ar-rpop .ar-box>h3{height:auto;line-height:1.3;margin-bottom:8px}
.ar-field>h3{font-size:14px;margin:0}
.ar-field>.ar-muted{margin:0 0 10px;font-size:12px}
.ar-field .ar-seg{gap:6px}
.ar-field .ar-seg .ar-btn{flex:1 1 70px;padding:8px 8px;font-size:13px}
.ar-mode{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 6px!important}
.ar-modeicon{width:22px;height:22px;flex:none}
.ar-minifoot{display:flex;justify-content:space-between;gap:8px}
.ar-rsmall{padding:7px 14px!important;font-size:13px!important}
.ar-statuswrap .ar-status{margin:12px 2px 0}
.ar-master{margin-top:12px}
.ar-info{margin-top:10px}
.ar-field>.ar-seg{margin-top:0}
@keyframes ar-minin{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}
.ar-fieldhead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ar-fieldhead h3{margin:0}
.ar-pill{display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;line-height:1.5;color:#ffbe5c;background:rgba(255,170,60,.16);border:1px solid rgba(255,170,60,.45)}
:host(.ar-light) .ar-pill{color:#8a4b00;background:rgba(255,160,40,.2);border-color:rgba(190,110,0,.5)}
.ar-field.ar-na{border-style:dashed}
.ar-field.ar-na>:not(.ar-fieldhead),.ar-field.ar-na>div:first-child>.ar-muted,.ar-field.ar-na .ar-switch{opacity:.38;filter:grayscale(1)}
.ar-field.ar-na .ar-btn,.ar-field.ar-na .ar-switch{cursor:not-allowed;pointer-events:none}
.ar-field.ar-na h3{opacity:.75}
.ar-moretoggle{align-self:center;margin:2px auto}
.ar-rpop .ar-entry{gap:12px}
.ar-rpop .ar-entry .ar-muted{margin:2px 0 0}
.ar-rstack{display:flex;flex-direction:column;gap:10px}
.ar-rstack>.ar-box{margin-top:0}
.ar-rstack.ar-off{opacity:.45;filter:grayscale(1)}
.ar-rpop>*{flex:none}
.ar-rpop .ar-field.ar-entry{display:flex!important;align-items:center;justify-content:space-between;flex-wrap:nowrap}
.ar-rpop .ar-field.ar-entry>div:first-child{flex:1 1 auto;min-width:0}
.ar-rpop .ar-field.ar-entry .ar-switch{flex:none;margin:0}
.ar-rpop .ar-muted{line-height:1.35}
.ar-field .ar-seg:not(.ar-modes) .ar-btn{flex:1 1 0;min-width:0;padding:8px 4px;white-space:nowrap}
.ar-minitop{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.ar-minitop .ar-minifoot{flex:none;gap:6px}
.ar-info{margin-bottom:10px}
.ar-numwrap{flex:0 0 auto;display:flex;align-items:center;gap:4px;padding:0 8px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05)}
.ar-numwrap.ar-selected{border-color:#3df08f;box-shadow:0 0 0 1px #3df08f inset}
.ar-num{width:46px;min-width:0;padding:7px 0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:13px;text-align:right;-moz-appearance:textfield}
.ar-num::-webkit-outer-spin-button,.ar-num::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.ar-num::placeholder{opacity:.55;font-size:12px}
.ar-unit{font-size:12px;opacity:.7}
.ar-stopbox{display:flex;flex-direction:column;gap:8px}
.ar-field .ar-seg .ar-numwrap{margin-left:0}
:host(.ar-light) .ar-numwrap{border-color:rgba(20,16,40,.2);background:rgba(20,16,40,.04)}
.ar-legend{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:-4px}
.ar-legitem{display:flex;flex-direction:column;align-items:center;gap:6px;min-width:64px;font-size:11px;opacity:.9}
.ar-legicon{width:30px;height:30px}
.ar-minitop{flex-wrap:wrap}
.ar-minitop .ar-minihead{flex:1 1 180px;min-width:0}
.ar-minitop .ar-status{white-space:normal;line-height:1.3;align-items:flex-start}
.ar-minitop .ar-status .ar-dot{margin-top:4px}
.ar-numwrap .ar-unit{align-self:center;line-height:1;margin:0;position:static;transform:none;display:block}
.ar-rpop>.ar-status{margin:-4px 2px 0;white-space:normal;line-height:1.3}
.ar-rpop>.ar-status span{white-space:normal;overflow:visible;text-overflow:clip}
.ar-minitop{align-items:center}

.ar-fieldhead{flex-wrap:nowrap;min-height:24px}
.ar-fieldhead h3{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ar-fieldhead .ar-pill{flex:none;margin-left:auto;white-space:nowrap}
.ar-minitop{flex-wrap:nowrap!important;align-items:center}
.ar-minitop h2{margin:0;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.ar-minitop .ar-minifoot{flex:none;flex-wrap:nowrap}
.ar-rsmall{white-space:nowrap}
.ar-rpop>.ar-status{height:20px;display:flex;align-items:center;gap:8px;white-space:nowrap!important;margin:-4px 2px 0}
.ar-rpop>.ar-status span{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;min-width:0}
.ar-field>.ar-muted,.ar-rpop .ar-entry .ar-muted{min-height:calc(2 * 1.35em)}
.ar-field .ar-seg,.ar-stopbox .ar-seg{flex-wrap:nowrap!important}
.ar-field .ar-seg .ar-btn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ar-seg.ar-idle{opacity:.4}
.ar-seg.ar-idle .ar-btn,.ar-seg.ar-idle .ar-numwrap{pointer-events:none}
.ar-rpop{scrollbar-gutter:stable}

.ar-btn,.ar-pill,.ar-fieldhead h3{text-align:center}
.ar-field .ar-seg .ar-btn{display:flex;align-items:center;justify-content:center;text-overflow:clip}
.ar-rsmall{text-overflow:clip}
.ar-fieldhead h3{text-align:left}

.ar-others{display:flex;flex-direction:column;gap:12px}
.ar-otherlist{display:flex;flex-direction:column;gap:12px}
.ar-other{display:flex;gap:14px;align-items:flex-start}
.ar-otherimg{width:72px;height:72px;border-radius:12px;object-fit:cover;flex:none;box-shadow:0 2px 10px rgba(0,0,0,.35)}
.ar-othertext{display:flex;flex-direction:column;gap:4px;min-width:0;align-items:flex-start}
.ar-othername{all:unset;cursor:pointer;font-weight:700;font-size:14px;color:inherit;text-decoration:underline;text-decoration-color:currentColor;text-underline-offset:3px}
.ar-othername:hover{opacity:.8}

.ar-spaced{margin-top:10px}
.ar-spaced>.ar-entry{margin-top:0}
:host(.ar-sf) .ar-numwrap{border-color:rgba(160,170,255,.2);background:#202339}
:host(.ar-sf) .ar-numwrap.ar-selected{border-color:#8b8cff;box-shadow:0 0 0 1px #8b8cff inset}
:host(.ar-sf.ar-light) .ar-numwrap{border-color:rgba(43,36,56,.18);background:#fff}
:host(.ar-sf.ar-light) .ar-numwrap.ar-selected{border-color:#4f4fcf;box-shadow:0 0 0 1px #4f4fcf inset}`;
  const BAR = "html body #global-nav-bar button.ar-topbar.ar-topbar.ar-topbar.ar-topbar";
  const BAR_CSS = `${BAR}{display:inline-flex!important;visibility:visible!important;pointer-events:auto!important;opacity:1!important;transform:none!important;width:34px!important;min-width:34px!important;max-width:34px!important;height:34px!important;min-height:34px!important;padding:0!important;margin:0 8px!important;border-radius:50%!important;border:1px solid rgba(255,255,255,.18)!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:radial-gradient(90% 90% at 10% 0,#8b5cff,transparent 62%),radial-gradient(80% 80% at 100% 100%,#2ee6ff,transparent 62%),radial-gradient(60% 60% at 100% 0,#ff5e7a,transparent 70%),#0c0916!important}
${BAR}.ar-env-light{border-color:rgba(34,28,66,.2)!important;background:radial-gradient(90% 90% at 10% 0,rgba(139,92,255,.5),transparent 62%),radial-gradient(80% 80% at 100% 100%,rgba(46,230,255,.5),transparent 62%),radial-gradient(60% 60% at 100% 0,rgba(255,94,122,.35),transparent 70%),#fff!important}
${BAR}.ar-env-mc{border-color:rgb(var(--am-ink,255 255 255)/.16)!important;background:rgb(var(--am-ink,255 255 255)/.1)!important}
${BAR} svg{width:auto!important;height:auto!important}`;
  const OUTER_CSS = CSS.split("\n").filter((line) => /^\.ar-top(bar)?[\s{:.]/.test(line)).join("\n") + "\n" + BAR_CSS;
  const ROOT_CSS = `.ar-root{font-family:-apple-system,"SF Pro Display","Segoe UI Variable Display",var(--font-family,system-ui),sans-serif;font-size:16px;line-height:1.4;color:#fff;pointer-events:none;-webkit-font-smoothing:antialiased;text-align:start;letter-spacing:normal;text-transform:none}
.ar-root *{box-sizing:border-box}
.ar-hit,.ar-snack,.ar-toast{pointer-events:auto}`;
  const MC_CSS = `
:host(.ar-mc) .ar-root{font-family:-apple-system,BlinkMacSystemFont,"mcloud Inter","Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-overlay{color:var(--am-text,rgb(255 255 255/.847));color-scheme:dark;font-family:inherit}
:host(.ar-mc.ar-mc-light) .ar-overlay{color-scheme:light}
:host(.ar-mc) .ar-overlay:not(.ar-ambient){background:rgb(0 0 0/.26)}
:host(.ar-mc) .ar-confirm{background:rgb(0 0 0/.3)}
:host(.ar-mc) :is(.ar-panel,.ar-dialog){background:color-mix(in srgb,var(--am-settings-window,#2c2c2c) 92%,transparent);border:0;border-radius:16px;backdrop-filter:blur(40px) saturate(1.8);box-shadow:var(--am-rim-lines,inset 0 0 0 .5px #000000d9,inset 0 1px #ffffff1f,inset 0 1.5px #ffffff33,inset 0 -1px #ffffff1f,inset 0 -1.5px #ffffff30),0 22px 70px #0000008c;color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc.ar-mc-solid) :is(.ar-panel,.ar-dialog){background:var(--am-settings-window,#2c2c2c);backdrop-filter:none}
:host(.ar-mc) :is(.ar-panel,.ar-dialog)::after{display:none}
:host(.ar-mc) .ar-panel h1,:host(.ar-mc) .ar-dialog h2,:host(.ar-mc) .ar-box h3,:host(.ar-mc) .ar-dbar-title{color:var(--am-label,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-panel h1{font-weight:700;letter-spacing:-.02em}
:host(.ar-mc) .ar-dbar-title{font-size:14px;font-weight:600}
:host(.ar-mc) .ar-box h3{font-size:13px;font-weight:600}
:host(.ar-mc) :is(.ar-muted,.ar-sub){color:var(--am-sub,rgb(255 255 255/.549));font-weight:400}
:host(.ar-mc) :is(.ar-card,.ar-box,.ar-stat,.ar-mini){background:rgb(var(--am-ink,255 255 255)/.05);border:0;box-shadow:inset 0 0 0 .5px rgb(var(--am-ink,255 255 255)/.07);border-radius:10px;backdrop-filter:none}
:host(.ar-mc) .ar-card b{font-weight:700;color:var(--am-label,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-alert{border:1px solid rgba(255,107,107,.55)!important;background:rgba(255,107,107,.1)!important}
:host(.ar-mc) .ar-btn{border:0;border-radius:7px;background:rgb(var(--am-ink,255 255 255)/.1);color:var(--am-text,rgb(255 255 255/.847));box-shadow:inset 0 .5px rgb(var(--am-ink,255 255 255)/.1);font-weight:500;backdrop-filter:none}
:host(.ar-mc) .ar-btn:hover{background:rgb(var(--am-ink,255 255 255)/.17)}
:host(.ar-mc) .ar-btn:active{transform:none;background:rgb(var(--am-ink,255 255 255)/.24)}
:host(.ar-mc) :is(.ar-primary,.ar-primary:hover){background:var(--am-accent,#fa2d48);color:#fff;border:0;box-shadow:none;font-weight:600;filter:none}
:host(.ar-mc) .ar-primary:hover{background:var(--am-accent-focus,var(--am-accent,#ff4059))}
:host(.ar-mc) .ar-update,:host(.ar-mc) .ar-update:hover{background:#ffc542!important;color:#2a1c00!important}
:host(.ar-mc) :is(.ar-btn,.ar-tab,.ar-chip,.ar-switch,.ar-dx):focus-visible{outline:2px solid var(--am-accent-focus,var(--am-accent,#ff4059));outline-offset:2px}
:host(.ar-mc) .ar-tabs{background:rgb(var(--am-ink,255 255 255)/.1);border:0;border-radius:8px;padding:2px;gap:2px;margin-top:14px}
:host(.ar-mc) .ar-tab{border-radius:6px;padding:7px 4px;margin:0;border:0;color:var(--am-text,rgb(255 255 255/.847));font-weight:500;font-size:13px}
:host(.ar-mc) .ar-tab[aria-selected=true]{background:rgb(var(--am-ink,255 255 255)/.24);border:0;border-image:none;box-shadow:0 1px 2px #0004;color:var(--am-label,#fff)}
:host(.ar-mc) .ar-tabwarn{color:#ff6b6b!important}
:host(.ar-mc) .ar-switch{width:34px;height:20px;padding:2px;background:rgb(var(--am-ink,255 255 255)/.16)}
:host(.ar-mc) .ar-switch i{width:16px;height:16px;box-shadow:0 1px 2px #0006}
:host(.ar-mc) .ar-switch[aria-checked="true"]{background:var(--am-accent,#fa2d48)}
:host(.ar-mc) .ar-switch[aria-checked="true"] i{transform:translateX(14px)}
:host(.ar-mc) .ar-chip{border:0;border-radius:7px;background:rgb(var(--am-ink,255 255 255)/.1);color:var(--am-text,rgb(255 255 255/.847));backdrop-filter:none}
:host(.ar-mc) .ar-chip:hover{background:rgb(var(--am-ink,255 255 255)/.17)}
:host(.ar-mc) .ar-dx{border:0;background:rgb(var(--am-ink,255 255 255)/.1);color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-dx:hover{background:rgb(var(--am-ink,255 255 255)/.2)}
:host(.ar-mc) .ar-dbar{background:rgb(var(--am-ink,255 255 255)/.035);border-bottom-color:transparent;box-shadow:0 1px var(--am-settings-hairline,rgb(0 0 0/.4))}
:host(.ar-mc) .ar-dbar.solo{background:none;box-shadow:none}
:host(.ar-mc) .ar-dbar.on{border-bottom-color:transparent}
:host(.ar-mc) .ar-input{border:0;border-radius:6px;background:rgb(var(--am-ink,255 255 255)/.1);box-shadow:inset 0 .5px rgb(var(--am-ink,255 255 255)/.1);color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc) [role=option][aria-selected=true]{background:color-mix(in srgb,var(--am-accent,#fa2d48) 28%,transparent);color:var(--am-label,#fff)}
:host(.ar-mc) [role=option][aria-selected=true] *{color:var(--am-accent,#fa2d48)}
:host(.ar-mc) .ar-rfield{border:0;border-radius:6px;background:rgb(var(--am-ink,255 255 255)/.1);box-shadow:inset 0 .5px rgb(var(--am-ink,255 255 255)/.1);color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-rfield:focus{outline:2px solid var(--am-accent-focus,var(--am-accent,#ff4059));outline-offset:1px}
:host(.ar-mc) .ar-rbox label{color:var(--am-label,rgb(255 255 255/.847))}
:host(.ar-mc) :is(.ar-link,.ar-textlink){color:var(--am-accent,#fa2d48)}
:host(.ar-mc) .ar-pos{color:var(--am-accent,#fa2d48)}
:host(.ar-mc) .ar-hide{background:var(--am-settings-popover,#3a3a3c);border:0;color:var(--am-text,#fff);box-shadow:0 0 0 .5px rgb(var(--am-ink,255 255 255)/.14),0 4px 14px #0000004d}
:host(.ar-mc) .ar-menu{background:var(--am-settings-popover,#3a3a3c);border:0;border-radius:10px;box-shadow:0 0 0 .5px rgb(var(--am-ink,255 255 255)/.14),0 8px 24px #00000059}
:host(.ar-mc) .ar-menu button:hover{background:var(--am-accent,#fa2d48);color:#fff}
:host(.ar-mc) :is(.ar-live,.ar-version,.ar-status){color:var(--am-sub,rgb(255 255 255/.549))}
:host(.ar-mc) .ar-version:hover{color:var(--am-label,#fff)}
:host(.ar-mc) .ar-statsline{color:var(--am-sub,rgb(255 255 255/.549))}
:host(.ar-mc) .ar-statsline.bad{color:#ff6b6b}
:host(.ar-mc) .ar-menu button{background:none;color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-menu button[aria-selected=true]{background:color-mix(in srgb,var(--am-accent,#fa2d48) 24%,transparent);color:var(--am-label,#fff)}
:host(.ar-mc) .ar-menu button:hover{background:var(--am-accent,#fa2d48);color:#fff}
:host(.ar-mc) .ar-path{background:rgb(var(--am-ink,255 255 255)/.06);border:0;box-shadow:inset 0 0 0 .5px rgb(var(--am-ink,255 255 255)/.1)}
:host(.ar-mc) .ar-path :is(code,small){color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc) .ar-selected,:host(.ar-mc) .ar-selected:hover{background:color-mix(in srgb,var(--am-accent,#fa2d48) 26%,transparent);color:var(--am-label,#fff);box-shadow:inset 0 0 0 1px var(--am-accent,#fa2d48)}
:host(.ar-mc) :is(.ar-danger,.ar-danger:hover){background:#e5484d;color:#fff}
:host(.ar-mc) .ar-tab[aria-selected=true].ar-tabwarn{color:var(--am-label,#fff)!important}
:host(.ar-mc) :is(.ar-rfield,.ar-input)::placeholder{color:var(--am-sub,rgb(255 255 255/.549));opacity:1}
:host(.ar-mc.ar-mc-light) .ar-overlay :is(.ar-muted,.ar-sub,.ar-version,.ar-live,.ar-status,.ar-statsline){color:color-mix(in srgb,var(--am-sub-2,#6e6e73) 68%,#000)}
:host(.ar-mc.ar-mc-light) .ar-overlay .ar-rnote{opacity:1;color:color-mix(in srgb,var(--am-sub-2,#6e6e73) 68%,#000)}
:host(.ar-mc:not(.ar-mc-light)) .ar-overlay .ar-rnote{opacity:1;color:var(--am-text,rgb(255 255 255/.847))}
:host(.ar-mc:not(.ar-mc-light)) .ar-overlay :is(.ar-link,.ar-textlink,.ar-pos){color:color-mix(in srgb,var(--am-accent,#fa2d48) 58%,#fff)}
:host(.ar-mc.ar-mc-light) .ar-overlay :is(.ar-link,.ar-textlink,.ar-pos){color:color-mix(in srgb,var(--am-accent,#fa2d48) 72%,#000)}
:host(.ar-mc.ar-mc-light) .ar-overlay .ar-tabwarn,:host(.ar-mc.ar-mc-light) .ar-overlay .ar-tab[aria-selected=true].ar-tabwarn{color:#8f1620!important}
:host(.ar-mc.ar-mc-light) .ar-overlay .ar-new{color:#8a5a00!important}
:host(.ar-mc.ar-mc-light) .ar-overlay .ar-icon.ar-warn{color:#b3202a}
:host(.ar-mc.ar-mc-light) .ar-overlay .ar-chg{--c:#6a3fe0;--cb:rgba(106,63,224,.14)}
:host(.ar-mc.ar-mc-light) .ar-overlay .ar-chg.fix{--c:#b35a00;--cb:rgba(179,90,0,.14)}
:host(.ar-mc.ar-mc-fb){--am-ink:0 0 0;--am-text:rgb(0 0 0/.85);--am-label:#1d1d1f;--am-sub:rgb(0 0 0/.55);--am-settings-window:#f5f5f7;--am-settings-popover:#ffffff;--am-settings-hairline:rgb(0 0 0/.12);--am-rim-lines:inset 0 0 0 .5px rgb(0 0 0/.12)}
:host(.ar-mc.ar-mc-fb) .ar-overlay:not(.ar-ambient){background:rgb(0 0 0/.18)}
:host(.ar-mc.ar-mc-fbd){--am-ink:255 255 255;--am-text:rgb(255 255 255/.85);--am-label:#fff;--am-sub:rgb(255 255 255/.55);--am-settings-window:#2c2c2c;--am-settings-popover:#3a3a3c;--am-settings-hairline:rgb(255 255 255/.12);--am-rim-lines:inset 0 0 0 .5px rgb(255 255 255/.12)}
:host(.ar-mc.ar-mc-fbd) .ar-overlay:not(.ar-ambient){background:rgb(0 0 0/.3)}
:host(.ar-mc.ar-mc-fbd) .ar-tab[aria-selected=true]{background:rgb(255 255 255/.14);box-shadow:none}
:host(.ar-mc.ar-mc-fb) .ar-tab[aria-selected=true]{background:#fff;box-shadow:0 1px 3px #0002}
`;
  const MD_CSS = `
:host(.ar-md) .ar-root{letter-spacing:-.006em}
:host(.ar-md) .ar-overlay:not(.ar-ambient){background:rgba(6,6,10,.62);backdrop-filter:none!important}
:host(.ar-md) .ar-confirm{background:rgba(6,6,10,.6);backdrop-filter:none}
:host(.ar-md) :is(.ar-panel,.ar-dialog){background:#121218;border:1px solid rgba(255,255,255,.08);border-radius:16px;box-shadow:0 12px 40px rgba(0,0,0,.5);backdrop-filter:none;animation:ar-fade .12s ease-out both;contain:layout paint}
:host(.ar-md) :is(.ar-panel,.ar-dialog)::after{display:none}
:host(.ar-md) .ar-panel{padding:22px}
:host(.ar-md) .ar-panel h1{font-size:24px;font-weight:700;letter-spacing:-.02em}
:host(.ar-md) .ar-dialog h2{font-size:19px;font-weight:700}
:host(.ar-md) .ar-dbar-title{font-size:15px;font-weight:600}
:host(.ar-md) :is(.ar-muted,.ar-sub){color:rgba(235,235,245,.6)}
:host(.ar-md) :is(.ar-card,.ar-box,.ar-stat,.ar-mini){background:#1a1a22;border:1px solid rgba(255,255,255,.06);box-shadow:none;border-radius:12px;backdrop-filter:none}
:host(.ar-md) .ar-card b{font-weight:700}
:host(.ar-md) .ar-btn{border:1px solid rgba(255,255,255,.1);border-radius:10px;background:#22222c;color:#fff;box-shadow:none;font-weight:600;transition:background-color .1s,border-color .1s}
:host(.ar-md) .ar-btn:hover{background:#2c2c38;border-color:rgba(255,255,255,.16)}
:host(.ar-md) .ar-btn:active{transform:none;background:#34343f}
:host(.ar-md) :is(.ar-primary,.ar-primary:hover){background:#1ed760;color:#04210f;border-color:transparent;box-shadow:none;font-weight:700;filter:none}
:host(.ar-md) .ar-primary:hover{background:#3be477}
:host(.ar-md) .ar-danger,:host(.ar-md) .ar-danger:hover{background:#e5484d;border-color:transparent;color:#fff;filter:none}
:host(.ar-md) .ar-update,:host(.ar-md) .ar-update:hover{background:#ffc542!important;color:#2a1c00!important}
:host(.ar-md) .ar-tabs{background:none;border:0;border-bottom:1px solid rgba(255,255,255,.08);border-radius:0;padding:0;gap:0;margin-top:14px}
:host(.ar-md) .ar-tab{border-radius:0;padding:10px 4px;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:none;color:rgba(235,235,245,.6);font-weight:600;transition:color .1s,border-color .1s}
:host(.ar-md) .ar-tab:hover{color:#fff}
:host(.ar-md) .ar-tab[aria-selected=true]{color:#fff;border-image:none;border-bottom-color:#1ed760;background:none;box-shadow:none}
:host(.ar-md) .ar-tabwarn{color:#ff6b6b!important}
:host(.ar-md) .ar-switch{background:#33333f;transition:background-color .12s}
:host(.ar-md) .ar-switch i{transition:transform .12s ease}
:host(.ar-md) .ar-switch[aria-checked="true"]{background:#1ed760}
:host(.ar-md) .ar-chip{border:1px solid rgba(255,255,255,.1);border-radius:8px;background:#22222c;backdrop-filter:none;transition:background-color .1s}
:host(.ar-md) .ar-chip:hover{background:#2c2c38}
:host(.ar-md) .ar-dx{border:1px solid rgba(255,255,255,.1);background:#22222c;transition:background-color .1s}
:host(.ar-md) .ar-dx:hover{background:#2c2c38}
:host(.ar-md) .ar-dbar{background:#121218;border-bottom-color:transparent}
:host(.ar-md) .ar-dbar.solo{background:none}
:host(.ar-md) .ar-dbar.on{border-bottom-color:rgba(255,255,255,.08)}
:host(.ar-md) .ar-input,:host(.ar-md) .ar-rfield{border:1px solid rgba(255,255,255,.1);border-radius:8px;background:#1a1a22;box-shadow:none}
:host(.ar-md) .ar-rfield:focus,:host(.ar-md) .ar-input:focus{outline:2px solid #1ed760;outline-offset:1px}
:host(.ar-md) .ar-menu,:host(.ar-md) .ar-hide{background:#1d1d26;border:1px solid rgba(255,255,255,.1);border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.5);backdrop-filter:none}
:host(.ar-md) .ar-menu button:hover{background:#2c2c38}
:host(.ar-md) .ar-spinner{animation-duration:.7s}
:host(.ar-md) .ar-overlay:not(.ar-ambient) :is(.ar-in,.ar-pop,.ar-slide){animation:ar-fade .12s ease-out both;animation-delay:0s!important}
`;
  const LP = ":host(.ar-light) .ar-overlay:not(.ar-ambient)";
  const LIGHT_HAND = `
:host(.ar-light) .ar-overlay:not(.ar-ambient) .ar-seg .ar-btn.ar-btn.ar-selected{background:rgba(20,168,78,.16)!important;border-color:#14a84e!important;box-shadow:0 0 0 2px #14a84e!important;color:#0e5a2c!important}
${LP}{background:rgba(205,192,244,.6);color:#1d1236;color-scheme:light}
${LP} .ar-panel{background:radial-gradient(75% 55% at 0 0,rgba(139,92,255,.36),transparent 70%),radial-gradient(65% 50% at 100% 100%,rgba(46,230,255,.3),transparent 70%),radial-gradient(45% 35% at 92% 0,rgba(255,94,122,.2),transparent 70%),#e7dffa;border:1px solid rgba(139,92,255,.3);box-shadow:0 30px 80px rgba(60,30,130,.35),inset 0 1px 0 rgba(255,255,255,.7);backdrop-filter:none}
${LP} .ar-dialog{background:radial-gradient(70% 40% at 50% 100%,rgba(46,230,255,.22),transparent 72%),#e9e2fb;border:1px solid rgba(139,92,255,.3);box-shadow:0 30px 80px rgba(60,30,130,.35),inset 0 1px 0 rgba(255,255,255,.7);backdrop-filter:none}
${LP} :is(.ar-panel,.ar-dialog)::after{display:none}
${LP} :is(.ar-card,.ar-box,.ar-stat,.ar-mini){background:rgba(255,255,255,.46);border:1px solid rgba(139,92,255,.22);box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
${LP} .ar-btn{background:rgba(255,255,255,.55);border:1px solid rgba(139,92,255,.3);color:#2a1a5c;box-shadow:none}
${LP} .ar-btn:hover{background:rgba(255,255,255,.85);border-color:rgba(139,92,255,.6)}
${LP} :is(.ar-primary,.ar-primary:hover){background:linear-gradient(180deg,#4cf08a,#1ed760);color:#04210f;border-color:rgba(8,90,40,.3)}
${LP} :is(.ar-danger,.ar-danger:hover){background:linear-gradient(180deg,#ff5b50,#e0352b);color:#fff;border-color:transparent}
${LP} .ar-update,${LP} .ar-update:hover{background:#ffc542!important;color:#2a1c00!important}
${LP} .ar-selected,${LP} .ar-selected:hover{background:rgba(30,215,96,.28);border-color:#14a84e;color:#0a4a22}
${LP} .ar-tabs{border-bottom-color:rgba(139,92,255,.28)}
${LP} .ar-tab{color:rgba(42,26,92,.62)}
${LP} .ar-tab[aria-selected=true]{color:#1d1236}
${LP} .ar-tabwarn{color:#b3202a!important}
${LP} :is(.ar-pos,.ar-link,.ar-textlink){color:#0a6b35}
${LP} :is(.ar-muted,.ar-sub,.ar-live,.ar-statsline,.ar-status){color:rgba(34,28,66,.78)}
${LP} .ar-rnote{opacity:1;color:rgba(34,28,66,.8)}
${LP} .ar-new{color:#8a5a00!important}
${LP} .ar-icon.ar-warn{color:#b3202a}
${LP} :is(.ar-chip,.ar-dx){background:rgba(255,255,255,.6);border:1px solid rgba(139,92,255,.3);color:#2a1a5c;backdrop-filter:none}
${LP} :is(.ar-chip,.ar-dx):hover{background:rgba(255,255,255,.88)}
${LP} .ar-dbar{background:#e9e2fb}
${LP} .ar-dbar.solo{background:none}
${LP} .ar-dbar.on{border-bottom-color:rgba(139,92,255,.26)}
${LP} :is(.ar-input,.ar-rfield){background:rgba(255,255,255,.75);border:1px solid rgba(139,92,255,.32);color:#1d1236}
${LP} :is(.ar-menu,.ar-hide){background:#f4f0fe;border:1px solid rgba(139,92,255,.32);color:#1d1236;box-shadow:0 12px 32px rgba(60,30,130,.3);backdrop-filter:none}
${LP} .ar-menu button{color:#1d1236}
${LP} .ar-menu button:hover{background:rgba(139,92,255,.2)}
${LP} .ar-menu button[aria-selected=true]{background:rgba(139,92,255,.2)}
${LP} .ar-switch{background:rgba(60,30,130,.24)}
${LP} .ar-switch[aria-checked="true"]{background:#1ed760}
${LP} .ar-switch i{background:#fff;box-shadow:0 1px 3px rgba(60,30,130,.4)}
${LP} .ar-confirm{background:rgba(205,192,244,.68)}
${LP} .ar-chg{--c:#6a3fe0;--cb:rgba(106,63,224,.14)}
${LP} .ar-chg.fix{--c:#b35a00;--cb:rgba(179,90,0,.14)}
${LP} :is(.ar-rfield,.ar-input) option{background:#fff;color:#1d1236}
${LP} .ar-path{background:rgba(255,255,255,.5);border-color:rgba(139,92,255,.22)}
${LP} .ar-spinner{border-color:rgba(60,30,130,.18);border-top-color:#1ed760}
${LP} .ar-version{color:rgba(42,26,92,.62)}
${LP} .ar-version:hover{color:#1d1236}
${LP} :is(.ar-btn,.ar-tab,.ar-chip,.ar-version,.ar-menu button):focus-visible{outline-color:#8b5cff}
`;
  const LIGHT_TEXT = { "#4cf08a": "#0a6b35", "#4cf0a8": "#0a6b35", "#1ed760": "#0a6b35", "#ff6b6b": "#d1383d", "#ff9a9a": "#c0343a", "#ffd2cf": "#7a1c18", "#ffc542": "#8a5a00", "#ffd23f": "#8a5a00", "#ffe7b0": "#6b4a00", "#ffb347": "#a35a00", "#ff6961": "#d1383d", "#b69cff": "#6a3fe0", "#ffa14a": "#b35a00" };
  let lightCache = "";
  function lightCss() {
    if (lightCache) return lightCache;
    let src = CSS;
    [/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, /@media[^{]+\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, /@[a-z-]+[^{]*\{[^{}]*\}/g].forEach((re) => {
      src = src.replace(re, "");
    });
    const props = /^(color|background|background-color|background-image|border|border-color|border-top|border-bottom|border-left|border-right|box-shadow|text-shadow|outline|fill|stroke)$/;
    const white = /#fff(?:fff)?\b|rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*([\d.]+)\s*\)/gi;
    const darken = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.52).toString(16).padStart(2, "0")).join("");
    const lumHex = (hex) => (0.2126 * parseInt(hex.slice(1, 3), 16) + 0.7152 * parseInt(hex.slice(3, 5), 16) + 0.0722 * parseInt(hex.slice(5, 7), 16)) / 255;
    const out = [];
    src.replace(/([^{}]+)\{([^{}]*)\}/g, (m, sel, body) => {
      sel = sel.trim();
      if (!/\.ar-/.test(sel) || sel.includes("::") || sel.includes("ar-ambient") || sel.startsWith("@")) return m;
      const list = [];
      let depth = 0, cur = "";
      for (const ch of body) {
        if (ch === "(") depth++;
        else if (ch === ")") depth--;
        if (ch === ";" && !depth) {
          list.push(cur);
          cur = "";
        } else cur += ch;
      }
      list.push(cur);
      const keep = [];
      list.forEach((d) => {
        const i = d.indexOf(":");
        if (i < 0) return;
        const prop = d.slice(0, i).trim().toLowerCase();
        if (!props.test(prop)) return;
        let val = d.slice(i + 1);
        const before = val;
        val = val.replace(white, (x, r, g, b, a) => {
          if (a === void 0) return "#1d1830";
          const lo = Math.min(r, g, b), hi = Math.max(r, g, b);
          return lo >= 215 && hi - lo <= 40 ? `rgba(34,28,66,${a})` : x;
        });
        if (prop === "color") val = val.replace(/#[0-9a-f]{3,6}\b/gi, (raw) => {
          const x = raw.length === 4 ? "#" + raw.slice(1).replace(/./g, "$&$&") : raw;
          return LIGHT_TEXT[x.toLowerCase()] || (x.length === 7 && lumHex(x) > 0.5 && x.toLowerCase() !== "#ffffff" ? darken(x) : raw);
        });
        keep.push(prop + ":" + val.trim());
      });
      if (keep.length) out.push(`${LP} :is(${sel}){${keep.join(";")}}`);
      return m;
    });
    lightCache = out.join("\n") + LIGHT_HAND;
    return lightCache;
  }
  const MD_LIGHT = `
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-seg .ar-btn.ar-btn.ar-selected{background:rgba(20,168,78,.16)!important;border-color:#14a84e!important;box-shadow:0 0 0 2px #14a84e!important;color:#0e5a2c!important}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient){background:rgba(236,233,246,.7);color:#1d1830;color-scheme:light}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-panel,.ar-dialog){background:#fbfaff;border:1px solid rgba(34,28,66,.1);box-shadow:0 12px 40px rgba(34,28,66,.22)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-panel h1,.ar-dialog h2,.ar-dbar-title,.ar-card b,.ar-box h3){color:#1d1830}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-muted,.ar-sub){color:rgba(34,28,66,.74)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-card,.ar-box,.ar-stat,.ar-mini){background:#fff;border:1px solid rgba(34,28,66,.08)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-btn{background:#fff;border:1px solid rgba(34,28,66,.14);color:#2a2150}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-btn:hover{background:#f1eefb;border-color:rgba(34,28,66,.22)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-primary,.ar-primary:hover){background:#1ed760;color:#04210f;border-color:transparent}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-primary:hover{background:#3be477}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-danger,.ar-danger:hover){background:#e5484d;color:#fff}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-tabs{border-bottom-color:rgba(34,28,66,.1)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab{color:rgba(34,28,66,.58)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab:hover{color:#1d1830}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab[aria-selected=true]{color:#1d1830;border-bottom-color:#14a84e}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-switch{background:rgba(34,28,66,.2)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-switch[aria-checked="true"]{background:#1ed760}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-switch i{background:#fff;box-shadow:0 1px 3px rgba(34,28,66,.35)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-chip{background:#fff;border:1px solid rgba(34,28,66,.14);color:#2a2150}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-chip:hover{background:#f1eefb}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-dx{background:#fff;border:1px solid rgba(34,28,66,.14);color:#2a2150}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-dx:hover{background:#f1eefb}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-dbar{background:#fbfaff}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-dbar.solo{background:none}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-dbar.on{border-bottom-color:rgba(34,28,66,.1)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-input,.ar-rfield){background:#fff;border:1px solid rgba(34,28,66,.16);color:#1d1830}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-menu,.ar-hide){background:#fff;border:1px solid rgba(34,28,66,.12);color:#1d1830;box-shadow:0 10px 28px rgba(34,28,66,.2)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-menu button:hover{background:#f1eefb}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-confirm{background:rgba(236,233,246,.7)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-version{color:rgba(34,28,66,.72)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-pos,.ar-link,.ar-textlink){color:#0a6b35}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-rnote{opacity:1;color:rgba(34,28,66,.8)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-tabwarn{color:#b3202a!important}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-new{color:#8a5a00!important}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-icon.ar-warn{color:#b3202a}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-live,.ar-statsline,.ar-status){color:rgba(34,28,66,.74)}
:host(.ar-md.ar-light) .ar-overlay:not(.ar-ambient) .ar-version:hover{color:#1d1830}
`;
  const SF_CSS = `
:host(.ar-sf) .ar-root{letter-spacing:-.004em}
:host(.ar-sf) .ar-overlay:not(.ar-ambient){background:rgba(8,9,24,.5);backdrop-filter:none!important}
:host(.ar-sf) .ar-confirm{background:rgba(8,9,24,.5);backdrop-filter:none}
:host(.ar-sf) :is(.ar-panel,.ar-dialog){background:#181a2b;border:1px solid rgba(160,170,255,.14);border-radius:24px;box-shadow:0 22px 60px rgba(4,5,18,.6);backdrop-filter:none;animation:ar-sfin .2s ease-out both;contain:layout paint}
:host(.ar-sf) :is(.ar-panel,.ar-dialog)::after{display:none}
:host(.ar-sf) .ar-panel{padding:24px}
:host(.ar-sf) .ar-panel h1{font-size:26px;font-weight:800;letter-spacing:-.02em}
:host(.ar-sf) .ar-dialog h2{font-size:20px;font-weight:700}
:host(.ar-sf) .ar-dbar-title{font-size:15px;font-weight:700}
:host(.ar-sf) :is(.ar-muted,.ar-sub){color:rgba(226,229,255,.66)}
:host(.ar-sf) :is(.ar-card,.ar-box,.ar-stat,.ar-mini){background:#202339;border:0;box-shadow:inset 0 0 0 1px rgba(160,170,255,.08);border-radius:18px;backdrop-filter:none}
:host(.ar-sf) .ar-card b{font-weight:800}
:host(.ar-sf) .ar-btn{border:0;border-radius:999px;background:#2a2e4b;color:#fff;box-shadow:none;font-weight:600;transition:background-color .15s}
:host(.ar-sf) .ar-btn:hover{background:#343a5d}
:host(.ar-sf) .ar-btn:active{transform:none;background:#3b4268}
:host(.ar-sf) :is(.ar-primary,.ar-primary:hover){background:#8b8cff;color:#12123a;box-shadow:none;font-weight:700;filter:none}
:host(.ar-sf) .ar-primary:hover{background:#a0a1ff}
:host(.ar-sf) .ar-danger,:host(.ar-sf) .ar-danger:hover{background:#d6333a;color:#fff;filter:none}
:host(.ar-sf) .ar-update,:host(.ar-sf) .ar-update:hover{background:#ffc542!important;color:#2a1c00!important}
:host(.ar-sf) .ar-tabs{background:#202339;border:0;border-radius:999px;padding:4px;gap:4px;margin-top:16px}
:host(.ar-sf) .ar-tab{border-radius:999px;padding:8px 14px;border:0;margin:0;background:none;color:rgba(226,229,255,.7);font-weight:600;transition:background-color .15s,color .15s}
:host(.ar-sf) .ar-tab:hover{color:#fff;background:rgba(160,170,255,.12)}
:host(.ar-sf) .ar-tab[aria-selected=true]{background:#8b8cff;color:#12123a;border-image:none;box-shadow:none;font-weight:700}
:host(.ar-sf) .ar-tabwarn{color:#ff8a8a!important}
:host(.ar-sf) .ar-tab[aria-selected=true].ar-tabwarn{color:#12123a!important}
:host(.ar-sf) .ar-tab[aria-selected=true].ar-tabwarn::after{background:#b3202a}
:host(.ar-sf) .ar-switch{background:#3b4268;transition:background-color .15s}
:host(.ar-sf) .ar-switch[aria-checked="true"]{background:#8b8cff}
:host(.ar-sf) .ar-chip{border:0;border-radius:999px;background:#2a2e4b;backdrop-filter:none;transition:background-color .15s}
:host(.ar-sf) .ar-chip:hover{background:#343a5d}
:host(.ar-sf) .ar-dx{border:0;background:#2a2e4b;transition:background-color .15s}
:host(.ar-sf) .ar-dx:hover{background:#343a5d}
:host(.ar-sf) .ar-dbar{background:#181a2b;border-bottom-color:transparent}
:host(.ar-sf) .ar-dbar.solo{background:none}
:host(.ar-sf) .ar-dbar.on{border-bottom-color:rgba(160,170,255,.12)}
:host(.ar-sf) .ar-input,:host(.ar-sf) .ar-rfield{border:1px solid rgba(160,170,255,.2);border-radius:12px;background:#202339;box-shadow:none}
:host(.ar-sf) .ar-rfield:focus,:host(.ar-sf) .ar-input:focus{outline:2px solid #8b8cff;outline-offset:1px}
:host(.ar-sf) .ar-menu,:host(.ar-sf) .ar-hide{background:#242842;border:1px solid rgba(160,170,255,.16);border-radius:14px;box-shadow:0 12px 30px rgba(4,5,18,.5);backdrop-filter:none}
:host(.ar-sf) .ar-menu button:hover{background:#343a5d}
:host(.ar-sf) :is(.ar-input,.ar-rfield)::placeholder{color:rgba(226,229,255,.6)}
:host(.ar-sf) .ar-overlay:not(.ar-ambient) .ar-seg .ar-btn.ar-btn.ar-selected{background:rgba(139,140,255,.22)!important;border-color:#8b8cff!important;box-shadow:0 0 0 2px #8b8cff!important;color:#fff!important}
:host(.ar-sf) .ar-overlay:not(.ar-ambient) :is(.ar-in,.ar-pop,.ar-slide){animation:ar-fade .15s ease-out both;animation-delay:0s!important}
@keyframes ar-sfin{from{opacity:0;transform:translateY(6px) scale(.99)}to{opacity:1;transform:none}}
`;
  const SF_LIGHT = `
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient){background:rgba(240,232,222,.7);color:#2b2438;color-scheme:light}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-panel,.ar-dialog){background:#fffaf3;border:1px solid rgba(70,50,30,.1);box-shadow:0 22px 60px rgba(70,50,30,.2)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-panel h1,.ar-dialog h2,.ar-dbar-title,.ar-card b,.ar-box h3){color:#2b2438}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-muted,.ar-sub){color:rgba(43,36,56,.74)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-card,.ar-box,.ar-stat,.ar-mini){background:#f6efe4;box-shadow:inset 0 0 0 1px rgba(70,50,30,.08)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-btn{background:#efe8dc;color:#2b2438}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-btn:hover{background:#e6ddcd}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-primary,.ar-primary:hover){background:#4f4fcf;color:#fff}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-primary:hover{background:#4343b8}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-danger,.ar-danger:hover){background:#c62d34;color:#fff}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tabs{background:#f1e9dc}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab{color:rgba(43,36,56,.7)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab:hover{color:#2b2438;background:rgba(70,50,30,.07)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab[aria-selected=true]{background:#4f4fcf;color:#fff}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tabwarn{color:#b3202a!important}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab[aria-selected=true].ar-tabwarn{color:#fff!important}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-tab[aria-selected=true].ar-tabwarn::after{background:#ffb3b8}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-switch{background:rgba(43,36,56,.22)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-switch[aria-checked="true"]{background:#4f4fcf}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-switch i{background:#fff;box-shadow:0 1px 3px rgba(43,36,56,.35)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-chip{background:#efe8dc;color:#2b2438}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-chip:hover{background:#e6ddcd}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-dx{background:#efe8dc;color:#2b2438}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-dx:hover{background:#e6ddcd}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-dbar{background:#fffaf3}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-dbar.solo{background:none}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-dbar.on{border-bottom-color:rgba(70,50,30,.12)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-input,.ar-rfield){background:#fff;border:1px solid rgba(43,36,56,.18);color:#2b2438}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-menu,.ar-hide){background:#fff;border:1px solid rgba(70,50,30,.14);color:#2b2438;box-shadow:0 12px 30px rgba(70,50,30,.2)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-menu button:hover{background:#f1e9dc}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-confirm{background:rgba(240,232,222,.7)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-seg .ar-btn.ar-btn.ar-selected{background:rgba(79,79,207,.14)!important;border-color:#4f4fcf!important;box-shadow:0 0 0 2px #4f4fcf!important;color:#2a2a8f!important}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-version{color:rgba(43,36,56,.72)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-version:hover{color:#2b2438}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-btn,.ar-chip,.ar-dx,.ar-tabs,.ar-tab){border-color:transparent}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(em,small,.ar-rcount){color:rgba(43,36,56,.82)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-input,.ar-rfield)::placeholder{color:rgba(43,36,56,.66)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-chg{--c:#4a2fc4;--cb:rgba(74,47,196,.12)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-chg.fix{--c:#9a4d00;--cb:rgba(154,77,0,.13)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-pos,.ar-link,.ar-textlink){color:#0a6b35}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-rnote{opacity:1;color:rgba(43,36,56,.8)}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-new{color:#8a5a00!important}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) .ar-icon.ar-warn{color:#b3202a}
:host(.ar-sf.ar-light) .ar-overlay:not(.ar-ambient) :is(.ar-live,.ar-statsline,.ar-status){color:rgba(43,36,56,.74)}
`;
  function mcloudActive() {
    try {
      const style = getComputedStyle(document.documentElement);
      return Boolean(style.getPropertyValue("--am-ink").trim() && style.getPropertyValue("--am-settings-window").trim());
    } catch {
      return false;
    }
  }
  function restoreCaption() {
    try {
      if (localStorage.getItem("mcloud:caption-hidden") !== "1" || mcloudActive()) return;
      const P = S.Platform || {};
      const ui = P.ControlMessageAPI?._updateUiClient || P.NativeAPI?._updateUiClient || P.UpdateAPI?._updateUiClient;
      if (!ui?.setButtonsVisibility) return;
      ui.updateTitlebarHeight?.({ height: 64 })?.catch?.(() => {
      });
      ui.setButtonsVisibility({ showButtons: true })?.catch?.(() => {
      });
      localStorage.removeItem("mcloud:caption-hidden");
    } catch (e) {
      log.warn("[AutoRepeat] window buttons", e);
    }
  }
  function envLight() {
    try {
      const root = document.documentElement, body = document.body;
      if (body?.classList.contains("am-light") || root.classList.contains("am-light")) return true;
      const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const cs = getComputedStyle(root);
      const raw = (cs.getPropertyValue("--spice-main") || cs.getPropertyValue("--background-base") || "").trim();
      const hex = raw.match(/^#?([0-9a-f]{6})$/i);
      if (hex) {
        const n = parseInt(hex[1], 16);
        return lum(n >> 16 & 255, n >> 8 & 255, n & 255) > 0.62;
      }
      const bg = body ? getComputedStyle(body).backgroundColor.match(/[\d.]+/g) : null;
      if (bg && bg.length >= 3 && (bg.length < 4 || Number(bg[3]) > 0.5)) return lum(Number(bg[0]), Number(bg[1]), Number(bg[2])) > 0.62;
    } catch {
    }
    return false;
  }
  const APPEARANCES = ["auto", "dark", "light"];
  const appearance = () => {
    const v = store.get("appearance");
    return APPEARANCES.includes(v) ? v : "auto";
  };
  const MENU_STYLES = ["auto", "default", "mcloud", "modern", "soft"];
  const menuStyle = () => {
    const v = store.get("menustyle");
    return MENU_STYLES.includes(v) ? v : "auto";
  };
  function paintEnv() {
    const mc = mcloudActive(), light = !mc && envLight();
    document.querySelectorAll(".ar-topbar").forEach((x) => {
      x.classList.toggle("ar-env-mc", mc);
      x.classList.toggle("ar-env-light", light);
    });
  }
  function syncTheme() {
    try {
      paintEnv();
      applyTheme();
    } catch (e) {
      log.warn("theme", e);
    }
  }
  const envKey = () => [mcloudActive(), envLight(), document.documentElement.className.includes("am-solid") || document.body?.className.includes("am-solid"), Spicetify?.Config?.current_theme, Spicetify?.Config?.color_scheme].join("|");
  function themePill(loading) {
    const box = uiBox();
    let pill = box.querySelector(".ar-themepill");
    if (!pill) {
      pill = div("ar-themepill", div("ar-themespin"), el("span", {}));
      box.append(pill);
    }
    pill.classList.toggle("done", !loading);
    pill.lastChild.textContent = loading ? t("Thème en cours de chargement, quelques secondes…", "Loading the theme, a few seconds…") : t("Thème appliqué", "Theme applied");
    return pill;
  }
  function watchTheme() {
    let last = envKey(), settle = 0, hide = 0, shown = false;
    const finish = () => {
      const now2 = envKey();
      if (now2 === last && !shown) return;
      last = now2;
      syncTheme();
      if (shown) {
        themePill(false);
        clearTimeout(hide);
        hide = setTimeout(() => {
          uiNodes?.box?.querySelector(".ar-themepill")?.remove();
          shown = false;
        }, 1600);
      }
    };
    let pending = 0;
    const check = () => {
      pending = 0;
      if (!shown && envKey() !== last) {
        shown = true;
        clearTimeout(hide);
        try {
          themePill(true);
        } catch (e) {
          log.warn("themepill", e);
        }
      }
      if (shown) {
        clearTimeout(settle);
        settle = setTimeout(finish, 1200);
      }
    };
    const bump = () => {
      if (!pending) pending = setTimeout(check, 400);
    };
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    mo.observe(document.head, { childList: true });
    const stored = store.get("themekey");
    const now = envKey();
    store.set("themekey", now);
    if (stored && stored !== now) {
      shown = true;
      try {
        themePill(true);
      } catch (e) {
        log.warn("themepill", e);
      }
      settle = setTimeout(finish, 2500);
    }
    window.addEventListener("pagehide", () => {
      try {
        store.set("themekey", envKey());
      } catch {
      }
    });
  }
  function applyTheme() {
    const host = uiNodes?.host;
    if (!host?.isConnected) return;
    const pref = menuStyle();
    const on = pref === "mcloud" || pref === "auto" && mcloudActive();
    const modern = pref === "modern";
    host.classList.toggle("ar-md", modern);
    const soft = pref === "soft";
    host.classList.toggle("ar-sf", soft);
    const ap = appearance();
    const light = !on && (ap === "light" || ap === "auto" && envLight());
    host.classList.toggle("ar-light", light);
    const css = (key, wanted, text) => {
      if (wanted && !uiNodes[key]) {
        uiNodes[key] = el("style", {}, text());
        host.shadowRoot.append(uiNodes[key]);
      }
      if (!wanted && uiNodes[key]) {
        uiNodes[key].remove();
        uiNodes[key] = null;
      }
    };
    css("md", modern, () => MD_CSS);
    css("sf", soft, () => SF_CSS);
    css("sfl", soft && light, () => SF_LIGHT);
    css("mdl", modern && light, () => MD_LIGHT);
    css("lt", light, lightCss);
    host.classList.toggle("ar-mc", on);
    if (!on) {
      uiNodes.mc?.remove();
      uiNodes.mc = null;
      host.classList.remove("ar-mc-fb", "ar-mc-fbd", "ar-mc-light", "ar-mc-solid");
      return;
    }
    if (!uiNodes.mc) {
      uiNodes.mc = el("style", {}, MC_CSS);
      host.shadowRoot.append(uiNodes.mc);
    }
    const mcLight = document.body.classList.contains("am-light") || document.documentElement.classList.contains("am-light");
    const realMc = mcloudActive();
    const wantLight = ap === "light" || ap === "auto" && (realMc ? mcLight : envLight());
    host.classList.toggle("ar-mc-fb", wantLight && (!realMc || !mcLight));
    host.classList.toggle("ar-mc-fbd", realMc && !wantLight && mcLight);
    host.classList.toggle("ar-mc-light", wantLight);
    host.classList.toggle("ar-mc-solid", document.body.classList.contains("am-solid"));
  }
  document.querySelectorAll("#auto-repeat-style").forEach((x) => x.remove());
  document.head.append(el("style", { id: "auto-repeat-style" }, OUTER_CSS));
  function uiBox() {
    if (uiNodes?.host.isConnected) return uiNodes.box;
    document.querySelectorAll("#auto-repeat-root").forEach((x) => x.remove());
    const host = document.createElement("div");
    host.id = "auto-repeat-root";
    host.style.cssText = "all:initial!important;position:fixed!important;inset:0!important;z-index:2147483000!important;pointer-events:none!important;display:block!important";
    const shadow = host.attachShadow({ mode: "open" });
    const box = div("ar-root");
    shadow.append(el("style", {}, CSS + AR_CSS + ROOT_CSS), box);
    watchFit(box);
    document.body.append(host);
    uiNodes = { host, box, mc: null };
    syncTheme();
    return box;
  }
  let closeCurrent = null;
  function notify(message, isError) {
    uiFind(".ar-snack")?.remove();
    const snack = div("ar-snack" + (isError ? " error" : ""), message);
    snack.setAttribute("role", "status");
    uiBox().append(snack);
    setTimeout(() => snack.remove(), isError ? 6e3 : 3500);
  }
  async function busy(button, label, action) {
    const previous = button.textContent;
    button.disabled = true;
    button.textContent = label;
    try {
      return await action();
    } finally {
      button.disabled = false;
      button.textContent = previous;
    }
  }
  const LOGO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11.2 10.4 12.7 9v6"/></svg>';
  const logo = () => Object.assign(div("ar-logo"), { innerHTML: LOGO });
  const SUPPORT_URL = "https://buymeacoffee.com/justttapo";
  function dropdown(label, options, value, onPick) {
    const current = options.find(([v]) => v === value)?.[1] ?? String(value);
    const list = div("ar-menu");
    list.setAttribute("role", "listbox");
    list.hidden = true;
    const trigger = el(
      "button",
      { type: "button", class: "ar-btn ar-drop", "aria-haspopup": "listbox", "aria-expanded": "false", "aria-label": `${label} : ${current}` },
      el("span", {}, current),
      el("i", {})
    );
    const wrap = div("ar-dropdown", trigger, list);
    const toggle = (open) => {
      list.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    };
    wrap.close = () => {
      toggle(false);
      trigger.focus();
    };
    trigger.addEventListener("click", () => {
      toggle(list.hidden);
      if (!list.hidden) list.querySelector("[aria-selected=true]")?.focus();
    });
    list.append(...options.map(([v, text]) => el("button", {
      type: "button",
      role: "option",
      "aria-selected": String(v === value),
      onclick: () => {
        toggle(false);
        if (v !== value) onPick(v);
      }
    }, text)));
    wrap.addEventListener("focusout", (e) => {
      if (!wrap.contains(e.relatedTarget)) toggle(false);
    });
    return wrap;
  }
  function dialogBar(onClose) {
    const label = el("span", { class: "ar-dbar-title" });
    const x = withIcon(el("button", { type: "button", class: "ar-dx", "aria-label": t("Fermer", "Close"), title: t("Fermer", "Close"), onclick: onClose }), CROSS);
    const bar = div("ar-dbar", label, x);
    queueMicrotask(() => {
      const host = bar.parentNode;
      if (!host || host.querySelector(":scope>.ar-dbody")) return;
      const cs = getComputedStyle(host);
      const body = div("ar-dbody");
      body.style.gap = cs.rowGap;
      body.style.alignItems = cs.alignItems;
      body.style.textAlign = cs.textAlign;
      const heading = host.querySelector(":scope>h2,:scope>h3,:scope>*:not(.ar-dbar)>h2:first-child,:scope>*:not(.ar-dbar)>h3:first-child");
      body.style.padding = `${heading ? "4px" : cs.paddingTop} ${cs.paddingRight} ${cs.paddingBottom} ${cs.paddingLeft}`;
      if (heading) {
        label.textContent = heading.textContent;
        heading.remove();
      } else bar.classList.add("solo");
      [...host.children].forEach((c) => {
        if (c !== bar) body.append(c);
      });
      host.style.padding = "0";
      host.style.gap = "0";
      host.append(body);
      body.addEventListener("scroll", () => bar.classList.toggle("on", body.scrollTop > 2), { passive: true });
    });
    return bar;
  }
  const MQ_SEL = ".ar-btn:not(.ar-bugbtn):not(.ar-dx):not(.ar-chip), .ar-tab, .ar-version";
  function marquee(scope) {
    scope.querySelectorAll(MQ_SEL).forEach((b) => {
      if (b.disabled && !b.textContent.trim()) return;
      const wrapped = b.querySelector(":scope>.ar-mqin");
      const cs = getComputedStyle(b);
      const room = b.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      if (!room) return;
      let inner = wrapped;
      if (!inner) {
        if (b.scrollWidth <= b.clientWidth + 1) return;
        inner = el("span", { class: "ar-mqin" });
        inner.append(...b.childNodes);
        b.append(inner);
      }
      const extra = inner.offsetWidth - room;
      if (extra > 2) {
        b.style.setProperty("--mqx", `${Math.ceil(extra)}px`);
        b.style.setProperty("--mqd", `${Math.max(4, Math.round(extra / 22) + 3)}s`);
        b.classList.add("ar-mq");
      } else b.classList.remove("ar-mq");
    });
  }
  function watchMarquee(overlay) {
    let queued = 0;
    const run = () => {
      queued = 0;
      if (overlay.isConnected) marquee(overlay);
    };
    const schedule = () => {
      if (!queued) queued = requestAnimationFrame(run);
    };
    const mo = new MutationObserver(schedule);
    mo.observe(overlay, { childList: true, subtree: true, characterData: true });
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
    ro?.observe(overlay);
    schedule();
    return () => {
      mo.disconnect();
      ro?.disconnect();
      cancelAnimationFrame(queued);
    };
  }
  function openOverlay(content, onKey, onClose, { locked = false, instant = false } = {}) {
    closeCurrent?.();
    uiFindAll(".ar-overlay, .ar-hit").forEach((o) => o.remove());
    syncTheme();
    const overlay = div("ar-overlay" + (instant ? " ar-instant" : ""), content);
    const hit = div("ar-hit");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    if (!locked && content.classList?.contains("ar-dialog") && !/ar-(loading|setup|rpop)/.test(content.className) && !content.querySelector(":scope>.ar-dbar")) content.prepend(dialogBar(() => close()));
    const key = (e) => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target?.tagName) && e.key !== "Escape") return;
      e.stopPropagation();
      const layer = overlay.querySelector(".ar-confirm");
      if (e.key === "Escape") {
        const menu = overlay.querySelector(".ar-menu:not([hidden])");
        if (menu) menu.parentNode.close();
        else if (layer) layer.remove();
        else if (!locked) close();
      } else onKey?.(e);
    };
    const keyUp = (e) => {
      if (e.key === " " || e.code === "Space") {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    let unwatch = null;
    function close() {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("keyup", keyUp, true);
      layerWatch.disconnect();
      unwatch?.();
      overlay.remove();
      hit.remove();
      closeCurrent = null;
      onClose?.();
    }
    const lock = () => {
      const layers = [...overlay.querySelectorAll(":scope>.ar-confirm")];
      [...content.children].forEach((c) => {
        c.inert = layers.length > 0;
      });
      layers.forEach((l, i) => {
        l.inert = i < layers.length - 1;
      });
    };
    const layerWatch = new MutationObserver(lock);
    layerWatch.observe(overlay, { childList: true });
    layerWatch.observe(content, { childList: true });
    window.addEventListener("keydown", key, true);
    uiBox().append(hit, overlay);
    unwatch = watchMarquee(overlay);
    closeCurrent = close;
    return close;
  }
  const SHAPES = {
    palette: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.100 0 1.700-.8 1.700-1.600 0-.5-.2-.9-.5-1.300-.3-.4-.4-.8-.4-1.200 0-1 .8-1.900 1.900-1.900H17a4 4 0 0 0 4-4c0-4.400-4-8-9-8Z"/><circle cx="7.500" cy="11" r="1" fill="currentColor"/><circle cx="10.500" cy="7" r="1" fill="currentColor"/><circle cx="15" cy="7.500" r="1" fill="currentColor"/></g>',
    idea: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21.500h4"/><path d="M12 2.500a6.500 6.500 0 0 0-3.800 11.800c.7.5 1.100 1.200 1.100 2.100v.1h5.400v-.1c0-.9.400-1.600 1.100-2.100A6.500 6.500 0 0 0 12 2.500Z"/></g>',
    bug: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m8 2 1.9 1.9M14.1 3.9 16 2"/><path d="M9 7.1v-1a3 3 0 1 1 6 0v1"/><path d="M12 20c-3.300 0-6-2.700-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.300-2.700 6-6 6Z"/><path d="M12 20v-9M6.500 9C4.600 8.800 3 7.100 3 5M6 13H2M3 21c0-2.100 1.700-3.900 3.800-4M21 5c0 2.100-1.600 3.800-3.500 4M22 13h-4M17.200 17c2.100.1 3.800 1.900 3.800 4"/></g>',
    repeat: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></g>',
    repeat1: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11.2 10.4 12.7 9v6"/></g>',
    repeatoff: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".7"><path d="M17 2l4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></g>'
  };
  function icon(kind, color, cls = "") {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    node.setAttribute("viewBox", "0 0 24 24");
    node.setAttribute("aria-hidden", "true");
    node.setAttribute("class", cls);
    node.style.color = color;
    node.innerHTML = SHAPES[kind] || "";
    return node;
  }
  const CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const withIcon = (node, html) => {
    node.innerHTML = html;
    return node;
  };
  function installInfo() {
    let manual = false, market = false, marketVersion = "";
    const keys = [];
    try {
      manual = [...document.scripts].some((x) => /extensions\/auto-repeat\.js/.test(x.src || "")) || performance.getEntriesByType("resource").some((x) => /extensions\/auto-repeat\.js/.test(x.name));
    } catch {
    }
    try {
      for (const k of Object.keys(localStorage)) {
        if (/apolololo\/spotify-auto-repeat/i.test(k)) {
          market = true;
          keys.push(k.slice(0, 80));
          continue;
        }
        if (!/marketplace/i.test(k)) continue;
        const raw = String(localStorage.getItem(k) || "");
        if (!/spotify-auto-repeat|auto-repeat/i.test(k + raw.slice(0, 2e4))) continue;
        market = true;
        keys.push(k.slice(0, 80));
        try {
          const v = JSON.parse(raw);
          marketVersion = String(v?.version || v?.manifest?.version || marketVersion || "");
        } catch {
        }
      }
    } catch {
    }
    try {
      if (performance.getEntriesByType("resource").some((x) => x.initiatorType === "script" && /raw\.githubusercontent\.com\/apolololo\/spotify-auto-repeat\//i.test(x.name)) || [...document.scripts].some((x) => /raw\.githubusercontent\.com\/apolololo\/spotify-auto-repeat\//i.test(x.src || ""))) market = true;
    } catch {
    }
    const copies = window.autoRepeatCopies || [];
    if (copies.some((c) => c.source === "manual")) manual = true;
    if (SOURCE !== "manual" || copies.some((c) => c.source !== "manual")) market = true;
    if (window.autoRepeatOther) {
      if (SOURCE === "manual") market = true;
      else manual = true;
    }
    return { manual, market, marketVersion, keys };
  }
  const dialogX = (layer) => dialogBar(() => layer.remove());
  const dialogButton = (label, onclick, cls = "") => el("button", { type: "button", class: "ar-btn " + cls, onclick }, label);
  async function copyText(text, done) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = el("textarea", {});
      area.value = text;
      document.body.append(area);
      area.select();
      const copied = document.execCommand("copy");
      area.remove();
      if (!copied) return notify(t("Copie impossible : sélectionne la commande à la main.", "Could not copy: select the command by hand."), true);
    }
    notify(done || t("Commande copiée ✔", "Command copied ✔"));
  }
  function isNewer(a, b) {
    const [x, y] = [a, b].map((v) => String(v).split(".").map(Number));
    for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
    return false;
  }
  async function fetchText(url) {
    const res = await timeout(fetch(`${url}?time=${Date.now()}`, { cache: "no-store" }));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  }
  const releaseInfo = async () => JSON.parse(await fetchText(RAW_URL + "version.json"));
  function releaseNotes(info) {
    const group = (kind, title, entries) => {
      const lines = entries?.[lang] || entries?.en || [];
      return lines.length ? div("ar-chg " + kind, el("span", { class: "ar-kind" }, title), el("ul", { class: "ar-rail" }, lines.map((line) => el("li", {}, String(line))))) : null;
    };
    return div("ar-changes", group("new", t("Nouveautés", "What's new"), info.changelog), group("fix", t("Corrections", "Bug fixes"), info.fixes));
  }
  function knownRelease() {
    try {
      const info = JSON.parse(store.get("available"));
      if (info?.version && isNewer(info.version, VERSION)) return info;
    } catch {
    }
    return null;
  }
  let latestRelease = knownRelease();
  async function findUpdate() {
    await refreshStatus().catch(() => {
    });
    const status = savedStatus();
    if (status?.stable) {
      if (!isNewerVersion(status.stable, VERSION) || status.blocked.includes(status.stable) || badLocal()?.version === status.stable) {
        store.del("available");
        return null;
      }
      const meta = await releaseInfo().catch(() => null);
      const pick = (meta?.version === status.stable ? meta : null) || {};
      const kept = { version: status.stable, build: "", changelog: pick.changelog, fixes: pick.fixes };
      store.set("available", JSON.stringify(kept));
      return kept;
    }
    const code = await remoteCode();
    const version = code.match(/^\/\/ VERSION: (\d+\.\d+\.\d+)\s*$/m)?.[1];
    if (!version) throw new Error("Unexpected file");
    if (badLocal()?.version === version || !isNewer(version, VERSION)) {
      store.del("available");
      return null;
    }
    const info = await releaseInfo().catch(() => null);
    const notes = (info?.version === version ? info : null) || {};
    const found = { version, build: "", changelog: notes.changelog, fixes: notes.fixes };
    store.set("available", JSON.stringify(found));
    return found;
  }
  async function lookForUpdate() {
    try {
      const info = await findUpdate();
      latestRelease = info || knownRelease();
      return latestRelease ? "available" : "latest";
    } catch (e) {
      log.warn("[AutoRepeat] update check", e);
      return "error";
    } finally {
      document.dispatchEvent(new Event("auto-repeat:update"));
    }
  }
  const applyUpdate = () => applyVersion(latestRelease.version);
  async function applyVersion(version) {
    try {
      await installRelease(version);
    } catch (e) {
      log.warn("[AutoRepeat] update", e);
      notify(t("La mise à jour a échoué, la version actuelle est conservée.", "The update failed, your current version is kept."), true);
      return;
    }
    store.del("available");
    store.set("version", version);
    window.location.reload();
  }
  function activeNotice() {
    const status = savedStatus(), n = status?.notice;
    if (!n) return null;
    if (n.until && ( new Date()).toISOString().slice(0, 10) > n.until) return null;
    if (n.below && !isNewerVersion(n.below, VERSION)) return null;
    let relevant = true;
    if (n.code === "update" || n.code === "fixed") relevant = Boolean(n.version) && isNewerVersion(n.version, VERSION);
    else if (n.code === "stay") relevant = n.version === VERSION;
    else if (n.code === "rollback") relevant = n.bad === VERSION && Boolean(n.version) && n.version !== VERSION;
    return relevant ? n : null;
  }
  function noticeText(n) {
    if (n.code === "update") return t("Merci de passer à la version plus récente : elle apporte des corrections et des améliorations.", "Please update: the newer version brings fixes and improvements.");
    if (n.code === "fixed") return t("Le problème est corrigé dans la version plus récente. Merci de mettre à jour.", "The problem is fixed in the newer version. Please update.");
    if (n.code === "stay") return t("C'est la version recommandée. Une version plus récente a un problème connu, rien à faire.", "This is the recommended version. A newer one has a known problem, nothing to do.");
    if (n.code === "rollback") return t("Cette version a un problème connu. Merci de passer à la version recommandée en attendant la correction.", "This version has a known problem. Please switch to the recommended version until it is fixed.");
    return t("Un problème est en cours de correction. Tes données sont en sécurité, rien à faire de ton côté.", "A problem is being fixed. Your data is safe, nothing to do on your side.");
  }
  function noticeBar(onChange) {
    const n = activeNotice();
    if (!n || n.show === "toast" || n.code !== "rollback" && !n.sticky && store.get("notice:hidden") === String(n.id)) return [];
    const urgent = n.code === "rollback";
    const target = n.code === "rollback" || n.code === "update" || n.code === "fixed" ? n.version : "";
    const buttons = [];
    if (target) buttons.push(dialogButton(n.code === "rollback" ? t("Passer à cette version", "Switch to this version") : t("Mise à jour", "Update"), (e) => busy(e.currentTarget, t("Installation…", "Installing…"), () => applyVersion(target)), urgent ? "ar-bad-btn" : "ar-primary"));
    if (!urgent && !n.sticky) buttons.push(dialogButton(t("Masquer", "Hide"), () => {
      store.set("notice:hidden", String(n.id));
      onChange();
    }));
    return [div(
      "ar-notice" + (urgent ? " urgent" : ""),
      div("ar-notice-text", noticeText(n), target ? el("b", {}, ` v${target}`) : null),
      buttons.length ? div("ar-notice-actions", buttons) : null
    )];
  }
  function announceNotice() {
    const n = activeNotice();
    const moved = readJson(SWITCH_KEY);
    if (moved?.v === VERSION && store.get("notice:moved") !== String(moved.at)) {
      store.set("notice:moved", String(moved.at));
      notify(t("Retour à une version précédente à cause d'un problème connu.", "Switched to a previous version because of a known problem."), false);
      return;
    }
    if (n && n.show !== "banner" && store.get("notice:toast") !== String(n.id)) {
      store.set("notice:toast", String(n.id));
      notify(noticeText(n), n.code === "rollback");
    }
  }
  document.addEventListener("auto-repeat:status", announceNotice);
  const SESSION = Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");
  const statsOn = () => true;
  const installId = () => {
    let id = store.get("uid");
    if (!/^[0-9a-f]{16}$/.test(id || "")) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => x.toString(16).padStart(2, "0")).join("");
      store.set("uid", id);
    }
    return id;
  };
  let pingFails = 0, lastPing = 0, pingTimer = 0, pingOk = false, publicMemo = null;
  const platformName = () => {
    const p = String(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent || "");
    return /win/i.test(p) ? "Windows" : /mac/i.test(p) ? "macOS" : /linux|x11/i.test(p) ? "Linux" : "Other";
  };
  const planPing = (ms) => {
    clearTimeout(pingTimer);
    pingTimer = setTimeout(pingStats, ms);
  };
  const netState = { ping: "", pub: "" };
  async function pingStats() {
    if (suspended || !statsOn()) return;
    const url = savedStatus()?.stats;
    if (!url) netState.ping = "no address";
    if (!url) return planPing(6e5);
    if (pingFails >= 5 && Date.now() - lastPing < 6e5 || Date.now() - lastPing < 2e4) return planPing(6e4);
    lastPing = Date.now();
    let next = 60;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8e3);
      const res = await fetch(url + "/ping", {
        method: "POST",
        mode: "cors",
        keepalive: true,
        credentials: "omit",
        signal: controller.signal,
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ s: SESSION, u: installId(), v: VERSION, os: platformName(), src: SOURCE === "manual" ? "manual" : "marketplace", lang: lang || "auto" })
      });
      clearTimeout(timer);
      netState.ping = res.ok ? "ok" : "HTTP " + res.status;
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.paused) {
          pingFails++;
          netState.ping = "paused";
        } else {
          pingFails = 0;
          pingOk = true;
        }
        if (Number(data?.next) >= 60 && Number(data.next) <= 3600) next = Number(data.next);
        if (!data?.paused && Number.isFinite(data?.live) && Number.isFinite(data?.users)) publicMemo = { at: Date.now(), live: data.live, users: data.users, ttl: 12e5 };
      } else pingFails++;
    } catch {
      pingFails++;
      netState.ping = "network error";
    }
    if (pingFails) next = Math.max(next, Math.min(1800, 120 * 2 ** Math.min(pingFails, 5)));
    planPing(next * 1e3);
  }
  planPing(2e4);
  document.addEventListener("auto-repeat:status", () => {
    if (!pingOk && !pingFails) planPing(1500);
  });
  async function publicStats() {
    const url = savedStatus()?.stats;
    if (!url) netState.pub = "no address";
    if (!url || !statsOn() || suspended) return null;
    if (publicMemo && Date.now() - publicMemo.at < (publicMemo.ttl || 3e5)) return publicMemo;
    try {
      const res = await fetch(url + "/public", { mode: "cors", credentials: "omit" });
      netState.pub = res.ok ? "ok" : "HTTP " + res.status;
      if (!res.ok) return null;
      const data = await res.json();
      if (data?.paused) {
        netState.pub = "paused";
        return null;
      }
      if (!Number.isFinite(data?.live) || !Number.isFinite(data?.users)) {
        netState.pub = "bad data";
        return null;
      }
      publicMemo = { at: Date.now(), live: data.live, users: data.users };
      return publicMemo;
    } catch {
      netState.pub = "network error";
      return null;
    }
  }
  let postponed = false, updateOpen = false;
  function showUpdate() {
    const info = latestRelease;
    uiFind(".ar-toast")?.remove();
    updateOpen = true;
    openOverlay(
      div(
        "ar-dialog",
        logo(),
        el("h2", {}, t("Nouvelle mise à jour disponible", "A new update is available")),
        div("ar-muted ar-new", isNewer(info.version, VERSION) ? `Version ${VERSION} → ${info.version}` : t(`Version ${VERSION} : mise à jour du code`, `Version ${VERSION}: code update`)),
        info.changelog || info.fixes ? releaseNotes(info) : div("ar-muted", t("Petites améliorations et corrections.", "Small improvements and fixes.")),
        div("ar-muted", t("Rien n'est installé sans ton accord.", "Nothing is installed without your consent.")),
        div(
          "ar-actions center",
          dialogButton(t("Mettre à jour", "Update"), (e) => busy(e.currentTarget, t("Installation…", "Installing…"), applyUpdate), "ar-primary"),
          dialogButton(t("Plus tard", "Later"), () => {
            postponed = true;
            closeCurrent?.();
          })
        )
      ),
      null,
      () => {
        updateOpen = false;
      },
      { locked: true }
    );
  }
  const quiet = (key, ms, max = Infinity) => {
    const last = Number(store.get("n:" + key) || 0), seen = Number(store.get("n:" + key + ":count") || 0);
    if (Date.now() - last < ms || seen >= max) return false;
    store.set("n:" + key, String(Date.now()));
    store.set("n:" + key + ":count", String(seen + 1));
    return true;
  };
  function announceUpdate() {
    const info = latestRelease;
    if (!info || suspended || updateOpen || uiFind(".ar-toast")) return;
    const memo = readJson("auto-repeat:update:toast");
    const same = memo?.version === info.version;
    if (same && (Number(memo.count || 0) >= 3 || Date.now() - Number(memo.at || 0) < 864e5)) return;
    try {
      localStorage.setItem("auto-repeat:update:toast", JSON.stringify({ version: info.version, count: same ? Number(memo.count || 0) + 1 : 1, at: Date.now() }));
    } catch {
    }
    const toast = div(
      "ar-toast update",
      el("h2", { style: "margin:0 0 6px;color:#ffc542" }, t("Mise à jour disponible", "Update available")),
      div("", isNewer(info.version, VERSION) ? t(`La version ${info.version} est prête. Rien n'est installé sans ton accord.`, `Version ${info.version} is ready. Nothing is installed without your consent.`) : t("Une mise à jour est prête. Rien n'est installé sans ton accord.", "An update is ready. Nothing is installed without your consent.")),
      div(
        "ar-row",
        el("button", { class: "ar-btn ar-primary", onclick: () => {
          toast.remove();
          showUpdate();
        } }, t("Voir", "View")),
        el("button", { class: "ar-btn", onclick: () => toast.remove() }, t("Plus tard", "Later"))
      )
    );
    uiBox().append(toast);
    setTimeout(() => toast.remove(), 2e4);
  }
  async function checkForUpdate() {
    if (suspended) return "waiting";
    const status = await lookForUpdate();
    if (status !== "available") return status;
    if (closeCurrent) {
      announceUpdate();
      return "waiting";
    }
    if (postponed) {
      announceUpdate();
      return "waiting";
    }
    if (!quiet("update:" + latestRelease.version, 6e4)) {
      announceUpdate();
      return "snoozed";
    }
    showUpdate();
    return "shown";
  }
  let shownNotes = false;
  async function showWhatsNew() {
    const previous = store.get("version");
    if (previous === VERSION) return;
    if (!store.get("setup")) return store.set("version", VERSION);
    if (previous && !isNewer(VERSION, previous)) return store.set("version", VERSION);
    if (Number(store.get("n:update:" + VERSION + ":count") || 0) > 0) return store.set("version", VERSION);
    if (closeCurrent) return;
    store.set("version", VERSION);
    shownNotes = true;
    openOverlay(div(
      "ar-dialog",
      logo(),
      el("h2", {}, t(`Mis à jour en version ${VERSION}`, `Updated to version ${VERSION}`)),
      releaseNotes(RELEASE),
      div("ar-actions center", dialogButton("OK", () => closeCurrent?.(), "ar-primary"))
    ));
  }
  const MODE_OFF = 0, MODE_ALL = 1, MODE_ONE = 2;
  const COUNT_PRESETS = [0, 2, 3, 5, 10];
  const MINUTE_PRESETS = [15, 30, 60, 120];
  const SONG_PRESETS = [3, 5, 10, 20];
  const REPEAT_SELECTOR = '[data-testid="control-button-repeat"], [data-testid^="control-button-repeat"]';
  const AUTO_WINDOW = 3e3;
  const STATE_EVENT = "auto-repeat:state";
  const whole = (v, min, max, fallback) => {
    const n = Math.round(Number(v));
    return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
  };
  const cfg = {
    enabled: () => store.get("enabled") !== "0",
    keepOn: () => store.get("keepOn") !== "0",
    count: () => {
      const n = Number(store.get("count"));
      return n === 0 ? 0 : whole(n, 2, 99, 0);
    },
    stopMode: () => {
      const v = store.get("stopMode");
      return v === "min" || v === "songs" ? v : "never";
    },
    stopMin: () => whole(store.get("stopMin"), 1, 720, 30),
    stopSongs: () => whole(store.get("stopSongs"), 1, 999, 5),
    remember: () => store.get("remember") !== "0",
    icon: () => store.get("icon") !== "0",
    more: () => store.get("more") === "1"
  };
  const modeLabels = () => [t("Aucune", "None"), t("Toute la liste", "Whole list"), t("Titre", "Song")];
  const emit = () => {
    document.dispatchEvent(new Event(STATE_EVENT));
    paintIcons();
  };
  function readRepeat() {
    try {
      const v = Number(S.Player.getRepeat?.() ?? S.Platform?.PlayerAPI?._state?.repeat);
      return v === MODE_ALL || v === MODE_ONE ? v : MODE_OFF;
    } catch {
      return MODE_OFF;
    }
  }
  let want = readRepeat(), lastSeen = want;
  function writeRepeat(mode) {
    lastSeen = mode;
    wroteAt = Date.now();
    try {
      S.Player.setRepeat(mode);
      return true;
    } catch {
    }
    try {
      S.Platform.PlayerAPI.setRepeat(mode);
      return true;
    } catch (e) {
      log.warn("[AutoRepeat] setRepeat", e);
    }
    return false;
  }
  const playerUri = () => String(S.Player?.data?.item?.uri || S.Player?.data?.track?.uri || S.Platform?.PlayerAPI?._state?.item?.uri || "");
  const playbackId = () => String(S.Platform?.PlayerAPI?._state?.playbackId || S.Player?.data?.playbackId || "");
  function durationNow() {
    const P = S.Player, st = S.Platform?.PlayerAPI?._state, it = P?.data?.item || st?.item;
    let first = 0;
    try {
      first = P?.getDuration?.();
    } catch {
    }
    for (const v of [first, P?.data?.duration, it?.duration?.milliseconds, it?.duration_ms, it?.metadata?.duration, st?.duration]) {
      const n = Number(v);
      if (n > 0) return n;
    }
    return 0;
  }
  const itemNow = () => S.Player?.data?.item || S.Player?.data?.track || S.Platform?.PlayerAPI?._state?.item || null;
  function trackKey() {
    const u = playerUri();
    if (u) return u;
    const it = itemNow(), d = durationNow(), name = it?.name || it?.metadata?.title || "";
    return name || d ? `${name}|${d}` : "";
  }
  function titleKey() {
    const it = itemNow();
    const name = it?.name || it?.metadata?.title || "";
    return name ? String(name).trim().toLowerCase() : "";
  }
  function progressNow() {
    try {
      const n = Number(S.Player?.getProgress?.());
      if (Number.isFinite(n)) return n;
    } catch {
    }
    const st = S.Platform?.PlayerAPI?._state;
    return Number(st?.positionAsOfTimestamp) || 0;
  }
  const parseClock = (txt) => {
    const text = String(txt || "").trim();
    if (!text || text[0] === "-") return null;
    const parts = text.split(":").map((n) => Number(n));
    return parts.length > 1 && parts.every((n) => Number.isFinite(n)) ? parts.reduce((a, n) => a * 60 + n, 0) * 1e3 : null;
  };
  function domClock() {
    const pos = parseClock(document.querySelector('[data-testid="playback-position"]')?.textContent);
    const dur = parseClock(document.querySelector('[data-testid="playback-duration"]')?.textContent);
    return pos != null && dur > 0 ? { pos, dur } : null;
  }
  function isPlayingNow() {
    try {
      const v = S.Player?.isPlaying?.();
      if (typeof v === "boolean") return v;
    } catch {
    }
    try {
      const st = S.Platform?.PlayerAPI?._state;
      if (st && typeof st.isPaused === "boolean") return !st.isPaused;
    } catch {
    }
    return true;
  }
  let apiPosSeen = NaN, apiPosAt = 0;
  function clockNow(now) {
    const pos = progressNow(), dur = durationNow(), dom = domClock();
    if (pos !== apiPosSeen) {
      apiPosSeen = pos;
      apiPosAt = now;
    }
    const stuck = isPlayingNow() && now - apiPosAt > 2e3;
    return dom && (!(dur > 0) || stuck) ? { ...dom, dom: true } : { pos, dur };
  }
  let prevCur = MODE_OFF, flipUntil = 0, beatAt = 0, endSince = 0, armed = true, finalPending = false, pendingAt = 0, candKey = "", candTicks = 0, lastTitle = "", nextAt = 0, songEventAt = 0, wroteAt = 0, paintedAt = 0, candidate = null;
  let plays = 1, playedMs = 0, tickAt = 0, songAt = 0, lastKey = "", lastPlay = "", lastProg = 0, lastDur = 0, loopAt = 0, selfAdvance = false, offAt = 0, songsDone = 0;
  let reapplyTimers = [], syncTimer = 0;
  const iconMode = () => selfAdvance ? MODE_ONE : readRepeat();
  function resetLoop() {
    plays = 1;
    playedMs = 0;
    selfAdvance = false;
    armed = true;
    finalPending = false;
    endSince = 0;
    candKey = "";
    lastProg = progressNow();
  }
  function armTimer() {
    songsDone = 0;
    offAt = cfg.stopMode() === "min" && want !== MODE_OFF ? Date.now() + cfg.stopMin() * 6e4 : 0;
  }
  const stopActive = (mode = want) => mode !== MODE_OFF && cfg.stopMode() !== "never";
  function stopLeft() {
    if (!stopActive(iconMode())) return "";
    if (cfg.stopMode() === "min") {
      const m = Math.max(1, Math.ceil((offAt - Date.now()) / 6e4));
      return t(`stop dans ${m} min`, `stops in ${m} min`);
    }
    const n = Math.max(0, cfg.stopSongs() - songsDone);
    return t(`stop après ${n} titre${n > 1 ? "s" : ""}`, `stops after ${n} song${n > 1 ? "s" : ""}`);
  }
  function remember() {
    store.set("lastMode", String(want));
  }
  function stopRepeat() {
    setMode(MODE_OFF);
  }
  let touched = false, restoring = false;
  function setMode(mode) {
    touched = true;
    want = mode;
    resetLoop();
    candidate = null;
    writeRepeat(mode);
    verifyWrite();
    armTimer();
    remember();
    emit();
  }
  let verifyTimers = [];
  function verifyWrite() {
    verifyTimers.forEach(clearTimeout);
    verifyTimers = [120, 300, 650, 1200, 2200].map((ms) => setTimeout(() => {
      if (suspended || !cfg.enabled() || selfAdvance) return;
      if (readRepeat() !== want) writeRepeat(want);
    }, ms));
  }
  function setOption(key, value) {
    store.set(key, String(value));
    if (key === "count") {
      resetLoop();
      if (want === MODE_ONE && readRepeat() !== MODE_ONE) writeRepeat(MODE_ONE);
    }
    if (key === "stopMode" || key === "stopMin" || key === "stopSongs") armTimer();
    emit();
  }
  function userChanged(mode) {
    want = mode;
    resetLoop();
    armTimer();
    remember();
    emit();
  }
  function applyNow() {
    reapplyTimers.forEach(clearTimeout);
    const go = () => {
      if (suspended || !cfg.enabled() || !cfg.keepOn()) return;
      if (readRepeat() !== want) writeRepeat(want);
    };
    go();
    reapplyTimers = [60, 160, 320, 600, 1e3, 1600, 2500].map((ms) => setTimeout(go, ms));
  }
  function loopFlip(now, cur) {
    if (!cfg.enabled()) return false;
    if (now < flipUntil) return cur === MODE_ONE || selfAdvance;
    if (selfAdvance || cur !== MODE_ONE || prevCur !== MODE_ONE) return false;
    return lastDur > 0 && lastProg >= lastDur - 2e4;
  }
  function onTrackChange() {
    resetLoop();
    songAt = Date.now();
    candidate = null;
    clearTimeout(syncTimer);
    if (!cfg.enabled()) {
      want = lastSeen = readRepeat();
      emit();
      return;
    }
    if (want !== MODE_OFF && cfg.stopMode() === "songs" && ++songsDone >= cfg.stopSongs()) {
      stopRepeat();
      return;
    }
    if (cfg.keepOn()) applyNow();
    else syncTimer = setTimeout(() => {
      want = lastSeen = readRepeat();
      emit();
    }, AUTO_WINDOW);
    emit();
  }
  function onLoop() {
    const now = Date.now();
    if (now - loopAt < 800 || plays >= Math.max(2, cfg.count())) return;
    loopAt = now;
    plays++;
    playedMs = 0;
    log.warn("[AutoRepeat] play", plays, "of", cfg.count(), "at", Math.round(progressNow() / 1e3) + "s");
    if (plays >= cfg.count()) {
      finalPending = true;
      pendingAt = now;
    }
    emit();
  }
  function tick() {
    try {
      tickBody();
    } catch (e) {
      log.warn("[AutoRepeat] tick", e);
    }
  }
  function tickBody() {
    if (suspended) return;
    const now = Date.now();
    const clk = clockNow(now), prog = clk.pos, dur = clk.dur, key = trackKey(), play = playbackId(), cur = readRepeat(), on = cfg.enabled();
    const tkey = titleKey();
    let changed = false;
    if (key && lastKey) {
      if (key === lastKey) candKey = "";
      else if (tkey && lastTitle && tkey === lastTitle) {
        lastKey = key;
        candKey = "";
      } else if (loopFlip(now, cur)) {
        log.warn("[AutoRepeat] same song, other version", lastKey, "->", key);
        lastKey = key;
        candKey = "";
        flipUntil = now + 3e3;
      } else {
        candTicks = candKey === key ? candTicks + 1 : 1;
        candKey = key;
        changed = candTicks >= 2;
      }
    } else changed = !key && play && lastPlay && play !== lastPlay && cur !== MODE_ONE;
    if (changed) {
      log.warn("[AutoRepeat] new song", lastKey, "->", key);
      candKey = "";
      onTrackChange();
    } else if (on && !selfAdvance && cur === MODE_ONE && cfg.count() > 1) {
      const len = clk.dur || lastDur;
      if (tickAt && isPlayingNow()) playedMs += Math.min(now - tickAt, 2e3);
      if (len > 3e3 && !candKey) {
        const fresh = prog < len - Math.min(6e3, len / 2);
        if (!armed && fresh) armed = true;
        if (finalPending && (fresh || now - pendingAt > 15e3)) {
          finalPending = false;
          selfAdvance = true;
          log.warn("[AutoRepeat] last play: repeat off");
          writeRepeat(MODE_OFF);
          emit();
        }
        if (prog >= len - 1200) {
          if (!endSince) endSince = now;
        } else endSince = 0;
        const atEnd = !!endSince && now - endSince > 3e3;
        const restarted = lastProg > 3e3 && prog < 8e3 && prog < lastProg - 3e3 && lastProg > len - 12e3;
        const overdue = playedMs > len + 2500;
        const renewed = !!(play && lastPlay && play !== lastPlay && prog < 8e3 && lastProg > len - 15e3);
        if (armed && (atEnd || restarted || overdue || renewed)) {
          armed = false;
          endSince = 0;
          onLoop();
        }
      }
    }
    if (selfAdvance && cur === MODE_ONE) {
      if (now - wroteAt > 700) writeRepeat(MODE_OFF);
      if (clk.dur > 3e3 && prog >= clk.dur - 1200 && now - nextAt > 4e3) {
        nextAt = now;
        log.warn("[AutoRepeat] repeat would not turn off: next song");
        try {
          S.Player.next();
        } catch {
        }
      }
    }
    if (on && cfg.keepOn() && !selfAdvance && cur !== want && songAt && now - songAt < 2500 && now - wroteAt > 150) writeRepeat(want);
    else if (on && cfg.keepOn() && !selfAdvance && cur !== want && songAt && now - songAt < 1e4 && prog <= 5e3 && now - wroteAt > 600) writeRepeat(want);
    if (!on) {
      want = lastSeen = cur;
      candidate = null;
    } else {
      if (cur !== lastSeen) {
        lastSeen = cur;
        if (now - wroteAt >= 2500) candidate = { mode: cur, at: now, song: songAt, prog };
      }
      if (candidate && now - candidate.at >= 1200) {
        const c = candidate;
        candidate = null;
        if (cur === c.mode && c.song === songAt && c.prog > 5e3 && now - songAt > 4e3 && !restoring && !selfAdvance && cur !== want) userChanged(cur);
      }
    }
    if (offAt && now >= offAt && on) {
      offAt = 0;
      if (want !== MODE_OFF) stopRepeat();
    }
    tickAt = now;
    prevCur = cur;
    if (on && cur === MODE_ONE && cfg.count() > 1 && now - beatAt > 15e3) {
      beatAt = now;
      log.warn("[AutoRepeat] state", JSON.stringify({ pos: Math.round(prog / 1e3), len: Math.round((clk.dur || lastDur) / 1e3), plays, of: cfg.count(), armed, finalPending, selfAdvance, pending: !!candKey, src: clk === void 0 ? "" : clk.dom ? "labels" : "player" }));
    }
    if (key && (!lastKey || changed)) lastKey = key;
    if (tkey && !candKey) lastTitle = tkey;
    lastPlay = play;
    lastProg = prog;
    if (dur) lastDur = dur;
    watchPip();
    if (on) unlockButtons();
    if (now - paintedAt > 500) {
      paintedAt = now;
      paintIcons();
    }
  }
  const ICON_STYLE_ID = "auto-repeat-icon-style";
  const ARROWS = '<path d="M17 2l4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>';
  const INFINITY = "M12 12c-2-2.8-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.2 5.5-4s3.6-4 5.5-4a4 4 0 0 1 0 8c-1.9 0-3.5-1.2-5.5-4z";
  function iconMarkup(mode, count, clock, done = 0) {
    const stroke = (w) => `fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
    const mask = clock ? '<mask id="ar-clock-hole"><rect width="24" height="24" fill="#fff"/><circle cx="18.6" cy="18.6" r="6.2" fill="#000"/></mask>' : "";
    const face = clock ? `<g ${stroke(1.9)}><circle cx="18.6" cy="18.6" r="4.4"/><path d="M18.6 16.3v2.6l1.6 1"/></g>` : "";
    const hole = clock ? ' mask="url(#ar-clock-hole)"' : "";
    let body;
    if (mode === MODE_OFF) body = `<g ${stroke(2)} opacity=".5">${ARROWS}<path d="M4 4l16 16" stroke-width="2.2"/></g>`;
    else if (mode === MODE_ALL) body = `<g${hole} ${stroke(2)}>${ARROWS}</g>`;
    else if (count > 1) {
      const label = String(count);
      const tri = count === 3;
      const cx = clock ? 10 : 12, cy = clock ? tri ? 11.6 : 10 : tri ? 14.6 : 12, R = clock ? tri ? 9.6 : 8.3 : tri ? 11.6 : 10.3, w = clock ? 1.9 : 2;
      const size = (clock ? [9.6, 8, 6.4] : [12.5, 10, 8])[Math.min(label.length, 3) - 1] * (tri ? 0.8 : 1);
      const lit = (k) => k < done ? 1 : k === done ? 0.55 : 0.28;
      let ring = "";
      if (count > 10) {
        const C = 2 * Math.PI * R, a = Math.min(done, count) / count, b = Math.min(done + 1, count) / count;
        const arc = (f, o) => f > 0 ? `<circle cx="${cx}" cy="${cy}" r="${R}" stroke-dasharray="${(f * C).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" opacity="${o}"/>` : "";
        ring = `<circle cx="${cx}" cy="${cy}" r="${R}" opacity=".28"/>${arc(b, 0.55)}${arc(a, 1)}`;
      } else if (count === 2) {
        ring = [0, 1].map((k) => `<path d="M${(cx + R * Math.cos(Math.PI * k + 0.2)).toFixed(2)} ${(cy + R * Math.sin(Math.PI * k + 0.2)).toFixed(2)}A${R} ${R} 0 0 1 ${(cx + R * Math.cos(Math.PI * (k + 1) - 0.2)).toFixed(2)} ${(cy + R * Math.sin(Math.PI * (k + 1) - 0.2)).toFixed(2)}" opacity="${lit(k)}"/>`).join("");
      } else {
        const pts = Array.from({ length: count }, (_, k) => {
          const an = -Math.PI / 2 + 2 * Math.PI * k / count;
          return [cx + R * Math.cos(an), cy + R * Math.sin(an)];
        });
        const gap = count > 7 ? 0.14 : 0.2;
        ring = pts.map((p, k) => {
          const q = pts[(k + 1) % count];
          const a = [p[0] + (q[0] - p[0]) * gap, p[1] + (q[1] - p[1]) * gap], c = [q[0] - (q[0] - p[0]) * gap, q[1] - (q[1] - p[1]) * gap];
          return `<path d="M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${c[0].toFixed(2)} ${c[1].toFixed(2)}" opacity="${lit(k)}"/>`;
        }).join("");
      }
      body = `<g${hole} ${stroke(w)}>${ring}</g><text x="${cx}" y="${cy}" dy=".36em" text-anchor="middle" font-size="${size}" font-weight="800" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">${label}</text>`;
    } else body = clock ? `<g transform="translate(-.6 -3.4) scale(.82)" ${stroke(2.6)}><path d="${INFINITY}"/></g>` : `<g transform="translate(12 12) scale(1.12) translate(-12 -12)" ${stroke(2.5)}><path d="${INFINITY}"/></g>`;
    return `${mask}${body}${face}`;
  }
  function iconTitle(mode) {
    let text = `${t("Répétition :", "Repeat:")} ${modeLabels()[mode]}`;
    if (mode === MODE_ONE && cfg.count() > 1) text += ` · ${Math.min(plays, cfg.count())}/${cfg.count()}`;
    const left = mode !== MODE_OFF ? stopLeft() : "";
    return left ? `${text} · ${left}` : text;
  }
  function pipWindow() {
    try {
      const w = window.documentPictureInPicture?.window;
      return w && !w.closed && w.document ? w : null;
    } catch {
      return null;
    }
  }
  const allDocs = () => {
    const w = pipWindow();
    return w ? [document, w.document] : [document];
  };
  function removeIcons() {
    for (const d of allDocs()) {
      d.querySelectorAll(".ar-ricon").forEach((n) => n.remove());
      d.querySelectorAll("[data-ar-icon]").forEach((n) => {
        n.removeAttribute("data-ar-icon");
        n.removeAttribute("data-ar-sig");
      });
      d.getElementById(ICON_STYLE_ID)?.remove();
    }
  }
  function paintIcons() {
    if (suspended || !stopEngine) return;
    if (!cfg.enabled() || !cfg.icon()) {
      if (document.getElementById(ICON_STYLE_ID)) removeIcons();
      return;
    }
    const mode = iconMode();
    const clock = stopActive(mode);
    const sig = [mode, cfg.count(), clock, mode === MODE_ONE && cfg.count() > 1 ? Math.min(plays - 1, cfg.count()) : 0].join("|");
    for (const d of allDocs()) {
      if (!d.getElementById(ICON_STYLE_ID)) {
        d.head.append(el("style", { id: ICON_STYLE_ID }, "[data-ar-icon] svg:not(.ar-ricon){display:none!important}[data-ar-icon] .ar-ricon{pointer-events:none;flex:none}"));
      }
      d.querySelectorAll(REPEAT_SELECTOR).forEach((button) => {
        const mine = button.querySelector("svg.ar-ricon");
        const original = button.querySelector("svg:not(.ar-ricon)");
        const placed = mine && (!original || mine.parentNode === original.parentNode);
        if (placed && button.dataset.arSig === sig) {
          const ti = iconTitle(mode);
          if (button.title !== ti) button.title = ti;
          return;
        }
        const svg = d.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("class", "ar-ricon " + (original?.getAttribute("class") || mine?.getAttribute("class")?.replace("ar-ricon", "").trim() || ""));
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", original?.getAttribute("width") || mine?.getAttribute("width") || "16");
        svg.setAttribute("height", original?.getAttribute("height") || mine?.getAttribute("height") || "16");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = iconMarkup(mode, cfg.count(), clock, Math.min(plays - 1, cfg.count()));
        mine?.remove();
        if (original) original.after(svg);
        else button.append(svg);
        button.setAttribute("data-ar-icon", "1");
        button.dataset.arSig = sig;
        button.title = iconTitle(mode);
      });
    }
  }
  const onPipClick = (e) => {
    if (suspended || !cfg.enabled() || e.shiftKey || e.ctrlKey || e.metaKey) return;
    if (!e.target?.closest?.(REPEAT_SELECTOR)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    setMode((readRepeat() + 1) % 3);
    paintIcons();
  };
  let pipWin = null;
  function watchPip() {
    const w = pipWindow();
    if (w === pipWin) return;
    pipWin?.removeEventListener?.("click", onPipClick, true);
    pipWin = w;
    w?.addEventListener("click", onPipClick, true);
    if (w) paintedAt = 0;
  }
  function unlockButtons() {
    for (const d of allDocs()) {
      d.querySelectorAll(REPEAT_SELECTOR).forEach((b) => {
        if (!b.disabled && b.getAttribute("aria-disabled") !== "true") return;
        b.disabled = false;
        b.removeAttribute("disabled");
        b.removeAttribute("aria-disabled");
        b.style.opacity = "1";
        b.style.pointerEvents = "auto";
        b.style.cursor = "pointer";
      });
    }
  }
  let miniClose = null;
  const onRepeatClick = (e) => {
    if (e.shiftKey && e.target?.closest?.(REPEAT_SELECTOR)) touched = true;
    if (suspended || !cfg.enabled() || e.shiftKey || e.ctrlKey || e.metaKey) return;
    const anchor = e.target?.closest?.(REPEAT_SELECTOR);
    if (!anchor) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (miniClose) {
      miniClose();
      return;
    }
    openMini(anchor);
  };
  function startEngine() {
    if (stopEngine) return;
    want = lastSeen = readRepeat();
    lastKey = trackKey();
    lastPlay = playbackId();
    lastProg = progressNow();
    lastDur = durationNow();
    const timer = setInterval(tick, 100);
    const quick = () => tick();
    const songEvent = () => {
      songEventAt = Date.now();
      quick();
    };
    S.Player.addEventListener("songchange", songEvent);
    S.Player.addEventListener("onplaypause", quick);
    S.Player.addEventListener("onprogress", tick);
    let stateEvents = null;
    try {
      stateEvents = S.Platform?.PlayerAPI?._events;
      stateEvents?.addListener?.("update", tick);
    } catch {
    }
    window.addEventListener("click", onRepeatClick, true);
    const timers = [setInterval(() => store.get("setup") && checkForUpdate(), 30 * 6e4)];
    const settle = () => {
      if (suspended || touched || !cfg.enabled() || cfg.remember() || readRepeat() === MODE_OFF) return;
      want = MODE_OFF;
      resetLoop();
      writeRepeat(MODE_OFF);
      verifyWrite();
      armTimer();
      emit();
    };
    const settleTimers = [1500, 3500, 6e3].map((ms) => setTimeout(settle, ms));
    const saved = Number(store.get("lastMode"));
    restoring = cfg.enabled() && cfg.remember() && (saved === MODE_ALL || saved === MODE_ONE);
    const startedAt = Date.now();
    let held = 0, armedStop = false;
    const endRestore = () => {
      restoring = false;
      clearInterval(restore);
    };
    const restore = setInterval(() => {
      const age = Date.now() - startedAt;
      if (!restoring || suspended || touched || !cfg.enabled() || !cfg.remember() || age > 3e4) return endRestore();
      if (age < 1500 || !trackKey()) return;
      want = saved;
      if (!armedStop) {
        armedStop = true;
        armTimer();
      }
      if (readRepeat() !== saved) {
        held = 0;
        writeRepeat(saved);
      } else if (++held >= 10) endRestore();
      emit();
    }, 500);
    stopEngine = () => {
      clearInterval(timer);
      endRestore();
      settleTimers.forEach(clearTimeout);
      pipWin?.removeEventListener?.("click", onPipClick, true);
      timers.forEach(clearInterval);
      reapplyTimers.forEach(clearTimeout);
      clearTimeout(syncTimer);
      S.Player.removeEventListener?.("songchange", songEvent);
      S.Player.removeEventListener?.("onplaypause", quick);
      S.Player.removeEventListener?.("onprogress", tick);
      try {
        stateEvents?.removeListener?.("update", tick);
      } catch {
      }
      window.removeEventListener("click", onRepeatClick, true);
      removeIcons();
      uiFind(".ar-toast")?.remove();
      stopEngine = null;
    };
  }
  function field(title, hint, content, na) {
    const box = div(
      "ar-box ar-field" + (na ? " ar-na" : ""),
      div("ar-fieldhead", el("h3", {}, title), na ? el("span", { class: "ar-pill" }, na) : null),
      hint ? div("ar-muted", hint) : null,
      content
    );
    if (na) box.querySelectorAll("button,input").forEach((b) => {
      b.disabled = true;
      b.tabIndex = -1;
    });
    return box;
  }
  function seg(list, value, pick, extra = "") {
    return div("ar-seg " + extra, ...list.map(([v, label]) => el("button", {
      type: "button",
      class: "ar-btn" + (v === value ? " ar-selected" : ""),
      "aria-pressed": String(v === value),
      onclick: () => {
        if (v !== value) pick(v);
      }
    }, label)));
  }
  function numberChoice({ presets, value, pick, min, max, label, unit }) {
    const custom = !presets.includes(value);
    const row = seg(presets.map((v) => [v, label(v)]), value, pick);
    const input = el("input", { type: "number", class: "ar-num", min: String(min), max: String(max), step: "1", inputmode: "numeric", placeholder: `${min}–${max}`, title: `${t("Valeur personnalisée", "Custom value")} (${min}–${max})`, "aria-label": t("Valeur personnalisée", "Custom value") });
    if (custom) input.value = String(value);
    const commit = () => {
      if (input.value.trim() === "") return;
      const raw = Math.round(Number(input.value));
      if (!Number.isFinite(raw)) {
        input.value = custom ? String(value) : "";
        return;
      }
      const n = Math.min(max, Math.max(min, raw));
      input.value = String(n);
      if (n !== value || !custom) pick(n);
    };
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        input.blur();
        commit();
      }
    });
    input.addEventListener("keyup", (e) => e.stopPropagation());
    input.addEventListener("change", commit);
    row.append(div("ar-numwrap" + (custom ? " ar-selected" : ""), input, el("span", { class: "ar-unit" }, unit)));
    return row;
  }
  function switchRow(title, hint, on, toggle, na) {
    const sw = el("button", { type: "button", class: "ar-switch", role: "switch", "aria-checked": String(on), "aria-label": title, onclick: toggle }, el("i", {}));
    const box = div(
      "ar-box ar-field ar-entry" + (na ? " ar-na" : ""),
      div("", div("ar-fieldhead", el("h3", {}, title), na ? el("span", { class: "ar-pill" }, na) : null), hint ? div("ar-muted", hint) : null),
      sw
    );
    if (na) sw.disabled = true;
    return box;
  }
  const modeIcon = (m) => icon(["repeatoff", "repeat", "repeat1"][m], "currentColor", "ar-modeicon");
  function repeatControls() {
    const labels = modeLabels();
    const offReason = want === MODE_OFF ? t("Choisis un mode", "Pick a mode first") : null;
    const songReason = want !== MODE_ONE ? t("Mode Titre seulement", "Song mode only") : null;
    const modes = div("ar-seg ar-modes", ...[MODE_OFF, MODE_ALL, MODE_ONE].map((m) => el("button", {
      type: "button",
      class: "ar-btn ar-mode" + (want === m ? " ar-selected" : ""),
      "aria-pressed": String(want === m),
      onclick: () => {
        if (want !== m) setMode(m);
      }
    }, modeIcon(m), el("span", {}, labels[m]))));
    const stopMode = cfg.stopMode();
    const stopKinds = [["never", t("Jamais", "Never")], ["min", t("Minutes", "Minutes")], ["songs", t("Titres", "Songs")]];
    const stopContent = [seg(stopKinds, stopMode, (v) => setOption("stopMode", v))];
    const stopRow = stopMode === "songs" ? numberChoice({ presets: SONG_PRESETS, value: cfg.stopSongs(), pick: (v) => setOption("stopSongs", v), min: 1, max: 999, label: (v) => String(v), unit: t("titres", "songs") }) : numberChoice({ presets: MINUTE_PRESETS, value: cfg.stopMin(), pick: (v) => setOption("stopMin", v), min: 1, max: 720, label: (v) => v < 60 ? `${v} min` : `${v / 60} h`, unit: "min" });
    if (stopMode === "never") {
      stopRow.classList.add("ar-idle");
      stopRow.querySelectorAll("button,input").forEach((b) => {
        b.disabled = true;
        b.tabIndex = -1;
      });
    }
    stopContent.push(stopRow);
    const main = [
      field(t("Mode de répétition", "Repeat mode"), t("« Toute la liste » répète ce qui est en cours : playlist, album, mix, artiste ou radio.", "“Whole list” repeats what is playing: playlist, album, mix, artist or radio."), modes),
      switchRow(
        t("Garder pour la suite", "Keep for next songs"),
        t("Si Spotify remet la répétition à zéro quand tu passes un titre, elle est remise.", "If Spotify resets your repeat when you skip a song, it is put back."),
        cfg.keepOn(),
        () => setOption("keepOn", cfg.keepOn() ? "0" : "1"),
        offReason
      ),
      field(
        t("Écoutes par titre", "Plays per song"),
        t("Chaque titre est joué ce nombre de fois, puis le suivant démarre. ∞ = en boucle jusqu'à ce que tu passes.", "Each song plays this many times, then the next one starts. ∞ = on loop until you skip."),
        numberChoice({ presets: COUNT_PRESETS, value: cfg.count(), pick: (v) => setOption("count", v), min: 2, max: 99, label: (v) => v ? `${v}×` : "∞", unit: "×" }),
        songReason
      ),
      field(
        t("Arrêt automatique", "Auto-stop"),
        t("Après un temps ou un nombre de titres, la répétition se désactive.", "After some time or a number of songs, the repeat turns itself off."),
        div("ar-stopbox", ...stopContent),
        offReason
      )
    ];
    return main;
  }
  let lastStats = null;
  function statsLine() {
    if (!savedStatus()?.stats || !statsOn()) return null;
    const node = div("ar-status");
    const paint = (d) => {
      if (!d) return;
      lastStats = d;
      node.replaceChildren(div("ar-dot on"), el("span", {}, `${num(Math.max(1, d.live))} ${t("en ligne", "online")} · ${num(Math.max(1, d.users))} ${t("utilisateurs", "users")}`));
    };
    paint(lastStats);
    publicStats().then(paint);
    return node;
  }
  function openMini(anchor) {
    if (miniClose) {
      miniClose();
      return;
    }
    const content = div("ar-dialog ar-rpop");
    content.style.setProperty("--ar-w", ({ en: 390, de: 430, hi: 420 }[lang] || 410) + "px");
    let closeMini = null;
    const place = () => {
      const target = anchor.isConnected ? anchor : document.querySelector(REPEAT_SELECTOR) || anchor;
      const r = target.getBoundingClientRect();
      const w = Math.min(content.offsetWidth || 400, innerWidth - 16);
      content.style.maxHeight = Math.max(240, r.top > 280 ? r.top - 24 : innerHeight - r.bottom - 24) + "px";
      content.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + "px";
      if (r.top > 280) {
        content.style.top = "auto";
        content.style.bottom = Math.round(innerHeight - r.top + 10) + "px";
      } else {
        content.style.bottom = "auto";
        content.style.top = Math.round(r.bottom + 10) + "px";
      }
    };
    const render = () => {
      if (content.getRootNode().activeElement?.tagName === "INPUT" && content.contains(content.getRootNode().activeElement)) return;
      const keep = content.scrollTop;
      const buttons = div(
        "ar-minifoot",
        el("button", { type: "button", class: "ar-btn ar-rsmall", onclick: () => {
          closeMini?.();
          openDashboard(null, "settings").catch((e) => log.error(e));
        } }, t("Réglages", "Settings")),
        el("button", { type: "button", class: "ar-btn ar-rsmall", onclick: () => closeMini?.() }, t("Fermer", "Close"))
      );
      const head = div("ar-minitop", el("h2", {}, t("Répétition", "Repeat")), buttons);
      content.replaceChildren(...[head, statsLine(), ...repeatControls()].filter(Boolean));
      content.scrollTop = keep;
      place();
    };
    const outside = (e) => {
      if (e.composedPath().includes(content)) return;
      if (e.composedPath().some((n) => n.matches?.(REPEAT_SELECTOR))) return;
      closeMini?.();
    };
    document.addEventListener(STATE_EVENT, render);
    document.addEventListener("pointerdown", outside, true);
    closeMini = openOverlay(content, null, () => {
      miniClose = null;
      document.removeEventListener(STATE_EVENT, render);
      document.removeEventListener("pointerdown", outside, true);
    });
    miniClose = closeMini;
    content.parentNode.classList.add("ar-minipop");
    render();
    requestAnimationFrame(place);
  }
  const OTHER_EXTENSIONS = [{
    name: "Yearly Rewind - Wrapped for PC",

    desc: ["Ton propre Spotify Wrapped, toute l'année : stats, top artistes et titres, stories animées.", "Your own Spotify Wrapped, all year long: stats, top artists and songs, animated stories."],
    search: "justttapo",

    github: "https://github.com/apolololo/spotify-wrapped-pc",
    image: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBAUEBAYFBQUGBgYHCQ4JCQgICRINDQoOFRIWFhUSFBQXGiEcFxgfGRQUHScdHyIjJSUlFhwpLCgkKyEkJST/2wBDAQYGBgkICREJCREkGBQYJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCQkJCT/wAARCACQAJADASIAAhEBAxEB/8QAHAAAAQUBAQEAAAAAAAAAAAAABQIDBAYHAQAI/8QAPhAAAQMDAgQDBgMGBAcBAAAAAQIDBAAFERIhBhMxQQdRYRQVInGBkQgjMhZSYqHB0UJDcrEXU3OCkrLh8P/EABsBAAIDAQEBAAAAAAAAAAAAAAMEAQIFAAYH/8QALREAAgEDAwMCBQQDAAAAAAAAAQIAAwQREiExBRNBUWEikaGx8BRxgfEyQtH/2gAMAwEAAhEDEQA/AMtCK7pp3TXtNfSdE0cRrTXtNO6a9prtM6Naa9pp3TXtNdpnYjJRTS2ql6aQpFVZJGIMeZ61AeYrZeGYkGVw1aYsLh0PcSyVSPZpsmG3IjKaS8OYtSSvqgH9SkqwBgDfNBuNuHnPdt1Xc7Zb7fe7M7GU47b2w0xNjPqUlCi2n4UrBSDsBlKiCMisau6liuPzOPlF6hmXIj79KJQ4242ppCBmiUNAyKQamMzz9+xEIQ43TaizEcY6VHhoGBRVlG1FRZ5O4qnMQlgDtSw1UgIruijaYkXkblelcLPpUrRXtFdpna5UtNe00sCu4r02mfZI0SkHBIB+deJSDgkAn1q++EF4s8Pic2XiGBClW28J9mDkhpKiw8dkEKIykKyUnHcpPatC/wCGMWzWaL4ew1W96/Xd1+VIubzCXFxIKFgak53CiOWgDI+JSznasu56ktCp23X+vJ/iCappODMB017TWlcVeD7djtkS7w7zK93LmphSV3K3uR1xyVaQ4EYytBOAMDfIwT2lXTwVitWFy8Wq+zpDMaS0w+JluXG5iVrQkra1Y1Aa/UHBGasOqW2AdXPsZPdWZUcJGTgfOknBGR0rdbB4X8N8IeJtqtcniBi8T3FLV7rfig5ZLDh5i+qchSdh9aq/F/hqzNiXTiCxSluv/tG5anbclhKURip8tp0kdvibPTor0oY6tQZ9Pg+f3kd1cyl2bixq2QRbrlGkSIbbxkR3Ysn2eTEcIAUW3MEaVaU6kqBB0g7GonFXG6b1D93QWZDMVTiHn3ZcoyZMpaElKOY5gAJQFK0oSABqJ3NX2DwTaOFPHaw8LCZ76bSdUsSWEBAUppxQRp3B20nfzFaFxVwpb59k41TxRwVYbHarehSrPdIobbefOlWFYTuDq0gDbVnGKzLu9ohwVXOd/n7QNRh4nyolYzRCG6MitZa/C/LMJqG7fZaOInYRlckW1ZgoX/ylSOgVn1z304pFs/D+3NvfDsaLfZSoF3tr092QqOjVHU3yxy8A4O7oH0NIvd0ydjMa7t2qf4yjw3kjGTReO4lQ2OavPBHhW5Zpttu717ci3BN9ftsRlURDqHC0XBrIJHVLazt02wal3Lw5gKTcuIr5xai3te+nokhxUQBBPMKQUJSTgk426AZJ6VZLxAcTztfpFZhkc/xKMkiuhSScAjNaArwcVCvl1YuF+Eez22GiYubyQVlKtexTnAxy1Enftgb7N8eW612zw44SetrsSYHnSPeDLHLVJRoUQVZGrPTIPQiji8QsFXfMQbpFdEZ6m2PrviUWuHFNc4edNrkAd6aJmYFMq6F5p0HNDGpIPepCHx516BKwM+zgyYFBLjbmNWhaV488EH+laJcPGiS54kxuNYFoLSW4QgvQ3ngea3qKjhQGxyQRsdx61mYeHnSucKFXtqNc6qgzsR85BUNzNIf8WrbGudrm2jhmagRJhlPe33Z6Qp0HPwJCiUpxnIJBxgYAqbdPHKLMgXeGzw9cgLlJbklyTci8UKStKikBQwhOEgBKdh1qiWm92SHa3Wp9r9qmhThac0ApxpCkBW+/xjB/hJpUedwgtS0vRpbOHFlBUVlPLDZ0hWF5KivScDHlkCvOVuzTZg9vUIXgjfP1ix0g7qdpYpPi2y94rx+PfczwbZY5PsfPTqP5akZ1Yx/iz07VcvCXiePBVxdxhfJdthcP3OYue3FfkpVIbfQ4SMIxvkEAEbkoGBWTvXDgtvkn2S4OBTa1KCVqygknSlZ1bkDH6cAZ31UKk3rhlh6E7FtRXyochDvPaClKfW2AhRJUdWlWd9gM7Cl69dKiaKdBxtjcDgZOOfJGx9xKswIwFMlWnxEdt/iU3x1Pirlu+2Oy1x0rCSdaVJCQTnGAoD6UWmeO7NygcY2i92WXOtV/kmXDbEocy2uEDBSogg4UlCgBgAg+dU293XhUFr3Xb5YxIaUsyCojkjOpITr3J+EHJ3wcaQRiRc7v4eSi5LXCl63ZKQGY7ZZ0NgNZOkKCQk/mj947bjGSld3yHSey3GOOMceZR3HoZdLj+JO33uCzKvXCc2Vfmons3NZvL0eG4ob8wtIUMHOfXfGrpgVZfxBzLV4Wfse1bnDdGwtuPdecPy21vBwp0kajt8PXy8qqjHE3AkF5tbViW4GnFnS8zr5g1qKSrKzkAEAJ8hglVQBL4JjXm382NJfg+xJXL5Di1ASlAEpG6SUp3GxG53yBvmfq9yO0w8/m8WZj4E1y9fiRavvFXC93a4ddiRLK+/KdipkpJkuuIKdQOnAxqUdwc5NReJvGWPxTwrOsaLM9GVKu6rmHlPpUEguFejAHXtms1h3/AIPh3C3SY9plqaZaeTJafw5zlFgBs4USnIdK+2MBJwelOXTiSzTrYyLfb2rfILhW4wiOCEErWSQ9q1FOlSEhBTgae3c1O4yyjtnHr6c8/nmJVu4Qd+ZuD/4h48++Tn5HDS3rRcbeiDJhLkjWopU58QUBjBS4QR6A5oBxX4mQeJuGbNYYFg9zsWtwqbSmRzEaNJSEjIzncZJO5zWPNXLHepKbp/FWki01IImfXNd1KMdj7S3G4jHWmXbiPOqwbp/FTLlz/ipg15nr0+MNTfWpaJvrVYRKI70+maR3pqnfYnuw8syZo8677aPOqu5dkMnCiSeuAM00q/JA+FtZ+ZAoh6oi8mW7olrVNHnTLk4DvVW9+OrOEtJHzUTXfeD7nXSPkKC/V18SO5mG5FyShJUpYSB3JqA5cm3P0uJP1qK22qb8KzkJIPT51MRCabTvis6r1NmPwyNzIbr5V0UPvURwqV3H3oupDA22pBYaWNsUE1GfcypWBi2snt964W3EDURsPI5oouIBuK4wykvISsZSVAEHuKWZiOZHbgxD2KfRJx3o2qxwFjIaUn/Ss0w5w8x/gddT88GuSpq4g2oEyCiWR3p0TT5112xrRuh8H5pqE9EeYSVHBA64ouojmANv7SaZp86bVMJ70P5p865zDUazKiiIoOYpXOPnTO9cOa4OYzmS1RFvtJeTvq2+o2pUO2tyivnT4sNKCB+dqyfUAA0SsWHIK87lDhA+uKs6E2FEFCnUS/alJXlLTaAhBx8Byd1ZOMjbHrVEBYn/AJmWVNUp7FttoKC5c3V/EQsMRirA3wQSd8nH39MVKTCgvaI8Jue7LdUENczQlJUVAAYx3+fWp7kSU+PgRjPQE4z9KgSo9wsV0YE2I/EeaWh4JdQUkgKBBGe21Hq22gbneVR1J2OYqZbZ/Dcx+Hc4q4slISS2sgnBzg7bUPcmuvrCGwpSlHASkZJ+lax4v8P+8OKUSUD4XoaFD1wtX9FCqJE4fdgz0PbgIS4cj/pqrMtK4rU1c8mM3Kdt2ReBIMa1sOxkrkvXRl8pOW0wioZ7b5G3SnY9siBZDsu6JT8OCmAST+9tnt28/Si/Ctld4jvLMEvuttYLjq0qOQgdcepyB9a15jhOxx43s6bbHUjGCVjUo/NR3qby8S1YISSZpdL6JXv0NRCAo238mYFLCorywlElUfICHXWS3q28j9e/aktkq+NI/T8X2rROLeB2rc84YqnPYpOgpbUoq5awrcZPbB2+tCF2BuPAkKSBqDSyP/E0RKyVVDKcgxG5t6ltVajV5EpbV3dAGamMXcKOFUiHZIEpLeLotlSsag7GJCdtzkHft271PZ4RypOi4QnQRnOpScdPMev8jRAyrFl1GKS4Hk5TvUO5NlER5ZHRJouq0O21CFL5SkqJSChxKgSPkai8RI5dkWrGCtaEj75/pVy4aFKYXMp4pVcxXq6LYns1w06Gz5V3lGo1SIT4eeCA+2ruUqH86NMLSuXpJyEAqqsRAttw6epxVi4c4ij8M8TWu7zre1co0Z1Dr0R04S8kdR8+4ztkDO1Et6mhy0swLUyoh+E/Kss+FcVRVjluJeaDzZSl3BzsSNx8qI+IF8keIiFPMW7kItkRx9RK9akoyNSirA23AA8z619IDxP8KPEjhws3C+2hcR1IK4lxcDDzJ+RIKVDzSfkaw/xO4k4Nsllf4U4AhvqZuDiVXC6Pazz0IIUlltSwCU6sEkADYdc5qRc07ioKjUiKgyAfAB59PtExTq0ENNX+A4JHuJ2+T1XK32ua5pyIrKEkYyQWkK3+oVVclrQW3MYzynP/AEVUG9XdyDwjYngFaVp5JVjbKNYx9sUDjcSNvOhDriW0qStJUo7DKCBn6kVlWtuaOEHAJ+8dpXIrIXPO/wBNpq3g14Y3SdETxOZkePGkNuMssqQVKdAVjUSNkjUn1q1uJLTi0KwFNqKVYOQCDg1lvCPjHfuDbEbNCmWR9hJUWFSFEqYJOTjGARkk4NUp+Y5JdeeevEZa31qcdPtJ+NSjkkj1JpRum3Vzc1HuHULn4cen0/v2no+mdfFhRFJU1DnnGD8jNI4w4oizJC4ENxLyYulTriTlOsqxpB74Gc/OqzIumWloP+JJT9xVZRPYt8SRplRnFuFsJS0vUdiSe1Qmro9OnR2GkqWpx1KEpHVRJAArXpW6UVCLuBMi8vWu6rV6g3Msllgx1pffkIWpiMzzVIQcKXuAE57bnc0authLTxgmE1FuAbbebQxI5zbyVp1BOcnC8evp60u22K9W/wDPbtyn2lIWFFGl1txAQVqGUncBIKtumM0iTOVFYfaj2xUJCVaHy22sq1YzpUo9Nu221LMzBgRxIDqBA8WKTha+nWh3FTwcjMx0no5qP2/+164cStoSUNYzQqO4u4JU6vf4iB9qIgYnU0GDrOmDVMkU0pGKMOxMdqhusY7UwDIekRHURSe1PCGfKizUL0qQmFt0rPa4meXgFuPy3c47GjnCUqJEvmuW1bXEKZ0p9ujKfSkhxBJSlO+vTqx2O475DMuIUIUoDcA/7UEtV8MCamUSsFGcaVKSTkEEZTuPpTNu+veGR8qZtY8QrDayhlm6zkFAKVot9hZinc9i5k9ADkjPbcVSr0viW7xmJd7eefZQ2XmC4UAJbWrdSUjsVbn1NVZ++rnyVSnxLlPOkfGrKlK7AZJydhj6VIRxbOabQhiMGgnASopSkj6hOf508pVYAqznB4kzid7XwLbGs55NxfT9ChJ/qapGTRm83qbNjqhyQ2Uh/nlQJKiop09c+QoNQzgnIl6VPtggepPzhrg+XOgcQRbjAhw5r8FQkJYmKSG1EHAyFEZwSDjParFxHxHeLtw2uK7YrNFjKSwovsvAvBLIVp6rJ/zFZ2yT60e8GfDu0cb2u4JunDlxlFXPSzc25C0NNLQyVpaSEp0JXnBKnlBGnYb9btwb4ReHvEdlsdzZsF0ddnQWHFx3ZTygcylMuOlbSCQvCQUpwEbnJ2zQWZc7w28+bjk9SadiLLcplYUtBStJCkDKhv1HrRPiu1RLJxTeLVAk+1w4U5+Ow+SDzUIWUpVkbHIHahjJ5bza8atKgcZIz9RReZEusDxBvsFS3o/FCw+UqyJMQkqyACknB6hCAc7YAB2opbPEu/wX5Mhh/hd9Tri33UkcrmrWgIWrBxuUApOMbFXnWcypa5kh2Q4SVuK1Ek5P37/Op1inwIbsj2+My+h1otpLjJd5av3gApOD65ofbWTqMJcf8VzeKLhEVNgwYa4kfkgRFhSXBqJCiQSCdOlPXokZ3pXD0XVbkKx+pSj/ADx/SgFycjOzXVw2kNsbBIQCAdhk4JJGTvjJxVzsDGi2Rhj/ACwfvv8A1rn2Ee6emqof2jD8TY7UMkxsZ2qzvMgjpQuWx12qgM0K1GFWo4qQlgY6UpvFOgisBmM8iTB8uOCnp1rOFoDa1oJGUkjHyNahJGUGhD1wZj2KXa3LY48+sucpxCEBCgoqIUs9SU6hjIJGkYIBNaNhUxkGMUDzmVKE40thaJE9yLy8KbCGSsrPfcEYOw//AAp1tVkbKS4bm+cb6eW1vjt+rocfP0pgWeYr/LSn/UoU/wC5ZCm0oUthISSchOVHPmcb1o91PWHyJBdWhxa1NpWlGRgLVqI288Cn4jNsXHcVMly2Xgfy0MxwtJGO5KhiidksUV67Ros9x9TDylJIYKULKghRSElW2SoAb+fnXuMrDGsFwaYjuhWtsrUgLK9O5AIKkpVgjfCkgjfqMEyGB4lsSPAlW+LDcaF3vUZUgBL7cdsctae4UNY1d9jS49wYjJWY98vTKm0qZYCEaQWjuUnDnwgnqBkUDPWnltKZKQrQdSQoaVBWx+XQ+nWrYErCS41iCCWrhcVK2wlURAHrvzD/ALUNA+LbpnvXgdqUhOtxCP3lAV06RQdqVRFFoeS2tKSyrWBupJyn5HtTKrRLT0QhXyUKgMIQ0nHiROtaVbkBuOhH7qQn7CqFGtUtyQ2lTCkp1DKj0AzV8jrwmqVJpdNUqWJEkuYxQ2UBvUxxzaoMlexqgmlVIxCKHqc53rQpEn1pwSfWsc0p4rTJ63AoVCeYSs5xSfafWuGQPOuVCJIE4IqR2rxYQOwpKpI86aVJHnRVUwqZzGJsJt5BStIUk9jQ5VpYJP5QJ77n+9E1SAaLROJYzFlXbXrNAkLCHgzKWn8xta+h9QncgeePXLtLIE0KYB8Sqi0RldGkn/uP9697pjg45Sc+Wo/3rQ5fH9ukxkMjhW3r0NoQA8dk4znGkA4zjGfXPWkJ49YDQY/ZWw8kKC9HKxnBBxnGcEjpnocUxkxlaYP+v2lA90tDo0Puf707HtTKHAsNgKHfJOKtt54jg3OMqPF4dtlvBLZDrIPMGkbjPTBOfp1ydwFCgK7JhkopyRicRGTjGK6qMmlc0V7nCojHwzjbCUHNSQ5pGKil4edNqkY712JIcLxJbj/rUGQ/13pt2T61CekZ71IEBUrT/9k="
  }];
  let othersOpen = false;
  function openMarketplace(query) {
    try {
      localStorage.setItem("marketplace:active-tab", "Extensions");
    } catch {
    }
    try {
      S.Platform.History.push("/marketplace");
    } catch {
      return;
    }
    closeCurrent?.();
    let tries = 0, typed = 0;
    const fill = () => {
      const input = document.querySelector("input.searchbar-bar");
      if (input) {
        const grid = document.querySelector(".marketplace-grid[data-tab]");
        const tab = grid?.getAttribute("data-tab");
        if (tab && tab !== "Extensions") {
          const btn = [...document.querySelectorAll("button, a, li, div")].find((n) => !n.children.length && /^\s*extensions?\s*$/i.test(n.textContent || ""));
          btn?.click();
        }
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        setter.call(input, query);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        if (++typed >= 3) return;
      }
      if (++tries < 40) setTimeout(fill, input ? 700 : 250);
    };
    setTimeout(fill, 300);
  }
  async function openDashboard(selected, tab = "settings", opts = {}) {
    if (suspended && window.AutoRepeat && window.AutoRepeat.open !== openDashboard) return window.AutoRepeat.open(selected, tab, opts);
    if (!store.get("setup")) return openSetup();
    const button = (label, onclick, primary) => el("button", { type: "button", class: "ar-btn" + (primary ? " ar-primary" : ""), onclick }, label);
    const link = (label, href) => el("a", { class: "ar-link", href, target: "_blank", rel: "noopener noreferrer" }, label);
    const body = div("ar-body");
    const listeners = [];
    function onUpdateState(render) {
      const listener = () => render();
      document.addEventListener("auto-repeat:update", listener);
      listeners.push(["auto-repeat:update", listener]);
      render();
    }
    function updateButton() {
      const b = button("", showUpdate, true);
      b.classList.add("ar-update");
      onUpdateState(() => {
        b.hidden = !latestRelease;
        if (latestRelease) b.textContent = isNewer(latestRelease.version, VERSION) ? t(`Mettre à jour (${latestRelease.version})`, `Update (${latestRelease.version})`) : t("Mettre à jour", "Update");
      });
      return b;
    }
    function liveBadge() {
      const node = el("small", { class: "ar-live" });
      node.hidden = true;
      const paint = (d) => {
        if (!d) return false;
        node.replaceChildren(el("i", {}), document.createTextNode(` ${num(Math.max(1, d.live))} ${t("en ligne", "online")} · ${num(Math.max(1, d.users))} ${t("utilisateurs", "users")}`));
        node.hidden = false;
        return true;
      };
      publicStats().then((d) => {
        if (paint(d)) return;
        const retry = () => publicStats().then(paint);
        document.addEventListener("auto-repeat:status", retry, { once: true });
        setTimeout(retry, 6e3);
      });
      return node;
    }
    function footer() {
      const notes = el("button", { type: "button", class: "ar-version", onclick: () => {
        const layer = div("ar-confirm ar-notes");
        layer.append(div("ar-dialog ar-notesdlg", dialogX(layer), el("h2", {}, t(`Nouveautés de la version ${VERSION}`, `What's new in version ${VERSION}`)), releaseNotes(RELEASE)));
        layer.addEventListener("click", (e) => {
          if (e.target === layer) layer.remove();
        });
        (panel.closest(".ar-overlay") || panel).append(layer);
      } }, `v${VERSION} · ${t("Voir les nouveautés", "See what's new")}`);
      return div("ar-foot", notes, updateButton());
    }
    function updateRow() {
      const state = div("ar-muted");
      let checked = null;
      const render = () => {
        state.className = "ar-muted" + (latestRelease ? " ar-new" : checked === "latest" ? " ar-ok" : checked === "error" ? " ar-bad" : "");
        state.textContent = latestRelease ? isNewer(latestRelease.version, VERSION) ? t(`Nouvelle version ${latestRelease.version} disponible`, `New version ${latestRelease.version} available`) : t("Mise à jour disponible", "Update available") : checked === "latest" ? t(`✓ Tu es à jour (version ${VERSION})`, `✓ You're up to date (version ${VERSION})`) : checked === "error" ? t("Vérification impossible pour le moment, réessaie plus tard", "Could not check right now, please try again later") : `Version ${VERSION}`;
      };
      onUpdateState(render);
      const check = button(t("Vérifier", "Check"), () => busy(check, t("Vérification…", "Checking…"), async () => {
        checked = await lookForUpdate();
        render();
      }));
      return div("ar-box ar-entry", div("", el("h3", {}, t("Mises à jour", "Updates")), state), div("ar-actions", updateButton(), check));
    }
    function switchEntry(title, hint, key, onChange) {
      const read = () => key === "enabled" ? cfg.enabled() : key === "icon" ? cfg.icon() : cfg.remember();
      const on = read();
      const toggle = el("button", {
        type: "button",
        class: "ar-switch",
        role: "switch",
        "aria-checked": String(on),
        "aria-label": title,
        onclick: () => {
          const next = !read();
          store.set(key, next ? "1" : "0");
          onChange?.(next);
          emit();
          show();
        }
      }, el("i", {}));
      return div("ar-box ar-entry", div("", el("h3", {}, title), div("ar-muted", hint)), toggle);
    }
    function reportDialog(kind) {
      const bug = kind === "bug";
      const LIMIT = { title: 100, msg: 3e3, url: 7e3 };
      const osList = [["win11", "Windows 11"], ["win10", "Windows 10"], ["win", t("Windows (autre)", "Windows (other)")], ["mac", "macOS"], ["ubuntu", "Ubuntu"], ["debian", "Debian"], ["fedora", "Fedora"], ["arch", "Arch Linux"], ["mint", "Linux Mint"], ["manjaro", "Manjaro"], ["opensuse", "openSUSE"], ["pop", "Pop!_OS"], ["nixos", "NixOS"], ["linux", t("Linux (autre)", "Linux (other)")]];
      const where = [["menu", t("Menu", "Menu")], ["mini", "Mini-menu"], ["repeat", t("Répétition", "Repeat")], ["settings", t("Réglages", "Settings")], ["update", t("Mise à jour", "Update")], ["other", t("Autre", "Other")]];
      const freq = [["always", t("À chaque fois", "Every time")], ["sometimes", t("Parfois", "Sometimes")], ["once", t("Une seule fois", "Only once")]];
      const installs = [["market", "Marketplace"], ["manual", t("Manuelle", "Manual")], ["unknown", t("Je ne sais pas", "Not sure")]];
      const { manual, market } = installInfo();
      const found = {
        os: OS === "win" ? "win" : OS === "mac" ? "mac" : "linux",
        install: market ? "market" : manual ? "manual" : "unknown",
        spotify: String(window.Spicetify?.Platform?.version || "").trim(),
        spicetify: String(window.Spicetify?.Config?.version || "").trim()
      };
      const s = { title: "", msg: "", log: bug ? LOG.slice(-15).join("\n") : "", where: "", freq: "", os: "auto", install: "auto", spotify: found.spotify, spicetify: found.spicetify };
      const labelOf = (list, v) => Object.fromEntries(list)[v] || "";
      const clean = (x) => String(x || "").replace(/\r/g, "").trim();
      const osValue = () => s.os === "auto" ? found.os : s.os;
      const installValue = () => s.install === "auto" ? found.install : s.install;
      const message = () => {
        const rows = [["Extension", VERSION]];
        if (clean(s.spotify)) rows.push(["Spotify", clean(s.spotify)]);
        if (clean(s.spicetify)) rows.push(["Spicetify", clean(s.spicetify)]);
        rows.push(["System", labelOf(osList, osValue())], ["Install", { market: "Marketplace", manual: "Manual", unknown: "Not sure" }[installValue()]], ["Language", (LANGS.find(([c]) => c === lang) || [])[1] || lang]);
        if (bug) {
          rows.push(["Menu style", menuStyle() + (mcloudActive() ? ", mcloud theme detected" : "")], ["Appearance", appearance() + (envLight() ? ", Spotify looks light" : ", Spotify looks dark")], ["mcloud variables", (() => {
            try {
              const cs = getComputedStyle(document.documentElement);
              return ["--am-ink", "--am-accent", "--am-text", "--am-settings-window"].map((k) => k + (cs.getPropertyValue(k).trim() ? " ok" : " missing")).join(", ");
            } catch {
              return "unreadable";
            }
          })()], ["Stats link", !savedStatus()?.stats ? "no address" : "ping " + (netState.ping || "none") + ", public " + (netState.pub || "none")], ["Detected install", installInfo().market ? installInfo().manual ? "marketplace (manual file also present)" : "marketplace" : installInfo().manual ? "manual" : "none"], ["Marketplace keys", installInfo().keys.slice(0, 3).join(", ") || "none"], ["Enabled", cfg.enabled() ? "on" : "off"], ["Window", `${window.innerWidth}x${window.innerHeight}`], ["Loaded copies", ((window.autoRepeatCopies || []).map((c) => `${c.source} ${c.version}`).join(" + ") || SOURCE + " " + VERSION) + (window.autoRepeatTakeover ? " (took over: " + window.autoRepeatTakeover + ")" : "")]);
          const loc = String(window.Spicetify?.Locale?.getLocale?.() || navigator.language || "").trim();
          if (loc) rows.push(["Locale", loc]);
        }
        if (bug && s.where) rows.push(["Where", labelOf(where, s.where)]);
        if (bug && s.freq) rows.push(["Happens", labelOf(freq, s.freq)]);
        const consoleText = bug && clean(s.log) ? ["", "## Console", "```", clean(s.log).slice(-1500), "```"] : [];
        return [bug ? "## What happened" : "## Idea", clean(s.msg) || "_(no message)_", ...consoleText, "", "## Details", "| | |", "|---|---|", ...rows.map(([k, v]) => `| ${k} | ${v} |`), "", "_Sent from Auto Repeat_"].join("\n");
      };
      const issue = () => {
        const title = (bug ? "Bug: " : "Idea: ") + clean(s.title);
        const base = `${REPO_URL}/issues/new?labels=${bug ? "bug" : "enhancement"}&title=${encodeURIComponent(title)}`;
        const full = `${base}&body=${encodeURIComponent(message())}`;
        return full.length <= LIMIT.url ? { url: full, whole: true } : { url: `${base}&body=${encodeURIComponent("Paste the message copied from Auto Repeat here.")}`, whole: false };
      };
      const layer = div("ar-confirm");
      const preview = el("textarea", { class: "ar-rfield ar-rarea ar-rpreview", readonly: "", rows: 8 });
      const counter = el("small", { class: "ar-rcount" });
      const ready = () => !!(clean(s.title) && clean(s.msg));
      const send = el("a", { class: "ar-btn ar-primary", target: "_blank", rel: "noopener noreferrer", onclick: (e) => {
        if (!ready()) {
          e.preventDefault();
          return notify(t("Remplis le titre et le message d'abord.", "Fill in the title and the message first."), true);
        }
        if (!issue().whole) copyText(message(), t("Message copié : colle-le dans la page GitHub ✔", "Message copied: paste it into the GitHub page ✔"));
      } }, t("Ouvrir sur GitHub", "Open on GitHub"));
      const gated = [send];
      const sync = () => {
        counter.textContent = `${s.msg.length} / ${LIMIT.msg}`;
        preview.value = message();
        const ok = ready();
        gated.forEach((b) => {
          b.classList.toggle("ar-off", !ok);
          b.setAttribute("aria-disabled", String(!ok));
          b.title = ok ? "" : t("Remplis le titre et le message d'abord", "Fill in the title and the message first");
        });
        if (ok) send.href = issue().url;
        else send.removeAttribute("href");
      };
      const pick = (key, options, first) => {
        const node = el(
          "select",
          { class: "ar-rfield ar-rselect", onchange: (e) => {
            s[key] = e.target.value;
            sync();
          } },
          el("option", { value: first[0] }, first[1]),
          ...options.map(([v, text2]) => el("option", { value: v }, text2))
        );
        node.value = s[key];
        return node;
      };
      const text = (key, max, ph) => el("input", { type: "text", class: "ar-rfield", maxlength: max, placeholder: ph, oninput: (e) => {
        s[key] = e.target.value;
        sync();
      } });
      const versionField = (label, key, ph) => {
        const input = text(key, 40, ph);
        const locked = !!found[key];
        input.value = s[key];
        input.disabled = locked;
        return div("ar-rbox", el("label", {}, label, locked ? el("em", {}, t(" · détectée", " · detected")) : el("em", {}, t(" · optionnel", " · optional"))), input);
      };
      const area = el("textarea", { class: "ar-rfield ar-rarea", maxlength: LIMIT.msg, rows: 5, placeholder: bug ? t("Ce que tu as fait, ce que tu as vu, ce que tu attendais.", "What you did, what you saw, what you expected.") : t("Ce que tu aimerais voir, et pourquoi.", "What you would like to see, and why."), oninput: (e) => {
        s.msg = e.target.value;
        sync();
      } });
      const osSelect = pick("os", osList, ["auto", t("Détecté : ", "Detected: ") + labelOf(osList, found.os)]);
      const installSelect = pick("install", installs, ["auto", t("Détecté : ", "Detected: ") + labelOf(installs, found.install)]);
      const titleInput = text("title", LIMIT.title, bug ? t("Ex : le mini-menu ne s'ouvre pas", "E.g. the mini-menu does not open") : t("Ex : arrêter la répétition après un certain temps", "E.g. stop the repeat after a while"));
      try {
        navigator.userAgentData?.getHighEntropyValues(["platformVersion"]).then((h) => {
          if (OS !== "win") return;
          found.os = parseInt(h.platformVersion, 10) >= 13 ? "win11" : "win10";
          osSelect.firstChild.textContent = t("Détecté : ", "Detected: ") + labelOf(osList, found.os);
          sync();
        }).catch(() => {
        });
      } catch {
      }
      const box = div(
        "ar-dialog ar-rform",
        el("h2", {}, bug ? t("Signaler un bug", "Report a bug") : t("Proposer une idée", "Suggest an idea")),
        div("ar-muted", bug ? t("Remplis, puis ouvre GitHub : tout est déjà rangé pour toi.", "Fill it in, then open GitHub: everything is already organised for you.") : t("Décris ton idée, le reste est préparé pour toi.", "Describe your idea, the rest is prepared for you.")),
        div("ar-rbox", el("label", {}, t("Titre court", "Short title")), titleInput),
        div("ar-rbox", el("label", {}, t("Ton message", "Your message")), area, counter),
        bug ? div("ar-rtwin", div("ar-rbox", el("label", {}, t("Où ça arrive ?", "Where does it happen?")), pick("where", where, ["", t("Non précisé", "Not specified")])), div("ar-rbox", el("label", {}, t("Fréquence", "How often")), pick("freq", freq, ["", t("Non précisée", "Not specified")]))) : null,
        div("ar-rtwin", div("ar-rbox", el("label", {}, t("Ton système", "Your system")), osSelect), div("ar-rbox", el("label", {}, t("Installation de l'extension", "Extension install")), installSelect)),
        div("ar-rtwin", versionField("Spotify", "spotify", t("Ex : 1.2.60", "E.g. 1.2.60")), versionField("Spicetify", "spicetify", t("Ex : 2.40.0", "E.g. 2.40.0"))),
        bug ? div("ar-rbox", el("label", {}, t("Console / erreurs", "Console / errors"), el("em", {}, t(" · rempli automatiquement, modifiable", " · filled automatically, editable"))), el("textarea", { class: "ar-rfield ar-rarea ar-rlog", maxlength: 1500, rows: 4, spellcheck: "false", placeholder: t("Colle ici le texte de la console si tu l'as.", "Paste the console text here if you have it."), oninput: (e) => {
          s.log = e.target.value;
          sync();
        } }), el("details", { class: "ar-rprev" }, el("summary", {}, t("Comment copier la console de Spotify", "How to copy Spotify's console")), div("ar-muted ar-rnote", t(`1. Dans un terminal, lance : spicetify enable-devtools. 2. Dans Spotify, appuie sur ${OS === "mac" ? "Cmd+Option+I" : "Ctrl+Maj+I"}. 3. Onglet Console, refais l'action qui bloque, sélectionne les lignes rouges, copie, puis colle-les ci-dessus. Rien n'est enregistré en continu : seules les 40 dernières erreurs de l'extension sont gardées en mémoire.`, `1. In a terminal, run: spicetify enable-devtools. 2. In Spotify, press ${OS === "mac" ? "Cmd+Option+I" : "Ctrl+Shift+I"}. 3. Open the Console tab, redo the action that fails, select the red lines, copy, and paste them above. Nothing is recorded continuously: only the last 40 extension errors are kept in memory.`)))) : null,
        div("ar-muted ar-rnote", t(`Extension ${VERSION}. Les infos détectées sont verrouillées. Si une version n'a pas pu être lue, tu peux la saisir si tu la connais, sinon laisse vide.`, `Extension ${VERSION}. Detected info is locked. If a version could not be read, type it if you know it, otherwise leave it empty.`)),
        el("details", { class: "ar-rprev" }, el("summary", {}, t("Voir le message qui sera envoyé", "See the message that will be sent")), preview),
        div("ar-muted ar-rnote", t("Un compte GitHub gratuit est nécessaire. Sur la page GitHub, colle une capture d'écran avec Ctrl+V.", "A free GitHub account is needed. On the GitHub page, paste a screenshot with Ctrl+V.")),
        div(
          "ar-ractions",
          div("ar-rmain", send, (() => {
            const b = dialogButton(t("Copier le message", "Copy the message"), () => {
              if (!ready()) return notify(t("Remplis le titre et le message d'abord.", "Fill in the title and the message first."), true);
              copyText(message(), t("Message copié ✔", "Message copied ✔"));
            });
            gated.push(b);
            return b;
          })()),
          div("ar-rsub", div("ar-rhelp", t("Pas de compte GitHub ? ", "No GitHub account? "), link(t("Écris-moi sur X", "Message me on X"), AUTHOR_URL)))
        )
      );
      const logArea = box.querySelector(".ar-rlog");
      if (logArea) logArea.value = s.log;
      box.prepend(dialogX(layer));
      layer.append(box);
      sync();
      panel.closest(".ar-overlay").append(layer);
      return layer;
    }
    function themeDialog() {
      const host = uiFind(".ar-overlay");
      if (!host) return;
      uiFindAll(".ar-themedlg").forEach((x) => x.remove());
      const layer = div("ar-confirm ar-themedlg");
      const styles = [["auto", t("Automatique", "Automatic")], ["default", t("Par défaut", "Default")], ["mcloud", "mcloud"], ["modern", t("Moderne", "Modern")], ["soft", t("Doux", "Soft")]];
      const modes = [["auto", t("Auto", "Auto")], ["dark", t("Sombre", "Dark")], ["light", t("Clair", "Light")]];
      const seg2 = (list, value, pick, off) => div("ar-seg" + (list.length === 5 ? " ar-five" : "") + (off ? " off" : ""), ...list.map(([v, label]) => el("button", { type: "button", class: "ar-btn" + (v === value ? " ar-selected" : ""), "aria-pressed": String(v === value), ...off ? { disabled: "" } : {}, onclick: () => {
        if (v !== value) pick(v);
      } }, label)));
      const render = (instant) => {
        const box = div(
          "ar-dialog ar-themebox",
          dialogX(layer),
          el("h2", {}, t("Apparence", "Appearance")),
          div(
            "ar-box ar-tcol",
            el("h3", {}, t("Style du menu", "Menu style")),
            div("ar-muted", t("Automatique : le style mcloud s'applique seulement avec le thème mcloud installé.", "Automatic: the mcloud style applies only when the mcloud theme is installed.")),
            seg2(styles, menuStyle(), (v) => {
              store.set("menustyle", v);
              syncTheme();
              render(true);
            })
          ),
          div(
            "ar-box ar-tcol",
            el("h3", {}, t("Mode clair ou sombre", "Light or dark mode")),
            div("ar-muted", t("Automatique : suit le thème clair ou sombre de Spotify, ou celui de mcloud.", "Automatic: follows the light or dark look of Spotify, or of mcloud.")),
            seg2(modes, appearance(), (v) => {
              store.set("appearance", v);
              syncTheme();
              render(true);
            })
          )
        );
        if (instant) layer.classList.add("ar-instant");
        layer.replaceChildren(box);
      };
      render(false);
      host.append(layer);
    }
    function iconLegend() {
      const item = (mode, count, clock, label, done = 0) => div(
        "ar-legitem",
        (() => {
          const n = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          n.setAttribute("viewBox", "0 0 24 24");
          n.setAttribute("class", "ar-legicon");
          n.innerHTML = iconMarkup(mode, count, clock, done);
          return n;
        })(),
        el("span", {}, label)
      );
      return div(
        "ar-box ar-legend",
        item(MODE_OFF, 0, false, t("Désactivée", "Off")),
        item(MODE_ALL, 0, false, t("Toute la liste", "Whole list")),
        item(MODE_ONE, 0, false, t("Titre en boucle", "Song on loop")),
        item(MODE_ONE, 3, false, t("3 écoutes", "3 plays"), 1),
        item(MODE_ONE, 0, true, t("Arrêt auto", "Auto-stop")),
        item(MODE_ONE, 12, true, t("12 écoutes + arrêt", "12 plays + stop"), 5)
      );
    }
    function settings() {
      const on = cfg.enabled();
      const master = switchEntry(
        on ? t("Auto Repeat est activé", "Auto Repeat is on") : t("Auto Repeat est désactivé", "Auto Repeat is off"),
        on ? t("Le bouton répétition de Spotify ouvre le mini-menu et ta répétition est gardée d'un titre à l'autre.", "Spotify's repeat button opens the mini-menu and your repeat follows you from song to song.") : t("Le bouton répétition de Spotify fonctionne comme d'habitude, rien n'est modifié.", "Spotify's repeat button works as usual, nothing is changed."),
        "enabled",
        (next) => {
          if (next) {
            want = lastSeen = readRepeat();
            resetLoop();
            armTimer();
          }
        }
      );
      master.classList.add("ar-master");
      const info = div(
        "ar-box ar-info",
        el("h3", {}, t("Options de répétition", "Repeat options")),
        div("ar-muted", t("Toutes les options de répétition sont dans le mini-menu : clique sur le bouton répétition de Spotify, dans la barre du lecteur.", "All repeat options are in the mini-menu: click Spotify's repeat button in the player bar."))
      );
      const language = dropdown(t("Langue", "Language"), LANGS, lang, (code) => {
        lang = code;
        store.set("lang", code);
        openDashboard(null, "settings", { instant: true, scroll: body.scrollTop });
      });
      const languageBox = div("ar-box ar-entry ar-over", div("", el("h3", {}, t("Langue", "Language"))), language);
      languageBox.style.zIndex = "14";
      const rest = div(
        "ar-rstack" + (on ? "" : " ar-off"),
        switchEntry(
          t("Icône personnalisée sur le bouton", "Custom icon on the button"),
          t("Remplace l'icône répétition de Spotify par une icône qui montre ton réglage d'un coup d'œil.", "Replaces Spotify's repeat icon with one that shows your setting at a glance."),
          "icon"
        ),
        iconLegend(),
        switchEntry(t("Se souvenir au démarrage", "Remember at startup"), t("Remet ton dernier mode de répétition quand Spotify démarre.", "Puts your last repeat mode back when Spotify starts."), "remember")
      );
      if (!on) rest.querySelectorAll("button").forEach((b) => b.disabled = true);
      return [
        master,
        info,
        rest,
        languageBox,
        updateRow(),
        div(
          "ar-box ar-entry",
          div("", el("h3", {}, t("Soutenir le projet", "Support the project")), div("ar-muted", t("Gratuit et sans pub. Si l'extension te plaît, un petit café fait plaisir.", "Free and ad-free. If you enjoy it, a small coffee is appreciated."))),
          link(t("Offrir un café", "Buy me a coffee"), SUPPORT_URL)
        ),
        div(
          "ar-box ar-others ar-spaced",
          div(
            "ar-entry",
            div("", el("h3", {}, t("Mes autres extensions", "My other extensions")), div("ar-muted", t("D'autres extensions Spicetify du même développeur.", "More Spicetify extensions from the same developer."))),
            button(othersOpen ? t("Masquer", "Hide") : t("Voir", "Show"), () => {
              othersOpen = !othersOpen;
              show();
            })
          ),
          othersOpen ? div("ar-otherlist", ...OTHER_EXTENSIONS.map((x) => div(
            "ar-other",
            el("img", { class: "ar-otherimg", src: x.image, alt: "", width: 72, height: 72 }),
            div(
              "ar-othertext",
              el("button", { type: "button", class: "ar-othername", title: t("Ouvrir le Marketplace et afficher les extensions de justttapo", "Open the Marketplace and show justttapo's extensions"), onclick: () => openMarketplace(x.search) }, x.name),
              div("ar-muted", t(x.desc[0], x.desc[1])),
              link("GitHub", x.github)
            )
          ))) : null
        ),
        div(
          "ar-box ar-about",
          el("h3", {}, "Auto Repeat"),
          div("ar-muted", t("Développé par ", "Developed by "), link(`${AUTHOR} (x.com)`, AUTHOR_URL)),
          div("ar-row", link("GitHub", REPO_URL), link("X / Twitter", AUTHOR_URL)),
          div("ar-row", button(t("Signaler un bug", "Report a bug"), () => reportDialog("bug")), button(t("Proposer une idée", "Suggest an idea"), () => reportDialog("idea"))),
          div("ar-muted ar-rnote", t("Un formulaire prépare un message rangé avec tes versions et ton système, à envoyer sur GitHub.", "A form prepares a tidy message with your versions and system, to send on GitHub."))
        )
      ];
    }
    function show() {
      body.replaceChildren(...settings());
    }
    const statusBox = div("ar-noticebox");
    const paintStatus = () => statusBox.replaceChildren(...noticeBar(paintStatus));
    paintStatus();
    document.addEventListener("auto-repeat:status", paintStatus);
    const panel = div(
      "ar-panel",
      div("ar-head", div("ar-titlebox", el("h1", {}, "Auto Repeat"), liveBadge()), div(
        "ar-headbtns",
        el("button", { type: "button", class: "ar-btn ar-bugbtn", title: t("Apparence", "Appearance"), "aria-label": t("Apparence", "Appearance"), onclick: () => themeDialog() }, icon("palette", "currentColor")),
        el("button", { type: "button", class: "ar-btn ar-bugbtn", title: t("Proposer une idée", "Suggest an idea"), "aria-label": t("Proposer une idée", "Suggest an idea"), onclick: () => reportDialog("idea") }, icon("idea", "currentColor")),
        el("button", { type: "button", class: "ar-btn ar-bugbtn", title: t("Signaler un bug", "Report a bug"), "aria-label": t("Signaler un bug", "Report a bug"), onclick: () => reportDialog("bug") }, icon("bug", "currentColor")),
        button(t("Fermer", "Close"), () => closeCurrent?.())
      )),
      statusBox,
      body,
      footer()
    );
    show();
    openOverlay(panel, null, () => {
      listeners.forEach(([name, fn]) => document.removeEventListener(name, fn));
      document.removeEventListener("auto-repeat:status", paintStatus);
    }, { instant: !!opts.instant });
    if (opts.scroll) body.scrollTop = opts.scroll;
    lookForUpdate();
    if (opts.report) reportDialog(opts.report);
  }
  async function openSetup(step = 0) {
    const body = div("ar-dialog ar-setup");
    const dots = () => div("ar-steps", [0, 1].map((i) => el("i", { class: i === step ? "on" : "" })));
    function render() {
      let content;
      if (step === 0) {
        const choice = (code, label) => {
          const b = dialogButton(label, () => {
            lang = code;
            store.set("lang", code);
            render();
          }, lang === code ? "ar-selected" : "");
          b.setAttribute("aria-pressed", String(lang === code));
          return b;
        };
        content = [
          logo(),
          el("h2", {}, t("Bienvenue dans Auto Repeat", "Welcome to Auto Repeat")),
          div("ar-muted", t("Choisis ta langue", "Choose your language")),
          div("ar-actions center ar-langs", LANGS.map(([code, label]) => choice(code, label))),
          div("ar-actions center", dialogButton(t("Continuer", "Continue"), () => {
            store.set("lang", lang);
            step = 1;
            render();
          }, "ar-primary"))
        ];
      } else {
        content = [
          logo(),
          el("h2", {}, t("C'est prêt", "You're all set")),
          div("ar-muted", t("Clique sur le bouton répétition dans la barre du lecteur : un mini-menu s'ouvre. Choisis un mode et il te suit d'un titre à l'autre, même quand tu passes.", "Click the repeat button in the player bar: a mini-menu opens. Pick a mode and it follows you from song to song, even when you skip.")),
          div("ar-muted", t("Les réglages généraux sont dans le menu rond en haut de Spotify.", "General settings are in the round menu at the top of Spotify.")),
          div("ar-actions center", dialogButton(t("Terminer", "Finish"), () => {
            store.set("setup", "1");
            store.set("version", VERSION);
            closeCurrent?.();
          }, "ar-primary"))
        ];
      }
      body.replaceChildren(...[...content, dots()].filter(Boolean));
    }
    render();
    openOverlay(body, null, null, { locked: true });
  }
  async function startupCheck() {
    if (suspended) return;
    if (!store.get("setup")) return openSetup();
  }
  const FIT_SELECTOR = ".ar-btn,.ar-pill,.ar-fieldhead h3,.ar-legitem span,.ar-link";
  function fitAll(root) {
    root.querySelectorAll(FIT_SELECTOR).forEach((node) => {
      if (node.closest(".ar-numwrap")) return;
      node.style.fontSize = "";
      if (!node.clientWidth) return;
      const cs = getComputedStyle(node);
      const base = parseFloat(cs.fontSize) || 14;
      const room = node.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
      const range = document.createRange();
      range.selectNodeContents(node);
      const need = () => range.getBoundingClientRect().width;
      let size = base;
      while (need() > room && size > base * 0.68) {
        size -= 0.5;
        node.style.fontSize = size + "px";
      }
    });
  }
  function watchFit(box) {
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        fitAll(box);
      });
    }).observe(box, { childList: true, subtree: true });
  }
  function addButton() {
    if (suspended) return;
    const gen = ++mountGen;
    if (!S.Topbar?.Button || !S.showNotification) return setTimeout(addButton, 500);
    const open = () => openDashboard().catch((e) => {
      log.error(e);
      notify("Auto Repeat: " + e.message, true);
    });
    const html = '<span class="ar-top">' + LOGO + "</span>";
    const top = new S.Topbar.Button("Auto Repeat", html, open, false);
    top.element?.classList.add("ar-topbar");
    ownTop = top;
    syncTheme();
    watchTheme();
    const rescue = () => {
      if (suspended || gen !== mountGen || !S.Menu?.Item) return;
      try {
        window.autoRepeatMenu?.deregister?.();
        const item = new S.Menu.Item("Auto Repeat", false, () => open(), '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>');
        item.register();
        window.autoRepeatMenu = item;
      } catch (e) {
        log.warn("menu", e);
      }
    };
    rescue();
    setTimeout(rescue, 4e3);
    [3e3, 9e3, 2e4].forEach((ms) => setTimeout(restoreCaption, ms));
    const paintDot = () => top.element?.classList.toggle("ar-has-update", Boolean(store.get("available")) && !suspended);
    document.addEventListener("auto-repeat:update", paintDot);
    paintDot();
    const hideOthers = () => {
      if (!suspended && gen === mountGen && window.autoRepeatTakeover) document.querySelectorAll(".ar-topbar").forEach((x) => {
        if (x !== top.element) x.style.display = "none";
      });
    };
    [300, 1200, 3500].forEach((ms) => setTimeout(hideOthers, ms));
    let missing = 0;
    const shown = () => {
      const el2 = top.element;
      if (!el2?.isConnected) return false;
      const r = el2.getBoundingClientRect();
      if (r.width < 8 || r.height < 8 || r.bottom < 0 || r.top > 90 || r.right > innerWidth + 2) return false;
      const cs = getComputedStyle(el2);
      return cs.display !== "none" && cs.visibility !== "hidden";
    };
    const rehome = () => {
      const el2 = top.element;
      const lead = document.querySelector("#global-nav-bar .am-toolbar-leading");
      if (el2?.isConnected && lead && el2.parentElement !== lead) lead.append(el2);
    };
    const rebuild = () => {
      if (suspended || gen !== mountGen) return;
      try {
        top.deleteButton?.();
        const again = new S.Topbar.Button("Auto Repeat", html, open, false);
        again.element?.classList.add("ar-topbar");
        top.element = again.element;
        ownTop = top;
        paintDot();
        syncTheme();
        rehome();
      } catch (e) {
        log.warn("button", e);
      }
    };
    const watch = () => {
      if (suspended || gen !== mountGen) return;
      if (!top.element?.isConnected) {
        missing++;
        if (missing >= 2) {
          missing = 0;
          rebuild();
        }
      } else if (!shown()) {
        missing++;
        rehome();
        if (missing >= 3) {
          missing = 0;
          rebuild();
        }
      } else missing = 0;
      const all = [...document.querySelectorAll(".ar-topbar")];
      if (all.length < 2) return;
      all.forEach((x) => {
        if (x !== top.element && !window.autoRepeatTakeover) x.remove();
      });
    };
    [1500, 4e3, 9e3, 18e3].forEach((ms) => setTimeout(watch, ms));
    setInterval(watch, 6e3);
    const align = () => {
      const me = top.element;
      if (!me?.isConnected) return;
      const sib = [me.previousElementSibling, me.nextElementSibling].find((x) => x && x.getBoundingClientRect().height > 8);
      if (!sib) return;
      me.style.top = "0px";
      const a = me.getBoundingClientRect(), b = sib.getBoundingClientRect();
      const delta = Math.round(b.top + b.height / 2 - (a.top + a.height / 2));
      if (delta) me.style.top = delta + "px";
    };
    [300, 1200, 3500].forEach((ms) => setTimeout(align, ms));
    window.addEventListener("resize", align);
    setTimeout(() => {
      if (store.get("setup")) lookForUpdate().then((state) => {
        if (state === "available" && closeCurrent) announceUpdate();
      }).catch(() => {
      });
    }, 6e3);
    setTimeout(async () => {
      await startupCheck().catch((e) => log.warn("[AutoRepeat] startup check", e));
      const next = async () => {
        if (closeCurrent) return setTimeout(next, 3e3);
        await showWhatsNew().catch((e) => log.warn("[AutoRepeat] release notes", e));
        if (closeCurrent) return setTimeout(next, 3e3);
        if (shownNotes) return;
        await checkForUpdate();
      };
      next();
    }, 2500);
  }
  try {
    startEngine();
  } catch (e) {
    log.warn("[AutoRepeat] engine", e);
    setTimeout(() => {
      try {
        startEngine();
      } catch (e2) {
        log.warn("[AutoRepeat] engine retry", e2);
      }
    }, 3e3);
  }
  addButton();
  ownApi = { version: VERSION, build: BUILD, source: SOURCE, open: openDashboard, aware: true, caps: 2, suspend: suspendSelf };
  window.AutoRepeat = ownApi;
  window.autoRepeatBeat = Date.now();
  setInterval(() => {
    if (!suspended) window.autoRepeatBeat = Date.now();
  }, 3e3);
  try {
    localStorage.removeItem(BOOT_KEY_EARLY);
  } catch {
  }
})();

