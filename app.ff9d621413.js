(function (BS) {
  "use strict";

  BS.util = {
    byId: function (id) {
      return document.getElementById(id);
    },

    trim: function (value) {
      return String(value === null || value === undefined ? "" : value).replace(/^\s+|\s+$/g, "");
    },

    extend: function (target) {
      var result = target || {};
      var index;
      var source;
      var key;
      for (index = 1; index < arguments.length; index += 1) {
        source = arguments[index];
        if (!source) {
          continue;
        }
        for (key in source) {
          if (Object.prototype.hasOwnProperty.call(source, key)) {
            result[key] = source[key];
          }
        }
      }
      return result;
    },

    codePointLength: function (value) {
      return String(value === null || value === undefined ? "" : value)
        .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, "_")
        .length;
    },

    normalizeHex: function (value) {
      var text = BS.util.trim(value).toLowerCase();
      if (!text) {
        return null;
      }
      if (text.charAt(0) !== "#") {
        text = "#" + text;
      }
      if (/^#[0-9a-f]{3}$/.test(text)) {
        text = "#" + text.charAt(1) + text.charAt(1) +
          text.charAt(2) + text.charAt(2) +
          text.charAt(3) + text.charAt(3);
      }
      if (!/^#[0-9a-f]{6}$/.test(text)) {
        return null;
      }
      return text.toUpperCase();
    }
  };
})(window.Babyspace = window.Babyspace || {});


/*!
 * Babyspace lunar conversion (ES5) - solar 1900-01-31 .. 2100-12-31
 * Data: Hong Kong Observatory Gregorian-Lunar Calendar Conversion Table
 *   https://www.hko.gov.hk/en/gts/time/conversion.htm (DATA.GOV.HK terms; attribution required).
 * Base table/algorithm: solarlunar 3.1.0 (ISC, Copyright (c) 2015, yize),
 *   with HKO-corrected 1933 / 2057 / 2097 entries.
 *
 * ISC License
 *
 * Copyright (c) 2015, yize
 *
 * Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above
 * copyright notice and this permission notice appear in all copies.
 *
 * THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
 * WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
 * MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
 * ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
 * WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
 * ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
 * OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
 */
