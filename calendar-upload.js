/* Terrey Hills Hub: reads a spreadsheet of events for the calendar.
   calendar.html loads this only when someone uploads. The file is read here in the browser, and
   nothing is saved until the person has seen the preview.

   1. readFile() turns a .csv or .xlsx file into sheets of cells.
   2. checkRows() turns the cells into events, with the reason for anything that isn't right.

   A cell is text, a number, or a real Excel date: { date: '2027-03-14', time: '07:00' }. Only a
   cell's value is read, never its formula. An Excel error such as #N/A becomes { error: '#N/A' }. */
(function () {
  'use strict';

  const MAX_FILE = 5 * 1024 * 1024, MAX_UNPACKED = 60 * 1024 * 1024;
  /** A problem to show the person as it is. */
  const problem = text => Object.assign(new Error(text), { forPeople: true });

  // ── CSV files ─────────────────────────────────────────────────────────────

  function decodeText(bytes) {
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) {}
    return new TextDecoder('windows-1252').decode(bytes); // what Excel's plain "CSV" choice writes
  }
  /** Cells may be in quotes, with commas, line breaks and doubled quotes inside. */
  function readCsv(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    const endCell = () => { row.push(cell); cell = ''; };
    const endRow = () => { endCell(); rows.push(row); row = []; };
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c !== '"') cell += c;
        else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; }
      else if (c === ',') endCell();
      else if (c === '\n') endRow();
      else if (c !== '\r') cell += c;
    }
    if (quoted) throw problem('That file has a quote mark (") that never closes, so it can\'t be read safely. Save it from the spreadsheet again.');
    if (cell || row.length) endRow();
    return rows.map((cells, i) => ({ number: i + 1, cells }));
  }

  // ── Excel files ───────────────────────────────────────────────────────────
  // An .xlsx file is a zip of XML files: a list of the sheets, the sheets, the words they use, and
  // the styles, which say which numbers are dates.

  /** Opens a zip and returns a function that reads one file inside it as text, or '' if it isn't there. */
  function openZip(bytes) {
    const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), files = {}, name = new TextDecoder();
    let end = bytes.length - 22;
    while (end >= 0 && data.getUint32(end, true) !== 0x06054b50) end--; // the list of files is at the end
    if (end < 0) throw new Error('Not a zip file');
    let at = data.getUint32(end + 16, true), unpacked = 0;
    for (let n = data.getUint16(end + 10, true); n > 0; n--) {
      if (data.getUint32(at, true) !== 0x02014b50) throw new Error('Damaged zip file');
      const nameLength = data.getUint16(at + 28, true);
      files[name.decode(bytes.subarray(at + 46, at + 46 + nameLength))] =
        { method: data.getUint16(at + 10, true), size: data.getUint32(at + 20, true), start: data.getUint32(at + 42, true) };
      at += 46 + nameLength + data.getUint16(at + 30, true) + data.getUint16(at + 32, true);
    }
    return async function read(path) {
      const file = files[path];
      if (!file) return '';
      const start = file.start + 30 + data.getUint16(file.start + 26, true) + data.getUint16(file.start + 28, true);
      const packed = new Blob([bytes.subarray(start, start + file.size)]);
      const reader = (file.method ? packed.stream().pipeThrough(new DecompressionStream('deflate-raw')) : packed.stream()).getReader();
      const parts = [];
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        unpacked += part.value.length;
        if (unpacked > MAX_UNPACKED) throw problem('That file is too big to read. Copy just the events into a new spreadsheet.');
        parts.push(part.value);
      }
      return new Blob(parts).text();
    };
  }

  const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];
  function readXml(text) {
    const xml = new DOMParser().parseFromString(text, 'application/xml');
    if (all(xml, 'parsererror').length) throw new Error('Damaged XML');
    return xml;
  }
  /** Words may be split into pieces with different formatting. rPh is a pronunciation guide, not part of the text. */
  const wordsIn = node => all(node, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');

  /** Which cell styles show a number as a date or time. */
  function readDateStyles(xml) {
    const custom = Object.fromEntries(all(xml, 'numFmt').map(f => [f.getAttribute('numFmtId'), f.getAttribute('formatCode')]));
    const isDate = id => {
      if (custom[id] === undefined) return (id >= 14 && id <= 22) || (id >= 45 && id <= 47) || (id >= 27 && id <= 36) || (id >= 50 && id <= 58);
      // Leave out words in quotes, escaped letters, and colours or conditions in square brackets.
      return /[dmyhs]/i.test(custom[id].replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[(?!(h+|m+|s+)\])[^\]]*\]/gi, ''));
    };
    const list = all(xml, 'cellXfs')[0];
    return list ? all(list, 'xf').map(style => isDate(Number(style.getAttribute('numFmtId') || 0))) : [];
  }
  /** Excel counts days from 1900, or 1904 in files from old Macs. A time is part of a day. */
  function excelDate(value, from1904) {
    const minutes = Math.round(value * 1440), day = Math.floor(minutes / 1440), left = minutes - day * 1440;
    const time = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    if (day < 1) return { date: '', time };
    // Excel wrongly has a 29 February 1900, so earlier days are one out.
    const start = from1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, day < 60 ? 31 : 30);
    return { date: new Date(start + day * 864e5).toISOString().slice(0, 10), time };
  }
  /** "AB12" is column 27, counting from 0 */
  const columnOf = ref => [...ref.replace(/\d/g, '')].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1;

  async function readExcel(bytes) {
    const read = openZip(bytes), book = readXml(await read('xl/workbook.xml'));
    const links = Object.fromEntries(all(readXml(await read('xl/_rels/workbook.xml.rels')), 'Relationship').map(r => [r.getAttribute('Id'), r.getAttribute('Target')]));
    const settings = all(book, 'workbookPr')[0], from1904 = !!settings && /^(1|true)$/.test(settings.getAttribute('date1904') || '');
    const wordsXml = await read('xl/sharedStrings.xml'), stylesXml = await read('xl/styles.xml');
    const words = wordsXml ? all(readXml(wordsXml), 'si').map(wordsIn) : [], isDateStyle = stylesXml ? readDateStyles(readXml(stylesXml)) : [];

    function readCell(c) {
      const type = c.getAttribute('t') || 'n', v = all(c, 'v')[0], value = v ? v.textContent : '';
      if (type === 'inlineStr') return wordsIn(c);
      if (type === 's') return words[Number(value)] ?? '';
      if (type === 'b') return value === '1' ? 'Yes' : 'No';
      if (type === 'e') return { error: value };
      if (type !== 'n' || value === '') return value;
      return isDateStyle[Number(c.getAttribute('s') || 0)] ? excelDate(Number(value), from1904) : Number(value);
    }
    async function readRows(path) {
      let number = 0;
      return all(readXml(await read(path)), 'row').map(row => {
        number = Number(row.getAttribute('r')) || number + 1;
        const cells = [];
        let column = -1;
        all(row, 'c').forEach(c => {
          column = c.getAttribute('r') ? columnOf(c.getAttribute('r')) : column + 1;
          cells[column] = readCell(c);
        });
        return { number, cells: Array.from(cells, cell => cell ?? '') };
      });
    }
    return all(book, 'sheet').filter(s => !/hidden/i.test(s.getAttribute('state') || '')).map(s => {
      const link = [...s.attributes].find(a => a.localName === 'id' && a.name !== 'id'), target = links[link && link.value] || '';
      return { name: s.getAttribute('name'), rows: () => readRows(target.startsWith('/') ? target.slice(1) : 'xl/' + target) };
    });
  }

  /** Returns the sheets: [{ name, rows() }]. A CSV file is one sheet. */
  async function readFile(file) {
    if (/\.(xls|xlsm|xlsb|ods|numbers)$/i.test(file.name)) throw problem('That kind of spreadsheet can\'t be read. In the spreadsheet, choose Save as (or Export) and pick Excel .xlsx or CSV.');
    if (!/\.(csv|xlsx)$/i.test(file.name)) throw problem('Choose an Excel .xlsx file or a .csv file.');
    if (file.size > MAX_FILE) throw problem('That file is bigger than 5 MB. Copy just the events into a new spreadsheet.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (/\.csv$/i.test(file.name)) { const rows = readCsv(decodeText(bytes)); return [{ name: file.name, rows: async () => rows }]; }
    try { return await readExcel(bytes); } catch (e) {
      if (e.forPeople) throw e;
      throw problem('That Excel file can\'t be read. It may be damaged or have a password. Open it, save it again as .xlsx and try once more.');
    }
  }

  // ── From cells to events ──────────────────────────────────────────────────

  const HEADINGS = ['Name', 'Category', 'Start date', 'End date', 'Start time', 'End time', 'Location', 'Notes', 'Needs a crew', 'Crew type', 'Appliances'];
  const REQUIRED = ['Name', 'Category', 'Start date'];
  const same = text => String(text).trim().toLowerCase().replace(/\s+/g, ' ');
  const isBlank = cell => typeof cell === 'string' && !cell.trim();

  function realDate(year, month, day) {
    const text = [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-'), date = new Date(text + 'T00:00:00Z');
    return !isNaN(date) && date.toISOString().slice(0, 10) === text ? text : null;
  }
  /** Day/month/year, or year-month-day. Never month/day/year. Returns null if it isn't a date. */
  function readDate(cell) {
    if (isBlank(cell)) return '';
    if (typeof cell === 'object') return cell.date || null;
    const text = String(cell).trim(), au = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d\d)$/.exec(text), iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
    if (au) return realDate(au[3].length === 2 ? '20' + au[3] : au[3], au[2], au[1]);
    return iso ? realDate(iso[1], iso[2], iso[3]) : null;
  }
  /** 7:00 pm, 7pm, 19:00 or an Excel time. Returns null if it isn't a time. */
  function readTime(cell) {
    if (isBlank(cell)) return '';
    if (typeof cell === 'object') return cell.time || null;
    const text = same(cell), found = /^(\d{1,2})(?:[:.](\d\d)(?::\d\d)?)? ?([ap])?\.?(?:m\.?)?$/.exec(text);
    if (!found || (!found[2] && !found[3]) || (/m/.test(text) && !found[3])) return null;
    let hour = Number(found[1]);
    const minute = Number(found[2] || 0), half = found[3];
    if (minute > 59 || hour > 23 || (half && (hour < 1 || hour > 12))) return null;
    if (half) hour = hour % 12 + (half === 'p' ? 12 : 0);
    return String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0');
  }
  /** Dates and numbers in a column of words are kept as words. */
  const readText = cell => typeof cell === 'object' ? (cell.date ? cell.date.split('-').reverse().join('/') : cell.time || '') : String(cell).trim();
  function readYesNo(cell) {
    const text = same(readText(cell));
    return /^(yes|y|true)$/.test(text) ? true : /^(no|n|false|)$/.test(text) ? false : null;
  }

  /**
   * Turns rows of cells into events. known: { categories, crewTypes, appliances, existing, max }.
   * Returns { items: [{ row, event, category, problems, duplicate }], ignored: [headings] }. category
   * is the name in the file. event.cat is blank if no category has that name.
   */
  function checkRows(rows, known) {
    const used = rows.filter(r => !r.cells.every(isBlank));
    if (!used.length) throw problem('That sheet is empty.');
    const headings = used[0].cells.map(c => same(readText(c))), column = {};
    HEADINGS.forEach(h => { column[h] = headings.indexOf(same(h)); });
    const missing = REQUIRED.filter(h => column[h] < 0);
    if (missing.length) throw problem('The first row needs these headings: ' + missing.join(', ') + '. Download the template to see how it should look.');
    const body = used.slice(1);
    if (!body.length) throw problem('There are headings but no events under them.');
    if (body.length > known.max) throw problem('That sheet has ' + body.length + ' rows. Upload at most ' + known.max + ' at a time: split it into smaller files.');
    const key = e => [same(e.name), e.date, e.start || ''].join('|'), seen = new Set(known.existing.map(key));
    const items = body.map(row => {
      const item = readRow(h => (column[h] < 0 ? '' : row.cells[column[h]] ?? ''), known);
      item.row = row.number;
      if (!item.problems.length) { item.duplicate = seen.has(key(item.event)); seen.add(key(item.event)); }
      return item;
    });
    return { items, ignored: used[0].cells.map(readText).filter(h => h && !HEADINGS.some(x => same(x) === same(h))) };
  }

  function readRow(cell, known) {
    const problems = [], say = text => { problems.push(text); return ''; };
    HEADINGS.forEach(h => { if (cell(h).error) say(h + ' has an Excel error (' + cell(h).error + ')'); });
    const text = (h, max) => { const value = readText(cell(h)); return value.length > max ? say(h + ' is too long (' + max + ' letters at most)') : value; };
    const date = h => readDate(cell(h)) ?? say(h + ' isn\'t a date. Use day/month/year, such as 14/03/2027');
    const time = h => readTime(cell(h)) ?? say(h + ' isn\'t a time. Use 7:00 pm or 19:00');
    const event = { name: text('Name', 500), cat: '', date: '', end: '', start: '', finish: '', location: text('Location', 500), notes: text('Notes', 5000), cancelled: false, crewType: '', vehicles: [] };
    const category = text('Category', 40), found = known.categories.find(c => !c.retired && same(c.name) === same(category));
    if (found) event.cat = found.id;
    if (!event.name && !problems.some(p => p.startsWith('Name'))) say('Name is missing');
    if (!category && !problems.some(p => p.startsWith('Category'))) say('Category is missing');
    if (problems.some(p => /Excel error/.test(p))) return { event, category, problems };

    Object.assign(event, { date: date('Start date'), end: date('End date'), start: time('Start time'), finish: time('End time') });
    if (isBlank(cell('Start date'))) say('Start date is missing');
    if (event.end === event.date) event.end = '';
    if (!problems.length) checkTimes(event, say);
    readCrew(cell, known, event, say);
    return { event, category, problems };
  }
  function checkTimes(event, say) {
    if (event.date < '2000-01-01' || event.date > '2100-01-01') say('Check the year of the start date');
    if (event.end && event.end < event.date) say('End date is before the start date');
    if (event.end && new Date(event.end) - new Date(event.date) > 366 * 864e5) say('An event can last up to a year');
    if (event.finish && !event.start) say('There is an end time but no start time');
    if (!event.end && event.start && event.finish && event.finish <= event.start) say('End time is before the start time. If it runs past midnight, add an end date');
  }
  function readCrew(cell, known, event, say) {
    const needed = readYesNo(cell('Needs a crew'));
    if (needed === null) say('Needs a crew should be Yes or No');
    if (!needed) return;
    const type = readText(cell('Crew type')), names = readText(cell('Appliances')).split(/[;,]/).map(n => n.trim()).filter(Boolean);
    event.crewType = known.crewTypes.find(t => same(t) === same(type)) || '';
    if (!event.crewType) say(type ? 'Crew type "' + type + '" isn\'t one of the choices' : 'Crew type is missing');
    if (!names.length) say('Appliances are missing');
    const going = names.map(n => {
      const truck = known.appliances.find(a => [a.name, a.short].some(x => same(x) === same(n)));
      if (!truck) say('Appliance "' + n + '" isn\'t one of the choices');
      return truck && truck.id;
    });
    event.vehicles = known.appliances.map(a => a.id).filter(id => going.includes(id));
  }

  /** The headings and one example. The mark at the front tells Excel how the letters are stored. */
  const TEMPLATE = '\ufeff' + HEADINGS.join(',') + '\r\nRidge line burn,Hazard reduction,14/03/2027,,07:00,15:00,Example Road,Brief at station,Yes,Hazard Reduction,Terrey Hills 1; Terrey Hills 9\r\n';

  window.CalendarUpload = { readFile, checkRows, TEMPLATE };
})();
