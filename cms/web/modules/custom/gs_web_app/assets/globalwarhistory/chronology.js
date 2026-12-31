/* globalwarhistory.app — earliest displayed start first, by year, month and day. */
(function () {
  "use strict";
  const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const MRE = /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/;
  function monthDay(d) {
    const s = String(d || "").toLowerCase(), m = MRE.exec(s);
    if (!m) {
      const w = /\b(spring|summer|autumn|fall|winter)\b/.exec(s);
      return w ? [{ spring: 4, summer: 7, autumn: 10, fall: 10, winter: 12 }[w[1]], 0] : null;
    }
    const a = /^\.?\s*(\d{1,2})(?!\d)/.exec(s.slice(m.index + m[0].length));
    const b = /(?:^|\D)(\d{1,2})\s*(?:[-–]\s*\d{1,2}\s*)?$/.exec(s.slice(0, m.index));
    return [MON.indexOf(m[1].slice(0, 3)) + 1, Math.min(31, Number(b ? b[1] : a ? a[1] : 0))];
  }
  const dated = y => y != null && y !== "" && Number.isFinite(Number(y));

  function displayedStart(date, stored) {
    let s = String(date || "").toLowerCase().replace(/[–—]/g, "-").replace(/(\d),(?=\d{3}\b)/g, "$1").trim();
    s = s.replace(/^(?:c\.|ca\.|circa|about|original|from|after)\s+/, "");
    const month = MRE.source;
    s = s.replace(new RegExp("^\\d{1,2}(?:\\s*(?:-|and|or)\\s*\\d{1,2})?\\s+" + month + "\\s*,?\\s*"), "");
    s = s.replace(new RegExp("^" + month + "(?:\\s+(?:\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2})(?!\\d))?(?:\\s*(?:-|and|or)\\s*(?:" + month + "\\s*)?\\d{1,2}(?!\\d))?(?:\\s*-\\s*" + month + "(?:\\s+\\d{1,2}(?!\\d))?)?\\s*,?\\s*"), "");
    s = s.replace(new RegExp("^" + month + "\\s*-\\s*"), "");
    s = s.replace(/^(?:spring|summer|autumn|fall|winter)(?:\s+of)?\s+/, "");
    let m = /^(?:(early|middle|mid|late)[\s-]*)?(\d+)(?:st|nd|rd|th)\s*(?:-\s*(?:(?:early|middle|mid|late)\s*)?\d+(?:st|nd|rd|th)\s*)?(centur(?:y|ies)|millennium|millennia)(\s*(?:bce|bc\b|b\.c\.|ad\b|ce\b))?/.exec(s);
    let begin, end;
    if (m) {
      const n = Number(m[2]), unit = m[3].startsWith("mil") ? 1000 : 100;
      const bc = /bc|b\.c/.test(m[4] || "");
      begin = bc ? -n * unit : (n - 1) * unit + 1;
      end = bc ? -(n - 1) * unit : n * unit;
      if (m[1] === "late") begin += Math.floor(unit * 2 / 3);
      else if (m[1] === "mid" || m[1] === "middle") begin += Math.floor(unit / 3);
      if (m[1] === "early") end = begin + Math.floor(unit / 3);
      else if (m[1] === "mid" || m[1] === "middle") end = begin + Math.floor(unit / 3) + 1;
    } else {
      if (/^\d+(?:\.\d+)?\s*(?:-|million|billion|thousand|years)/.test(s) && /\b(?:million|billion|thousand|years ago)\b/.test(s.split(/[;(]/)[0])) return stored;
      m = /^(ad\s+|bc\s+)?(\d+)(s)?(?![\d.]|st\b|nd\b|rd\b|th\b)/.exec(s);
      if (!m) return stored;
      const n = Number(m[2]), rest = s.slice(m[0].length);
      let bc = /^bc/.test(m[1] || "");
      const first = rest.split(/[;(,]/)[0];
      // The era marker may follow either the first year or the end of its range.
      const range = /^\s*(?:(?:-|to|or)\s*(?:ad\s*)?\d+s?\s*)?/.exec(first);
      const suffix = first.slice(range ? range[0].length : 0);
      if (/^(?:bce|bc\b|b\.c\.)/.test(suffix)) bc = true;
      if (!m[1] && n < 100 && !bc && !/^(?:ad\b|ce\b)/.test(suffix)) return stored;
      begin = bc ? -n : n;
      end = begin + (m[3] ? 9 : 0);
    }
    if (!dated(stored)) return begin;
    return Number(stored) > end ? begin : Number(stored);
  }


  function key(e) {
    const y=displayedStart(e.date,e.year);
    if(!dated(y))return Infinity;
    const n=Number(y);
    const md=(n>1000||(n<0&&n>-1000))?monthDay(e.date):null;
    return n+(md?(md[0]*32+md[1])/1000:0);
  }
  const starts={ancient:-Infinity,medieval:500,"early-modern":1500,industrial:1816,wwi:1914,interwar:1919,wwii:1939,"cold-war":1946,contemporary:1992};
  function era(e,eras) {
    const y=displayedStart(e.date,e.year);
    if(!dated(y)||Number(y)===Number(e.year))return e.era;
    let result=e.era;
    eras.forEach((er,i)=>{if(starts[er.id]!=null&&Number(y)>=starts[er.id])result=i;});
    return result;
  }
  function compare(a,b) {
    const x=key(a),y=key(b);
    return x===y?0:x<y?-1:1;
  }
  function prepare(list,eras) {
    const out=list.slice().sort(compare);
    out.forEach(e=>{
      if(e._era0==null)e._era0=e.era;
      const y=displayedStart(e.date,e.year);
      e.era=era(e,eras);
      if(dated(y))e.year=Number(y);
    });
    return out;
  }
  const api={key,compare,era,prepare};
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(typeof window!=="undefined")window.GSWarChronology=api;
})();