(function (BS) {
  'use strict';

  var MIN_SOLAR_YEAR = 1900;
  var MAX_SOLAR_YEAR = 2100;
  var MIN_SOLAR_DAY = Date.UTC(1900, 0, 31);
  var MAX_SOLAR_DAY = Date.UTC(2100, 11, 31);
  var DAY_MS = 86400000;

  var LUNAR_INFO = [
    0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0, 0x09ad0, 0x055d2,
    0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540, 0x0d6a0, 0x0ada2, 0x095b0, 0x14977,
    0x04970, 0x0a4b0, 0x0b4b5, 0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970,
    0x06566, 0x0d4a0, 0x0ea50, 0x16a95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
    0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b557,
    0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573, 0x052b0, 0x0a9a8, 0x0e950, 0x06aa0,
    0x0aea6, 0x0ab50, 0x04b60, 0x0aae4, 0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0,
    0x096d0, 0x04dd5, 0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
    0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46, 0x0ab60, 0x09570,
    0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58, 0x05ac0, 0x0ab60, 0x096d5, 0x092e0,
    0x0c960, 0x0d954, 0x0d4a0, 0x0da50, 0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5,
    0x0a950, 0x0b4a0, 0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
    0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
    0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
    0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0,
    0x092e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4,
    0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0,
    0x0b273, 0x06930, 0x07337, 0x06aa0, 0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160,
    0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
    0x0d520
  ];

  var MONTH_NAMES = ['\u6b63\u6708', '\u4e8c\u6708', '\u4e09\u6708', '\u56db\u6708', '\u4e94\u6708', '\u516d\u6708', '\u4e03\u6708', '\u516b\u6708', '\u4e5d\u6708', '\u5341\u6708', '\u5341\u4e00\u6708', '\u5341\u4e8c\u6708'];
  var DAY_NAMES = [
    '\u521d\u4e00', '\u521d\u4e8c', '\u521d\u4e09', '\u521d\u56db', '\u521d\u4e94', '\u521d\u516d', '\u521d\u4e03', '\u521d\u516b', '\u521d\u4e5d', '\u521d\u5341',
    '\u5341\u4e00', '\u5341\u4e8c', '\u5341\u4e09', '\u5341\u56db', '\u5341\u4e94', '\u5341\u516d', '\u5341\u4e03', '\u5341\u516b', '\u5341\u4e5d', '\u4e8c\u5341',
    '\u5eff\u4e00', '\u5eff\u4e8c', '\u5eff\u4e09', '\u5eff\u56db', '\u5eff\u4e94', '\u5eff\u516d', '\u5eff\u4e03', '\u5eff\u516b', '\u5eff\u4e5d', '\u4e09\u5341'
  ];
  var SOLAR_MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  function isInteger(value) {
    return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
  }

  function isGregorianLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function solarMonthDays(year, month) {
    if (month === 2 && isGregorianLeapYear(year)) return 29;
    return SOLAR_MONTH_DAYS[month - 1];
  }

  function leapMonth(year) {
    return LUNAR_INFO[year - 1900] & 0xf;
  }

  function leapMonthDays(year) {
    if (!leapMonth(year)) return 0;
    return LUNAR_INFO[year - 1900] & 0x10000 ? 30 : 29;
  }

  function lunarMonthDays(year, month) {
    return LUNAR_INFO[year - 1900] & (0x10000 >> month) ? 30 : 29;
  }

  function lunarYearDays(year) {
    var total = 348;
    var info = LUNAR_INFO[year - 1900];
    for (var bit = 0x8000; bit >= 0x10; bit >>= 1) {
      if (info & bit) total += 1;
    }
    return total + leapMonthDays(year);
  }

  function solarToLunar(year, month, day) {
    if (!isInteger(year) || !isInteger(month) || !isInteger(day)) return null;
    if (year < MIN_SOLAR_YEAR || year > MAX_SOLAR_YEAR) return null;
    if (month < 1 || month > 12) return null;
    if (day < 1 || day > solarMonthDays(year, month)) return null;

    var utc = Date.UTC(year, month - 1, day);
    if (utc < MIN_SOLAR_DAY || utc > MAX_SOLAR_DAY) return null;

    var offset = Math.round((utc - MIN_SOLAR_DAY) / DAY_MS);
    var lunarYear = 1900;
    while (lunarYear <= MAX_SOLAR_YEAR) {
      var daysInYear = lunarYearDays(lunarYear);
      if (offset < daysInYear) break;
      offset -= daysInYear;
      lunarYear++;
    }
    if (lunarYear > MAX_SOLAR_YEAR) return null;

    var leap = leapMonth(lunarYear);
    for (var lunarMonth = 1; lunarMonth <= 12; lunarMonth++) {
      var days = lunarMonthDays(lunarYear, lunarMonth);
      if (offset < days) {
        return { lunarYear: lunarYear, lunarMonth: lunarMonth, lunarDay: offset + 1, isLeapMonth: false };
      }
      offset -= days;
      if (lunarMonth === leap) {
        days = leapMonthDays(lunarYear);
        if (offset < days) {
          return { lunarYear: lunarYear, lunarMonth: lunarMonth, lunarDay: offset + 1, isLeapMonth: true };
        }
        offset -= days;
      }
    }
    return null;
  }

  function lunarToSolar(lunarYear, lunarMonth, lunarDay, isLeapMonth) {
    if (!isInteger(lunarYear) || !isInteger(lunarMonth) || !isInteger(lunarDay)) return null;
    if (lunarYear < MIN_SOLAR_YEAR || lunarYear > MAX_SOLAR_YEAR) return null;
    if (lunarMonth < 1 || lunarMonth > 12) return null;

    var leap = leapMonth(lunarYear);
    var leapFlag = isLeapMonth === true;
    if (leapFlag && leap !== lunarMonth) return null;
    var maxDay = leapFlag ? leapMonthDays(lunarYear) : lunarMonthDays(lunarYear, lunarMonth);
    if (lunarDay < 1 || lunarDay > maxDay) return null;

    var offset = 0;
    var year;
    for (year = MIN_SOLAR_YEAR; year < lunarYear; year++) offset += lunarYearDays(year);
    for (var month = 1; month < lunarMonth; month++) {
      offset += lunarMonthDays(lunarYear, month);
      if (month === leap) offset += leapMonthDays(lunarYear);
    }
    if (leapFlag) offset += lunarMonthDays(lunarYear, lunarMonth);
    offset += lunarDay - 1;

    var utc = MIN_SOLAR_DAY + offset * DAY_MS;
    if (utc > MAX_SOLAR_DAY) return null;
    var date = new Date(utc);
    return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
  }

  function formatLunarMonthDay(lunar) {
    if (!lunar || !isInteger(lunar.lunarMonth) || !isInteger(lunar.lunarDay)) return '';
    if (lunar.lunarMonth < 1 || lunar.lunarMonth > 12) return '';
    if (lunar.lunarDay < 1 || lunar.lunarDay > 30) return '';
    return (lunar.isLeapMonth ? '\u95f0' : '') + MONTH_NAMES[lunar.lunarMonth - 1] + DAY_NAMES[lunar.lunarDay - 1];
  }

  function formatLunarDate(lunar) {
    var monthDay = formatLunarMonthDay(lunar);
    return monthDay ? '\u519c\u5386' + monthDay : '';
  }

  BS.lunar = {
    solarToLunar: solarToLunar,
    lunarToSolar: lunarToSolar,
    formatLunarMonthDay: formatLunarMonthDay,
    formatLunarDate: formatLunarDate
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  var BEIJING_OFFSET = 8 * 60 * 60 * 1000;
  var DAY_MS = 24 * 60 * 60 * 1000;

  function pad(value, width) {
    var text = String(value);
    while (text.length < width) {
      text = "0" + text;
    }
    return text;
  }

  function isLeapYear(year) {
    return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  }

  function daysInMonth(year, month) {
    if (month === 2) {
      return isLeapYear(year) ? 29 : 28;
    }
    if (month === 4 || month === 6 || month === 9 || month === 11) {
      return 30;
    }
    return 31;
  }

  function daysFromCivil(year, month, day) {
    var adjustedYear = year - (month <= 2 ? 1 : 0);
    var era = Math.floor(adjustedYear / 400);
    var yearOfEra = adjustedYear - era * 400;
    var shiftedMonth = month + (month > 2 ? -3 : 9);
    var dayOfYear = Math.floor((153 * shiftedMonth + 2) / 5) + day - 1;
    var dayOfEra = yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
    return era * 146097 + dayOfEra - 719468;
  }

  function parseDate(value) {
    var text = BS.util.trim(value === null || value === undefined ? "" : String(value));
    text = text
      .replace(/[０-９]/g, function (digit) {
        return String.fromCharCode(digit.charCodeAt(0) - 0xFEE0);
      })
      .replace(/[－—–‐]/g, "-")
      .replace(/／/g, "/")
      .replace(/[．。]/g, ".");
    var match = /^(\d{4})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})\s*日?$/.exec(text) ||
      /^(\d{4})(\d{2})(\d{2})$/.exec(text);
    if (!match) {
      return null;
    }
    var year = parseInt(match[1], 10);
    var month = parseInt(match[2], 10);
    var day = parseInt(match[3], 10);
    if (year < 1 || year > 9999 || month < 1 || month > 12) {
      return null;
    }
    if (day < 1 || day > daysInMonth(year, month)) {
      return null;
    }
    return {
      year: year,
      month: month,
      day: day,
      serial: daysFromCivil(year, month, day),
      text: pad(year, 4) + "-" + pad(month, 2) + "-" + pad(day, 2)
    };
  }

  function beijingToday(now) {
    var stamp = typeof now === "number" ? now : Date.now();
    var shifted = new Date(stamp + BEIJING_OFFSET);
    return {
      year: shifted.getUTCFullYear(),
      month: shifted.getUTCMonth() + 1,
      day: shifted.getUTCDate()
    };
  }

  function beijingTodaySerial(now) {
    var today = beijingToday(now);
    return daysFromCivil(today.year, today.month, today.day);
  }

  function daysSinceBirth(birthDate, now) {
    var birth = parseDate(birthDate);
    if (!birth) {
      return null;
    }
    var difference = beijingTodaySerial(now) - birth.serial;
    if (difference < 0) {
      return null;
    }
    return difference + 1;
  }

  function formatDays(count) {
    var text = String(count);
    while (text.length < 3) {
      text = "0" + text;
    }
    return text;
  }

  function weekdayForSerial(serial) {
    return WEEKDAYS[((serial + 4) % 7 + 7) % 7];
  }

  function formatBeijingDate(now) {
    var today = beijingToday(now);
    return pad(today.year, 4) + "." + pad(today.month, 2) + "." + pad(today.day, 2);
  }

  function weekdayName(now) {
    return weekdayForSerial(beijingTodaySerial(now));
  }

  function millisecondsUntilNextBeijingDay(now) {
    var stamp = typeof now === "number" ? now : Date.now();
    var shifted = stamp + BEIJING_OFFSET;
    var nextShifted = Math.floor(shifted / DAY_MS + 1) * DAY_MS;
    return nextShifted - BEIJING_OFFSET - stamp;
  }

  BS.date = {
    pad: pad,
    isLeapYear: isLeapYear,
    daysInMonth: daysInMonth,
    daysFromCivil: daysFromCivil,
    parse: parseDate,
    beijingToday: beijingToday,
    beijingTodaySerial: beijingTodaySerial,
    daysSinceBirth: daysSinceBirth,
    formatDays: formatDays,
    weekdayForSerial: weekdayForSerial,
    formatBeijingDate: formatBeijingDate,
    weekdayName: weekdayName,
    millisecondsUntilNextBeijingDay: millisecondsUntilNextBeijingDay
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var DB_NAME = "babyspace";
  var DB_VERSION = 2;
  var STORE_NAME = "state";
  var WEATHER_STORE = "weather";
  var KEY = "current";
  var SCHEMA_VERSION = 1;
  var DEFAULT_LIGHT_INK = "#0D3A31";
  var DEFAULT_DARK_INK = "#F8F0DC";
  var WEATHER_PREVIEW_KINDS = {
    sun: true,
    partly: true,
    overcast: true,
    fog: true,
    rain: true,
    snow: true,
    storm: true
  };
  var DEFAULT_LOCATION = {
    id: "shanghai-minhang",
    name: "闵行",
    admin1: "上海",
    admin2: "",
    country: "中国",
    displayName: "上海 · 闵行",
    latitude: 31.11,
    longitude: 121.38
  };
  function cloneLocation(value) {
    return BS.util.extend({}, value);
  }

  function defaultProfile() {
    return {
      schemaVersion: SCHEMA_VERSION,
      name: "",
      birthDate: "",
      palette: "auto",
      lightInk: DEFAULT_LIGHT_INK,
      darkInk: DEFAULT_DARK_INK,
      weatherPreview: "",
      location: cloneLocation(DEFAULT_LOCATION),
      photo: { kind: "art" },
      updatedAt: null
    };
  }

  function locationKey(location) {
    if (!location) {
      return "";
    }
    return String(location.latitude) + "," + String(location.longitude) + "|" + (location.displayName || location.name || "");
  }

  function normalizeLocation(value) {
    if (!value || typeof value !== "object") {
      return null;
    }
    var latitude = Number(value.latitude);
    var longitude = Number(value.longitude);
    if (!isFinite(latitude) || !isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return null;
    }
    var name = BS.util.trim(value.name);
    if (!name) {
      return null;
    }
    var admin1 = BS.util.trim(value.admin1);
    var admin2 = BS.util.trim(value.admin2);
    var country = BS.util.trim(value.country);
    var displayName = BS.util.trim(value.displayName);
    if (!displayName) {
      displayName = admin1 ? admin1 + " · " + name : name;
    }
    return {
      id: BS.util.trim(value.id) || "geo-" + latitude + "-" + longitude,
      name: name,
      admin1: admin1,
      admin2: admin2,
      country: country,
      displayName: displayName,
      latitude: latitude,
      longitude: longitude
    };
  }

  function normalizePhoto(value) {
    if (!value || typeof value !== "object" || value.kind !== "photo" ||
      typeof value.dataUrl !== "string" || value.dataUrl.indexOf("data:image/jpeg;base64,") !== 0) {
      return { kind: "art" };
    }
    var width = Number(value.width);
    var height = Number(value.height);
    return {
      kind: "photo",
      dataUrl: value.dataUrl,
      width: isFinite(width) && width > 0 ? Math.round(width) : 0,
      height: isFinite(height) && height > 0 ? Math.round(height) : 0
    };
  }

  function normalize(raw) {
    if (!raw || typeof raw !== "object" || raw.schemaVersion !== SCHEMA_VERSION) {
      return null;
    }
    if (typeof raw.name !== "string" || typeof raw.birthDate !== "string") {
      return null;
    }
    var name = BS.util.trim(raw.name);
    var birth = BS.date.parse(raw.birthDate);
    if (!name || !birth) {
      return null;
    }
    var state = BS.util.extend({}, defaultProfile(), raw);
    state.schemaVersion = SCHEMA_VERSION;
    state.name = name;
    state.birthDate = birth.text;
    state.palette = raw.palette === "light" || raw.palette === "dark" ? raw.palette : "auto";
    state.lightInk = BS.util.normalizeHex(raw.lightInk) || DEFAULT_LIGHT_INK;
    state.darkInk = BS.util.normalizeHex(raw.darkInk) || DEFAULT_DARK_INK;
    state.weatherPreview = WEATHER_PREVIEW_KINDS[raw.weatherPreview] ? raw.weatherPreview : "";
    state.location = normalizeLocation(raw.location) || cloneLocation(DEFAULT_LOCATION);
    state.photo = normalizePhoto(raw.photo);
    state.updatedAt = typeof raw.updatedAt === "number" ? raw.updatedAt : null;
    return state;
  }

  function normalizeWeatherCache(value) {
    if (!value || typeof value !== "object") {
      return null;
    }
    var temperature = value.temperatureC;
    var humidity = value.humidity;
    var code = value.code;
    var latitude = value.latitude;
    var longitude = value.longitude;
    var fetchedAt = value.fetchedAt;
    if (typeof value.locationKey !== "string" || !value.locationKey) {
      return null;
    }
    if (typeof temperature !== "number" || !isFinite(temperature) || temperature < -100 || temperature > 100) {
      return null;
    }
    if (typeof humidity !== "number" || !isFinite(humidity) || humidity < 0 || humidity > 100) {
      return null;
    }
    if (typeof code !== "number" || !isFinite(code) || Math.floor(code) !== code || code < 0 || code > 99) {
      return null;
    }
    if (typeof latitude !== "number" || typeof longitude !== "number" || !isFinite(latitude) || !isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return null;
    }
    if (typeof fetchedAt !== "number" || !isFinite(fetchedAt) || fetchedAt <= 0) {
      return null;
    }
    if (typeof value.condition !== "string" || !value.condition || typeof value.icon !== "string" || !value.icon) {
      return null;
    }
    return {
      locationKey: value.locationKey,
      locationDisplayName: typeof value.locationDisplayName === "string" ? value.locationDisplayName : "",
      latitude: latitude,
      longitude: longitude,
      temperatureC: temperature,
      humidity: humidity,
      code: code,
      condition: value.condition,
      icon: value.icon,
      source: typeof value.source === "string" ? value.source : "Open-Meteo",
      fetchedAt: fetchedAt
    };
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      var request;
      var settled = false;
      try {
        request = window.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = function () {
        var database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
        if (!database.objectStoreNames.contains(WEATHER_STORE)) {
          database.createObjectStore(WEATHER_STORE);
        }
      };
      request.onsuccess = function () {
        if (settled) {
          closeDatabase(request.result);
          return;
        }
        settled = true;
        resolve(request.result);
      };
      request.onerror = function () {
        if (settled) {
          return;
        }
        settled = true;
        reject(request.error || new Error("IndexedDB open failed"));
      };
    });
  }

  function closeDatabase(database) {
    if (!database) {
      return;
    }
    try {
      database.close();
    } catch (ignore) {
      /* noop */
    }
  }

  function readOnce(storeName) {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve, reject) {
        var transaction = null;
        var result = null;
        var settled = false;
        function finish(error) {
          if (settled) {
            return;
          }
          settled = true;
          closeDatabase(database);
          if (error) {
            reject(error);
          } else {
            resolve(result === undefined ? null : result);
          }
        }
        try {
          transaction = database.transaction(storeName, "readonly");
          var request = transaction.objectStore(storeName).get(KEY);
          request.onsuccess = function () {
            result = request.result;
          };
          request.onerror = function () {
            finish(request.error || new Error("读取本机资料失败"));
          };
        } catch (error) {
          finish(error);
          return;
        }
        transaction.oncomplete = function () {
          finish(null);
        };
        transaction.onerror = function () {
          finish(transaction.error || new Error("读取本机资料失败"));
        };
        transaction.onabort = function () {
          finish(transaction.error || new Error("读取本机资料失败"));
        };
      });
    });
  }

  function writeOnce(storeName, record) {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve, reject) {
        var transaction = null;
        var request = null;
        var settled = false;
        function finish(error) {
          if (settled) {
            return;
          }
          settled = true;
          closeDatabase(database);
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        }
        try {
          transaction = database.transaction(storeName, "readwrite");
          request = transaction.objectStore(storeName).put(record, KEY);
        } catch (error) {
          if (transaction) {
            try {
              transaction.abort();
            } catch (ignore) {
              /* noop */
            }
          }
          finish(error);
          return;
        }
        request.onerror = function () {
          finish(request.error || new Error("保存本机资料失败"));
        };
        transaction.onerror = function () {
          finish(transaction.error || request.error || new Error("保存本机资料失败"));
        };
        transaction.onabort = function () {
          finish(transaction.error || request.error || new Error("保存本机资料失败"));
        };
        transaction.oncomplete = function () {
          finish(null);
        };
      });
    });
  }

  function deleteOnce(storeName) {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve, reject) {
        var transaction = null;
        var request = null;
        var settled = false;
        function finish(error) {
          if (settled) {
            return;
          }
          settled = true;
          closeDatabase(database);
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        }
        try {
          transaction = database.transaction(storeName, "readwrite");
          request = transaction.objectStore(storeName).delete(KEY);
        } catch (error) {
          if (transaction) {
            try {
              transaction.abort();
            } catch (ignore) {
              /* noop */
            }
          }
          finish(error);
          return;
        }
        request.onerror = function () {
          finish(request.error || new Error("清理本机缓存失败"));
        };
        transaction.onerror = function () {
          finish(transaction.error || request.error || new Error("清理本机缓存失败"));
        };
        transaction.onabort = function () {
          finish(transaction.error || request.error || new Error("清理本机缓存失败"));
        };
        transaction.oncomplete = function () {
          finish(null);
        };
      });
    });
  }

  function isTransient(error) {
    var name = error && error.name;
    return name === "UnknownError" || name === "InvalidStateError" || name === "AbortError" || name === "TransactionInactiveError";
  }

  function withRetry(operation) {
    return operation().catch(function (error) {
      if (!isTransient(error)) {
        throw error;
      }
      return operation();
    });
  }

  function readRaw() {
    return withRetry(function () {
      return readOnce(STORE_NAME);
    });
  }

  function writeRaw(record) {
    return withRetry(function () {
      return writeOnce(STORE_NAME, record);
    });
  }

  function snapshot(profile) {
    var source = profile || {};
    return {
      schemaVersion: SCHEMA_VERSION,
      name: BS.util.trim(source.name),
      birthDate: BS.util.trim(source.birthDate),
      palette: source.palette === "light" || source.palette === "dark" ? source.palette : "auto",
      lightInk: BS.util.normalizeHex(source.lightInk) || DEFAULT_LIGHT_INK,
      darkInk: BS.util.normalizeHex(source.darkInk) || DEFAULT_DARK_INK,
      weatherPreview: WEATHER_PREVIEW_KINDS[source.weatherPreview] ? source.weatherPreview : "",
      location: normalizeLocation(source.location) || cloneLocation(DEFAULT_LOCATION),
      photo: normalizePhoto(source.photo),
      updatedAt: typeof source.updatedAt === "number" ? source.updatedAt : Date.now()
    };
  }

  BS.store = {
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    SCHEMA_VERSION: SCHEMA_VERSION,
    DEFAULT_LIGHT_INK: DEFAULT_LIGHT_INK,
    DEFAULT_DARK_INK: DEFAULT_DARK_INK,
    WEATHER_PREVIEW_KINDS: WEATHER_PREVIEW_KINDS,
    DEFAULT_LOCATION: DEFAULT_LOCATION,
    defaultProfile: defaultProfile,
    normalizeLocation: normalizeLocation,
    normalizePhoto: normalizePhoto,
    locationKey: locationKey,
    normalize: normalize,
    snapshot: snapshot,
    load: function () {
      return readRaw().then(function (raw) {
        return raw ? normalize(raw) : null;
      });
    },
    save: function (profile) {
      var record = snapshot(profile);
      return writeRaw(record).then(function () {
        return record;
      });
    },
    loadWeather: function () {
      return withRetry(function () {
        return readOnce(WEATHER_STORE);
      }).then(function (raw) {
        return normalizeWeatherCache(raw);
      });
    },
    saveWeather: function (cache) {
      var record = normalizeWeatherCache(cache);
      if (!record) {
        return Promise.reject(new Error("无效的天气缓存"));
      }
      return withRetry(function () {
        return writeOnce(WEATHER_STORE, record);
      }).then(function () {
        return record;
      });
    },
    clearWeather: function () {
      return withRetry(function () {
        return deleteOnce(WEATHER_STORE);
      });
    }
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var MAX_SIDE = 2048;
  var JPEG_QUALITY = 0.86;
  var READ_ERROR = "无法读取这张照片，请换一张 JPG 或 PNG 图片。";
  var TYPE_ERROR = "请选择 JPG 或 PNG 格式的照片。";
  var PROCESS_ERROR = "这张照片处理失败，请换一张再试。";
  var EMPTY_ERROR = "没有选中照片，请再试一次。";

  function readUint16(bytes, offset, littleEndian) {
    if (littleEndian) {
      return bytes[offset] + bytes[offset + 1] * 256;
    }
    return bytes[offset] * 256 + bytes[offset + 1];
  }

  function readUint32(bytes, offset, littleEndian) {
    if (littleEndian) {
      return bytes[offset] + bytes[offset + 1] * 256 + bytes[offset + 2] * 65536 + bytes[offset + 3] * 16777216;
    }
    return bytes[offset] * 16777216 + bytes[offset + 1] * 65536 + bytes[offset + 2] * 256 + bytes[offset + 3];
  }

  function isSofMarker(marker) {
    return marker === 0xC0 || marker === 0xC1 || marker === 0xC2 || marker === 0xC3 ||
      marker === 0xC5 || marker === 0xC6 || marker === 0xC7 ||
      marker === 0xC9 || marker === 0xCA || marker === 0xCB ||
      marker === 0xCD || marker === 0xCE || marker === 0xCF;
  }

  function parseExifOrientation(bytes, start, end) {
    if (end - start < 8) {
      return 0;
    }
    var littleEndian;
    if (bytes[start] === 0x49 && bytes[start + 1] === 0x49) {
      littleEndian = true;
    } else if (bytes[start] === 0x4D && bytes[start + 1] === 0x4D) {
      littleEndian = false;
    } else {
      return 0;
    }
    if (readUint16(bytes, start + 2, littleEndian) !== 0x002A) {
      return 0;
    }
    var ifdOffset = readUint32(bytes, start + 4, littleEndian);
    var ifd = start + ifdOffset;
    if (ifd < start || ifd + 2 > end) {
      return 0;
    }
    var count = readUint16(bytes, ifd, littleEndian);
    if (count > 512) {
      return 0;
    }
    var index;
    for (index = 0; index < count; index += 1) {
      var entry = ifd + 2 + index * 12;
      if (entry + 12 > end) {
        break;
      }
      if (readUint16(bytes, entry, littleEndian) === 0x0112) {
        var type = readUint16(bytes, entry + 2, littleEndian);
        var valueCount = readUint32(bytes, entry + 4, littleEndian);
        if (type === 3 && valueCount >= 1) {
          var value = readUint16(bytes, entry + 8, littleEndian);
          return value >= 1 && value <= 8 ? value : 0;
        }
        return 0;
      }
    }
    return 0;
  }

  function parseJpegStructure(bytes) {
    var length = bytes.length;
    if (length < 4 || bytes[0] !== 0xFF || bytes[1] !== 0xD8) {
      return null;
    }
    var result = { orientation: 1, width: 0, height: 0, strip: [] };
    var pos = 2;
    while (pos < length) {
      if (bytes[pos] !== 0xFF) {
        break;
      }
      var markerStart = pos;
      while (pos < length && bytes[pos] === 0xFF) {
        pos += 1;
      }
      if (pos >= length) {
        break;
      }
      var marker = bytes[pos];
      pos += 1;
      if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) {
        continue;
      }
      if (marker === 0xD9 || marker === 0xDA) {
        break;
      }
      if (pos + 2 > length) {
        break;
      }
      var segmentLength = readUint16(bytes, pos, false);
      if (segmentLength < 2 || pos + segmentLength > length) {
        break;
      }
      var dataStart = pos + 2;
      var dataEnd = pos + segmentLength;
      if (marker === 0xE1 && dataEnd - dataStart >= 6 &&
        bytes[dataStart] === 0x45 && bytes[dataStart + 1] === 0x78 &&
        bytes[dataStart + 2] === 0x69 && bytes[dataStart + 3] === 0x66 &&
        bytes[dataStart + 4] === 0x00 && bytes[dataStart + 5] === 0x00) {
        var orientation = parseExifOrientation(bytes, dataStart + 6, dataEnd);
        if (orientation) {
          result.orientation = orientation;
        }
        result.strip.push([markerStart, dataEnd]);
      } else if (isSofMarker(marker) && dataEnd - dataStart >= 5) {
        result.height = readUint16(bytes, dataStart + 1, false);
        result.width = readUint16(bytes, dataStart + 3, false);
      }
      pos = dataEnd;
    }
    return result;
  }

  function stripRanges(bytes, ranges) {
    if (!ranges || !ranges.length) {
      return bytes;
    }
    var total = bytes.length;
    var index;
    for (index = 0; index < ranges.length; index += 1) {
      total -= ranges[index][1] - ranges[index][0];
    }
    var output = new Uint8Array(total);
    var cursor = 0;
    var writeOffset = 0;
    for (index = 0; index < ranges.length; index += 1) {
      var rangeStart = ranges[index][0];
      var rangeEnd = ranges[index][1];
      if (rangeStart > cursor) {
        output.set(bytes.subarray(cursor, rangeStart), writeOffset);
        writeOffset += rangeStart - cursor;
      }
      cursor = rangeEnd;
    }
    if (cursor < bytes.length) {
      output.set(bytes.subarray(cursor), writeOffset);
    }
    return output;
  }

  function readFileBytes(file) {
    return new Promise(function (resolve, reject) {
      var reader;
      try {
        reader = new FileReader();
      } catch (error) {
        reject(new Error(READ_ERROR));
        return;
      }
      reader.onload = function () {
        resolve(new Uint8Array(reader.result));
      };
      reader.onerror = function () {
        reject(new Error(READ_ERROR));
      };
      reader.onabort = function () {
        reject(new Error(READ_ERROR));
      };
      try {
        reader.readAsArrayBuffer(file);
      } catch (error) {
        reject(new Error(READ_ERROR));
      }
    });
  }

  function loadImage(blob) {
    return new Promise(function (resolve, reject) {
      var url;
      try {
        url = URL.createObjectURL(blob);
      } catch (error) {
        reject(new Error(READ_ERROR));
        return;
      }
      var image = new Image();
      var settled = false;
      function release() {
        image.onload = null;
        image.onerror = null;
        try {
          URL.revokeObjectURL(url);
        } catch (ignore) {
          /* noop */
        }
      }
      image.onload = function () {
        if (settled) {
          return;
        }
        settled = true;
        release();
        if (!image.naturalWidth || !image.naturalHeight) {
          reject(new Error(READ_ERROR));
          return;
        }
        resolve(image);
      };
      image.onerror = function () {
        if (settled) {
          return;
        }
        settled = true;
        release();
        reject(new Error(READ_ERROR));
      };
      image.src = url;
    });
  }

  function orientationMatrix(orientation, width, height) {
    if (orientation === 2) {
      return [-1, 0, 0, 1, width, 0];
    }
    if (orientation === 3) {
      return [-1, 0, 0, -1, width, height];
    }
    if (orientation === 4) {
      return [1, 0, 0, -1, 0, height];
    }
    if (orientation === 5) {
      return [0, 1, 1, 0, 0, 0];
    }
    if (orientation === 6) {
      return [0, 1, -1, 0, height, 0];
    }
    if (orientation === 7) {
      return [0, -1, -1, 0, height, width];
    }
    if (orientation === 8) {
      return [0, -1, 1, 0, 0, width];
    }
    return [1, 0, 0, 1, 0, 0];
  }

  function orientToJpeg(image, orientation) {
    var width = image.naturalWidth;
    var height = image.naturalHeight;
    var swapped = orientation >= 5;
    var orientedWidth = swapped ? height : width;
    var orientedHeight = swapped ? width : height;
    var scale = Math.min(1, MAX_SIDE / Math.max(orientedWidth, orientedHeight));
    var targetWidth = Math.max(1, Math.round(orientedWidth * scale));
    var targetHeight = Math.max(1, Math.round(orientedHeight * scale));
    var canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    var context = canvas.getContext("2d");
    if (!context) {
      throw new Error(PROCESS_ERROR);
    }
    try {
      context.imageSmoothingEnabled = true;
      if ("imageSmoothingQuality" in context) {
        context.imageSmoothingQuality = "high";
      }
    } catch (ignore) {
      /* optional quality hint */
    }
    var scaleX = targetWidth / orientedWidth;
    var scaleY = targetHeight / orientedHeight;
    var matrix = orientationMatrix(orientation, width, height);
    context.save();
    context.scale(scaleX, scaleY);
    context.transform(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]);
    context.drawImage(image, 0, 0);
    context.restore();
    var dataUrl;
    try {
      dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
    } catch (error) {
      throw new Error(PROCESS_ERROR);
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (!dataUrl || dataUrl.indexOf("data:image/jpeg;base64,") !== 0) {
      throw new Error(PROCESS_ERROR);
    }
    return {
      kind: "photo",
      dataUrl: dataUrl,
      width: targetWidth,
      height: targetHeight,
      orientation: orientation
    };
  }

  function processFile(file) {
    return Promise.resolve()
      .then(function () {
        if (!file) {
          throw new Error(EMPTY_ERROR);
        }
        if (file.type && file.type.indexOf("image/") !== 0) {
          throw new Error(TYPE_ERROR);
        }
        return readFileBytes(file);
      })
      .then(function (bytes) {
        if (!bytes || !bytes.length) {
          throw new Error(READ_ERROR);
        }
        var jpeg = parseJpegStructure(bytes);
        var orientation = jpeg ? jpeg.orientation : 1;
        var decodedBytes = jpeg && jpeg.strip.length ? stripRanges(bytes, jpeg.strip) : bytes;
        var mime = bytes[0] === 0xFF && bytes[1] === 0xD8 ? "image/jpeg" : (file.type || "image/jpeg");
        var blob;
        try {
          blob = new Blob([decodedBytes], { type: mime });
        } catch (error) {
          throw new Error(READ_ERROR);
        }
        return loadImage(blob).then(function (image) {
          return orientToJpeg(image, orientation);
        });
      })
      .catch(function (error) {
        if (error && error.message && /[\u4e00-\u9fff]/.test(error.message)) {
          throw error;
        }
        throw new Error(READ_ERROR);
      });
  }

  BS.photo = {
    MAX_SIDE: MAX_SIDE,
    processFile: processFile
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var HOUR_MS = 60 * 60 * 1000;
  var DAY_MS = 24 * HOUR_MS;
  var BEIJING_OFFSET = 8 * HOUR_MS;
  var LIGHT_BASE = "#fbf4e6";
  var DARK_BASE = "#0a1a1d";
  var DEFAULT_LIGHT_INK = "#0D3A31";
  var DEFAULT_DARK_INK = "#F8F0DC";
  var LIGHT_INKS = { ink: "#0d3a31", ink2: "#285247", soft: "#446459", icon: "#355d69" };
  var DARK_INKS = { ink: "#f8f0dc", ink2: "#e9e1cd", soft: "#cfcebc", icon: "#d3d8ca" };

  function hexToRgb(value) {
    var hex = BS.util.normalizeHex(value) || DEFAULT_LIGHT_INK;
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16)
    ];
  }

  function toHex(value) {
    var text = Math.max(0, Math.min(255, Math.round(value))).toString(16);
    return text.length < 2 ? "0" + text : text;
  }

  function mixInk(primary, base, weight) {
    var a = hexToRgb(primary);
    var b = hexToRgb(base);
    return "#" + toHex(a[0] * weight + b[0] * (1 - weight)) +
      toHex(a[1] * weight + b[1] * (1 - weight)) +
      toHex(a[2] * weight + b[2] * (1 - weight));
  }

  function inkSetFor(dark, lightInk, darkInk) {
    if (dark) {
      var darkPrimary = BS.util.normalizeHex(darkInk) || DEFAULT_DARK_INK;
      if (darkPrimary === DEFAULT_DARK_INK) {
        return DARK_INKS;
      }
      return {
        ink: darkPrimary.toLowerCase(),
        ink2: mixInk(darkPrimary, DARK_BASE, 0.92),
        soft: mixInk(darkPrimary, DARK_BASE, 0.80),
        icon: mixInk(darkPrimary, DARK_BASE, 0.86)
      };
    }
    var lightPrimary = BS.util.normalizeHex(lightInk) || DEFAULT_LIGHT_INK;
    if (lightPrimary === DEFAULT_LIGHT_INK) {
      return LIGHT_INKS;
    }
    return {
      ink: lightPrimary.toLowerCase(),
      ink2: mixInk(lightPrimary, LIGHT_BASE, 0.86),
      soft: mixInk(lightPrimary, LIGHT_BASE, 0.74),
      icon: mixInk(lightPrimary, LIGHT_BASE, 0.70)
    };
  }

  function linearize(channel) {
    var value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  }

  function analyzeImage(image) {
    if (!image || !image.naturalWidth || !image.naturalHeight) {
      return null;
    }
    var naturalWidth = image.naturalWidth;
    var naturalHeight = image.naturalHeight;
    var aspect = 1024 / 768;
    var sourceX = 0;
    var sourceY = 0;
    var sourceWidth = naturalWidth;
    var sourceHeight = naturalHeight;
    if (naturalWidth / naturalHeight > aspect) {
      sourceWidth = naturalHeight * aspect;
      sourceX = (naturalWidth - sourceWidth) / 2;
    } else {
      sourceHeight = naturalWidth / aspect;
      sourceY = (naturalHeight - sourceHeight) / 2;
    }
    var canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 48;
    var context = canvas.getContext("2d");
    if (!context) {
      return null;
    }
    var pixels;
    try {
      context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, 64, 48);
      pixels = context.getImageData(0, 0, 64, 48).data;
    } catch (error) {
      return null;
    }
    var topValues = [];
    var bottomValues = [];
    var x;
    var y;
    for (y = 0; y < 48; y += 1) {
      for (x = 0; x < 64; x += 1) {
        var offset = (y * 64 + x) * 4;
        var luminance = 0.2126 * linearize(pixels[offset]) +
          0.7152 * linearize(pixels[offset + 1]) +
          0.0722 * linearize(pixels[offset + 2]);
        var nx = x / 63;
        var ny = y / 47;
        if (nx < 0.8 && ny < 0.76) {
          topValues.push(luminance);
        }
        if (nx > 0.03 && nx < 0.98 && ny > 0.82) {
          bottomValues.push(luminance);
        }
      }
    }
    canvas.width = 0;
    canvas.height = 0;
    if (!topValues.length || !bottomValues.length) {
      return null;
    }
    var topSum = 0;
    var bottomSum = 0;
    var index;
    for (index = 0; index < topValues.length; index += 1) {
      topSum += topValues[index];
    }
    for (index = 0; index < bottomValues.length; index += 1) {
      bottomSum += bottomValues[index];
    }
    var topMean = topSum / topValues.length;
    var bottomMean = bottomSum / bottomValues.length;
    var score = topMean * 0.72 + bottomMean * 0.28;
    topValues.sort(function (a, b) {
      return a - b;
    });
    var spread = topValues[Math.floor((topValues.length - 1) * 0.9)] -
      topValues[Math.floor((topValues.length - 1) * 0.1)];
    return {
      score: score,
      topMean: topMean,
      bottomMean: bottomMean,
      spread: spread,
      dark: score < 0.48,
      hard: spread > 0.55
    };
  }

  function beijingTimeOfDay(now) {
    var shifted = new Date((typeof now === "number" ? now : Date.now()) + BEIJING_OFFSET);
    return shifted.getUTCHours() * HOUR_MS +
      shifted.getUTCMinutes() * 60000 +
      shifted.getUTCSeconds() * 1000 +
      shifted.getUTCMilliseconds();
  }

  function isNight(now) {
    var time = beijingTimeOfDay(now);
    return time >= 22 * HOUR_MS || time < 7 * HOUR_MS;
  }

  function millisecondsUntilNightChange(now) {
    var stamp = typeof now === "number" ? now : Date.now();
    var time = beijingTimeOfDay(stamp);
    if (time < 7 * HOUR_MS) {
      return 7 * HOUR_MS - time;
    }
    if (time < 22 * HOUR_MS) {
      return 22 * HOUR_MS - time;
    }
    return DAY_MS - time + 7 * HOUR_MS;
  }

  function millisecondsUntilNextBoundary(now) {
    var stamp = typeof now === "number" ? now : Date.now();
    return Math.min(BS.date.millisecondsUntilNextBeijingDay(stamp), millisecondsUntilNightChange(stamp));
  }

  BS.tone = {
    DEFAULT_LIGHT_INK: DEFAULT_LIGHT_INK,
    DEFAULT_DARK_INK: DEFAULT_DARK_INK,
    inkSetFor: inkSetFor,
    analyzeImage: analyzeImage,
    isNight: isNight,
    millisecondsUntilNightChange: millisecondsUntilNightChange,
    millisecondsUntilNextBoundary: millisecondsUntilNextBoundary
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var ENDPOINT = "https://api.open-meteo.com/v1/forecast";
  var ATTRIBUTION_URL = "https://open-meteo.com/";
  var REQUEST_TIMEOUT = 8000;
  var WMO = {
    "0": "晴",
    "1": "晴间多云",
    "2": "多云",
    "3": "阴",
    "45": "雾",
    "48": "雾凇",
    "51": "毛毛雨",
    "53": "毛毛雨",
    "55": "浓毛毛雨",
    "56": "冻毛毛雨",
    "57": "强冻毛毛雨",
    "61": "小雨",
    "63": "中雨",
    "65": "大雨",
    "66": "冻雨",
    "67": "强冻雨",
    "71": "小雪",
    "73": "中雪",
    "75": "大雪",
    "77": "雪粒",
    "80": "阵雨",
    "81": "强阵雨",
    "82": "暴雨",
    "85": "阵雪",
    "86": "强阵雪",
    "95": "雷暴",
    "96": "雷暴伴小冰雹",
    "97": "强雷暴",
    "99": "强雷暴伴大冰雹"
  };
  var ICONS = {
    "0": "sun",
    "1": "partly",
    "2": "partly",
    "3": "overcast",
    "45": "fog",
    "48": "fog",
    "51": "rain",
    "53": "rain",
    "55": "rain",
    "56": "rain",
    "57": "rain",
    "61": "rain",
    "63": "rain",
    "65": "rain",
    "66": "rain",
    "67": "rain",
    "71": "snow",
    "73": "snow",
    "75": "snow",
    "77": "snow",
    "80": "rain",
    "81": "rain",
    "82": "rain",
    "85": "snow",
    "86": "snow",
    "95": "storm",
    "96": "storm",
    "97": "storm",
    "99": "storm"
  };

  function conditionFor(code) {
    return WMO[String(code)] || "未知天气";
  }

  function iconFor(code) {
    return ICONS[String(code)] || "cloud";
  }

  function buildUrl(location) {
    return ENDPOINT +
      "?latitude=" + encodeURIComponent(String(location.latitude)) +
      "&longitude=" + encodeURIComponent(String(location.longitude)) +
      "&current=temperature_2m,relative_humidity_2m,weather_code" +
      "&timezone=Asia%2FShanghai" +
      "&_=" + Date.now();
  }

  function parseResponse(data, location) {
    if (!data || typeof data !== "object" || !data.current || typeof data.current !== "object") {
      return null;
    }
    var current = data.current;
    var temperature = current.temperature_2m;
    var humidity = current.relative_humidity_2m;
    var code = current.weather_code;
    if (typeof temperature !== "number" || !isFinite(temperature) || temperature < -100 || temperature > 100) {
      return null;
    }
    if (typeof humidity !== "number" || !isFinite(humidity) || humidity < 0 || humidity > 100) {
      return null;
    }
    if (typeof code !== "number" || !isFinite(code) || Math.floor(code) !== code || code < 0 || code > 99) {
      return null;
    }
    if (data.current_units && typeof data.current_units === "object") {
      var units = data.current_units;
      if (Object.prototype.hasOwnProperty.call(units, "temperature_2m") && units.temperature_2m !== "°C") {
        return null;
      }
      if (Object.prototype.hasOwnProperty.call(units, "relative_humidity_2m") && units.relative_humidity_2m !== "%") {
        return null;
      }
    }
    return {
      locationKey: BS.store.locationKey(location),
      locationDisplayName: location.displayName || (location.admin1 ? location.admin1 + " · " + location.name : location.name),
      latitude: Number(location.latitude),
      longitude: Number(location.longitude),
      temperatureC: temperature,
      humidity: humidity,
      code: code,
      condition: conditionFor(code),
      icon: iconFor(code),
      source: "Open-Meteo",
      fetchedAt: Date.now()
    };
  }

  function fetchCurrentWeather(location) {
    return new Promise(function (resolve, reject) {
      if (!location || !isFinite(Number(location.latitude)) || !isFinite(Number(location.longitude))) {
        reject(new Error("无效的天气地点"));
        return;
      }
      var request;
      var settled = false;
      function fail() {
        if (settled) {
          return;
        }
        settled = true;
        reject(new Error("天气暂时不可用"));
      }
      try {
        request = new XMLHttpRequest();
      } catch (error) {
        fail();
        return;
      }
      try {
        request.open("GET", buildUrl(location), true);
        request.timeout = REQUEST_TIMEOUT;
        request.withCredentials = false;
      } catch (error) {
        fail();
        return;
      }
      request.onload = function () {
        if (settled) {
          return;
        }
        if (request.status < 200 || request.status >= 300) {
          fail();
          return;
        }
        var data;
        try {
          data = JSON.parse(request.responseText);
        } catch (error) {
          fail();
          return;
        }
        var parsed = parseResponse(data, location);
        if (!parsed) {
          fail();
          return;
        }
        settled = true;
        resolve(parsed);
      };
      request.onerror = fail;
      request.ontimeout = fail;
      request.onabort = fail;
      try {
        request.send();
      } catch (error) {
        fail();
      }
    });
  }

  BS.weatherProvider = {
    ENDPOINT: ENDPOINT,
    ATTRIBUTION_URL: ATTRIBUTION_URL,
    conditionFor: conditionFor,
    iconFor: iconFor,
    parseResponse: parseResponse,
    fetchCurrentWeather: fetchCurrentWeather
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var REFRESH_MS = 30 * 60 * 1000;
  var handlers = null;
  var elements = {};
  var active = false;
  var cache = null;
  var stale = false;
  var inFlight = false;
  var loading = false;
  var activeKey = "";
  var refreshTimer = null;
  var requestSeq = 0;
  var AMBIENCE_KINDS = {
    sun: true,
    partly: true,
    overcast: true,
    fog: true,
    rain: true,
    snow: true,
    storm: true
  };
  var PREVIEW_WEATHER = {
    sun: { code: 0, temperatureC: 22, humidity: 45 },
    partly: { code: 2, temperatureC: 18, humidity: 58 },
    overcast: { code: 3, temperatureC: 15, humidity: 68 },
    fog: { code: 45, temperatureC: 11, humidity: 88 },
    rain: { code: 61, temperatureC: 16, humidity: 86 },
    snow: { code: 71, temperatureC: -2, humidity: 80 },
    storm: { code: 95, temperatureC: 21, humidity: 82 }
  };

  function cacheElements() {
    elements.block = BS.util.byId("weatherBlock");
    elements.empty = BS.util.byId("weatherEmpty");
    elements.iconUse = BS.util.byId("weatherIconUse");
    elements.temp = BS.util.byId("weatherTemp");
    elements.cond = BS.util.byId("weatherCond");
    elements.stale = BS.util.byId("weatherStale");
    elements.humidity = BS.util.byId("weatherHumidity");
    elements.location = BS.util.byId("weatherLocation");
    elements.source = BS.util.byId("weatherSource");
    elements.emptyText = BS.util.byId("weatherEmptyText");
    elements.emptyLocation = BS.util.byId("weatherEmptyLocation");
    elements.emptyDot = BS.util.byId("weatherEmptyDot");
    elements.ambience = BS.util.byId("weatherAmbience");
    elements.foreground = BS.util.byId("weatherFront");
  }

  function setAmbience(kind) {
    var next = AMBIENCE_KINDS[kind] ? kind : "";
    if (elements.ambience && elements.ambience.getAttribute("data-kind") !== next) {
      elements.ambience.setAttribute("data-kind", next);
    }
    if (elements.foreground && elements.foreground.getAttribute("data-kind") !== next) {
      elements.foreground.setAttribute("data-kind", next);
    }
    if (BS.particles) {
      BS.particles.setKind(next);
    }
    if (handlers && handlers.setWeatherKind) {
      handlers.setWeatherKind(next);
    }
  }

  function isReady() {
    return Boolean(handlers && handlers.isProfileReady());
  }

  function previewKind() {
    var kind = handlers && handlers.getWeatherPreview ? handlers.getWeatherPreview() : "";
    return PREVIEW_WEATHER[kind] ? kind : "";
  }

  function clearTimer() {
    if (refreshTimer !== null) {
      window.clearTimeout(refreshTimer);
      refreshTimer = null;
    }
  }

  function schedule() {
    clearTimer();
    if (!active || !isReady() || document.hidden) {
      return;
    }
    refreshTimer = window.setTimeout(function () {
      refreshTimer = null;
      if (document.hidden) {
        return;
      }
      refresh();
    }, REFRESH_MS);
  }

  function formatTemperature(value) {
    var rounded = Math.round(value);
    if (Math.abs(value - rounded) < 0.05) {
      return String(rounded);
    }
    return (Math.round(value * 10) / 10).toFixed(1);
  }

  function setIcon(name) {
    var reference = "#icon-" + (name || "cloud");
    elements.iconUse.setAttribute("href", reference);
    try {
      elements.iconUse.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", reference);
    } catch (ignore) {
      /* href is sufficient on modern engines */
    }
  }

  function render() {
    if (!isReady()) {
      elements.block.hidden = true;
      elements.empty.hidden = true;
      setAmbience("");
      return;
    }
    var preview = previewKind();
    if (preview) {
      var previewInfo = PREVIEW_WEATHER[preview];
      var previewState = handlers.getState();
      elements.block.hidden = false;
      elements.empty.hidden = true;
      elements.emptyText.textContent = "";
      elements.emptyLocation.textContent = "";
      elements.emptyDot.hidden = true;
      elements.temp.textContent = formatTemperature(previewInfo.temperatureC) + "°C";
      elements.cond.textContent = BS.weatherProvider.conditionFor(previewInfo.code);
      elements.stale.textContent = "预览";
      elements.stale.hidden = false;
      elements.humidity.textContent = "湿度 " + previewInfo.humidity + "%";
      elements.location.textContent = previewState.location.displayName || previewState.location.name || "";
      setIcon(preview);
      setAmbience(preview);
      return;
    }
    var state = handlers.getState();
    var key = BS.store.locationKey(state.location);
    var usable = cache && cache.locationKey === key ? cache : null;
    if (usable) {
      elements.block.hidden = false;
      elements.empty.hidden = true;
      elements.emptyText.textContent = "";
      elements.emptyLocation.textContent = "";
      elements.emptyDot.hidden = true;
      elements.temp.textContent = formatTemperature(usable.temperatureC) + "°C";
      elements.cond.textContent = usable.condition;
      elements.stale.textContent = "已过期";
      elements.stale.hidden = !stale;
      elements.humidity.textContent = "湿度 " + Math.round(usable.humidity) + "%";
      elements.location.textContent = usable.locationDisplayName || state.location.displayName || "";
      setIcon(usable.icon);
      setAmbience(stale || usable.condition === "未知天气" ? "" : usable.icon);
      return;
    }
    elements.block.hidden = true;
    elements.temp.textContent = "";
    elements.cond.textContent = "";
    elements.stale.hidden = true;
    elements.humidity.textContent = "";
    elements.location.textContent = "";
    setIcon("cloud");
    elements.empty.hidden = false;
    elements.emptyText.textContent = loading || inFlight ? "正在获取天气…" : "天气暂时不可用";
    elements.emptyLocation.textContent = state.location.displayName || state.location.name || "";
    elements.emptyDot.hidden = !elements.emptyLocation.textContent;
    setAmbience("");
  }

  function loadCacheFor(key) {
    loading = true;
    render();
    return BS.store.loadWeather().then(function (saved) {
      if (!active || !isReady() || BS.store.locationKey(handlers.getState().location) !== key) {
        return;
      }
      if (saved && saved.locationKey === key) {
        cache = saved;
      } else {
        cache = null;
      }
      stale = false;
      loading = false;
      render();
    }, function () {
      if (!active || !isReady() || BS.store.locationKey(handlers.getState().location) !== key) {
        return;
      }
      cache = null;
      loading = false;
      render();
    });
  }

  function refresh() {
    if (!active || !isReady() || document.hidden || inFlight) {
      return;
    }
    var state = handlers.getState();
    var location = state.location;
    var key = BS.store.locationKey(location);
    var requestId = requestSeq + 1;
    requestSeq = requestId;
    inFlight = true;
    if (!cache) {
      loading = true;
    }
    render();
    BS.weatherProvider.fetchCurrentWeather(location).then(function (result) {
      if (requestId !== requestSeq || !active || !isReady()) {
        return;
      }
      inFlight = false;
      loading = false;
      if (BS.store.locationKey(handlers.getState().location) !== key) {
        return;
      }
      cache = result;
      stale = false;
      render();
      try {
        var saved = handlers.saveCache(result);
        if (saved && typeof saved.then === "function") {
          saved.then(null, function () {
            /* cache persistence is best effort; the screen already shows fresh data */
          });
        }
      } catch (ignore) {
        /* noop */
      }
      schedule();
    }, function () {
      if (requestId !== requestSeq || !active || !isReady()) {
        return;
      }
      inFlight = false;
      loading = false;
      if (BS.store.locationKey(handlers.getState().location) !== key) {
        return;
      }
      if (cache && cache.locationKey === key) {
        stale = true;
      } else {
        cache = null;
      }
      render();
      schedule();
    });
  }

  function resume(forceRefresh) {
    if (!isReady()) {
      reset();
      return;
    }
    var force = Boolean(forceRefresh);
    var state = handlers.getState();
    var key = BS.store.locationKey(state.location);
    var wasInactive = !active || !activeKey;
    var locationChanged = Boolean(activeKey) && activeKey !== key;
    active = true;
    activeKey = key;
    if (wasInactive || locationChanged || force) {
      requestSeq += 1;
      cache = null;
      stale = false;
      inFlight = false;
      loading = true;
      render();
      schedule();
      var cleanup = locationChanged || force
        ? BS.store.clearWeather().then(function () {
            return null;
          }, function () {
            return null;
          })
        : Promise.resolve(null);
      cleanup.then(function () {
        if (!active || !isReady() || BS.store.locationKey(handlers.getState().location) !== key) {
          return;
        }
        if (force) {
          render();
          refresh();
          return;
        }
        loadCacheFor(key).then(function () {
          if (!active || !isReady() || BS.store.locationKey(handlers.getState().location) !== key) {
            return;
          }
          schedule();
          refresh();
        });
      });
      return;
    }
    render();
    schedule();
    if (!cache) {
      refresh();
    }
  }

  function reset() {
    active = false;
    activeKey = "";
    cache = null;
    stale = false;
    loading = false;
    inFlight = false;
    requestSeq += 1;
    clearTimer();
    render();
  }

  function init(options) {
    handlers = options;
    cacheElements();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        clearTimer();
        return;
      }
      if (!active || !isReady()) {
        return;
      }
      render();
      schedule();
      refresh();
    }, false);
    window.addEventListener("online", function () {
      if (!active || !isReady()) {
        return;
      }
      schedule();
      refresh();
    }, false);
    window.addEventListener("pageshow", function (event) {
      if (!event || !event.persisted || !active || !isReady()) {
        return;
      }
      render();
      schedule();
      refresh();
    }, false);
  }

  BS.weather = {
    init: init,
    resume: resume,
    refresh: refresh,
    reset: reset
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var ENDPOINT = "https://nominatim.openstreetmap.org/search";
  var ATTRIBUTION_URL = "https://www.openstreetmap.org/copyright";
  var TIMEOUT = 8000;

  function failure(code, message) {
    var error = new Error(message);
    error.code = code;
    return error;
  }

  function buildSearchUrl(query) {
    return ENDPOINT +
      "?format=jsonv2" +
      "&q=" + encodeURIComponent(BS.util.trim(query)) +
      "&addressdetails=1" +
      "&limit=8" +
      "&countrycodes=cn" +
      "&accept-language=zh-CN";
  }

  function coordinate(value) {
    if (typeof value !== "number" && typeof value !== "string") {
      return null;
    }
    if (typeof value === "string" && !BS.util.trim(value)) {
      return null;
    }
    var parsed = Number(value);
    return isFinite(parsed) ? parsed : null;
  }

  function normalizeCandidate(item) {
    if (!item || typeof item !== "object") {
      return null;
    }
    var address = item.address && typeof item.address === "object" ? item.address : {};
    var name = BS.util.trim(item.name);
    if (!name) {
      var displayNameFallback = BS.util.trim(item.display_name);
      if (displayNameFallback) {
        name = BS.util.trim(displayNameFallback.split(",")[0]);
      }
    }
    if (!name) {
      return null;
    }
    var latitude = coordinate(item.lat);
    var longitude = coordinate(item.lon);
    if (latitude === null || longitude === null || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return null;
    }
    var admin1 = BS.util.trim(address.state || address.province || address.region || "");
    var city = BS.util.trim(address.city || address.town || address.municipality || "");
    var county = BS.util.trim(address.county || address.district || address.city_district || "");
    var country = BS.util.trim(address.country || "");
    var admin2 = "";
    if (city && city !== name && city !== admin1) {
      admin2 = city;
    } else if (county && county !== name && county !== admin1 && county !== city) {
      admin2 = county;
    }
    var displayLead = admin2 || admin1;
    var displayName = displayLead && displayLead !== name ? displayLead + " · " + name : name;
    var subtitleParts = [];
    if (admin2) {
      subtitleParts.push(admin2);
    }
    if (admin1 && subtitleParts.indexOf(admin1) < 0) {
      subtitleParts.push(admin1);
    }
    if (country && subtitleParts.indexOf(country) < 0) {
      subtitleParts.push(country);
    }
    var subtype = BS.util.trim(item.osm_type);
    var osmId = item.osm_id !== undefined && item.osm_id !== null ? String(item.osm_id) : "";
    var placeId = item.place_id !== undefined && item.place_id !== null ? String(item.place_id) : "";
    var id = subtype && osmId ? subtype + "-" + osmId : (placeId ? "place-" + placeId : "geo-" + latitude.toFixed(4) + "-" + longitude.toFixed(4));
    return {
      id: id,
      name: name,
      admin1: admin1,
      admin2: admin2,
      country: country,
      displayName: displayName,
      subtitle: subtitleParts.length ? subtitleParts.join(" · ") : displayName,
      latitude: latitude,
      longitude: longitude
    };
  }

  function fetchLocations(query) {
    var text = BS.util.trim(query);
    if (!text) {
      return Promise.reject(failure("empty", "请输入地点名称后再搜索。"));
    }
    return new Promise(function (resolve, reject) {
      var request;
      var settled = false;
      function fail(error) {
        if (settled) {
          return;
        }
        settled = true;
        reject(error);
      }
      try {
        request = new XMLHttpRequest();
      } catch (error) {
        fail(failure("network", "地点搜索暂时不可用，请检查网络后重试。"));
        return;
      }
      try {
        request.open("GET", buildSearchUrl(text), true);
        request.timeout = TIMEOUT;
        request.withCredentials = false;
      } catch (error) {
        fail(failure("network", "地点搜索暂时不可用，请检查网络后重试。"));
        return;
      }
      request.onload = function () {
        if (settled) {
          return;
        }
        if (request.status < 200 || request.status >= 300) {
          fail(failure("service", "地点搜索服务返回异常，请稍后再试。"));
          return;
        }
        var data;
        try {
          data = JSON.parse(request.responseText);
        } catch (error) {
          fail(failure("service", "地点搜索服务返回异常，请稍后再试。"));
          return;
        }
        if (!Object.prototype.toString || Object.prototype.toString.call(data) !== "[object Array]") {
          fail(failure("service", "地点搜索服务返回异常，请稍后再试。"));
          return;
        }
        var candidates = [];
        var seen = {};
        var index;
        for (index = 0; index < data.length; index += 1) {
          var candidate = normalizeCandidate(data[index]);
          if (!candidate) {
            continue;
          }
          var key = candidate.name + "|" + candidate.latitude.toFixed(4) + "|" + candidate.longitude.toFixed(4);
          if (!seen[key]) {
            seen[key] = true;
            candidates.push(candidate);
          }
        }
        if (data.length && !candidates.length) {
          fail(failure("service", "地点搜索服务返回异常，请稍后再试。"));
          return;
        }
        settled = true;
        resolve(candidates);
      };
      request.onerror = function () {
        fail(failure("network", "地点搜索暂时不可用，请检查网络后重试。"));
      };
      request.ontimeout = function () {
        fail(failure("network", "地点搜索暂时不可用，请检查网络后重试。"));
      };
      request.onabort = function () {
        fail(failure("network", "地点搜索暂时不可用，请检查网络后重试。"));
      };
      try {
        request.send();
      } catch (error) {
        fail(failure("network", "地点搜索暂时不可用，请检查网络后重试。"));
      }
    });
  }

  BS.geocode = {
    ENDPOINT: ENDPOINT,
    ATTRIBUTION_URL: ATTRIBUTION_URL,
    buildSearchUrl: buildSearchUrl,
    fetchLocations: fetchLocations
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var FORMAT = "babyspace-backup";
  var VERSION = 1;
  var MAX_PHOTO_SIDE = 2048;
  var PREFIX = "data:image/jpeg;base64,";
  var PALETTE_TEXT = { auto: "自动", light: "亮版", dark: "暗版" };

  function invalid(message) {
    var error = new Error(message);
    error.code = "invalid-backup";
    return error;
  }

  function isObject(value) {
    return Boolean(value) && typeof value === "object" && Object.prototype.toString.call(value) === "[object Object]";
  }

  function paletteText(value) {
    return PALETTE_TEXT[value] || value;
  }

  function normalizedLocation(value) {
    if (!isObject(value)) {
      return null;
    }
    var name = BS.util.trim(value.name);
    var displayName = BS.util.trim(value.displayName);
    if (!name || !displayName) {
      return null;
    }
    if (typeof value.admin1 !== "undefined" && typeof value.admin1 !== "string") {
      return null;
    }
    if (typeof value.admin2 !== "undefined" && typeof value.admin2 !== "string") {
      return null;
    }
    if (typeof value.country !== "undefined" && typeof value.country !== "string") {
      return null;
    }
    if (typeof value.latitude !== "number" || typeof value.longitude !== "number" ||
      !isFinite(value.latitude) || !isFinite(value.longitude) ||
      value.latitude < -90 || value.latitude > 90 || value.longitude < -180 || value.longitude > 180) {
      return null;
    }
    var normalized = BS.store.normalizeLocation({
      id: typeof value.id === "string" ? value.id : "",
      name: name,
      admin1: typeof value.admin1 === "string" ? value.admin1 : "",
      admin2: typeof value.admin2 === "string" ? value.admin2 : "",
      country: typeof value.country === "string" ? value.country : "",
      displayName: displayName,
      latitude: value.latitude,
      longitude: value.longitude
    });
    if (!normalized || normalized.displayName !== displayName) {
      return null;
    }
    return normalized;
  }

  function validatePhoto(photo) {
    if (!isObject(photo)) {
      return Promise.reject(invalid("备份缺少主视觉设置。"));
    }
    if (photo.kind === "art") {
      return Promise.resolve({ kind: "art" });
    }
    if (photo.kind !== "photo") {
      return Promise.reject(invalid("备份中的照片无效或已损坏。"));
    }
    var dataUrl = photo.dataUrl;
    var width = photo.width;
    var height = photo.height;
    if (typeof dataUrl !== "string" || dataUrl.indexOf(PREFIX) !== 0) {
      return Promise.reject(invalid("备份中的照片无效或已损坏。"));
    }
    if (typeof width !== "number" || typeof height !== "number" ||
      Math.floor(width) !== width || Math.floor(height) !== height ||
      width < 1 || height < 1 || Math.max(width, height) > MAX_PHOTO_SIDE) {
      return Promise.reject(invalid("备份中的照片无效或已损坏。"));
    }
    var payload = dataUrl.slice(PREFIX.length);
    if (payload.length < 32 || payload.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) {
      return Promise.reject(invalid("备份中的照片无效或已损坏。"));
    }
    var binary;
    try {
      binary = window.atob(payload);
    } catch (error) {
      return Promise.reject(invalid("备份中的照片无效或已损坏。"));
    }
    if (binary.length < 4 || binary.charCodeAt(0) !== 0xFF || binary.charCodeAt(1) !== 0xD8 ||
      binary.charCodeAt(binary.length - 2) !== 0xFF || binary.charCodeAt(binary.length - 1) !== 0xD9) {
      return Promise.reject(invalid("备份中的照片无效或已损坏。"));
    }
    return new Promise(function (resolve, reject) {
      var image = new Image();
      var settled = false;
      function accept() {
        if (settled) {
          return;
        }
        settled = true;
        if (image.naturalWidth !== width || image.naturalHeight !== height ||
          Math.max(image.naturalWidth, image.naturalHeight) > MAX_PHOTO_SIDE) {
          reject(invalid("备份中的照片无效或已损坏。"));
          return;
        }
        resolve({ kind: "photo", dataUrl: dataUrl, width: width, height: height });
      }
      image.onload = function () {
        if (typeof image.decode === "function") {
          image.decode().then(accept, function () {
            if (settled) {
              return;
            }
            settled = true;
            reject(invalid("备份中的照片无效或已损坏。"));
          });
        } else {
          accept();
        }
      };
      image.onerror = function () {
        if (settled) {
          return;
        }
        settled = true;
        reject(invalid("备份中的照片无效或已损坏。"));
      };
      image.src = dataUrl;
    });
  }

  function createBackup(profile) {
    var source = profile || {};
    var location = BS.store.normalizeLocation(source.location) || BS.store.normalizeLocation(BS.store.DEFAULT_LOCATION);
    var photo = BS.store.normalizePhoto(source.photo);
    return {
      format: FORMAT,
      version: VERSION,
      exportedAt: new Date().toISOString(),
      appVersion: BS.build ? BS.build.version : "",
      profile: {
        name: BS.util.trim(source.name),
        birthDate: BS.util.trim(source.birthDate),
        palette: source.palette === "light" || source.palette === "dark" ? source.palette : "auto",
        lightInk: BS.util.normalizeHex(source.lightInk) || BS.store.DEFAULT_LIGHT_INK,
        darkInk: BS.util.normalizeHex(source.darkInk) || BS.store.DEFAULT_DARK_INK,
        location: {
          id: location.id,
          name: location.name,
          admin1: location.admin1,
          admin2: location.admin2,
          country: location.country,
          displayName: location.displayName,
          latitude: location.latitude,
          longitude: location.longitude
        },
        photo: photo.kind === "photo"
          ? { kind: "photo", dataUrl: photo.dataUrl, width: photo.width, height: photo.height }
          : { kind: "art" }
      }
    };
  }

  function serializeBackup(profile) {
    return JSON.stringify(createBackup(profile), null, 2);
  }

  function validateBackup(text, now) {
    return Promise.resolve()
      .then(function () {
        if (typeof text !== "string" || !BS.util.trim(text)) {
          throw invalid("备份文本为空。");
        }
        var data;
        try {
          data = JSON.parse(text);
        } catch (error) {
          throw invalid("备份文件不是有效的 JSON。");
        }
        if (!isObject(data)) {
          throw invalid("这不是 Babyspace 的备份文件。");
        }
        if (data.format !== FORMAT) {
          throw invalid("这不是 Babyspace 的备份文件。");
        }
        if (typeof data.version !== "number" || Math.floor(data.version) !== data.version || data.version !== VERSION) {
          throw invalid("不支持的备份版本。");
        }
        var profile = data.profile;
        if (!isObject(profile)) {
          throw invalid("备份缺少档案内容。");
        }
        if (typeof profile.name !== "string") {
          throw invalid("备份中的宝宝名字无效。");
        }
        var name = BS.util.trim(profile.name);
        if (!name || name.replace(/[\u200B-\u200D\uFEFF]/g, "") === "" || BS.util.codePointLength(name) > 12) {
          throw invalid("备份中的宝宝名字无效。");
        }
        if (typeof profile.birthDate !== "string" || BS.date.daysSinceBirth(profile.birthDate, now) === null) {
          throw invalid("备份中的出生日期无效或晚于今天。");
        }
        if (profile.palette !== "auto" && profile.palette !== "light" && profile.palette !== "dark") {
          throw invalid("备份中的画面配色无效。");
        }
        if (typeof profile.lightInk !== "string" || !/^#[0-9a-fA-F]{6}$/.test(profile.lightInk) ||
          typeof profile.darkInk !== "string" || !/^#[0-9a-fA-F]{6}$/.test(profile.darkInk)) {
          throw invalid("备份中的文字颜色无效。");
        }
        var location = normalizedLocation(profile.location);
        if (!location) {
          throw invalid("备份中的天气地点无效。");
        }
        return validatePhoto(profile.photo).then(function (photo) {
          var birth = BS.date.parse(profile.birthDate);
          var normalizedProfile = {
            schemaVersion: BS.store.SCHEMA_VERSION,
            name: name,
            birthDate: birth.text,
            palette: profile.palette,
            lightInk: BS.util.normalizeHex(profile.lightInk),
            darkInk: BS.util.normalizeHex(profile.darkInk),
            location: location,
            photo: photo,
            updatedAt: null
          };
          return {
            profile: normalizedProfile,
            summary: {
              name: name,
              birthDate: birth.text,
              palette: paletteText(profile.palette),
              location: location.displayName,
              photo: photo.kind === "photo" ? "宝宝照片" : "原野插画"
            }
          };
        });
      });
  }

  BS.backup = {
    FORMAT: FORMAT,
    VERSION: VERSION,
    createBackup: createBackup,
    serializeBackup: serializeBackup,
    validateBackup: validateBackup
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var CHECK_INTERVAL = 20 * 60 * 1000;
  var UPDATE_ATTEMPT_KEY = "babyspace-update-attempt";
  var UPDATE_RETRY_MS = 2 * 60 * 1000;

  var supported = typeof navigator !== "undefined" && "serviceWorker" in navigator;
  var registration = null;
  var timer = null;
  var checking = false;
  var pendingReload = false;
  var pendingTarget = "";
  var reloading = false;
  var hadController = false;

  function canReload() {
    if (reloading || document.hidden) {
      return false;
    }
    if (BS.settings && typeof BS.settings.isBusy === "function" && BS.settings.isBusy()) {
      return false;
    }
    return true;
  }

  function clearUpdateAttempt() {
    try {
      window.sessionStorage.removeItem(UPDATE_ATTEMPT_KEY);
    } catch (ignore) {
      /* session storage is optional */
    }
  }

  function claimUpdateAttempt(version) {
    try {
      var now = Date.now();
      var previous = window.sessionStorage.getItem(UPDATE_ATTEMPT_KEY);
      if (previous) {
        var parts = previous.split("|");
        var elapsed = now - Number(parts[1] || 0);
        if (parts[0] === version && elapsed >= 0 && elapsed < UPDATE_RETRY_MS) {
          return false;
        }
      }
      window.sessionStorage.setItem(UPDATE_ATTEMPT_KEY, version + "|" + String(now));
      return true;
    } catch (ignore) {
      return true;
    }
  }

  function reloadNow() {
    if (reloading) {
      return;
    }
    reloading = true;
    try {
      window.location.reload();
    } catch (ignore) {
      reloading = false;
    }
  }

  function requestUpdateReload(targetVersion) {
    if (targetVersion) {
      pendingTarget = targetVersion;
    }
    if (!canReload()) {
      pendingReload = true;
      return;
    }
    var target = targetVersion || pendingTarget;
    if (target && !claimUpdateAttempt(target)) {
      pendingReload = false;
      pendingTarget = "";
      return;
    }
    pendingReload = false;
    pendingTarget = "";
    reloadNow();
  }

  function controllerMatchesBuild() {
    try {
      var controller = navigator.serviceWorker.controller;
      return Boolean(controller) && controller.scriptURL.indexOf("v=" + encodeURIComponent(BS.build.version)) >= 0;
    } catch (ignore) {
      return false;
    }
  }

  function schedule() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
    if (!supported || !registration) {
      return;
    }
    timer = window.setTimeout(function () {
      timer = null;
      checkForUpdate();
    }, CHECK_INTERVAL);
  }

  function finishCheck() {
    checking = false;
    schedule();
  }

  function checkForUpdate() {
    if (!supported || !registration || checking || document.hidden) {
      return;
    }
    if (navigator.onLine === false) {
      return;
    }
    checking = true;
    var request;
    var settled = false;
    function done() {
      if (settled) {
        return;
      }
      settled = true;
      finishCheck();
    }
    try {
      request = new XMLHttpRequest();
      request.open("GET", "version.json?_=" + encodeURIComponent(String(Date.now())), true);
      request.timeout = 5000;
    } catch (error) {
      done();
      return;
    }
    request.onload = function () {
      var data = null;
      if (request.status >= 200 && request.status < 300) {
        try {
          data = JSON.parse(request.responseText);
        } catch (ignore) {
          data = null;
        }
      }
      done();
      if (data && typeof data.version === "string" && data.version && data.version !== BS.build.version) {
        pendingReload = true;
        pendingTarget = data.version;
        requestUpdateReload(data.version);
      } else if (data && data.version === BS.build.version) {
        clearUpdateAttempt();
      }
    };
    request.onerror = done;
    request.ontimeout = done;
    request.onabort = done;
    try {
      request.send();
    } catch (error) {
      done();
    }
  }

  function kick() {
    if (!pendingReload) {
      return;
    }
    if (canReload()) {
      requestUpdateReload(pendingTarget);
    }
  }

  function register() {
    if (!supported) {
      return;
    }
    var scriptUrl = "sw.js?v=" + encodeURIComponent(BS.build.version);
    hadController = Boolean(navigator.serviceWorker.controller);
    var promise;
    try {
      promise = navigator.serviceWorker.register(scriptUrl, { scope: "./" });
    } catch (error) {
      return;
    }
    if (!promise || typeof promise.then !== "function") {
      return;
    }
    promise.then(function (value) {
      registration = value;
      schedule();
      try {
        value.addEventListener("updatefound", function () {
          var installing = value.installing;
          if (!installing) {
            return;
          }
          installing.addEventListener("statechange", function () {
            if (installing.state === "installed" && value.waiting) {
              kick();
            }
          });
        });
      } catch (ignore) {
        /* update events are best effort */
      }
    }, function () {
      registration = null;
    });
    try {
      navigator.serviceWorker.addEventListener("controllerchange", function () {
        if (!hadController) {
          hadController = true;
          if (controllerMatchesBuild()) {
            pendingReload = false;
          }
          return;
        }
        if (controllerMatchesBuild()) {
          pendingReload = false;
          return;
        }
        pendingReload = true;
        if (canReload() && claimUpdateAttempt("controller-" + BS.build.version)) {
          pendingReload = false;
          reloadNow();
        }
      });
    } catch (ignore) {
      /* controller events are best effort */
    }
  }

  function init() {
    if (!supported) {
      return;
    }
    try {
      var raw = window.sessionStorage.getItem(UPDATE_ATTEMPT_KEY);
      if (raw && raw.split("|")[0] === BS.build.version) {
        clearUpdateAttempt();
      }
    } catch (ignore) {
      /* session storage is optional */
    }
    register();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        return;
      }
      kick();
      checkForUpdate();
    }, false);
    window.addEventListener("online", function () {
      kick();
      checkForUpdate();
    }, false);
    window.addEventListener("pageshow", function () {
      kick();
    }, false);
  }

  BS.pwa = {
    init: init,
    checkForUpdate: checkForUpdate,
    kick: kick,
    isSupported: function () {
      return supported;
    },
    isControlled: function () {
      return supported && Boolean(navigator.serviceWorker.controller);
    }
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var modalOwners = {};
  var backgrounded = false;
  var PANELS = ".settings-panel, .confirm-panel, .music-panel";

  function stage() {
    return document.getElementById("stage");
  }

  function refreshPause() {
    var node = stage();
    if (!node) {
      return;
    }
    var paused = backgrounded || isModalOpen();
    if (paused) {
      node.classList.add("is-motion-quiet");
    } else {
      node.classList.remove("is-motion-quiet");
    }
  }

  function isModalOpen() {
    var key;
    for (key in modalOwners) {
      if (Object.prototype.hasOwnProperty.call(modalOwners, key)) {
        return true;
      }
    }
    return false;
  }

  function setModalOpen(owner, open) {
    if (open) {
      modalOwners[owner] = true;
    } else {
      delete modalOwners[owner];
    }
    refreshPause();
  }

  function setBackgrounded(value) {
    backgrounded = Boolean(value);
    refreshPause();
  }

  function cancelClose(layer) {
    if (!layer || !layer.__bsClosing) {
      return;
    }
    layer.removeEventListener("animationend", layer.__bsCloseListener, false);
    if (layer.__bsCloseTimer !== null) {
      window.clearTimeout(layer.__bsCloseTimer);
      layer.__bsCloseTimer = null;
    }
    layer.__bsClosing = false;
    layer.__bsCloseListener = null;
    layer.__bsCloseDone = null;
    layer.classList.remove("is-closing");
  }

  function hideLayer(layer) {
    if (!layer || layer.hidden || layer.__bsClosing) {
      return;
    }
    var panel = layer.querySelector(PANELS);
    if (!panel) {
      layer.hidden = true;
      return;
    }
    layer.__bsClosing = true;
    layer.classList.add("is-closing");
    var finished = false;
    function done() {
      if (finished) {
        return;
      }
      finished = true;
      cancelClose(layer);
      layer.hidden = true;
    }
    function onEnd(event) {
      if (event.target !== panel || event.animationName !== "bs-panel-out") {
        return;
      }
      done();
    }
    layer.__bsCloseListener = onEnd;
    layer.__bsCloseDone = done;
    layer.addEventListener("animationend", onEnd, false);
    layer.__bsCloseTimer = window.setTimeout(done, 420);
  }

  function showLayer(layer) {
    if (!layer) {
      return;
    }
    cancelClose(layer);
    layer.hidden = false;
  }

  function hideNow(layer) {
    if (!layer) {
      return;
    }
    cancelClose(layer);
    layer.hidden = true;
  }

  function bindLeave(element) {
    if (element.__bsLeaveBound) {
      return;
    }
    element.__bsLeaveBound = true;
    element.addEventListener("animationend", function (event) {
      if (event.target !== element || event.animationName !== "bs-soft-out" || !element.__bsLeaving) {
        return;
      }
      element.__bsLeaving = false;
      element.classList.remove("is-leaving");
      element.hidden = true;
      var after = element.__bsLeaveAfter;
      element.__bsLeaveAfter = null;
      if (after) {
        after(element);
      }
    }, false);
  }

  function reveal(element) {
    if (!element) {
      return;
    }
    if (element.__bsLeaving) {
      element.__bsLeaving = false;
      element.__bsLeaveAfter = null;
      element.classList.remove("is-leaving");
    }
    element.hidden = false;
  }

  function hide(element, after) {
    if (!element) {
      return;
    }
    if (element.hidden) {
      if (after) {
        after(element);
      }
      return;
    }
    if (element.__bsLeaving) {
      return;
    }
    bindLeave(element);
    element.__bsLeaving = true;
    element.__bsLeaveAfter = after || null;
    element.classList.add("is-leaving");
  }

  BS.motion = {
    setModalOpen: setModalOpen,
    isModalOpen: isModalOpen,
    setBackgrounded: setBackgrounded,
    showLayer: showLayer,
    hideLayer: hideLayer,
    hideNow: hideNow,
    reveal: reveal,
    hide: hide
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var layers = null;
  var activeKind = "";
  var activeEffect = "";
  var width = 0;
  var height = 0;
  var running = false;
  var frameId = null;
  var pauseTimer = null;
  var lastTime = 0;
  var sprites = null;

  function effectFor(kind) {
    if (kind === "rain" || kind === "storm" || kind === "snow") {
      return kind;
    }
    return "";
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeSprite(soft) {
    var canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    var context = canvas.getContext("2d");
    var gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    if (soft) {
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.11, "rgba(255, 255, 255, 0.92)");
      gradient.addColorStop(0.3, "rgba(255, 255, 255, 0.5)");
      gradient.addColorStop(0.62, "rgba(255, 255, 255, 0.16)");
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    } else {
      gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
      gradient.addColorStop(0.2, "rgba(255, 255, 255, 0.96)");
      gradient.addColorStop(0.48, "rgba(255, 255, 255, 0.58)");
      gradient.addColorStop(0.78, "rgba(255, 255, 255, 0.16)");
      gradient.addColorStop(1, "rgba(255, 255, 255, 0)");
    }
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
    return canvas;
  }

  function buildSprites() {
    sprites = { sharp: makeSprite(false), soft: makeSprite(true) };
  }

  function sizeCanvases() {
    if (!layers) {
      return;
    }
    var ratio = window.devicePixelRatio || 1;
    var farRatio = Math.min(ratio, 1);
    var nearRatio = Math.min(ratio, 1.5);
    layers.far.canvas.width = Math.max(1, Math.round(width * farRatio));
    layers.far.canvas.height = Math.max(1, Math.round(height * farRatio));
    layers.far.context = layers.far.canvas.getContext("2d");
    layers.far.context.setTransform(farRatio, 0, 0, farRatio, 0, 0);
    layers.near.canvas.width = Math.max(1, Math.round(width * nearRatio));
    layers.near.canvas.height = Math.max(1, Math.round(height * nearRatio));
    layers.near.context = layers.near.canvas.getContext("2d");
    layers.near.context.setTransform(nearRatio, 0, 0, nearRatio, 0, 0);
  }

  function clearLayers() {
    if (!layers) {
      return;
    }
    layers.far.context.clearRect(0, 0, width, height);
    layers.near.context.clearRect(0, 0, width, height);
  }

  function makeRain(layerName, storm) {
    var near = layerName === "near";
    var area = Math.max(0.55, Math.min(1.5, (width * height) / (1024 * 768)));
    var scale = Math.max(0.55, Math.min(width / 1024, height / 768));
    var count = Math.round((near ? (storm ? 48 : 38) : (storm ? 200 : 140)) * area);
    var particles = [];
    var i;
    for (i = 0; i < count; i += 1) {
      var light = Math.random() < 0.62;
      var alpha = near
        ? randomBetween(0.2, storm ? 0.48 : 0.44)
        : randomBetween(0.18, storm ? 0.46 : 0.4);
      var length = near ? randomBetween(28, storm ? 72 : 60) * scale : randomBetween(5, storm ? 17 : 15) * scale;
      var speed = near ? randomBetween(760, storm ? 1320 : 1180) * scale : randomBetween(360, storm ? 760 : 650) * scale;
      var slant = randomBetween(storm ? 0.15 : 0.1, storm ? 0.26 : 0.19);
      var widthPx = near ? randomBetween(1.15, storm ? 2.5 : 2.15) * scale : randomBetween(0.55, 1.05) * scale;
      var rgb = light ? (near ? "236,247,255" : "229,243,250") : (near ? "47,84,107" : "61,94,115");
      particles.push({
        x: randomBetween(-40, width + 40),
        y: randomBetween(-height * 0.2, height),
        length: length,
        width: widthPx,
        vy: speed,
        vx: -speed * slant,
        style: "rgba(" + rgb + "," + alpha.toFixed(3) + ")",
        glow: "rgba(" + rgb + "," + (alpha * 0.28).toFixed(3) + ")"
      });
    }
    return particles;
  }

  function makeSnow(layerName) {
    var near = layerName === "near";
    var area = Math.max(0.55, Math.min(1.5, (width * height) / (1024 * 768)));
    var scale = Math.max(0.55, Math.min(width / 1024, height / 768));
    var count = Math.round((near ? 42 : 135) * area);
    var particles = [];
    var i;
    for (i = 0; i < count; i += 1) {
      var diameter = near ? randomBetween(9, 26) * scale : randomBetween(2.3, 6.4) * scale;
      var speed = near ? randomBetween(76, 148) * scale : randomBetween(24, 68) * scale;
      particles.push({
        x: randomBetween(-20, width + 20),
        y: randomBetween(-height * 0.2, height),
        diameter: diameter,
        vy: speed,
        vx: randomBetween(-5, 5) * scale,
        sway: near ? randomBetween(10, 26) * scale : randomBetween(4, 12) * scale,
        frequency: randomBetween(0.45, 1.15),
        phase: randomBetween(0, Math.PI * 2),
        alpha: near ? randomBetween(0.52, 0.92) : randomBetween(0.32, 0.78),
        sprite: near && Math.random() < 0.58 ? "soft" : "sharp"
      });
    }
    return particles;
  }

  function seedParticles() {
    if (!layers || !activeEffect) {
      return;
    }
    if (activeEffect === "snow") {
      layers.far.particles = makeSnow("far");
      layers.near.particles = makeSnow("near");
    } else {
      var storm = activeEffect === "storm";
      layers.far.particles = makeRain("far", storm);
      layers.near.particles = makeRain("near", storm);
    }
  }

  function resize(force) {
    var nextWidth = window.innerWidth || document.documentElement.clientWidth || 1024;
    var nextHeight = window.innerHeight || document.documentElement.clientHeight || 768;
    if (!force && nextWidth === width && nextHeight === height) {
      return;
    }
    width = nextWidth;
    height = nextHeight;
    if (!layers) {
      return;
    }
    sizeCanvases();
    lastTime = 0;
    if (activeEffect) {
      seedParticles();
    }
  }

  function hideCanvases() {
    if (!layers) {
      return;
    }
    layers.far.canvas.hidden = true;
    layers.near.canvas.hidden = true;
  }

  function showCanvases() {
    layers.far.canvas.hidden = false;
    layers.near.canvas.hidden = false;
  }

  function paused() {
    return document.hidden || Boolean(BS.motion && BS.motion.isModalOpen());
  }

  function updateRain(particles, delta) {
    var margin = 60;
    for (var i = 0; i < particles.length; i += 1) {
      var particle = particles[i];
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      if (particle.y > height + particle.length + margin || particle.x < -margin || particle.x > width + margin) {
        particle.x = randomBetween(-margin, width + margin);
        particle.y = -particle.length - randomBetween(0, height * 0.12);
      }
    }
  }

  function drawRain(layer, near) {
    var context = layer.context;
    var particles = layer.particles;
    context.lineCap = "round";
    for (var i = 0; i < particles.length; i += 1) {
      var particle = particles[i];
      var tailX = particle.x + particle.length * particle.vx / -particle.vy;
      var tailY = particle.y - particle.length;
      if (near) {
        context.strokeStyle = particle.glow;
        context.lineWidth = particle.width * 2.5;
        context.beginPath();
        context.moveTo(particle.x, particle.y);
        context.lineTo(tailX, tailY);
        context.stroke();
      }
      context.strokeStyle = particle.style;
      context.lineWidth = particle.width;
      context.beginPath();
      context.moveTo(particle.x, particle.y);
      context.lineTo(tailX, tailY);
      context.stroke();
    }
  }

  function updateSnow(particles, delta) {
    var margin = 28;
    for (var i = 0; i < particles.length; i += 1) {
      var particle = particles[i];
      particle.phase += particle.frequency * delta;
      particle.x += (particle.vx + Math.cos(particle.phase) * particle.sway * particle.frequency) * delta;
      particle.y += particle.vy * delta;
      if (particle.y > height + particle.diameter) {
        particle.y = -particle.diameter - randomBetween(0, height * 0.08);
        particle.x = randomBetween(-margin, width + margin);
      }
      if (particle.x < -margin) {
        particle.x += width + margin * 2;
      } else if (particle.x > width + margin) {
        particle.x -= width + margin * 2;
      }
    }
  }

  function drawSnow(layer) {
    var context = layer.context;
    var particles = layer.particles;
    for (var i = 0; i < particles.length; i += 1) {
      var particle = particles[i];
      var size = particle.diameter;
      context.globalAlpha = particle.alpha;
      context.drawImage(
        sprites[particle.sprite],
        particle.x - size / 2,
        particle.y - size / 2,
        size * 1.5,
        size * 1.5
      );
    }
    context.globalAlpha = 1;
  }

  function update(delta) {
    if (activeEffect === "snow") {
      updateSnow(layers.far.particles, delta);
      updateSnow(layers.near.particles, delta);
    } else {
      updateRain(layers.far.particles, delta);
      updateRain(layers.near.particles, delta);
    }
  }

  function draw() {
    layers.far.context.clearRect(0, 0, width, height);
    layers.near.context.clearRect(0, 0, width, height);
    if (activeEffect === "snow") {
      drawSnow(layers.far);
      drawSnow(layers.near);
    } else {
      drawRain(layers.far, false);
      drawRain(layers.near, true);
    }
  }

  function nextFrame(callback) {
    if (window.requestAnimationFrame) {
      return window.requestAnimationFrame(callback);
    }
    return window.setTimeout(function () {
      callback(Date.now());
    }, 16);
  }

  function cancelFrame(id) {
    if (window.cancelAnimationFrame) {
      window.cancelAnimationFrame(id);
    } else {
      window.clearTimeout(id);
    }
  }

  function frame(time) {
    frameId = null;
    if (!running) {
      return;
    }
    if (paused()) {
      lastTime = 0;
      pauseTimer = window.setTimeout(function () {
        pauseTimer = null;
        if (running && frameId === null) {
          frameId = nextFrame(frame);
        }
      }, 120);
      return;
    }
    var stamp = typeof time === "number" ? time : Date.now();
    var delta = lastTime ? Math.min((stamp - lastTime) / 1000, 0.05) : 0.016;
    lastTime = stamp;
    update(delta);
    draw();
    frameId = nextFrame(frame);
  }

  function startLoop() {
    if (running) {
      return;
    }
    running = true;
    lastTime = 0;
    frameId = nextFrame(frame);
  }

  function stopLoop() {
    running = false;
    if (frameId !== null) {
      cancelFrame(frameId);
      frameId = null;
    }
    if (pauseTimer !== null) {
      window.clearTimeout(pauseTimer);
      pauseTimer = null;
    }
    lastTime = 0;
  }

  function applyEffect() {
    if (!layers) {
      return;
    }
    var next = effectFor(activeKind);
    if (next === activeEffect) {
      return;
    }
    stopLoop();
    activeEffect = next;
    clearLayers();
    if (!next) {
      hideCanvases();
      return;
    }
    showCanvases();
    resize(true);
    startLoop();
  }

  function setKind(kind) {
    var next = typeof kind === "string" ? kind : "";
    if (next === activeKind) {
      return;
    }
    activeKind = next;
    applyEffect();
  }

  function init() {
    layers = {
      far: { canvas: BS.util.byId("weatherParticlesFar"), context: null, particles: [] },
      near: { canvas: BS.util.byId("weatherParticles"), context: null, particles: [] }
    };
    if (!layers.far.canvas || !layers.near.canvas) {
      layers = null;
      return;
    }
    buildSprites();
    hideCanvases();
    resize(true);
    if (activeKind) {
      applyEffect();
    }
  }

  BS.particles = {
    init: init,
    setKind: setKind,
    resize: function () { resize(false); }
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var DB_NAME = "babyspace-music";
  var DB_VERSION = 1;
  var AUDIO_STORE = "audio";
  var META_STORE = "meta";
  var CATALOG_URL = "music/catalog.json";
  var CATALOG_KEY = "catalog";
  var STATE_KEY = "state";
  var SAVE_INTERVAL_MS = 4000;
  var RETRY_DELAY_MS = 30000;
  var AUDIO_STALL_TIMEOUT_MS = 30000;
  var AUDIO_TOTAL_TIMEOUT_MS = 300000;

  var elements = {};
  var databasePromise = null;
  var catalog = null;
  var audioCache = {};
  var state = freshState();
  var profileReady = false;
  var panelOpen = false;
  var browsedPlaylistId = "";
  var syncing = false;
  var prefetching = false;
  var retryTimer = null;
  var lastSavedAt = 0;
  var loadedHash = "";
  var pendingSeek = null;
  var lastFocused = null;
  var initialized = false;
  var resumeWhenReady = false;
  var audio = null;
  var transfer = null;
  var lastTransferError = "";

  function freshState() {
    return {
      playlistId: "",
      songId: null,
      currentTime: 0,
      repeatOne: false
    };
  }

  function noop() {}

  function now() {
    return (new Date()).getTime();
  }

  function isPositiveInteger(value) {
    return typeof value === "number" && isFinite(value) && Math.floor(value) === value && value > 0;
  }

  function normalizeState(raw) {
    var result = freshState();
    if (!raw || typeof raw !== "object") {
      return result;
    }
    if (typeof raw.playlistId === "string") {
      result.playlistId = raw.playlistId;
    }
    var songId = Number(raw.songId);
    if (isPositiveInteger(songId)) {
      result.songId = songId;
    }
    var time = Number(raw.currentTime);
    if (typeof time === "number" && isFinite(time) && time > 0) {
      result.currentTime = time;
    }
    result.repeatOne = raw.repeatOne === true;
    return result;
  }

  function normalizeCatalog(raw) {
    if (!raw || raw.schemaVersion !== 1 || !Array.isArray(raw.playlists)) {
      return null;
    }
    var playlists = [];
    var playlistIds = {};
    var playlistIndex;
    var songIndex;
    for (playlistIndex = 0; playlistIndex < raw.playlists.length; playlistIndex += 1) {
      var rawPlaylist = raw.playlists[playlistIndex];
      if (!rawPlaylist || typeof rawPlaylist.id !== "string" || !rawPlaylist.id ||
        typeof rawPlaylist.name !== "string" || !rawPlaylist.name || !Array.isArray(rawPlaylist.songs)) {
        return null;
      }
      if (playlistIds[rawPlaylist.id]) {
        return null;
      }
      playlistIds[rawPlaylist.id] = true;
      var songs = [];
      var songIds = {};
      for (songIndex = 0; songIndex < rawPlaylist.songs.length; songIndex += 1) {
        var rawSong = rawPlaylist.songs[songIndex];
        if (!rawSong || !isPositiveInteger(rawSong.id) || songIds[rawSong.id]) {
          return null;
        }
        songIds[rawSong.id] = true;
        if (typeof rawSong.title !== "string" || !rawSong.title ||
          typeof rawSong.artist !== "string" || typeof rawSong.file !== "string" ||
          !/^[a-z0-9_-]+\/[a-z0-9._-]+\.mp3$/i.test(rawSong.file) || rawSong.file.indexOf("..") >= 0) {
          return null;
        }
        var hash = String(rawSong.sha256 || "").toLowerCase();
        if (!/^[a-f0-9]{64}$/.test(hash) || typeof rawSong.bytes !== "number" || !isFinite(rawSong.bytes) || rawSong.bytes <= 0) {
          return null;
        }
        songs.push({
          id: rawSong.id,
          title: rawSong.title,
          artist: rawSong.artist,
          file: rawSong.file,
          sha256: hash,
          bytes: rawSong.bytes
        });
      }
      songs.sort(function (left, right) {
        return left.id - right.id;
      });
      playlists.push({ id: rawPlaylist.id, name: rawPlaylist.name, songs: songs });
    }
    return { schemaVersion: 1, playlists: playlists };
  }

  function openDatabase() {
    if (databasePromise) {
      return databasePromise;
    }
    databasePromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      var request;
      try {
        request = window.indexedDB.open(DB_NAME, DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }
      request.onupgradeneeded = function () {
        var database = request.result;
        if (!database.objectStoreNames.contains(AUDIO_STORE)) {
          database.createObjectStore(AUDIO_STORE);
        }
        if (!database.objectStoreNames.contains(META_STORE)) {
          database.createObjectStore(META_STORE);
        }
      };
      request.onsuccess = function () {
        resolve(request.result);
      };
      request.onerror = function () {
        reject(request.error || new Error("IndexedDB unavailable"));
      };
    });
    return databasePromise;
  }

  function readValue(storeName, key) {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve, reject) {
        var transaction;
        var request;
        try {
          transaction = database.transaction(storeName, "readonly");
          request = transaction.objectStore(storeName).get(key);
        } catch (error) {
          reject(error);
          return;
        }
        request.onsuccess = function () {
          resolve(request.result === undefined ? null : request.result);
        };
        request.onerror = function () {
          reject(request.error || new Error("IndexedDB read failed"));
        };
      });
    });
  }

  function writeValue(storeName, key, value) {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve, reject) {
        var transaction;
        try {
          transaction = database.transaction(storeName, "readwrite");
          transaction.objectStore(storeName).put(value, key);
        } catch (error) {
          reject(error);
          return;
        }
        transaction.oncomplete = function () {
          resolve();
        };
        transaction.onerror = transaction.onabort = function () {
          reject(transaction.error || new Error("IndexedDB write failed"));
        };
      });
    });
  }

  function deleteValue(storeName, key) {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve, reject) {
        var transaction;
        try {
          transaction = database.transaction(storeName, "readwrite");
          transaction.objectStore(storeName).delete(key);
        } catch (error) {
          reject(error);
          return;
        }
        transaction.oncomplete = function () {
          resolve();
        };
        transaction.onerror = transaction.onabort = function () {
          reject(transaction.error || new Error("IndexedDB delete failed"));
        };
      });
    });
  }

  function readStoredAudio() {
    return openDatabase().then(function (database) {
      return new Promise(function (resolve) {
        var result = {};
        var transaction;
        var request;
        try {
          transaction = database.transaction(AUDIO_STORE, "readonly");
          request = transaction.objectStore(AUDIO_STORE).openCursor();
        } catch (error) {
          resolve(result);
          return;
        }
        request.onsuccess = function () {
          var cursor = request.result;
          if (!cursor) {
            resolve(result);
            return;
          }
          var buffer = cursor.value;
          if (buffer && typeof buffer.byteLength === "number" && buffer.byteLength > 0) {
            try {
              result[String(cursor.key)] = {
                url: URL.createObjectURL(new Blob([buffer], { type: "audio/mpeg" })),
                bytes: buffer.byteLength
              };
            } catch (ignore) {}
          }
          try {
            cursor.continue();
          } catch (error) {
            resolve(result);
          }
        };
        request.onerror = function () {
          resolve(result);
        };
      });
    });
  }

  function findPlaylistIn(source, playlistId) {
    if (!source || typeof playlistId !== "string") {
      return null;
    }
    var index;
    for (index = 0; index < source.playlists.length; index += 1) {
      if (source.playlists[index].id === playlistId) {
        return source.playlists[index];
      }
    }
    return null;
  }

  function findSongIn(source, playlistId, songId) {
    var playlist = findPlaylistIn(source, playlistId);
    if (!playlist || !isPositiveInteger(songId)) {
      return null;
    }
    var index;
    for (index = 0; index < playlist.songs.length; index += 1) {
      if (playlist.songs[index].id === songId) {
        return playlist.songs[index];
      }
    }
    return null;
  }

  function findSongIndex(playlist, songId) {
    var index;
    for (index = 0; index < playlist.songs.length; index += 1) {
      if (playlist.songs[index].id === songId) {
        return index;
      }
    }
    return -1;
  }

  function getCurrentSong() {
    if (!catalog || state.songId === null) {
      return null;
    }
    return findSongIn(catalog, state.playlistId, state.songId);
  }

  function catalogStats() {
    var seen = {};
    var total = 0;
    var ready = 0;
    if (!catalog) {
      return { total: 0, ready: 0 };
    }
    var playlistIndex;
    var songIndex;
    for (playlistIndex = 0; playlistIndex < catalog.playlists.length; playlistIndex += 1) {
      var playlist = catalog.playlists[playlistIndex];
      for (songIndex = 0; songIndex < playlist.songs.length; songIndex += 1) {
        var hash = playlist.songs[songIndex].sha256;
        if (!seen[hash]) {
          seen[hash] = true;
          total += 1;
          if (audioCache[hash]) {
            ready += 1;
          }
        }
      }
    }
    return { total: total, ready: ready };
  }

  function missingSongs() {
    var seen = {};
    var missing = [];
    if (!catalog) {
      return missing;
    }
    var playlistIndex;
    var songIndex;
    for (playlistIndex = 0; playlistIndex < catalog.playlists.length; playlistIndex += 1) {
      var playlist = catalog.playlists[playlistIndex];
      for (songIndex = 0; songIndex < playlist.songs.length; songIndex += 1) {
        var song = playlist.songs[songIndex];
        if (!seen[song.sha256]) {
          seen[song.sha256] = true;
          if (!audioCache[song.sha256]) {
            missing.push(song);
          }
        }
      }
    }
    return missing;
  }

  function persistSnapshot() {
    return writeValue(META_STORE, STATE_KEY, {
      playlistId: state.playlistId,
      songId: state.songId,
      currentTime: state.currentTime,
      repeatOne: state.repeatOne
    }).then(noop, noop);
  }

  function capturePosition() {
    var song = getCurrentSong();
    if (song && audio && loadedHash === song.sha256 && isFinite(audio.currentTime)) {
      state.currentTime = audio.currentTime;
    }
  }

  function saveProgress(force) {
    capturePosition();
    var timestamp = now();
    if (!force && timestamp - lastSavedAt < SAVE_INTERVAL_MS) {
      return;
    }
    lastSavedAt = timestamp;
    persistSnapshot();
  }

  function audioRequestUrl(song) {
    var parts = song.file.split("/");
    var index;
    for (index = 0; index < parts.length; index += 1) {
      parts[index] = encodeURIComponent(parts[index]);
    }
    return "music/" + parts.join("/") + "?v=" + song.sha256;
  }

  function fetchCatalog() {
    return new Promise(function (resolve, reject) {
      var request = new XMLHttpRequest();
      try {
        request.open("GET", CATALOG_URL + "?_=" + now(), true);
        request.timeout = 10000;
      } catch (error) {
        reject(error);
        return;
      }
      request.onload = function () {
        if (request.status !== 200) {
          reject(new Error("Catalog unavailable"));
          return;
        }
        var parsed;
        try {
          parsed = JSON.parse(request.responseText);
        } catch (error) {
          reject(error);
          return;
        }
        var normalized = normalizeCatalog(parsed);
        if (!normalized) {
          reject(new Error("Invalid catalog"));
          return;
        }
        resolve(normalized);
      };
      request.onerror = request.ontimeout = request.onabort = function () {
        reject(new Error("Catalog unavailable"));
      };
      try {
        request.send();
      } catch (error) {
        reject(error);
      }
    });
  }

  function fetchAudio(song, onProgress) {
    return new Promise(function (resolve, reject) {
      var request = new XMLHttpRequest();
      var stallTimer = null;
      function clearStallTimer() {
        if (stallTimer !== null) {
          window.clearTimeout(stallTimer);
          stallTimer = null;
        }
      }
      function armStallTimer() {
        clearStallTimer();
        stallTimer = window.setTimeout(function () {
          stallTimer = null;
          reject(new Error("stalled"));
          try {
            request.abort();
          } catch (ignore) {}
        }, AUDIO_STALL_TIMEOUT_MS);
      }
      try {
        request.open("GET", audioRequestUrl(song), true);
        request.responseType = "arraybuffer";
        request.timeout = AUDIO_TOTAL_TIMEOUT_MS;
      } catch (error) {
        reject(error);
        return;
      }
      request.onprogress = function (event) {
        armStallTimer();
        if (typeof onProgress === "function") {
          onProgress(event.loaded || 0, event.total || song.bytes);
        }
      };
      request.onload = function () {
        clearStallTimer();
        if (request.status !== 200) {
          reject(new Error("http-" + request.status));
          return;
        }
        var buffer = request.response;
        if (!buffer || typeof buffer.byteLength !== "number" || buffer.byteLength !== song.bytes) {
          reject(new Error("incomplete"));
          return;
        }
        resolve(buffer);
      };
      request.onerror = function () {
        clearStallTimer();
        reject(new Error("network"));
      };
      request.ontimeout = function () {
        clearStallTimer();
        reject(new Error("timeout"));
      };
      request.onabort = function () {
        clearStallTimer();
        reject(new Error("aborted"));
      };
      try {
        request.send();
        armStallTimer();
      } catch (error) {
        clearStallTimer();
        reject(error);
      }
    });
  }

  function formatSpeed(bytesPerSecond) {
    if (!isFinite(bytesPerSecond) || bytesPerSecond <= 0) {
      return "0 KB/s";
    }
    if (bytesPerSecond >= 1048576) {
      return (bytesPerSecond / 1048576).toFixed(1) + " MB/s";
    }
    if (bytesPerSecond >= 1024) {
      return Math.round(bytesPerSecond / 1024) + " KB/s";
    }
    return Math.round(bytesPerSecond) + " B/s";
  }

  function audioErrorText(error) {
    var message = error && error.message ? String(error.message) : "";
    if (message === "stalled") {
      return "30 秒没有收到数据";
    }
    if (message === "timeout") {
      return "下载超时";
    }
    if (message === "network") {
      return "网络中断";
    }
    if (message === "incomplete") {
      return "收到的文件不完整";
    }
    if (message.indexOf("http-") === 0) {
      return "服务器返回 " + message.slice(5);
    }
    return "下载没有完成";
  }

  function updateTransferProgress(loaded) {
    if (!transfer) {
      return;
    }
    var nextLoaded = Math.min(transfer.total, Math.max(transfer.loaded, Number(loaded) || 0));
    if (nextLoaded === transfer.loaded) {
      return;
    }
    transfer.loaded = nextLoaded;
    var timestamp = now();
    var elapsed = timestamp - transfer.sampleAt;
    if (elapsed >= 500) {
      var instant = (transfer.loaded - transfer.sampleLoaded) * 1000 / elapsed;
      transfer.bytesPerSecond = transfer.bytesPerSecond > 0
        ? transfer.bytesPerSecond * 0.35 + instant * 0.65
        : instant;
      transfer.sampleAt = timestamp;
      transfer.sampleLoaded = transfer.loaded;
      refreshStatusText();
    }
  }

  function clearRetry() {
    if (retryTimer !== null) {
      window.clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function scheduleRetry() {
    if (retryTimer !== null) {
      return;
    }
    retryTimer = window.setTimeout(function () {
      retryTimer = null;
      if (navigator.onLine === false || syncing || prefetching) {
        scheduleRetry();
        return;
      }
      syncCatalog();
    }, RETRY_DELAY_MS);
  }

  function stopAudio() {
    if (!audio) {
      return;
    }
    try {
      audio.pause();
    } catch (ignore) {}
    try {
      audio.removeAttribute("src");
      audio.load();
    } catch (ignore) {}
    loadedHash = "";
    pendingSeek = null;
  }

  function ensureAudioLoaded() {
    var song = getCurrentSong();
    if (!song) {
      return false;
    }
    var cached = audioCache[song.sha256];
    if (!cached) {
      return false;
    }
    if (loadedHash !== song.sha256) {
      loadedHash = song.sha256;
      pendingSeek = state.currentTime > 0 && isFinite(state.currentTime) ? state.currentTime : null;
      audio.src = cached.url;
      try {
        audio.load();
      } catch (ignore) {}
      return true;
    }
    return false;
  }

  function attemptPlay() {
    if (!audio) {
      return;
    }
    var result;
    try {
      result = audio.play();
    } catch (error) {
      render();
      return;
    }
    if (result && typeof result.then === "function") {
      result.then(noop, function () {
        render();
      });
    }
  }

  function togglePlayback() {
    var song = getCurrentSong();
    if (!song || !audioCache[song.sha256]) {
      return;
    }
    if (audio.paused) {
      ensureAudioLoaded();
      if (audio.ended) {
        try {
          audio.currentTime = 0;
        } catch (ignore) {}
        state.currentTime = 0;
        pendingSeek = null;
      }
      attemptPlay();
    } else {
      audio.pause();
    }
    render();
  }

  function chooseSong(playlistId, songId) {
    var song = findSongIn(catalog, playlistId, songId);
    if (!song || !audioCache[song.sha256]) {
      return;
    }
    var sameSong = state.playlistId === playlistId && state.songId === songId;
    resumeWhenReady = false;
    if (!sameSong) {
      state.playlistId = playlistId;
      state.songId = songId;
      state.currentTime = 0;
      if (loadedHash !== song.sha256) {
        loadedHash = song.sha256;
        pendingSeek = null;
        audio.src = audioCache[song.sha256].url;
      }
    } else if (loadedHash !== song.sha256) {
      loadedHash = song.sha256;
      pendingSeek = state.currentTime > 0 ? state.currentTime : null;
      audio.src = audioCache[song.sha256].url;
    }
    if (audio.ended) {
      try {
        audio.currentTime = 0;
      } catch (ignore) {}
      state.currentTime = 0;
      pendingSeek = null;
    }
    attemptPlay();
    render();
    closePanel(false);
    persistSnapshot();
  }

  function advanceSong(direction) {
    var current = getCurrentSong();
    var playlist = findPlaylistIn(catalog, state.playlistId);
    if (!current || !playlist) {
      return;
    }
    var index = findSongIndex(playlist, current.id);
    if (index < 0) {
      return;
    }
    var next = playlist.songs[(index + direction + playlist.songs.length) % playlist.songs.length];
    state.songId = next.id;
    state.currentTime = 0;
    browsedPlaylistId = playlist.id;
    resumeWhenReady = false;
    if (audioCache[next.sha256]) {
      if (loadedHash !== next.sha256) {
        loadedHash = next.sha256;
        pendingSeek = null;
        audio.src = audioCache[next.sha256].url;
      } else {
        try {
          audio.currentTime = 0;
        } catch (ignore) {}
      }
      attemptPlay();
    } else {
      stopAudio();
    }
    render();
    persistSnapshot();
  }

  function handleEnded() {
    if (state.repeatOne) {
      state.currentTime = 0;
      pendingSeek = null;
      try {
        audio.currentTime = 0;
      } catch (ignore) {}
      attemptPlay();
      render();
      persistSnapshot();
      return;
    }
    advanceSong(1);
  }

  function fallbackSong(previousCatalog, oldSong) {
    var previousPlaylist = findPlaylistIn(previousCatalog, state.playlistId);
    if (!previousPlaylist) {
      return null;
    }
    var oldIndex = findSongIndex(previousPlaylist, oldSong.id);
    if (oldIndex < 0) {
      return null;
    }
    var step;
    for (step = 1; step < previousPlaylist.songs.length; step += 1) {
      var candidate = previousPlaylist.songs[(oldIndex + step) % previousPlaylist.songs.length];
      var survivor = findSongIn(catalog, previousPlaylist.id, candidate.id);
      if (survivor) {
        return survivor;
      }
    }
    return null;
  }

  function applyCatalog(freshCatalog) {
    var previousCatalog = catalog;
    var wasPlaying = Boolean(audio && loadedHash && !audio.paused);
    catalog = freshCatalog;
    var stateChanged = false;
    var oldSong = null;
    var newSong = null;
    if (state.songId !== null) {
      oldSong = previousCatalog ? findSongIn(previousCatalog, state.playlistId, state.songId) : null;
      newSong = findSongIn(catalog, state.playlistId, state.songId);
      if (oldSong && !newSong) {
        var fallback = fallbackSong(previousCatalog, oldSong);
        stateChanged = true;
        if (fallback) {
          state.songId = fallback.id;
          state.currentTime = 0;
        } else {
          state.playlistId = "";
          state.songId = null;
          state.currentTime = 0;
        }
      } else if (!oldSong && !newSong) {
        stateChanged = true;
        state.playlistId = "";
        state.songId = null;
        state.currentTime = 0;
      } else if (oldSong && newSong && oldSong.sha256 !== newSong.sha256) {
        stateChanged = true;
        state.currentTime = 0;
      }
    }
    var currentAfter = getCurrentSong();
    var currentHash = currentAfter ? currentAfter.sha256 : "";
    if (loadedHash && loadedHash !== currentHash) {
      stopAudio();
      if (wasPlaying && currentAfter) {
        resumeWhenReady = true;
      }
    } else if (!currentAfter && loadedHash) {
      stopAudio();
    }
    var referencedHashes = {};
    var playlistIndex;
    var songIndex;
    for (playlistIndex = 0; playlistIndex < catalog.playlists.length; playlistIndex += 1) {
      var playlist = catalog.playlists[playlistIndex];
      for (songIndex = 0; songIndex < playlist.songs.length; songIndex += 1) {
        referencedHashes[playlist.songs[songIndex].sha256] = true;
      }
    }
    var cachedHashes = Object.keys(audioCache);
    var hashIndex;
    for (hashIndex = 0; hashIndex < cachedHashes.length; hashIndex += 1) {
      var hash = cachedHashes[hashIndex];
      if (!referencedHashes[hash]) {
        try {
          URL.revokeObjectURL(audioCache[hash].url);
        } catch (ignore) {}
        delete audioCache[hash];
        deleteValue(AUDIO_STORE, hash).then(noop, noop);
      }
    }
    writeValue(META_STORE, CATALOG_KEY, catalog).then(noop, noop);
    if (stateChanged) {
      persistSnapshot();
    }
    ensureAudioLoaded();
    if (resumeWhenReady && currentAfter && audioCache[currentAfter.sha256]) {
      resumeWhenReady = false;
      attemptPlay();
    }
    render();
  }

  function afterAudioCached(song) {
    render();
    var current = getCurrentSong();
    if (!current || current.sha256 !== song.sha256) {
      return;
    }
    ensureAudioLoaded();
    if (resumeWhenReady) {
      resumeWhenReady = false;
      attemptPlay();
    }
  }

  function startPrefetch() {
    if (prefetching || !catalog) {
      return;
    }
    var missing = missingSongs();
    if (!missing.length) {
      lastTransferError = "";
      render();
      return;
    }
    if (navigator.onLine === false) {
      render();
      scheduleRetry();
      return;
    }
    prefetching = true;
    lastTransferError = "";
    render();
    var missingIndex = 0;
    function nextMissing() {
      if (missingIndex >= missing.length) {
        prefetching = false;
        transfer = null;
        render();
        if (missingSongs().length) {
          scheduleRetry();
        }
        return;
      }
      var song = missing[missingIndex];
      missingIndex += 1;
      if (audioCache[song.sha256]) {
        nextMissing();
        return;
      }
      transfer = {
        song: song,
        loaded: 0,
        total: song.bytes,
        startedAt: now(),
        sampleAt: now(),
        sampleLoaded: 0,
        bytesPerSecond: 0
      };
      refreshStatusText();
      fetchAudio(song, updateTransferProgress).then(function (buffer) {
        return writeValue(AUDIO_STORE, song.sha256, buffer).then(function () {
          audioCache[song.sha256] = {
            url: URL.createObjectURL(new Blob([buffer], { type: "audio/mpeg" })),
            bytes: buffer.byteLength
          };
          transfer = null;
          afterAudioCached(song);
          nextMissing();
        }, function () {
          transfer = null;
          lastTransferError = "写入本机失败，可能空间不足";
          render();
          nextMissing();
        });
      }, function (error) {
        transfer = null;
        lastTransferError = audioErrorText(error);
        render();
        nextMissing();
      });
    }
    nextMissing();
  }

  function syncCatalog() {
    if (syncing || prefetching) {
      return;
    }
    if (navigator.onLine === false) {
      render();
      return;
    }
    syncing = true;
    render();
    fetchCatalog().then(function (freshCatalog) {
      syncing = false;
      applyCatalog(freshCatalog);
      startPrefetch();
    }, function () {
      syncing = false;
      render();
      scheduleRetry();
    });
  }

  function makeElement(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }

  function setToggleState(button, playing, disabled) {
    if (!button) {
      return;
    }
    button.disabled = Boolean(disabled);
    if (disabled) {
      button.classList.remove("is-playing");
      button.setAttribute("aria-label", "播放");
      return;
    }
    if (playing) {
      button.classList.add("is-playing");
      button.setAttribute("aria-label", "暂停");
    } else {
      button.classList.remove("is-playing");
      button.setAttribute("aria-label", "播放");
    }
  }

  function statusText() {
    if (!catalog) {
      return syncing ? "正在读取曲库…" : "还没有曲库；请联网打开一次 Baby Space。";
    }
    var stats = catalogStats();
    if (stats.ready === stats.total) {
      return "全部 " + stats.total + " 首都在本机，断网也能播放。";
    }
    if (prefetching) {
      var text = "正在把歌曲存到本机 · 已准备 " + stats.ready + " / " + stats.total;
      if (transfer) {
        var percent = transfer.total > 0 ? Math.floor(Math.min(1, transfer.loaded / transfer.total) * 100) : 0;
        text += " · 《" + transfer.song.title + "》 " + percent + "%";
        if (transfer.bytesPerSecond > 0) {
          text += " · " + formatSpeed(transfer.bytesPerSecond);
        } else if (now() - transfer.startedAt >= 800) {
          text += " · 0 KB/s";
        } else {
          text += " · 正在计算速度…";
        }
      }
      return text;
    }
    if (syncing) {
      return "正在读取曲库…";
    }
    if (navigator.onLine === false) {
      return "已准备 " + stats.ready + " / " + stats.total + " · 其余歌曲联网后会自动准备。";
    }
    var waiting = "已准备 " + stats.ready + " / " + stats.total;
    if (lastTransferError) {
      waiting += " · 上次失败：" + lastTransferError;
    }
    return waiting + " · 30 秒后会自动重试。";
  }

  function refreshStatusText() {
    if (panelOpen && elements.status) {
      elements.status.textContent = statusText();
    }
  }

  function renderPanel() {
    if (!elements.playlists || !elements.songs) {
      return;
    }
    while (elements.playlists.firstChild) {
      elements.playlists.removeChild(elements.playlists.firstChild);
    }
    while (elements.songs.firstChild) {
      elements.songs.removeChild(elements.songs.firstChild);
    }
    var current = getCurrentSong();
    if (!catalog) {
      elements.status.textContent = statusText();
      elements.songs.appendChild(makeElement("p", "music-songs-empty", "歌曲还没有准备好。"));
    } else {
      var browsed = findPlaylistIn(catalog, browsedPlaylistId) || catalog.playlists[0];
      if (browsed) {
        browsedPlaylistId = browsed.id;
      }
      var playlistIndex;
      for (playlistIndex = 0; playlistIndex < catalog.playlists.length; playlistIndex += 1) {
        (function (playlist) {
          var tab = makeElement("button", "music-playlist-tab", playlist.name);
          tab.type = "button";
          tab.setAttribute("aria-pressed", browsed && playlist.id === browsed.id ? "true" : "false");
          tab.addEventListener("click", function () {
            browsedPlaylistId = playlist.id;
            renderPanel();
          }, false);
          elements.playlists.appendChild(tab);
        })(catalog.playlists[playlistIndex]);
      }
      elements.status.textContent = statusText();
      if (!browsed || !browsed.songs.length) {
        elements.songs.appendChild(makeElement("p", "music-songs-empty", "这张歌单还没有可以播放的歌。"));
      } else {
        var songIndex;
        for (songIndex = 0; songIndex < browsed.songs.length; songIndex += 1) {
          (function (playlist, song, position) {
            var cached = Boolean(audioCache[song.sha256]);
            var row = makeElement("button", "music-song");
            row.type = "button";
            row.disabled = !cached;
            if (current && state.playlistId === playlist.id && state.songId === song.id) {
              row.setAttribute("aria-current", "true");
            }
            row.appendChild(makeElement("span", "music-song-index", String(position + 1)));
            var main = makeElement("span", "music-song-main");
            main.appendChild(makeElement("span", "music-song-title", song.title));
            main.appendChild(makeElement("span", "music-song-artist", song.artist));
            row.appendChild(main);
            row.appendChild(makeElement("span", "music-song-state", cached ? "已在本机" : "准备中"));
            if (cached) {
              row.addEventListener("click", function () {
                chooseSong(playlist.id, song.id);
              }, false);
            }
            elements.songs.appendChild(row);
          })(browsed, browsed.songs[songIndex], songIndex);
        }
      }
    }
    elements.nowTitle.textContent = current ? current.title : "还没有选歌";
    var hasPlayableCurrent = Boolean(current && audioCache[current.sha256]);
    elements.prev.disabled = !hasPlayableCurrent;
    elements.next.disabled = !hasPlayableCurrent;
    setToggleState(elements.panelToggle, hasPlayableCurrent && !audio.paused, !hasPlayableCurrent);
    elements.repeat.setAttribute("aria-pressed", state.repeatOne ? "true" : "false");
  }

  function render() {
    if (!elements.entry || !elements.bar) {
      return;
    }
    var current = getCurrentSong();
    var playable = Boolean(current && audioCache[current.sha256]);
    var showBar = Boolean(profileReady && playable);
    elements.entry.hidden = !profileReady || showBar;
    elements.bar.hidden = !showBar;
    if (showBar) {
      elements.barTitle.textContent = current.title;
    }
    setToggleState(elements.barToggle, showBar && !audio.paused, !showBar);
    renderPanel();
  }

  function openPanel() {
    if (!profileReady || panelOpen) {
      return;
    }
    lastFocused = document.activeElement;
    var current = getCurrentSong();
    if (current) {
      browsedPlaylistId = state.playlistId;
    } else if (!findPlaylistIn(catalog, browsedPlaylistId) && catalog && catalog.playlists[0]) {
      browsedPlaylistId = catalog.playlists[0].id;
    }
    panelOpen = true;
    if (BS.motion) {
      BS.motion.showLayer(elements.layer);
      BS.motion.setModalOpen("music", true);
    } else {
      elements.layer.hidden = false;
    }
    render();
    var focusTarget = elements.playlists.querySelector("button") || elements.close;
    if (focusTarget) {
      try {
        focusTarget.focus();
      } catch (ignore) {}
    }
  }

  function closePanel(restoreFocus) {
    if (!panelOpen) {
      return;
    }
    panelOpen = false;
    if (BS.motion) {
      BS.motion.setModalOpen("music", false);
      BS.motion.hideLayer(elements.layer);
    } else {
      elements.layer.hidden = true;
    }
    if (restoreFocus) {
      var target = lastFocused && typeof lastFocused.focus === "function" ? lastFocused : elements.entry;
      if (target && !target.hidden) {
        try {
          target.focus();
        } catch (ignore) {}
      }
    }
  }

  function toggleRepeat() {
    state.repeatOne = !state.repeatOne;
    render();
    persistSnapshot();
  }

  function handleLoadedMetadata() {
    if (pendingSeek === null) {
      return;
    }
    var target = pendingSeek;
    pendingSeek = null;
    if (!isFinite(target) || target <= 0) {
      return;
    }
    var duration = isFinite(audio.duration) ? audio.duration : 0;
    if (duration > 0 && target >= duration - 0.05) {
      target = 0;
    }
    try {
      audio.currentTime = target;
      state.currentTime = audio.currentTime;
    } catch (ignore) {}
  }

  function isEditableTarget(target) {
    if (!target) {
      return false;
    }
    var tagName = String(target.tagName || "").toUpperCase();
    return tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT" || target.isContentEditable === true;
  }

  function onKeyDown(event) {
    if (!panelOpen || event.isComposing || isEditableTarget(event.target)) {
      return;
    }
    var key = event.key || "";
    if (key === "Escape" || event.keyCode === 27) {
      event.preventDefault();
      closePanel(true);
    }
  }

  function cacheElements() {
    elements.entry = BS.util.byId("musicEntry");
    elements.bar = BS.util.byId("musicBar");
    elements.barTitle = BS.util.byId("musicBarTitle");
    elements.barToggle = BS.util.byId("musicBarToggle");
    elements.barOpen = BS.util.byId("musicBarOpen");
    elements.layer = BS.util.byId("musicLayer");
    elements.backdrop = BS.util.byId("musicBackdrop");
    elements.panel = BS.util.byId("musicPanel");
    elements.close = BS.util.byId("musicClose");
    elements.playlists = BS.util.byId("musicPlaylists");
    elements.status = BS.util.byId("musicStatus");
    elements.songs = BS.util.byId("musicSongs");
    elements.nowTitle = BS.util.byId("musicNowTitle");
    elements.prev = BS.util.byId("musicPrev");
    elements.next = BS.util.byId("musicNext");
    elements.panelToggle = BS.util.byId("musicPanelToggle");
    elements.repeat = BS.util.byId("musicRepeat");
    audio = BS.util.byId("musicAudio");
  }

  function bindEvents() {
    elements.entry.addEventListener("click", openPanel, false);
    elements.barOpen.addEventListener("click", openPanel, false);
    elements.barToggle.addEventListener("click", togglePlayback, false);
    elements.panelToggle.addEventListener("click", togglePlayback, false);
    elements.prev.addEventListener("click", function () {
      advanceSong(-1);
    }, false);
    elements.next.addEventListener("click", function () {
      advanceSong(1);
    }, false);
    elements.repeat.addEventListener("click", toggleRepeat, false);
    elements.close.addEventListener("click", function () {
      closePanel(true);
    }, false);
    elements.backdrop.addEventListener("click", function () {
      closePanel(true);
    }, false);
    document.addEventListener("keydown", onKeyDown, false);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata, false);
    audio.addEventListener("play", function () {
      render();
    }, false);
    audio.addEventListener("playing", function () {
      render();
    }, false);
    audio.addEventListener("pause", function () {
      saveProgress(true);
      render();
    }, false);
    audio.addEventListener("ended", function () {
      handleEnded();
    }, false);
    audio.addEventListener("error", function () {
      render();
    }, false);
    audio.addEventListener("timeupdate", function () {
      saveProgress(false);
    }, false);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        saveProgress(true);
      } else if (navigator.onLine !== false) {
        clearRetry();
        syncCatalog();
      }
    }, false);
    window.addEventListener("pagehide", function () {
      saveProgress(true);
    }, false);
    window.addEventListener("online", function () {
      clearRetry();
      syncCatalog();
    }, false);
  }

  function initializeData() {
    var catalogRequest = readValue(META_STORE, CATALOG_KEY).then(function (raw) {
      return normalizeCatalog(raw);
    }, function () {
      return null;
    });
    var stateRequest = readValue(META_STORE, STATE_KEY).then(function (raw) {
      return normalizeState(raw);
    }, function () {
      return freshState();
    });
    var audioRequest = readStoredAudio().then(function (stored) {
      return stored;
    }, function () {
      return {};
    });
    Promise.all([catalogRequest, stateRequest, audioRequest]).then(function (values) {
      catalog = values[0];
      state = values[1] || freshState();
      audioCache = values[2] || {};
      var current = getCurrentSong();
      if (!current || !audioCache[current.sha256]) {
        if (state.songId !== null) {
          state.playlistId = "";
          state.songId = null;
          state.currentTime = 0;
        }
      }
      browsedPlaylistId = state.playlistId || (catalog && catalog.playlists[0] ? catalog.playlists[0].id : "");
      ensureAudioLoaded();
      render();
      if (navigator.onLine !== false) {
        syncCatalog();
      } else {
        scheduleRetry();
      }
    }, function () {
      render();
    });
  }

  function init() {
    if (initialized) {
      return;
    }
    initialized = true;
    cacheElements();
    bindEvents();
    initializeData();
  }

  function setProfileReady(value) {
    var nextValue = Boolean(value);
    if (profileReady === nextValue) {
      return;
    }
    profileReady = nextValue;
    render();
  }

  BS.music = {
    init: init,
    setProfileReady: setProfileReady
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  var handlers = null;
  var elements = {};
  var isOpen = false;
  var saving = false;
  var lastFocused = null;
  var draftPhoto = { kind: "art" };
  var photoBusy = false;
  var photoRequest = 0;
  var draftPalette = "auto";
  var draftLightInk = "#0D3A31";
  var draftDarkInk = "#F8F0DC";
  var draftWeatherPreview = "";
  var draftLocation = null;
  var locationResults = [];
  var locationBusy = false;
  var locationRequest = 0;
  var backupBusy = false;
  var restoring = false;
  var confirmOpen = false;
  var pendingRestore = null;
  var backupRequest = 0;
  var confirmPreviousFocus = null;
  var triggerRevealed = false;
  var PALETTE_HINTS = {
    auto: "按照片明暗自动切换",
    light: "固定用亮版文字色和浅色柔光",
    dark: "固定用暗版文字色和深色柔光"
  };
  var FOCUSABLE = "button:not([disabled]), input:not([disabled]):not([type=\"hidden\"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex=\"-1\"])";

  function cacheElements() {
    elements.openSettings = BS.util.byId("openSettings");
    elements.layer = BS.util.byId("settingsLayer");
    elements.backdrop = BS.util.byId("settingsBackdrop");
    elements.panel = BS.util.byId("settingsPanel");
    elements.form = BS.util.byId("settingsForm");
    elements.body = BS.util.byId("settingsBody");
    elements.name = BS.util.byId("childName");
    elements.birth = BS.util.byId("birthDate");
    elements.nameError = BS.util.byId("childNameError");
    elements.birthError = BS.util.byId("birthDateError");
    elements.weatherPreviewToggle = BS.util.byId("weatherPreviewToggle");
    elements.weatherPreviewToggleText = BS.util.byId("weatherPreviewToggleText");
    elements.weatherPreviewOptions = BS.util.byId("weatherPreviewOptions");
    elements.weatherPreviewButtons = elements.weatherPreviewOptions.querySelectorAll(".weather-preview-option");
    elements.paletteButtons = elements.panel.querySelectorAll(".palette-option");
    elements.paletteHint = BS.util.byId("paletteHint");
    elements.lightInkPicker = BS.util.byId("lightInkPicker");
    elements.darkInkPicker = BS.util.byId("darkInkPicker");
    elements.lightInkCode = BS.util.byId("lightInkCode");
    elements.darkInkCode = BS.util.byId("darkInkCode");
    elements.resetInk = BS.util.byId("resetInk");
    elements.photoInput = BS.util.byId("photoInput");
    elements.photoSummary = BS.util.byId("photoSummary");
    elements.restorePhoto = BS.util.byId("modalRestoreArt");
    elements.photoError = BS.util.byId("photoError");
    elements.photoStatus = BS.util.byId("photoStatus");
    elements.locationQuery = BS.util.byId("locationQuery");
    elements.searchLocation = BS.util.byId("searchLocation");
    elements.locationCaption = BS.util.byId("locationCaption");
    elements.currentLocation = BS.util.byId("currentLocation");
    elements.locationError = BS.util.byId("locationError");
    elements.locationStatus = BS.util.byId("locationStatus");
    elements.locationResults = BS.util.byId("locationResults");
    elements.exportBackup = BS.util.byId("exportBackup");
    elements.backupInput = BS.util.byId("backupInput");
    elements.toggleBackupText = BS.util.byId("toggleBackupText");
    elements.backupError = BS.util.byId("backupError");
    elements.backupStatus = BS.util.byId("backupStatus");
    elements.backupTextPanel = BS.util.byId("backupTextPanel");
    elements.backupText = BS.util.byId("backupText");
    elements.copyBackup = BS.util.byId("copyBackup");
    elements.restoreBackupText = BS.util.byId("restoreBackupText");
    elements.restoreConfirm = BS.util.byId("restoreConfirm");
    elements.restoreConfirmBackdrop = BS.util.byId("restoreConfirmBackdrop");
    elements.restoreConfirmPanel = BS.util.byId("restoreConfirmPanel");
    elements.restoreSummary = BS.util.byId("restoreSummary");
    elements.restoreError = BS.util.byId("restoreError");
    elements.cancelRestore = BS.util.byId("cancelRestore");
    elements.confirmRestore = BS.util.byId("confirmRestore");
    elements.saveError = BS.util.byId("saveError");
    elements.close = BS.util.byId("closeSettings");
    elements.cancel = BS.util.byId("cancelSettings");
    elements.save = BS.util.byId("saveSettings");
  }

  function showState(element, text) {
    element.textContent = text;
    if (BS.motion) {
      BS.motion.reveal(element);
    } else {
      element.hidden = false;
    }
  }

  function hideState(element) {
    if (!element.textContent) {
      element.hidden = true;
      return;
    }
    if (BS.motion) {
      BS.motion.hide(element, function (node) {
        node.textContent = "";
      });
      return;
    }
    element.textContent = "";
    element.hidden = true;
  }

  function setStatus(element, text) {
    if (text) {
      showState(element, text);
    } else {
      hideState(element);
    }
  }

  function setFieldError(input, errorElement, message, baseDescription) {
    if (message) {
      showState(errorElement, message);
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", baseDescription ? baseDescription + " " + errorElement.id : errorElement.id);
    } else {
      hideState(errorElement);
      input.removeAttribute("aria-invalid");
      if (baseDescription) {
        input.setAttribute("aria-describedby", baseDescription);
      } else {
        input.removeAttribute("aria-describedby");
      }
    }
  }

  function clearNameError() {
    setFieldError(elements.name, elements.nameError, null, null);
  }

  function clearBirthError() {
    setFieldError(elements.birth, elements.birthError, null, "birthDateHint");
  }

  function clearErrors() {
    clearNameError();
    clearBirthError();
  }

  function hideSaveError() {
    hideState(elements.saveError);
  }

  function showSaveError() {
    showState(elements.saveError, "保存失败，现有画面没有改变。请检查浏览器存储空间后重试。");
  }

  function clonePhoto(value) {
    if (value && value.kind === "photo" && typeof value.dataUrl === "string") {
      return { kind: "photo", dataUrl: value.dataUrl, width: value.width || 0, height: value.height || 0 };
    }
    return { kind: "art" };
  }

  function clearPhotoError() {
    hideState(elements.photoError);
  }

  function showPhotoError(message) {
    showState(elements.photoError, message || "无法读取这张照片，请换一张 JPG 或 PNG 图片。");
  }

  function clearPhotoStatus() {
    hideState(elements.photoStatus);
  }

  function syncDraftPhoto() {
    elements.photoSummary.textContent = draftPhoto.kind === "photo" ? "已选照片" : "原野插画";
    elements.restorePhoto.hidden = draftPhoto.kind !== "photo";
  }

  function syncPaletteControls() {
    var index;
    for (index = 0; index < elements.paletteButtons.length; index += 1) {
      elements.paletteButtons[index].setAttribute(
        "aria-pressed",
        elements.paletteButtons[index].getAttribute("data-palette") === draftPalette ? "true" : "false"
      );
    }
    elements.paletteHint.textContent = PALETTE_HINTS[draftPalette] || PALETTE_HINTS.auto;
  }

  function syncWeatherPreviewControls() {
    var enabled = Boolean(draftWeatherPreview);
    elements.weatherPreviewToggle.setAttribute("aria-checked", enabled ? "true" : "false");
    elements.weatherPreviewToggleText.textContent = enabled ? "开启" : "关闭";
    elements.weatherPreviewOptions.hidden = !enabled;
    for (var index = 0; index < elements.weatherPreviewButtons.length; index += 1) {
      var button = elements.weatherPreviewButtons[index];
      button.setAttribute(
        "aria-pressed",
        enabled && button.getAttribute("data-weather-preview") === draftWeatherPreview ? "true" : "false"
      );
    }
  }

  function syncInkInputs() {
    elements.lightInkPicker.value = draftLightInk.toLowerCase();
    elements.darkInkPicker.value = draftDarkInk.toLowerCase();
    elements.lightInkCode.textContent = draftLightInk.toUpperCase();
    elements.darkInkCode.textContent = draftDarkInk.toUpperCase();
  }

  function setDraftPalette(value) {
    if (value !== "auto" && value !== "light" && value !== "dark") {
      return;
    }
    draftPalette = value;
    syncPaletteControls();
  }

  function setDraftInk(which, value) {
    var normalized = BS.util.normalizeHex(value);
    if (!normalized) {
      return;
    }
    if (which === "light") {
      draftLightInk = normalized;
    } else {
      draftDarkInk = normalized;
    }
    syncInkInputs();
  }

  function cloneLocation(value) {
    return BS.store.normalizeLocation(value) || BS.store.normalizeLocation(BS.store.DEFAULT_LOCATION);
  }

  function clearLocationError() {
    hideState(elements.locationError);
  }

  function showLocationError(message) {
    showState(elements.locationError, message || "地点搜索暂时不可用，请检查网络后重试。");
  }

  function clearLocationResults() {
    locationResults = [];
    if (!elements.locationResults.textContent) {
      elements.locationResults.hidden = true;
      return;
    }
    if (BS.motion) {
      BS.motion.hide(elements.locationResults, function (node) {
        node.textContent = "";
      });
      return;
    }
    elements.locationResults.textContent = "";
    elements.locationResults.hidden = true;
  }

  function resetLocationResults() {
    locationResults = [];
    if (BS.motion) {
      BS.motion.reveal(elements.locationResults);
    }
    elements.locationResults.textContent = "";
    elements.locationResults.hidden = true;
  }

  function sameLocation(left, right) {
    if (!left || !right) {
      return false;
    }
    return left.id === right.id ||
      (left.latitude === right.latitude && left.longitude === right.longitude && left.name === right.name && left.displayName === right.displayName);
  }

  function syncDraftLocation() {
    var saved = handlers.getState().location;
    var draftKey = BS.store.locationKey(draftLocation);
    var savedKey = BS.store.locationKey(saved);
    var same = draftKey === savedKey && draftLocation.displayName === saved.displayName;
    elements.locationCaption.textContent = same ? "当前地点" : "已选择（保存后生效）";
    elements.currentLocation.textContent = draftLocation.displayName || draftLocation.name || "";
  }

  function syncResultSelection() {
    var buttons = elements.locationResults.querySelectorAll(".location-option");
    var index;
    for (index = 0; index < buttons.length; index += 1) {
      buttons[index].setAttribute("aria-pressed", sameLocation(locationResults[index], draftLocation) ? "true" : "false");
    }
  }

  function selectLocation(candidate) {
    draftLocation = cloneLocation(candidate);
    clearLocationError();
    syncDraftLocation();
    syncResultSelection();
    setStatus(elements.locationStatus, "已选择：" + draftLocation.displayName);
  }

  function renderLocationResults(list) {
    resetLocationResults();
    locationResults = list;
    if (!list.length) {
      return;
    }
    if (BS.motion) {
      BS.motion.reveal(elements.locationResults);
    } else {
      elements.locationResults.hidden = false;
    }
    var index;
    for (index = 0; index < list.length; index += 1) {
      var candidate = list[index];
      var button = document.createElement("button");
      button.type = "button";
      button.className = "location-option";
      button.setAttribute("aria-pressed", sameLocation(candidate, draftLocation) ? "true" : "false");
      var nameSpan = document.createElement("span");
      nameSpan.className = "location-option-name";
      nameSpan.textContent = candidate.name;
      var subSpan = document.createElement("span");
      subSpan.className = "location-option-sub";
      subSpan.textContent = candidate.subtitle;
      button.appendChild(nameSpan);
      button.appendChild(subSpan);
      (function (selected) {
        button.addEventListener("click", function () {
          selectLocation(selected);
        }, false);
      })(candidate);
      elements.locationResults.appendChild(button);
    }
  }

  function searchLocations() {
    var query = BS.util.trim(elements.locationQuery.value);
    clearLocationError();
    if (!query) {
      clearLocationResults();
      setStatus(elements.locationStatus, "请输入地点名称后再搜索。");
      try {
        elements.locationQuery.focus();
      } catch (ignore) {
        /* focus is best effort */
      }
      return;
    }
    if (locationBusy) {
      return;
    }
    locationBusy = true;
    var requestId = locationRequest + 1;
    locationRequest = requestId;
    elements.searchLocation.disabled = true;
    clearLocationResults();
    setStatus(elements.locationStatus, "正在搜索地点…");
    Promise.resolve()
      .then(function () {
        return BS.geocode.fetchLocations(query);
      })
      .then(function (list) {
        if (requestId !== locationRequest || !isOpen) {
          return;
        }
        locationBusy = false;
        elements.searchLocation.disabled = false;
        if (!list.length) {
          clearLocationResults();
          setStatus(elements.locationStatus, "没有找到匹配的地点，请换个关键词。");
          return;
        }
        renderLocationResults(list);
        setStatus(elements.locationStatus, "找到 " + list.length + " 个地点，请选择一个。");
      }, function (error) {
        if (requestId !== locationRequest || !isOpen) {
          return;
        }
        locationBusy = false;
        elements.searchLocation.disabled = false;
        clearLocationResults();
        setStatus(elements.locationStatus, "");
        showLocationError(error && error.message ? error.message : "地点搜索暂时不可用，请检查网络后重试。");
      });
  }

  function cancelPhotoWork() {
    photoRequest += 1;
    photoBusy = false;
    clearPhotoStatus();
    clearPhotoError();
  }

  function handlePhotoFile() {
    var file = elements.photoInput.files && elements.photoInput.files[0];
    elements.photoInput.value = "";
    if (!file) {
      return;
    }
    clearPhotoError();
    var requestId = photoRequest + 1;
    photoRequest = requestId;
    photoBusy = true;
    setStatus(elements.photoStatus, "正在处理照片…");
    Promise.resolve()
      .then(function () {
        return BS.photo.processFile(file);
      })
      .then(function (result) {
        if (requestId !== photoRequest || !isOpen) {
          return;
        }
        photoBusy = false;
        clearPhotoError();
        draftPhoto = {
          kind: "photo",
          dataUrl: result.dataUrl,
          width: result.width,
          height: result.height
        };
        syncDraftPhoto();
        setStatus(elements.photoStatus, "照片已选好，点「完成」后应用。");
      }, function (error) {
        if (requestId !== photoRequest || !isOpen) {
          return;
        }
        photoBusy = false;
        clearPhotoStatus();
        showPhotoError(error && error.message ? error.message : "无法读取这张照片，请换一张 JPG 或 PNG 图片。");
      });
  }

  function clearBackupError() {
    hideState(elements.backupError);
  }

  function showBackupError(message) {
    showState(elements.backupError, message || "备份文件无效。");
  }

  function setBackupStatus(message) {
    setStatus(elements.backupStatus, message || "");
  }

  function setBackupTextVisible(visible) {
    elements.toggleBackupText.setAttribute("aria-expanded", visible ? "true" : "false");
    if (visible) {
      if (BS.motion) {
        BS.motion.reveal(elements.backupTextPanel);
      } else {
        elements.backupTextPanel.hidden = false;
      }
    } else if (BS.motion) {
      BS.motion.hide(elements.backupTextPanel);
    } else {
      elements.backupTextPanel.hidden = true;
    }
  }

  function resetBackupUI() {
    backupRequest += 1;
    backupBusy = false;
    restoring = false;
    confirmOpen = false;
    pendingRestore = null;
    confirmPreviousFocus = null;
    if (BS.motion) {
      BS.motion.hideNow(elements.restoreConfirm);
    } else {
      elements.restoreConfirm.hidden = true;
    }
    hideState(elements.restoreError);
    elements.confirmRestore.disabled = false;
    elements.cancelRestore.disabled = false;
    elements.backupInput.value = "";
    elements.backupText.value = "";
    clearBackupError();
    setBackupStatus("");
    setBackupTextVisible(false);
  }

  function isIOSDevice() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && typeof navigator.maxTouchPoints === "number" && navigator.maxTouchPoints > 1);
  }

  function triggerDownload(filename, text) {
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    try {
      anchor.click();
    } finally {
      document.body.removeChild(anchor);
    }
    window.setTimeout(function () {
      try {
        URL.revokeObjectURL(url);
      } catch (ignore) {
        /* noop */
      }
    }, 1000);
  }

  function handleExportBackup() {
    clearBackupError();
    clearLocationError();
    setBackupStatus("");
    if (!handlers.hasProfile()) {
      showBackupError("请先完成首次设置，再导出备份。");
      return;
    }
    var text;
    try {
      text = BS.backup.serializeBackup(handlers.getState());
    } catch (error) {
      showBackupError("备份生成失败，请重试。");
      return;
    }
    elements.backupText.value = text;
    setBackupTextVisible(true);
    var dateText = BS.date.formatBeijingDate(Date.now()).replace(/\./g, "-");
    var filename = "babyspace-backup-" + dateText + ".json";
    if (isIOSDevice()) {
      setBackupStatus("备份已在本机生成。请点「全选并复制」，将文本保存到本机备忘录。");
    } else {
      try {
        triggerDownload(filename, text);
        setBackupStatus("备份已在本机生成并开始下载；也可使用下方文本保存。");
      } catch (error) {
        setBackupStatus("备份已在本机生成。请点「全选并复制」，把文本保存到本机。");
      }
    }
    try {
      elements.backupTextPanel.scrollIntoView(false);
    } catch (ignore) {
      /* scroll is optional */
    }
  }

  function handleCopyBackup() {
    var text = elements.backupText.value;
    if (!text) {
      showBackupError("没有可复制的备份文本。");
      return;
    }
    clearBackupError();
    var copied = false;
    try {
      elements.backupText.focus();
      elements.backupText.select();
      if (typeof elements.backupText.setSelectionRange === "function") {
        elements.backupText.setSelectionRange(0, text.length);
      }
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    setBackupStatus(copied ? "备份文本已复制。请保存到本机备忘录或文件。" : "请长按文本框全选并复制。");
  }

  function restoreSummaryText(summary) {
    return "备份包含：宝宝「" + summary.name + "」、出生日期 " + summary.birthDate +
      "、画面配色 " + summary.palette + "、主视觉 " + summary.photo +
      "、天气地点 " + summary.location +
      "。确认后会整体替换当前资料、设置与照片，且无法撤销。";
  }

  function openRestoreConfirm(result) {
    pendingRestore = result.profile;
    elements.restoreSummary.textContent = restoreSummaryText(result.summary);
    hideState(elements.restoreError);
    confirmPreviousFocus = document.activeElement;
    if (BS.motion) {
      BS.motion.showLayer(elements.restoreConfirm);
    } else {
      elements.restoreConfirm.hidden = false;
    }
    confirmOpen = true;
    try {
      elements.cancelRestore.focus();
    } catch (ignore) {
      /* focus is best effort */
    }
  }

  function closeRestoreConfirm(restoreFocus) {
    if (restoring) {
      return;
    }
    if (BS.motion) {
      BS.motion.hideLayer(elements.restoreConfirm);
    } else {
      elements.restoreConfirm.hidden = true;
    }
    confirmOpen = false;
    pendingRestore = null;
    hideState(elements.restoreError);
    if (restoreFocus && confirmPreviousFocus && typeof confirmPreviousFocus.focus === "function") {
      try {
        confirmPreviousFocus.focus();
      } catch (ignore) {
        /* focus is best effort */
      }
    }
  }

  function processBackupText(text) {
    clearBackupError();
    if (backupBusy || restoring) {
      return;
    }
    if (!text || !BS.util.trim(text)) {
      showBackupError("备份文本为空。");
      return;
    }
    var requestId = backupRequest + 1;
    backupRequest = requestId;
    backupBusy = true;
    setBackupStatus("正在校验备份…");
    BS.backup.validateBackup(text, Date.now()).then(function (result) {
      if (requestId !== backupRequest || !isOpen) {
        return;
      }
      backupBusy = false;
      setBackupStatus("");
      openRestoreConfirm(result);
    }, function (error) {
      if (requestId !== backupRequest || !isOpen) {
        return;
      }
      backupBusy = false;
      setBackupStatus("");
      showBackupError(error && error.message ? error.message : "备份文件无效。");
    });
  }

  function handleBackupFile() {
    var file = elements.backupInput.files && elements.backupInput.files[0];
    elements.backupInput.value = "";
    if (!file) {
      return;
    }
    clearBackupError();
    var reader = new FileReader();
    reader.onload = function () {
      processBackupText(String(reader.result === null || reader.result === undefined ? "" : reader.result));
    };
    reader.onerror = function () {
      showBackupError("读取备份文件失败，请重试。");
    };
    try {
      reader.readAsText(file);
    } catch (error) {
      showBackupError("读取备份文件失败，请重试。");
    }
  }

  function confirmRestore() {
    if (restoring || !pendingRestore) {
      return;
    }
    restoring = true;
    hideState(elements.restoreError);
    elements.confirmRestore.disabled = true;
    elements.cancelRestore.disabled = true;
    Promise.resolve()
      .then(function () {
        return handlers.restore(pendingRestore);
      })
      .then(function () {
        restoring = false;
        elements.confirmRestore.disabled = false;
        elements.cancelRestore.disabled = false;
        if (BS.motion) {
          BS.motion.hideNow(elements.restoreConfirm);
        } else {
          elements.restoreConfirm.hidden = true;
        }
        confirmOpen = false;
        pendingRestore = null;
        close(true, true);
      }, function () {
        restoring = false;
        elements.confirmRestore.disabled = false;
        elements.cancelRestore.disabled = false;
        showState(elements.restoreError, "恢复失败，当前资料没有被改变。请检查浏览器存储空间后重试。");
      });
  }

  function validate() {
    var name = BS.util.trim(elements.name.value);
    var rawDate = BS.util.trim(elements.birth.value);
    var parsedDate = BS.date.parse(rawDate);
    var normalizedDate = parsedDate ? parsedDate.text : rawDate;
    var errors = { name: "", birthDate: "" };
    if (!name || name.replace(/[\u200B-\u200D\uFEFF]/g, "") === "") {
      errors.name = "请给宝宝填一个名字。";
    } else if (BS.util.codePointLength(name) > 12) {
      errors.name = "名字最多 12 个字符。";
    }
    if (!parsedDate || BS.date.daysSinceBirth(normalizedDate, Date.now()) === null) {
      errors.birthDate = "请输入真实存在的日期（如 2026-12-15 或 20261215），且不能晚于今天。";
    }
    return { name: name, birthDate: normalizedDate, errors: errors };
  }

  function focusables(container) {
    var scope = container || elements.panel;
    var nodes = scope.querySelectorAll(FOCUSABLE);
    var result = [];
    var index;
    for (index = 0; index < nodes.length; index += 1) {
      if (nodes[index].getClientRects().length > 0 && !nodes[index].hidden) {
        result.push(nodes[index]);
      }
    }
    return result;
  }

  function trapFocus(event, container) {
    var scope = container || elements.panel;
    var items = focusables(scope);
    if (!items.length) {
      event.preventDefault();
      return;
    }
    var first = items[0];
    var last = items[items.length - 1];
    var active = document.activeElement;
    var inside = scope.contains(active);
    if (!inside) {
      event.preventDefault();
      first.focus();
      return;
    }
    if (event.shiftKey) {
      if (active === first) {
        event.preventDefault();
        last.focus();
      }
      return;
    }
    if (active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function open() {
    if (isOpen) {
      return;
    }
    var state = handlers.getState();
    lastFocused = document.activeElement && document.activeElement !== document.body ? document.activeElement : elements.openSettings;
    elements.name.value = state.name || "";
    elements.birth.value = state.birthDate || "";
    draftPalette = state.palette === "light" || state.palette === "dark" ? state.palette : "auto";
    draftLightInk = BS.util.normalizeHex(state.lightInk) || BS.tone.DEFAULT_LIGHT_INK;
    draftDarkInk = BS.util.normalizeHex(state.darkInk) || BS.tone.DEFAULT_DARK_INK;
    syncPaletteControls();
    syncInkInputs();
    draftWeatherPreview = BS.store.WEATHER_PREVIEW_KINDS[state.weatherPreview] ? state.weatherPreview : "";
    syncWeatherPreviewControls();
    draftLocation = cloneLocation(state.location);
    locationRequest += 1;
    locationBusy = false;
    elements.searchLocation.disabled = false;
    elements.locationQuery.value = "";
    clearLocationError();
    hideState(elements.locationStatus);
    clearLocationResults();
    syncDraftLocation();
    clearErrors();
    resetBackupUI();
    cancelPhotoWork();
    draftPhoto = clonePhoto(state.photo);
    syncDraftPhoto();
    elements.photoInput.value = "";
    hideSaveError();
    saving = false;
    if (BS.motion) {
      BS.motion.showLayer(elements.layer);
      BS.motion.setModalOpen("settings", true);
    } else {
      elements.layer.hidden = false;
    }
    isOpen = true;
    try {
      elements.name.focus();
      if (typeof elements.name.select === "function") {
        elements.name.select();
      }
    } catch (ignore) {
      /* focus is best effort */
    }
  }

  function revealTrigger() {
    if (triggerRevealed) {
      return;
    }
    triggerRevealed = true;
    elements.openSettings.hidden = false;
  }

  function onScreenClick(event) {
    if (isOpen || triggerRevealed) {
      return;
    }
    if (elements.layer.contains(event.target) || elements.openSettings.contains(event.target)) {
      return;
    }
    revealTrigger();
  }

  function onRevealKeyDown(event) {
    if (isOpen || triggerRevealed || event.isComposing) {
      return;
    }
    var key = event.key || "";
    if (key === "Enter" || key === " " || event.keyCode === 13 || event.keyCode === 32) {
      event.preventDefault();
      revealTrigger();
      try {
        elements.openSettings.focus();
      } catch (ignore) {
      }
    } else if (key === "Tab" || event.keyCode === 9) {
      revealTrigger();
    }
  }

  function close(restoreFocus, force) {
    if (!isOpen || (saving && !force)) {
      return;
    }
    isOpen = false;
    saving = false;
    if (BS.motion) {
      BS.motion.setModalOpen("settings", false);
    }
    photoRequest += 1;
    photoBusy = false;
    clearPhotoStatus();
    clearPhotoError();
    elements.photoInput.value = "";
    locationRequest += 1;
    locationBusy = false;
    elements.searchLocation.disabled = false;
    elements.locationQuery.value = "";
    clearLocationError();
    hideState(elements.locationStatus);
    clearLocationResults();
    resetBackupUI();
    if (BS.motion) {
      BS.motion.hideLayer(elements.layer);
    } else {
      elements.layer.hidden = true;
    }
    if (BS.pwa && typeof BS.pwa.kick === "function") {
      BS.pwa.kick();
    }
    if (restoreFocus) {
      var target = lastFocused && typeof lastFocused.focus === "function" ? lastFocused : elements.openSettings;
      try {
        target.focus();
      } catch (ignore) {
        /* focus is best effort */
      }
    }
  }

  function submit(event) {
    if (event) {
      event.preventDefault();
    }
    if (saving) {
      return;
    }
    if (photoBusy) {
      showPhotoError("照片还在处理中，请稍候。");
      return;
    }
    hideSaveError();
    var result = validate();
    setFieldError(elements.name, elements.nameError, result.errors.name || null, null);
    setFieldError(elements.birth, elements.birthError, result.errors.birthDate || null, "birthDateHint");
    if (result.errors.name || result.errors.birthDate) {
      if (result.errors.name) {
        elements.name.focus();
      } else {
        elements.birth.focus();
      }
      return;
    }
    elements.birth.value = result.birthDate;
    var draft = {
      name: result.name,
      birthDate: result.birthDate,
      palette: draftPalette,
      lightInk: draftLightInk,
      darkInk: draftDarkInk,
      weatherPreview: draftWeatherPreview,
      location: cloneLocation(draftLocation),
      photo: clonePhoto(draftPhoto)
    };
    saving = true;
    Promise.resolve()
      .then(function () {
        return handlers.save(draft);
      })
      .then(function () {
        saving = false;
        close(true, true);
      }, function () {
        saving = false;
        showSaveError();
      });
  }

  function onKeyDown(event) {
    if (!isOpen) {
      return;
    }
    if (event.isComposing) {
      return;
    }
    var key = event.key || "";
    if (confirmOpen) {
      if (key === "Escape" || event.keyCode === 27) {
        event.preventDefault();
        closeRestoreConfirm(true);
        return;
      }
      if (key === "Tab" || event.keyCode === 9) {
        trapFocus(event, elements.restoreConfirmPanel);
      }
      return;
    }
    if (key === "Escape" || event.keyCode === 27) {
      event.preventDefault();
      close(true, false);
      return;
    }
    if (key === "Tab" || event.keyCode === 9) {
      trapFocus(event);
    }
  }

  function init(options) {
    handlers = options;
    cacheElements();
    triggerRevealed = false;
    elements.openSettings.hidden = true;
    BS.util.byId("screen").addEventListener("click", onScreenClick, false);
    document.addEventListener("keydown", onRevealKeyDown, false);
    elements.openSettings.addEventListener("click", function () {
      open();
    });
    elements.close.addEventListener("click", function () {
      close(true, false);
    });
    elements.cancel.addEventListener("click", function () {
      close(true, false);
    });
    elements.backdrop.addEventListener("click", function () {
      close(true, false);
    });
    elements.form.addEventListener("submit", submit);
    elements.name.addEventListener("input", function () {
      clearNameError();
      hideSaveError();
    });
    elements.birth.addEventListener("input", function () {
      clearBirthError();
      hideSaveError();
    });
    elements.birth.addEventListener("blur", function () {
      var parsed = BS.date.parse(elements.birth.value);
      if (parsed) {
        elements.birth.value = parsed.text;
      }
    }, false);
    var paletteIndex;
    for (paletteIndex = 0; paletteIndex < elements.paletteButtons.length; paletteIndex += 1) {
      elements.paletteButtons[paletteIndex].addEventListener("click", function () {
        setDraftPalette(this.getAttribute("data-palette"));
      }, false);
    }
    elements.weatherPreviewToggle.addEventListener("click", function () {
      draftWeatherPreview = draftWeatherPreview ? "" : "partly";
      syncWeatherPreviewControls();
    }, false);
    for (var previewIndex = 0; previewIndex < elements.weatherPreviewButtons.length; previewIndex += 1) {
      elements.weatherPreviewButtons[previewIndex].addEventListener("click", function () {
        draftWeatherPreview = this.getAttribute("data-weather-preview");
        syncWeatherPreviewControls();
      }, false);
    }
    elements.lightInkPicker.addEventListener("input", function () {
      setDraftInk("light", this.value);
    }, false);
    elements.lightInkPicker.addEventListener("change", function () {
      setDraftInk("light", this.value);
    }, false);
    elements.darkInkPicker.addEventListener("input", function () {
      setDraftInk("dark", this.value);
    }, false);
    elements.darkInkPicker.addEventListener("change", function () {
      setDraftInk("dark", this.value);
    }, false);
    elements.resetInk.addEventListener("click", function () {
      draftLightInk = BS.tone.DEFAULT_LIGHT_INK;
      draftDarkInk = BS.tone.DEFAULT_DARK_INK;
      syncInkInputs();
    }, false);
    elements.searchLocation.addEventListener("click", searchLocations, false);
    elements.locationQuery.addEventListener("keydown", function (event) {
      if (event.isComposing || event.keyCode === 229) {
        return;
      }
      var key = event.key || "";
      if (key === "Enter" || event.keyCode === 13) {
        event.preventDefault();
        searchLocations();
      }
    }, false);
    elements.locationQuery.addEventListener("input", function () {
      clearLocationError();
      if (!locationBusy) {
        hideState(elements.locationStatus);
      }
    }, false);
    elements.exportBackup.addEventListener("click", handleExportBackup, false);
    elements.backupInput.addEventListener("change", handleBackupFile, false);
    elements.toggleBackupText.addEventListener("click", function () {
      setBackupTextVisible(elements.toggleBackupText.getAttribute("aria-expanded") !== "true");
    }, false);
    elements.copyBackup.addEventListener("click", handleCopyBackup, false);
    elements.restoreBackupText.addEventListener("click", function () {
      processBackupText(elements.backupText.value);
    }, false);
    elements.cancelRestore.addEventListener("click", function () {
      closeRestoreConfirm(true);
    }, false);
    elements.confirmRestore.addEventListener("click", confirmRestore, false);
    elements.restoreConfirmBackdrop.addEventListener("click", function () {
      closeRestoreConfirm(true);
    }, false);
    elements.photoInput.addEventListener("change", handlePhotoFile, false);
    elements.restorePhoto.addEventListener("click", function () {
      photoRequest += 1;
      photoBusy = false;
      clearPhotoStatus();
      clearPhotoError();
      draftPhoto = { kind: "art" };
      elements.photoInput.value = "";
      syncDraftPhoto();
    }, false);
    document.addEventListener("keydown", onKeyDown, false);
  }

  BS.settings = {
    init: init,
    open: open,
    close: close,
    isOpen: function () {
      return isOpen;
    },
    isBusy: function () {
      return isOpen || saving || restoring || confirmOpen || photoBusy || backupBusy;
    }
  };
})(window.Babyspace = window.Babyspace || {});

(function (BS) {
  "use strict";

  BS.build = { version: "1.0.0-3729558b" };

  var state = BS.store.defaultProfile();
  var hasProfile = false;
  var elements = {};
  var midnightTimer = null;
  var defaultArtSrc = "";
  var weatherKind = "";
  var WEATHER_PLATES = {
    sun: true,
    partly: true,
    overcast: true,
    fog: true,
    rain: true,
    snow: true,
    storm: true
  };
  var analysis = null;
  var analyzedSrc = "";
  var DAY_FONT_SIZES = { 3: "28.4375rem", 4: "22.5rem", 5: "18.75rem", 6: "15.75rem" };
  var layoutTimers = [];
  var lastLayoutWidth = 0;
  var lastLayoutHeight = 0;
  var lastTouchY = null;
  var hiddenAt = null;
  var entranceTimer = null;

  function cacheElements() {
    elements.viewport = BS.util.byId("viewport");
    elements.stage = BS.util.byId("stage");
    elements.screen = BS.util.byId("screen");
    elements.art = BS.util.byId("artImage");
    defaultArtSrc = elements.art.getAttribute("src");
    elements.top = BS.util.byId("topContent");
    elements.empty = BS.util.byId("emptyState");
    elements.name = BS.util.byId("childNameDisplay");
    elements.number = BS.util.byId("daysNumber");
    elements.bottom = BS.util.byId("bottomInfo");
    elements.date = BS.util.byId("dateText");
    elements.weekday = BS.util.byId("weekdayText");
    elements.lunar = BS.util.byId("lunarText");
    elements.buildVersion = BS.util.byId("buildVersion");
  }

  function dayFontSize(text) {
    var length = text.length;
    if (DAY_FONT_SIZES[length]) {
      return DAY_FONT_SIZES[length];
    }
    return length > 6 ? "13.125rem" : "28.4375rem";
  }

  function applyState() {
    elements.name.textContent = hasProfile ? state.name : "";
    var count = hasProfile ? BS.date.daysSinceBirth(state.birthDate, Date.now()) : null;
    var text = count === null ? "" : BS.date.formatDays(count);
    elements.number.textContent = text;
    elements.number.style.fontSize = text ? dayFontSize(text) : "28.4375rem";
    elements.top.hidden = !hasProfile;
    elements.empty.hidden = hasProfile;
    elements.bottom.hidden = !hasProfile;
    renderCalendar();
    renderArtwork();
    analyzeArtworkIfNeeded();
    updateTone();
    if (BS.music && BS.music.setProfileReady) {
      BS.music.setProfileReady(hasProfile);
    }
  }

  function weatherPlateSrc(kind) {
    return "assets/weather/" + kind + ".jpg?v=1.0.0-3729558b";
  }

  function setWeatherKind(kind) {
    var next = WEATHER_PLATES[kind] ? kind : "";
    if (next === weatherKind) {
      return;
    }
    weatherKind = next;
    renderArtwork();
    analyzeArtworkIfNeeded();
  }

  function renderArtwork() {
    var desiredSrc;
    var alt;
    if (state.photo && state.photo.kind === "photo" && state.photo.dataUrl) {
      desiredSrc = state.photo.dataUrl;
      alt = "家人从照片库选择的照片";
    } else {
      desiredSrc = weatherKind ? weatherPlateSrc(weatherKind) : defaultArtSrc;
      alt = "清晨的原野里，宝宝和枣红色小马坐在开满野花的草坡上";
    }
    if (elements.art.getAttribute("src") !== desiredSrc) {
      analysis = null;
      analyzedSrc = "";
      elements.art.setAttribute("src", desiredSrc);
    }
    elements.art.alt = alt;
  }

  function analyzeArtworkIfNeeded() {
    if (!elements.art.complete || !elements.art.naturalWidth || !elements.art.naturalHeight) {
      return;
    }
    var currentSrc = elements.art.getAttribute("src");
    if (analyzedSrc === currentSrc && analysis) {
      return;
    }
    var result = BS.tone.analyzeImage(elements.art);
    if (!result) {
      return;
    }
    analysis = result;
    analyzedSrc = currentSrc;
    updateTone();
  }

  function effectiveDark() {
    if (state.palette === "dark") {
      return true;
    }
    if (state.palette === "light") {
      return false;
    }
    return !!(analysis && analysis.dark);
  }

  function updateTone() {
    var dark = effectiveDark();
    var hard = !!(analysis && analysis.hard);
    var inks = BS.tone.inkSetFor(dark, state.lightInk, state.darkInk);
    elements.screen.style.setProperty("--a-ink", inks.ink);
    elements.screen.style.setProperty("--a-ink-2", inks.ink2);
    elements.screen.style.setProperty("--a-soft", inks.soft);
    elements.screen.style.setProperty("--a-icon", inks.icon);
    var classes = ["screen"];
    if (dark) {
      classes.push("photo-dark");
    }
    if (hard) {
      classes.push(dark ? "photo-hard" : "photo-hard-light");
    }
    if (BS.tone.isNight(Date.now())) {
      classes.push("night");
    }
    elements.screen.className = classes.join(" ");
  }

  function renderCalendar() {
    var now = Date.now();
    var today = BS.date.beijingToday(now);
    elements.date.textContent = BS.date.formatBeijingDate(now);
    elements.weekday.textContent = BS.date.weekdayName(now);
    var lunar = BS.lunar.solarToLunar(today.year, today.month, today.day);
    elements.lunar.textContent = lunar ? BS.lunar.formatLunarDate(lunar) : "农历日期暂不可用";
  }

  function clearMidnightTimer() {
    if (midnightTimer !== null) {
      window.clearTimeout(midnightTimer);
      midnightTimer = null;
    }
  }

  function scheduleMidnight() {
    clearMidnightTimer();
    if (!hasProfile) {
      return;
    }
    var now = Date.now();
    var delay = BS.tone && BS.tone.millisecondsUntilNextBoundary
      ? BS.tone.millisecondsUntilNextBoundary(now)
      : BS.date.millisecondsUntilNextBeijingDay(now);
    var target = now + delay;
    function onBoundary() {
      var current = Date.now();
      if (current < target) {
        midnightTimer = window.setTimeout(onBoundary, target - current);
        return;
      }
      midnightTimer = null;
      applyState();
      scheduleMidnight();
    }
    midnightTimer = window.setTimeout(onBoundary, delay);
  }

  function resumeTimeSensitive() {
    if (!hasProfile) {
      return;
    }
    applyState();
    scheduleMidnight();
  }

  function layout() {
    var width = window.innerWidth || document.documentElement.clientWidth || 1024;
    var height = window.innerHeight || document.documentElement.clientHeight || 768;
    var scale = Math.min(width / 1024, height / 768);
    document.documentElement.style.fontSize = (16 * scale) + "px";
    elements.stage.style.setProperty("--ui-scale", String(scale));
    elements.stage.style.setProperty("--ui-scale-pop", String(scale * 0.96));
    if (BS.particles) {
      BS.particles.resize();
    }
    lastLayoutWidth = width;
    lastLayoutHeight = height;
  }

  function finishEntrance() {
    if (entranceTimer !== null) {
      window.clearTimeout(entranceTimer);
      entranceTimer = null;
    }
    if (elements.stage) {
      elements.stage.classList.remove("is-entering");
    }
  }

  function playEntrance() {
    if (!elements.stage || !hasProfile || document.hidden) {
      return;
    }
    finishEntrance();
    void elements.stage.offsetWidth;
    elements.stage.classList.add("is-entering");
    entranceTimer = window.setTimeout(finishEntrance, 1900);
  }

  function onEntranceEnd(event) {
    if (event && event.animationName === "bs-controls-in") {
      finishEntrance();
    }
  }

  function settleLayout() {
    for (var i = 0; i < layoutTimers.length; i += 1) {
      window.clearTimeout(layoutTimers[i]);
    }
    layoutTimers = [];
    layout();
    var delays = [120, 300, 600, 1200, 2000, 3500];
    for (var j = 0; j < delays.length; j += 1) {
      layoutTimers.push(window.setTimeout(layout, delays[j]));
    }
  }

  function findScrollable(node) {
    while (node && node !== document.body && node !== document.documentElement) {
      if (node.nodeType === 1) {
        var style = window.getComputedStyle(node);
        var overflowY = style.overflowY || style.overflow;
        if ((overflowY === "auto" || overflowY === "scroll") && node.scrollHeight > node.clientHeight + 1) {
          return node;
        }
        if (node.tagName === "TEXTAREA" && node.scrollHeight > node.clientHeight + 1) {
          return node;
        }
      }
      node = node.parentNode;
    }
    return null;
  }

  function canScrollFromTouch(node, deltaY) {
    if (deltaY > 0) {
      return node.scrollTop > 0;
    }
    if (deltaY < 0) {
      return node.scrollTop + node.clientHeight < node.scrollHeight - 1;
    }
    return true;
  }

  function stopGesture(event) {
    event.preventDefault();
  }

  function lockViewportPan() {
    document.addEventListener("touchstart", function (event) {
      if (window.innerWidth !== lastLayoutWidth || window.innerHeight !== lastLayoutHeight) {
        settleLayout();
      }
      if (event.touches && event.touches.length === 1) {
        lastTouchY = event.touches[0].clientY;
      } else {
        lastTouchY = null;
      }
    }, { passive: true });
    document.addEventListener("touchmove", function (event) {
      if (!event.touches || event.touches.length !== 1) {
        event.preventDefault();
        lastTouchY = null;
        return;
      }
      var y = event.touches[0].clientY;
      var deltaY = lastTouchY === null ? 0 : y - lastTouchY;
      lastTouchY = y;
      var scrollable = findScrollable(event.target);
      if (!scrollable || !canScrollFromTouch(scrollable, deltaY)) {
        event.preventDefault();
      }
    }, { passive: false });
    document.addEventListener("gesturestart", stopGesture, false);
    document.addEventListener("gesturechange", stopGesture, false);
    document.addEventListener("gestureend", stopGesture, false);
  }

  function commit(draft) {
    var wasReady = hasProfile;
    var next = BS.util.extend({}, state, draft, {
      schemaVersion: BS.store.SCHEMA_VERSION,
      updatedAt: Date.now()
    });
    next.location = draft.location
      ? (BS.store.normalizeLocation(draft.location) || BS.util.extend({}, state.location))
      : BS.util.extend({}, state.location);
    next.photo = BS.store.normalizePhoto(draft.photo || state.photo);
    return BS.store.save(next).then(function (saved) {
      state = saved;
      hasProfile = true;
      applyState();
      scheduleMidnight();
      BS.weather.resume();
      if (!wasReady) {
        playEntrance();
      }
      return state;
    });
  }

  function restoreProfile(profile) {
    var wasReady = hasProfile;
    var next = BS.util.extend({}, BS.store.defaultProfile(), profile, {
      schemaVersion: BS.store.SCHEMA_VERSION,
      updatedAt: Date.now()
    });
    next.location = BS.store.normalizeLocation(profile.location) || BS.store.normalizeLocation(BS.store.DEFAULT_LOCATION);
    next.photo = BS.store.normalizePhoto(profile.photo);
    return BS.store.save(next).then(function (saved) {
      state = saved;
      hasProfile = true;
      applyState();
      scheduleMidnight();
      BS.weather.resume(true);
      if (!wasReady) {
        playEntrance();
      }
      return state;
    });
  }

  function boot() {
    cacheElements();
    settleLayout();
    hiddenAt = document.hidden ? Date.now() : null;
    lockViewportPan();
    window.addEventListener("resize", settleLayout, false);
    window.addEventListener("orientationchange", settleLayout, false);
    var orientation = window.matchMedia ? window.matchMedia("(orientation: portrait)") : null;
    if (orientation) {
      if (orientation.addEventListener) {
        orientation.addEventListener("change", settleLayout, false);
      } else if (orientation.addListener) {
        orientation.addListener(settleLayout);
      }
    }
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener("resize", settleLayout, false);
    }
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        clearMidnightTimer();
        hiddenAt = Date.now();
        if (BS.motion) {
          BS.motion.setBackgrounded(true);
        }
      } else {
        var away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
        hiddenAt = null;
        if (BS.motion) {
          BS.motion.setBackgrounded(false);
        }
        resumeTimeSensitive();
        settleLayout();
        if (away >= 1000 && hasProfile && BS.motion && !BS.motion.isModalOpen()) {
          playEntrance();
        }
      }
    }, false);
    window.addEventListener("pageshow", function () {
      resumeTimeSensitive();
      settleLayout();
    }, false);
    window.addEventListener("focus", resumeTimeSensitive, false);
    elements.art.addEventListener("load", analyzeArtworkIfNeeded, false);
    elements.stage.addEventListener("animationend", onEntranceEnd, false);
    if (elements.buildVersion) {
      elements.buildVersion.textContent = "构建版本 " + BS.build.version;
    }
    BS.settings.init({
      getState: function () {
        return state;
      },
      hasProfile: function () {
        return hasProfile;
      },
      save: commit,
      restore: restoreProfile
    });
    if (BS.particles) {
      BS.particles.init();
    }
    BS.weather.init({
      getState: function () {
        return state;
      },
      isProfileReady: function () {
        return hasProfile;
      },
      getWeatherPreview: function () {
        return state.weatherPreview || "";
      },
      saveCache: function (cache) {
        return BS.store.saveWeather(cache);
      },
      setWeatherKind: setWeatherKind
    });
    if (BS.music) {
      BS.music.init();
    }
    BS.pwa.init();
    BS.store.load().then(function (loaded) {
      if (loaded) {
        state = loaded;
        hasProfile = true;
        applyState();
        scheduleMidnight();
        BS.weather.resume();
        playEntrance();
      } else {
        state = BS.store.defaultProfile();
        hasProfile = false;
        applyState();
        BS.settings.open();
        BS.weather.reset();
      }
    }, function () {
      state = BS.store.defaultProfile();
      hasProfile = false;
      applyState();
      BS.settings.open();
      BS.weather.reset();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, false);
  } else {
    boot();
  }
})(window.Babyspace = window.Babyspace || {});
