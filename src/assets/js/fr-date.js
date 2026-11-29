/**
 * French homepage date, three lines:
 *   1. the day in the movable cycle and the tone, the same in both calendars;
 *   2. the Julian date (a. c.) and its fixed great feast, if any;
 *   3. the Revised Julian date (n. c.), which matches the Gregorian until
 *      2800, and its fixed great feast, if any.
 * Dates and feasts link to their day in the French Menaion. Calendar
 * arithmetic comes from julian-date.js (window.kpToday), loaded before
 * this script.
 */

(function() {
  'use strict';

  /*
   * ===== DAY NAMES =====
   * As the Guillaume Apôtre names them (apostle/acts.md, cycle1–5.md),
   * parentheses left out: "Lundi de la vingt-cinquième semaine après la
   * Pentecôte". Its week numbers match the Slavonic седми́цы. Before Lent
   * the Greek book names a week after the Sunday that ends it, so the week
   * after the Publican is already that of the Prodigal Son. Holy Week from
   * the Évangéliaire (gospel/holy-week.md).
   * Numbers as on the Slavonic line: 25e semaine, no "après la Pentecôte"
   * except in the week of Pentecost, which the Slavonic names on its own.
   */

  const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

  // Sundays 2–7 of Pascha
  const PASCHAL_SUNDAYS = [
    'Dimanche de Thomas',
    'Dimanche des Myrophores',
    'Dimanche du Paralytique',
    'Dimanche de la Samaritaine',
    'Dimanche de l’Aveugle-né',
    'Dimanche des Pères du concile œcuménique de Nicée',
  ];

  // Movable great feasts keyed by days since Pascha (GREAT_FEASTS_MOVABLE in
  // julian-date.js): the same day in both calendars, so on line 1.
  // Ascension: the Pentecostaire page title.
  const FEASTS_MOVABLE = {
    39: { name: 'Jeudi de l’Ascension', url: '/fr/service/pentecostarion/13/' },
  };

  const LIT = {
    pascha:           'Dimanche de Pâques',
    brightWeek:       'du Renouveau',
    afterPascha:      'semaine de Pâques',
    pentecost:        'Dimanche de Pentecôte',
    holySpiritDay:    'Lundi de l’Esprit saint',
    pentecostWeek:    'semaine après la Pentecôte',
    allSaintsDay:     'Dimanche de Tous les Saints',
    sunday:           'dimanche',
    week:             'semaine',
    publicanSunday:   'Dimanche du Pharisien et du Publicain',
    prodigalWeek:     'semaine du Fils prodigue',
    prodigalSunday:   'Dimanche du Fils prodigue',
    meatfareWeek:     'semaine de l’apokrèô',
    meatfareSunday:   'Dimanche de l’apokrèô',
    cheesefareWeek:   'de la tyrophagie',
    cheesefareSunday: 'Dimanche de la tyrophagie',
    lentWeek:         'semaine de Carême',
    lentSunday:       'dimanche de Carême',
    palmSunday:       'Dimanche des Rameaux',
    holyWeek:         'saint',
    tone:             'Ton',
  };

  /*
   * ===== GREAT FEASTS =====
   * The fixed feasts of GREAT_FEASTS_FIXED in julian-date.js, named by the
   * first rubric of their French Menaion page, as printed; only the feast's
   * own clause kept where the line joins another memory (1 Jan, 14 Sep,
   * 1 Oct). Keyed by 'MM-DD', in either calendar.
   */
  const FEASTS_FIXED = {
    '01-01': 'Circoncision de notre Seigneur Jésus Christ',
    '01-06': 'La sainte Théophanie de notre Seigneur, Dieu et Sauveur Jésus Christ',
    '02-02': 'Hypapante ou Rencontre de notre Seigneur, Dieu et Sauveur Jésus Christ',
    '03-25': 'Annonciation de notre très-sainte Dame la Mère de Dieu et toujours-vierge Marie',
    '06-24': 'Nativité du vénérable et glorieux Prophète, le Précurseur et Baptiste Jean',
    '06-29': 'Mémoire des saints, glorieux et illustres apôtres Pierre et Paul, les protocoryphées',
    '08-06': 'Transfiguration de notre Seigneur, Dieu et Sauveur Jésus Christ',
    '08-15': 'Dormition de notre très-sainte Dame la Mère de Dieu et toujours-vierge Marie',
    '08-29': 'Décollation du vénérable chef du saint et glorieux prophète, précurseur et baptiste Jean',
    '09-08': 'Nativité de notre très-sainte Dame la Mère de Dieu',
    '09-14': 'Universelle Exaltation de la précieuse et vivifiante Croix',
    '10-01': 'Protection de la très-sainte Mère de Dieu',
    '11-21': 'Entrée au Temple de la très-sainte Mère de Dieu',
    '12-25': 'La Naissance selon la chair de notre Seigneur, Dieu et Sauveur Jésus Christ',
  };

  const MONTH_SLUGS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun',
                       'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const NBSP = ' ';
  // Before a colon: thin space + word joiner, as french.js sets it in pages
  // (the font lacks U+202F).
  const COLON = ' ⁠: ';

  const dayMonth = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });

  /*
   * ===== LINE 1: DAY AND TONE =====
   */

  // 1re semaine, 1er dimanche, then 2e, 3e…; appendWithOrdinals raises
  // the letters.
  function ordinal(n, masculine) {
    return n + (n > 1 ? 'e' : masculine ? 'er' : 're');
  }

  // Sunday or a day with its own name; null for an ordinary weekday.
  function namedDay(nday, isSunday) {
    if (FEASTS_MOVABLE[nday]) return FEASTS_MOVABLE[nday].name;
    if (nday === 50) return LIT.holySpiritDay;
    if (!isSunday) return null;

    if (nday === 0) return LIT.pascha;
    if (nday >= 7 && nday < 49) return PASCHAL_SUNDAYS[nday / 7 - 1];
    if (nday === 49) return LIT.pentecost;
    if (nday === 56) return LIT.allSaintsDay;
    if (nday > 56) return ordinal((nday - 56) / 7 + 1, true) + ' ' + LIT.sunday;
    if (nday === -70) return LIT.publicanSunday;
    if (nday === -63) return LIT.prodigalSunday;
    if (nday === -56) return LIT.meatfareSunday;
    if (nday === -49) return LIT.cheesefareSunday;
    if (nday > -49 && nday < -7) return ordinal((nday + 49) / 7, true) + ' ' + LIT.lentSunday;
    if (nday === -7) return LIT.palmSunday;
    return null;
  }

  // What follows the weekday: "de la 25e semaine", "du Renouveau", "saint".
  function weekOf(nday) {
    if (nday > 0 && nday < 7) return LIT.brightWeek;
    if (nday > 7 && nday < 49) return 'de la ' + ordinal(Math.floor(nday / 7) + 1) + ' ' + LIT.afterPascha;
    if (nday > 49 && nday < 56) return 'de la ' + ordinal(1) + ' ' + LIT.pentecostWeek;
    if (nday > 56) return 'de la ' + ordinal(Math.floor((nday - 56) / 7) + 2) + ' ' + LIT.week;
    if (nday > -70 && nday < -63) return 'de la ' + LIT.prodigalWeek;
    if (nday > -63 && nday < -56) return 'de la ' + LIT.meatfareWeek;
    if (nday > -56 && nday < -49) return LIT.cheesefareWeek;
    if (nday > -49 && nday < -7) return 'de la ' + ordinal(Math.floor((nday + 49) / 7) + 1) + ' ' + LIT.lentWeek;
    if (nday > -7 && nday < 0) return LIT.holyWeek;
    return '';
  }

  function frenchDayName(nday, dow) {
    return namedDay(nday, dow === 0) || WEEKDAYS[dow] + ' ' + weekOf(nday);
  }

  // Text with its ordinal (25e, 1re) as french.js sets it in pages: letters
  // in span.ordinal (fr.css: the font's superior letters), no-break space
  // after.
  function appendWithOrdinals(container, text) {
    const m = text.match(/(^|\s)(\d+)(er|re|e) /);
    if (!m) {
      container.appendChild(document.createTextNode(text));
      return;
    }
    container.appendChild(document.createTextNode(text.slice(0, m.index) + m[1] + m[2]));
    const letters = document.createElement('span');
    letters.className = 'ordinal';
    letters.textContent = m[3];
    container.appendChild(letters);
    container.appendChild(document.createTextNode(NBSP + text.slice(m.index + m[0].length)));
  }

  // The movable feast links to its page; the tone to its fold on the
  // Paraclitique index (navigation.js opens it).
  function updateDayLine(today) {
    const container = document.getElementById('fr-day');
    if (!container) return;

    const nday = window.kpToday.calculateWeekNday(today);
    const name = frenchDayName(nday, today.getDay());
    const tone = window.kpToday.calculateTone(today);

    container.textContent = '';
    if (FEASTS_MOVABLE[nday]) {
      const a = document.createElement('a');
      a.href = FEASTS_MOVABLE[nday].url;
      a.textContent = name;
      container.appendChild(a);
    } else {
      appendWithOrdinals(container, name);
    }
    if (tone) {
      container.appendChild(document.createTextNode('. '));
      const a = document.createElement('a');
      a.href = '/fr/service/octoechos/#ton-' + tone;
      a.textContent = LIT.tone + NBSP + tone;
      container.appendChild(a);
    }
    container.appendChild(document.createTextNode('.'));
  }

  /*
   * ===== LINES 2 AND 3: DATE AND FEAST IN EACH CALENDAR =====
   */

  function menaionUrl(date) {
    return '/fr/service/menaion' + MONTH_SLUGS[date.getMonth()] + '/' + String(date.getDate()).padStart(2, '0') + '/';
  }

  function fixedKey(date) {
    return String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function appendLink(container, text, url) {
    const a = document.createElement('a');
    a.href = url;
    a.textContent = text;
    container.appendChild(a);
  }

  // "8 novembre a. c." or "21 novembre n. c. : Entrée au Temple…".
  function updateCalendarLine(id, date, abbr, full) {
    const container = document.getElementById(id);
    if (!container) return;

    const url = menaionUrl(date);
    const feast = FEASTS_FIXED[fixedKey(date)];

    container.textContent = '';
    appendLink(container, dayMonth.format(date).replace(' ', NBSP), url);
    container.appendChild(document.createTextNode(NBSP));
    const label = document.createElement('abbr');
    label.title = full;
    label.textContent = abbr;
    container.appendChild(label);
    if (feast) {
      container.appendChild(document.createTextNode(COLON));
      appendLink(container, feast, url);
      container.appendChild(document.createTextNode('.'));
    }
  }

  /*
   * ===== LINE 4: READINGS OF THE DAY =====
   * The Slavonic zachala of the day (julian-date.js, old-calendar reckoning,
   * Lukan jump included), found by number in the Guillaume Apôtre and
   * Évangéliaire (fr-readings.json, built by french.js). Labels: book
   * abbreviated as in the Bible de Jérusalem, then Guillaume's péricope
   * number, letter kept (`Ep, pér. 229a`): shorter than verses, never wraps.
   * New-calendar readings (Lukan jump from 14 September n. c.) not yet done.
   */

  const EVANGELIST = { Mt: 'Mt', Mk: 'Mc', Lk: 'Lc', Jn: 'Jn' };

  // Where a reading starts, 'chapter:verse': 'Heb_12:28-13:8' gives
  // '12:28'; the French side carries its own (s, from french.js).
  function slavonicStart(r) {
    const m = r.split('_')[1].match(/^(\d+):(\d+)/);
    return m ? m[1] + ':' + m[2] : null;
  }

  // The French reading for one Slavonic reading {r, p}; week is the week
  // whose readings are read today. Several places can carry the same number
  // (Guillaume's 333a and 333b): the one on this day wins, then one starting
  // at the same verse, then a Liturgy reading, then the first.
  function frenchReading(index, rObj, gospel, week, dow) {
    if (!rObj || !rObj.p) return null;
    const book = rObj.r.split('_')[0].trim();
    const key = (gospel ? EVANGELIST[book] : 'A') + ':' + rObj.p;
    const found = index[key];
    if (!found || !found.length) return null;
    const start = slavonicStart(rObj.r);
    return found.find(function(c) { return c.w === week && c.d === dow; }) ||
           found.find(function(c) { return c.s === start; }) ||
           found.find(function(c) { return !c.o; }) || found[0];
  }

  function resolveFrenchReadings(date, lect, order, index) {
    const entry = window.kpToday.resolveMovableReadings(date, lect, order);
    if (!entry) return [];
    const dow = date.getDay();
    return [
      frenchReading(index, entry.a, false, entry.w[0], dow),
      frenchReading(index, entry.g, true, entry.w[1], dow),
    ].filter(Boolean);
  }

  function updateReadingsLine(today, lect, order, index) {
    const container = document.getElementById('fr-readings');
    if (!container) return;
    container.textContent = '';
    resolveFrenchReadings(today, lect, order, index).forEach(function(r, i) {
      if (i) container.appendChild(document.createTextNode(' '));
      appendLink(container, r.l, r.u);
      container.appendChild(document.createTextNode('.'));
    });
  }

  function run() {
    if (!window.kpToday) return;
    const today = new Date();
    updateDayLine(today);
    updateCalendarLine('fr-old', window.kpToday.gregorianToJulian(today), 'a.' + NBSP + 'c.', 'ancien calendrier');
    updateCalendarLine('fr-new', today, 'n.' + NBSP + 'c.', 'nouveau calendrier');
    if (document.getElementById('fr-readings')) {
      const json = function(url) { return fetch(url).then(function(r) { return r.json(); }); };
      Promise.all([
        json('/assets/data/lectionary.json'),
        json('/assets/data/reading_order.json'),
        json('/assets/data/fr-readings.json'),
      ]).then(function(d) { updateReadingsLine(today, d[0], d[1], d[2]); })
        .catch(function() {});
    }
  }

  // For tests (Node harness).
  window.kpFrReadings = resolveFrenchReadings;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run);
  } else {
    run();
  }
})();
