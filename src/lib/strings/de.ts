import type { RefusalCode } from "@/lib/domain/refusals";
import type { Obligation } from "@/lib/domain/types";

/**
 * Every user-facing string of Mieter Buddy, in one place, organised by
 * screen (interface-language/spec.md, C71, C76). German throughout, in a
 * register that uses neither *Sie* nor *du*: instructions are
 * imperatives or noun phrases.
 *
 * Rules for this file:
 * - Each sentence is held whole. A string that varies by count or
 *   state is a function choosing between whole sentences; numbers and
 *   names are inserted, never grammatical fragments.
 * - The playbook's step labels and hints and the rule set's labels are
 *   versioned content and live in `src/lib/rules/data/`, not here --
 *   their version must name their wording. They follow the same rules.
 * - Exceptions to the neutral register: none so far. Any legal wording
 *   that cannot avoid a form of address is recorded beside its string.
 */

export const de = {
  meta: {
    title: "Digitale Miet-Akte",
    description:
      "Einen Wohnungsmangel festhalten, während er passiert – und der Beratung eine Fallakte geben, die ohne Installation lesbar ist.",
  },

  common: {
    cancel: "Abbrechen",
    confirm: "Bestätigen",
    genericError: "Das hat nicht geklappt. Bitte erneut versuchen.",
    networkRequired: "Die Digitale Miet-Akte braucht eine Internetverbindung – zum Laden und zum Koppeln des Geräts.",
  },

  storageGuard: {
    unavailable:
      "Diese Anwendung braucht lokalen Speicher, der in diesem Browser nicht verfügbar ist – häufig eine Folge des privaten Modus. Im normalen Modus oder in einem anderen Browser erneut öffnen.",
  },

  /**
   * The landing page of a demo-only deployment (demo-only-presentation).
   * Draft wording, for the project owner to finalise.
   */
  landing: {
    tagline: "Einen Wohnungsmangel festhalten, während er passiert.",
    description:
      "Die Demo zeigt an einem erfundenen Schimmelfall, wie Messungen, Lüften, Fotos und Nachrichten Tag für Tag festgehalten werden, welche Schritte fällig sind und wie daraus eine Fallakte für die Beratung entsteht. Alles bleibt in diesem Browser.",
    start: "Demo ansehen",
  },

  signIn: {
    heading: "Gerät koppeln",
    intro:
      "Zur Verwendung der App muss das Gerät mit einer E-Mail-Adresse gekoppelt werden. Es gibt kein Konto und kein Passwort, und nichts vom Fall verlässt dieses Gerät – außer in einer selbst exportierten Fallakte.",
    emailLabel: "E-Mail-Adresse",
    emailMissing: "Eine E-Mail-Adresse angeben, an die der Code gehen soll.",
    emailInvalid: "Diese E-Mail-Adresse sieht nicht richtig aus. Bitte prüfen.",
    sendCode: "Code senden",
    codeLabel: "Code aus der E-Mail",
    confirmCode: "Gerät koppeln",
    codeSendFailed: "Der Code konnte nicht gesendet werden. Bitte später erneut versuchen.",
    codeInvalid: "Der Code ist ungültig oder abgelaufen.",
    /** Shown by this screen's own count; the server never says a code is locked. */
    codeLocked: "Zu viele Fehlversuche. Dieser Code ist gesperrt – bitte einen neuen Code anfordern.",
    /** The per-IP limit in the hosting firewall, answered before the service runs. */
    tooManyRequests: "Zu viele Anfragen. Bitte in einigen Minuten erneut versuchen.",
    newCode: "Neuen Code anfordern",
    newCodeSent: "Ein neuer Code wurde gesendet.",
    newCodeIn: (seconds: number) =>
      seconds === 1
        ? "Ein neuer Code kann in 1 Sekunde angefordert werden."
        : `Ein neuer Code kann in ${seconds} Sekunden angefordert werden.`,
    reminderQuestion: "Tägliche Erinnerung per E-Mail erhalten?",
    reminderExplanation:
      "Eine kurze Mail pro Tag, für alle gleich. Freiwillig und jederzeit abbestellbar – die Kopplung funktioniert auch ohne.",
    reminderYes: "Ja, täglich erinnern",
    reminderNo: "Nein, danke",
  },

  home: {
    today: "Heute",
    defectTypes: {
      damp_mould: "Feuchtigkeit / Schimmel",
      heating: "Heizung (bald verfügbar)",
      noise: "Lärm (bald verfügbar)",
      water_leak: "Wasserschaden (bald verfügbar)",
      other: "Sonstiges (bald verfügbar)",
    },
    caseNameLabel: "Name des Falls",
    defectTypeLegend: "Art des Mangels",
    locationLabel: "Wo in der Wohnung?",
    noticedOnLabel: "Wann bemerkt?",
    startCase: "Fall anlegen",
    or: "oder",
    caseCreateFailed: "Der Fall konnte nicht angelegt werden.",
    entryCount: (count: number) => (count === 1 ? "1 Eintrag" : `${count} Einträge`),
    fileBehind: (entries: number, days: number) => {
      if (days === 0) {
        return entries === 1
          ? "Die Fallakte ist 1 Eintrag hinter der Arbeitskopie zurück."
          : `Die Fallakte ist ${entries} Einträge hinter der Arbeitskopie zurück.`;
      }
      if (entries === 1 && days === 1) return "Die Fallakte ist 1 Eintrag und 1 Tag hinter der Arbeitskopie zurück.";
      if (entries === 1) return `Die Fallakte ist 1 Eintrag und ${days} Tage hinter der Arbeitskopie zurück.`;
      if (days === 1) return `Die Fallakte ist ${entries} Einträge und 1 Tag hinter der Arbeitskopie zurück.`;
      return `Die Fallakte ist ${entries} Einträge und ${days} Tage hinter der Arbeitskopie zurück.`;
    },
    fileCurrent: "Die Fallakte ist auf dem aktuellen Stand.",
    storageWarning:
      "Der Speicher dieses Geräts nähert sich seinem Limit (150 MB von 200 MB). Die Fallakte bald exportieren, damit nichts verloren geht.",
    clockWarning:
      "Die Geräteuhr sprang während dieses Falls zurück. Einzelne Zeitstempel können dadurch nicht mehr zuverlässig sein.",
    versionNotBundled: (version: string) =>
      `Dieser Fall wurde mit der Regelwerk- oder Checklisten-Version ${version} angelegt, die diese Version der App nicht mehr enthält. Er kann hier nicht fortgeführt werden; die bereits exportierte Fallakte bleibt lesbar.`,
    addEntry: "Eintrag hinzufügen",
    startNewCase: "Neuen Fall starten",
    replaceWarning: (caseName: string) =>
      `Der aktuelle Fall „${caseName}“ wird ersetzt und ist danach nicht mehr in der App.`,
    replace: "Ersetzen",

    forgetDevice: "Dieses Gerät vergessen",
    forgetExplanation:
      "Löscht die Arbeitskopie auf diesem Gerät und die Kopplung, unwiderruflich. Eine exportierte Fallakte bleibt unberührt – sie liegt im eigenen Speicher, und diese App kann sie nicht erreichen. Die beim Anbieter gespeicherte E-Mail-Adresse bleibt ebenfalls unberührt; dafür gibt es „Adresse löschen und abmelden“.",
    forgetConfirmWord: "VERGESSEN",
    forgetConfirmPrompt: "Zum Bestätigen VERGESSEN eingeben:",
    forgetConfirm: "Gerät endgültig vergessen",

    eraseAddress: "Adresse löschen und abmelden",
    eraseExplanation:
      "Löscht die beim Anbieter gespeicherte E-Mail-Adresse, beendet tägliche Erinnerungen und hebt die Kopplung auf. Der Fall auf diesem Gerät bleibt unberührt und kann weiterhin exportiert werden.",
    eraseConfirmWord: "LÖSCHEN",
    eraseConfirmPrompt: "Zum Bestätigen LÖSCHEN eingeben:",
    eraseConfirm: "Adresse endgültig löschen",
    eraseFailed:
      "Die Adresse konnte nicht gelöscht werden. Dafür wird eine Internetverbindung gebraucht; bitte erneut versuchen.",
  },

  dueList: {
    nothingDue: "Nichts fällig.",
    states: {
      elapsed: "überfällig",
      open: "offen",
      done: "erledigt",
      dismissed: "nicht zutreffend",
    } satisfies Record<Obligation["state"], string>,
    dueOn: (date: string) => `fällig am ${date}`,
    act: "Erledigen",
    notApplicable: "Trifft nicht zu",
    dismissReasonLabel: "Warum trifft dieser Schritt nicht zu?",
    ruleSetVersion: (version: string) => `Regelwerk-Version: ${version}`,
    basis: (basis: string) => `Grundlage: ${basis}`,
    note: (note: string) => `Hinweis: ${note}`,
    dismissedReason: (reason: string) => `Begründung: ${reason}`,
    dismissFailed: "Konnte nicht als nicht zutreffend markiert werden.",
    tally: (recorded: number, expected: number, gaps: number) => {
      if (gaps === 0) return `erfasst ${recorded} von ${expected} · keine Lücke`;
      if (gaps === 1) return `erfasst ${recorded} von ${expected} · 1 Lücke`;
      return `erfasst ${recorded} von ${expected} · ${gaps} Lücken`;
    },
    // Read after the card's own label, state and date, as the rest of
    // the toggle's accessible name.
    cardOpen: "Hinweis und Aktionen anzeigen",
    cardClose: "Hinweis und Aktionen ausblenden",
    historyShow: "Verlauf anzeigen",
    historyHide: "Verlauf ausblenden",
    occurrenceRecorded: (dateTime: string) => `${dateTime} – erfasst`,
    occurrenceMissed: (dateTime: string) => `${dateTime} – nicht erfasst`,
    occurrenceCurrentOpen: (dateTime: string) => `${dateTime} – aktuell, noch offen`,
    occurrenceCurrentRecorded: (dateTime: string) => `${dateTime} – aktuell, erfasst`,
  },

  /**
   * The demo (C75). The disclaimer was shortened by demo-only-presentation:
   * one short sentence per statement demo-mode/spec.md requires, keyed by
   * that statement, so each can be reworded on its own. Draft wording, for
   * the project owner to finalise; the liability sentence is the signed-off
   * one, unchanged. Legally unreviewed (R46).
   */
  demo: {
    button: "Demo ansehen",
    buttonHint: "Die ganze App an einem erfundenen Fall ausprobieren – ohne Kopplung.",
    disclaimer: {
      title: "Demo mit einem erfundenen Fall",
      intro: "Diese Demo zeigt die Digitale Miet-Akte an einem erfundenen Schimmelfall.",
      pointsHeading: "Vor dem Start",
      points: {
        fictional: "Personen, Adresse und Einträge sind frei erfunden.",
        notChecked: "Keine Rechtsberatung: Die angezeigten Termine hat niemand rechtlich geprüft.",
        ownPrompt: "Die drei Tage für die Mängelanzeige sind eine Vorgabe der App, keine gesetzliche Frist.",
        notEvidence: "Kein Beweismittel: Die Einträge sind nicht fälschungssicher und nicht überprüfbar.",
        noPromise: "Für Richtigkeit, Verfügbarkeit oder Eignung wird nichts zugesagt.",
        staysInBrowser: "Alles bleibt in diesem Browser und wird mit dem Schließen des Tabs gelöscht.",
        demoFile: "Eine exportierte Demo-Fallakte lässt sich nicht als echter Fall öffnen.",
        notForRealDefect: "Für einen echten Mangel ist die Demo nicht gedacht.",
      },
      /** Only where the deployment offers pairing (demo-mode/spec.md). */
      pairing: "Dafür das Gerät koppeln – Einträge in der Demo gehen verloren.",
      liabilityHeading: "Haftung",
      liability:
        "Die Demo wird unentgeltlich bereitgestellt. Gehaftet wird nur für Vorsatz und grobe Fahrlässigkeit sowie nach zwingenden gesetzlichen Vorschriften, insbesondere bei Verletzung von Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz.",
      start: "Verstanden – Demo starten",
      back: "Zurück",
    },
    banner: "Demo · erfundener Fall",
    end: "Demo beenden",
    preparing: "Die Demo wird vorbereitet …",
    cannotKeep: "In der Demo lässt sich kein eigener Fall anlegen oder öffnen.",
    /** Only where the deployment offers pairing (demo-mode/spec.md). */
    pairingHint: "Für einen echten Mangel: Demo beenden und dieses Gerät koppeln.",
  },

  /** The overview of days on the home screen, the day sheet and the entry view (C78). */
  overview: {
    heading: "Überblick",
    olderWeeks: "Ältere Wochen",
    newerWeeks: "Neuere Wochen",
    weekdays: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
    legend: "✓ alles erfasst · ◐ teilweise · ✗ nichts erfasst · • Eintrag",
    /** A square's accessible name: whole sentences for every count. */
    dayName: (day: string, recorded: number, due: number, entries: number) => {
      if (due === 0) {
        if (entries === 0) return `${day}: nichts fällig`;
        return entries === 1 ? `${day}: nichts fällig, 1 Eintrag` : `${day}: nichts fällig, ${entries} Einträge`;
      }
      if (entries === 0) return `${day}: ${recorded} von ${due} erfasst`;
      return entries === 1
        ? `${day}: ${recorded} von ${due} erfasst, 1 Eintrag`
        : `${day}: ${recorded} von ${due} erfasst, ${entries} Einträge`;
    },
    outside: (day: string) => `${day}: außerhalb des Falls`,
    sheetClose: "Schließen",
    sheetDue: "An diesem Tag fällig",
    sheetEntries: "Einträge an diesem Tag",
    sheetNone: "Keine.",
    dueRecorded: (time: string, label: string) => `${time} · ${label} – erfasst`,
    dueMissed: (time: string, label: string) => `${time} · ${label} – nicht erfasst`,
    dueOpen: (time: string, label: string) => `${time} · ${label} – noch offen`,
    typeInRoom: (type: string, room: string) => `${type} · ${room}`,
    entryItem: (time: string, type: string, opening: string) =>
      opening ? `${time} · ${type} · ${opening}` : `${time} · ${type}`,
  },

  entryView: {
    back: "Zurück",
    notFound: "Dieser Eintrag ist auf diesem Gerät nicht vorhanden.",
    occurredAt: (dateTime: string) => `Geschehen am ${dateTime}`,
    recordedAt: (dateTime: string) => `Aufgezeichnet am ${dateTime}`,
    corrects: (dateTime: string) => `Korrigiert den Eintrag vom ${dateTime}`,
    correctedBy: (dateTime: string) => `Korrigiert durch den Eintrag vom ${dateTime}`,
    photoAlt: "Foto zu diesem Eintrag",
  },

  entryForm: {
    typeLegend: "Eintragsart",
    types: {
      measurement: "Messung",
      ventilation: "Lüften",
      photo: "Foto",
      incoming: "Eingehende Nachricht",
      outgoing: "Ausgehende Nachricht",
      note: "Notiz",
      correction: "Korrektur",
    },
    occurredAtLabel: "Wann geschehen?",
    textLabel: "Was ist passiert?",
    roomLabel: "Raum",
    temperatureLabel: "Temperatur (°C)",
    humidityLabel: "Luftfeuchtigkeit (%)",
    durationLabel: "Dauer (Minuten)",
    counterpartyLabel: "Gegenstelle",
    counterpartyHintIncoming: "Wer hat die Nachricht geschickt?",
    counterpartyHintOutgoing: "An wen ging die Nachricht?",
    correctionPickerLabel: "Welcher Eintrag wird korrigiert?",
    correctionPickerEmpty: "Noch keine Einträge vorhanden.",
    correctionPickerItem: (date: string, type: string, opening: string) =>
      opening ? `${date} · ${type} · ${opening}` : `${date} · ${type}`,
    filesLabelPhoto: "Foto",
    filesLabelDocuments: "Foto, PDF oder E-Mail (optional)",
    // When a change of type drops chosen files the new type does not take.
    filesRemoved: (count: number, type: string, imagesOnly: boolean) =>
      `${count === 1 ? "1 Datei" : `${count} Dateien`} entfernt – ${type} ${imagesOnly ? "nimmt nur Bilder" : "nimmt keine Dateien"}.`,
    chooseFiles: "Dateien auswählen",
    filesReady: (count: number) =>
      count === 1 ? "1 Datei bereit zum Speichern" : `${count} Dateien bereit zum Speichern`,
    caseFileSizeWarning: "Die Fallakte würde 50 MB überschreiten. Große Dateien machen sie unhandlich.",
    fileProcessingFailed: "Die Datei konnte nicht verarbeitet werden.",
    followUpLabel: "Wiedervorlage (optional)",
    save: "Speichern",
    saveFailed: "Der Eintrag konnte nicht gespeichert werden.",
    quotaExceeded:
      "Der Speicher ist voll. Nichts wurde gespeichert. Eine der ausgewählten Dateien entfernen und erneut versuchen – oder die Fallakte exportieren und danach mit „Dieses Gerät vergessen“ die Arbeitskopie leeren.",
  },

  notices: {
    attachment:
      "Bilder werden verkleinert und ihre Metadaten nicht erhalten. Dieser Eintrag ist nicht fälschungssicher und kein Nachweis.",
  },

  caseFileActions: {
    export: "Fallakte exportieren",
    exportFailed: "Der Export ist fehlgeschlagen.",
    pickerDescription: "Fallakte",
    open: "Fallakte öffnen",
    openFailed: "Die Datei konnte nicht geöffnet werden.",
    replaceHeading: "Die aktuelle Arbeitskopie würde ersetzt:",
    current: (name: string, entries: string, lastEntry: string | undefined) =>
      lastEntry ? `Aktuell: ${name} – ${entries}, zuletzt ${lastEntry}` : `Aktuell: ${name} – ${entries}`,
    fromFile: (name: string, entries: string) => `Datei: ${name} – ${entries}`,
    openAndReplace: "Datei öffnen und ersetzen",
  },

  /** The exported case file's rendered body, read by an adviser. */
  caseFile: {
    noticedOn: (location: string, date: string) => `${location} – bemerkt am ${date}`,
    noticeMetadata: "Bilder in dieser Fallakte wurden verkleinert; ihre Metadaten wurden nicht erhalten.",
    noticeNotVerifiable:
      "Diese Datei ist in sich vollständig, aber nicht kryptografisch überprüfbar: eine Dokumentation, nicht fälschungssicher und kein Beweis.",
    noticeNoAssurances: "Die angezeigten Fristen wurden nicht anwaltlich geprüft. Es werden keine Zusagen gemacht.",
    noticeClock:
      "Die Geräteuhr sprang während dieses Falls zurück. Einzelne Zeitstempel können dadurch nicht mehr zuverlässig sein.",
    elapsedHeading: "Fristen bereits verstrichen",
    otherHeading: "Offene und erledigte Fristen",
    entriesHeading: "Einträge",
    none: "Keine.",
    recordedLater: (days: number) =>
      days === 1 ? "aufgezeichnet 1 Tag später" : `aufgezeichnet ${days} Tage später`,
    recordedAt: (dateTime: string) => `aufgezeichnet am ${dateTime}`,
    corrects: (opening: string, dateTime: string) => `Korrigiert: „${opening}“ (${dateTime})`,
    correctedBy: (dateTime: string) => `Korrigiert durch den Eintrag vom ${dateTime}`,
    measurement: (room: string, temperature: string, humidity: string) =>
      `${room}: ${temperature} °C, ${humidity} % Luftfeuchtigkeit`,
    /** A photograph's room (photo-room). */
    photoRoom: (room: string) => `Raum: ${room}`,
    ventilation: (room: string, minutes: number) =>
      minutes === 1 ? `${room}: 1 Minute gelüftet` : `${room}: ${minutes} Minuten gelüftet`,
    incomingFrom: (counterparty: string) => `Eingehend von ${counterparty}`,
    outgoingTo: (counterparty: string) => `Ausgehend an ${counterparty}`,
    followUp: (date: string) => `Wiedervorlage: ${date}`,
    obligationLine: (state: string, date: string) => `${state}, fällig am ${date}`,
    photoAlt: "Foto",
    fileFallbackName: "Datei",
    openFile: (name: string) => `${name} öffnen`,
    seriesHeading: "Wiederkehrende Schritte",
    seriesTally: (recorded: number, expected: number, gaps: number) =>
      gaps === 1
        ? `${recorded} von ${expected} Terminen erfasst, 1 Termin nicht erfasst.`
        : `${recorded} von ${expected} Terminen erfasst, ${gaps} Termine nicht erfasst.`,
    demoWatermark: "DEMO – FIKTIVER FALL",
    demoNotice:
      "Demo – fiktiver Fall. Diese Fallakte stammt aus der Demo der Digitalen Miet-Akte und beschreibt keinen echten Mangel.",
    demoEntryNotice: "Demo – fiktiver Eintrag",
    gapsHeading: "Nicht erfasste Termine",
    gapsNone: "Keine.",
    seriesDismissed: (reason: string) => `Als nicht zutreffend beendet: ${reason}`,
  },

  /** Why a case file is refused on opening. Nothing is changed by any of them. */
  caseFileRefusals: {
    noDataBlock: "Keine Fallakte erkannt – der Datenblock fehlt.",
    invalidJson: "Die Fallakte ist beschädigt (ungültiges Format).",
    wrongFormat: "Keine Fallakte erkannt – die Formatkennung fehlt oder ist falsch.",
    newerVersion:
      "Diese Fallakte wurde mit einer neueren Version der App gespeichert und kann hier nicht geöffnet werden.",
    incomplete: "Die Fallakte ist beschädigt oder unvollständig.",
    demoFile:
      "Diese Datei stammt aus der Demo und beschreibt einen erfundenen Fall. Als echte Fallakte lässt sie sich nicht öffnen.",
    entryCountMismatch: (expected: number, found: number) =>
      expected === 1
        ? `Die Fallakte ist unvollständig: 1 Eintrag erwartet, ${found} gefunden.`
        : `Die Fallakte ist unvollständig: ${expected} Einträge erwartet, ${found} gefunden.`,
    unsupportedRuleSetVersion: (version: string) =>
      `Diese Fallakte gehört zur Regelwerk-Version ${version}, die diese Version der App nicht enthält. Damit ihre Fristen nicht nach einem anderen Regelwerk neu berechnet werden, wird sie nicht geöffnet.`,
    unsupportedPlaybookVersion: (version: string) =>
      `Diese Fallakte gehört zur Checklisten-Version ${version}, die diese Version der App nicht enthält. Damit ihre Schritte nicht nach einer anderen Checkliste neu berechnet werden, wird sie nicht geöffnet.`,
  },

  attachmentRefusals: {
    tooLarge: (megabytes: string) => `Datei zu groß (${megabytes} MB) – maximal 25 MB.`,
    photoImagesOnly: (fileName: string) => `${fileName}: Foto nimmt nur Bilder.`,
    documentsOnly: (fileName: string) => `${fileName}: Möglich sind Bilder, PDF und E-Mails (.eml).`,
  },

  /** What the tenant reads when the store refuses something they entered. */
  refusals: {
    caseNameLength: "Der Name des Falls muss zwischen 1 und 120 Zeichen lang sein.",
    caseLocationLength: "Der Ort muss zwischen 1 und 80 Zeichen lang sein.",
    noticedOnInvalid: "Das Datum, an dem der Mangel bemerkt wurde, ist ungültig.",
    noticedOnFuture: "Der Mangel kann nicht in der Zukunft bemerkt worden sein.",
    workingCopyExists: "Es gibt bereits einen Fall auf diesem Gerät. Zum Ersetzen „Neuen Fall starten“ wählen.",
    entryTextTooLong: "Der Text darf höchstens 4000 Zeichen lang sein.",
    measurementMissing: "Für eine Messung werden Raum, Temperatur und Luftfeuchtigkeit gebraucht.",
    temperatureOutOfRange: "Die Temperatur muss zwischen −20 und 60 °C liegen.",
    humidityOutOfRange: "Die Luftfeuchtigkeit muss eine ganze Zahl zwischen 0 und 100 % sein.",
    ventilationMissing: "Zum Lüften werden Raum und Dauer gebraucht.",
    durationOutOfRange: "Die Dauer muss zwischen 1 und 240 Minuten liegen.",
    directionMissing: "Bei einer Nachricht muss feststehen, ob sie eingegangen oder ausgegangen ist.",
    counterpartyMissing:
      "Eine Nachricht ohne genannte Gegenstelle belegt nichts. Angeben, wer sie geschickt hat oder an wen sie ging – bei einem Gespräch genügt der Name der Firma oder der Verwaltung.",
    photoRoomMissing:
      "Ein Foto ohne Raum lässt sich keiner Wand und keiner Messung zuordnen. Angeben, wo das Foto aufgenommen wurde, zum Beispiel „Schlafzimmer“.",
    correctionTargetMissing: "Für eine Korrektur muss der Eintrag gewählt werden, der korrigiert wird.",
    occurredAtInvalid: "Der Zeitpunkt ist ungültig.",
    occurredAtFuture: "Der Zeitpunkt darf nicht in der Zukunft liegen.",
    dismissalReasonMissing: "Bitte angeben, warum dieser Schritt nicht zutrifft.",
    obligationAlreadyClosed: "Dieser Punkt ist bereits erledigt oder als nicht zutreffend markiert.",
    occurrenceSuperseded:
      "Dieser Termin ist verstrichen, weil der nächste schon fällig ist. Er bleibt als Lücke sichtbar und kann nicht mehr nachgetragen werden.",
    versionNotBundled:
      "Dieser Fall gehört zu einer Regelwerk- oder Checklisten-Version, die diese Version der App nicht enthält.",
  } satisfies Record<RefusalCode, string>,

  mail: {
    codeSubject: "Code zum Koppeln des Geräts",
    codeBody: (code: string, minutes: number) =>
      minutes === 1
        ? `Code: ${code}\n\nDer Code ist 1 Minute gültig und kann einmal verwendet werden.`
        : `Code: ${code}\n\nDer Code ist ${minutes} Minuten gültig und kann einmal verwendet werden.`,
    reminderSubject: "Tägliche Erinnerung der Digitalen Miet-Akte",
    reminderBody: "Der Fall könnte heute etwas brauchen. Die Digitale Miet-Akte öffnen, um nachzusehen.",
    unsubscribed: "Keine Erinnerungen mehr. Die E-Mail-Adresse wurde gelöscht; das Koppeln bleibt weiterhin möglich.",
  },
} as const;
