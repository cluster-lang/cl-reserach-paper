/* New-Era-Research — .cld Article CMS Studio (Sequenced Images, Table Builder, Pure-JS ZIP Bundle) */
(function () {
  var DRAFT_KEY = 'ner-cms-draft-v1';
  var defaultBlocks = [
    { id: 1, type: 'heading', level: 1, text: 'Abstract' },
    { id: 2, type: 'paragraph', text: 'Summarize your research objective, methodology, and key findings here.' },
    { id: 3, type: 'heading', level: 1, text: '1. Introduction' },
    { id: 4, type: 'paragraph', text: 'Provide background context and motivation for your study.' }
  ];
  var state = {
    initialized: false,
    coverFile: null,
    blocks: JSON.parse(JSON.stringify(defaultBlocks)),
    nextId: 5
  };

  function setAutosaveText(msg) {
    var el = document.getElementById('cms-autosave-status');
    if (el) el.textContent = msg;
  }

  function saveDraft() {
    try {
      var m = getMeta();
      var serialBlocks = state.blocks.map(function (b) {
        return {
          id: b.id,
          type: b.type,
          level: b.level,
          text: b.text,
          lang: b.lang,
          rows: b.rows,
          caption: b.caption,
          note: b.note,
          savedFileName: b.file ? b.file.name : (b.savedFileName || '')
        };
      });
      var payload = {
        meta: {
          title: m.rawTitle,
          subtitle: m.description,
          author: (document.getElementById('cms-author') || {}).value || '',
          email: m.email,
          category: m.category,
          tags: m.tags,
          series: m.series
        },
        blocks: serialBlocks,
        nextId: state.nextId
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
      setAutosaveText('Draft auto-saved');
    } catch (_) {}
  }

  function loadDraft() {
    try {
      var raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.meta) return false;
      var setVal = function (id, v) {
        var el = document.getElementById(id);
        if (el && v !== undefined && v !== null) el.value = v;
      };
      setVal('cms-title', parsed.meta.title);
      setVal('cms-subtitle', parsed.meta.subtitle);
      setVal('cms-author', parsed.meta.author);
      setVal('cms-email', parsed.meta.email);
      setVal('cms-category', parsed.meta.category || 'Computer Science');
      setVal('cms-tags', parsed.meta.tags);
      setVal('cms-series', parsed.meta.series);
      if (Array.isArray(parsed.blocks) && parsed.blocks.length > 0) {
        state.blocks = parsed.blocks;
        state.nextId = parsed.nextId || (parsed.blocks.length + 1);
      }
      setAutosaveText('Restored saved draft');
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearDraft(reason) {
    try { localStorage.removeItem(DRAFT_KEY); } catch (_) {}
    setAutosaveText(reason || 'Draft cleared');
  }

  function slugify(str) {
    return (str || 'untitled-paper')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled-paper';
  }

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function fileExt(name) {
    var m = (name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : 'png';
  }

  function getMeta() {
    var titleEl = document.getElementById('cms-title');
    var subEl = document.getElementById('cms-subtitle');
    var authorEl = document.getElementById('cms-author');
    var emailEl = document.getElementById('cms-email');
    var catEl = document.getElementById('cms-category');
    var tagsEl = document.getElementById('cms-tags');
    var seriesEl = document.getElementById('cms-series');
    var title = titleEl ? titleEl.value.trim() : '';
    var slug = slugify(title);
    var date = todayISO();
    return {
      title: title || 'Untitled Research Paper',
      rawTitle: title,
      slug: slug,
      date: date,
      filename: date + '-' + slug + '.cld',
      description: subEl ? subEl.value.trim() : '',
      author: (authorEl ? authorEl.value.trim() : '') || 'Author Name',
      email: emailEl ? emailEl.value.trim() : '',
      category: catEl ? catEl.value : 'Computer Science',
      tags: tagsEl ? tagsEl.value.trim() : '',
      series: seriesEl ? seriesEl.value.trim() : ''
    };
  }

  function computeImageNames(slug) {
    var figIdx = 0;
    var map = {};
    state.blocks.forEach(function (b) {
      if (b.type === 'image') {
        figIdx += 1;
        var ext = b.file ? fileExt(b.file.name) : 'png';
        map[b.id] = {
          seq: figIdx,
          relPath: 'images/' + slug + '-fig-' + figIdx + '.' + ext,
          webUrl: '/static/images/' + slug + '-fig-' + figIdx + '.' + ext
        };
      }
    });
    return map;
  }

  function generateCld() {
    var m = getMeta();
    var imgMap = computeImageNames(m.slug);
    var coverPath = state.coverFile ? '/static/images/' + m.slug + '-cover.' + fileExt(state.coverFile.name) : '';

    var lines = [
      'title: ' + m.title,
      'description: ' + (m.description || 'Research paper summary.'),
      'date: ' + m.date,
      'author: ' + m.author,
      'category: ' + m.category,
      'tags: ' + (m.tags || 'research, open access'),
      'featured: false',
      'draft: false'
    ];
    if (coverPath) lines.push('cover_image: ' + coverPath);
    if (m.series) lines.push('series: ' + m.series);
    lines.push('reading_time: 8');
    lines.push('layout: post');
    lines.push('===');
    lines.push('');

    state.blocks.forEach(function (b) {
      if (b.type === 'heading') {
        var hashes = '#'.repeat(Math.min(3, Math.max(1, b.level || 1)));
        lines.push(hashes + ' ' + (b.text || 'Section'));
        lines.push('');
      } else if (b.type === 'paragraph') {
        if ((b.text || '').trim()) {
          lines.push(b.text.trim());
          lines.push('');
        }
      } else if (b.type === 'image') {
        var info = imgMap[b.id];
        var cap = (b.caption || ('Figure ' + info.seq)).trim();
        lines.push('![' + cap + '](' + info.webUrl + ')');
        if (b.note && b.note.trim()) {
          lines.push('*Figure ' + info.seq + ': ' + b.note.trim() + '*');
        }
        lines.push('');
      } else if (b.type === 'table') {
        var rows = b.rows && b.rows.length ? b.rows : [['Header 1', 'Header 2'], ['Value 1', 'Value 2']];
        var cols = rows[0].length;
        lines.push('| ' + rows[0].map(function (c) { return (c || '').replace(/\|/g, '\\|'); }).join(' | ') + ' |');
        lines.push('| ' + new Array(cols).fill('---').join(' | ') + ' |');
        for (var r = 1; r < rows.length; r++) {
          lines.push('| ' + rows[r].map(function (c) { return (c || '').replace(/\|/g, '\\|'); }).join(' | ') + ' |');
        }
        lines.push('');
      } else if (b.type === 'list') {
        var items = (b.text || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        items.forEach(function (it) { lines.push('- ' + it); });
        if (items.length) lines.push('');
      } else if (b.type === 'code') {
        lines.push('```' + (b.lang || 'text'));
        lines.push(b.text || '');
        lines.push('```');
        lines.push('');
      } else if (b.type === 'quote') {
        (b.text || '').split('\n').forEach(function (q) { lines.push('> ' + q); });
        lines.push('');
      }
    });

    return { meta: m, cld: lines.join('\n'), imgMap: imgMap };
  }

  function refreshPreview() {
    var preview = document.getElementById('cms-cld-preview');
    var badge = document.getElementById('cms-filename-badge');
    var emailBtn = document.getElementById('cms-email-btn');
    var ghBtn = document.getElementById('cms-github-issue-btn');
    if (!preview) return;

    var res = generateCld();
    preview.textContent = res.cld;
    if (badge) badge.textContent = res.meta.filename;

    if (emailBtn) {
      var subj = '[New-Era-Research Submission] ' + res.meta.title;
      var body = 'Author: ' + res.meta.author + '\nCategory: ' + res.meta.category +
        (res.meta.email ? '\nReply Email: ' + res.meta.email : '') +
        '\n\nPlease find my attached .zip/.cld manuscript bundle (' + res.meta.filename + ').';
      emailBtn.href = 'mailto:zk-mohammad@proton.me?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(body);
    }

    if (ghBtn) {
      var ghTitle = '[Paper Submission] ' + res.meta.title;
      var ghBody = '### Author\n' + res.meta.author +
        (res.meta.email ? ' (' + res.meta.email + ')' : '') +
        '\n\n### Category\n' + res.meta.category +
        '\n\n### Abstract\n' + (res.meta.description || '_Add abstract_') +
        '\n\n### Generated `.cld` (`' + res.meta.filename + '`)\n```markdown\n' + res.cld.slice(0, 3500) + '\n```\n\n_Attach your `.zip` bundle or figure images below if needed._';
      ghBtn.href = 'https://github.com/cluster-lang/research-paper-bank/issues/new?title=' +
        encodeURIComponent(ghTitle) + '&labels=submission,pending-review&body=' + encodeURIComponent(ghBody);
    }
  }

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function renderBlocks() {
    var container = document.getElementById('cms-blocks-list');
    if (!container) return;
    var m = getMeta();
    var imgMap = computeImageNames(m.slug);
    container.innerHTML = '';

    state.blocks.forEach(function (b, idx) {
      var card = document.createElement('div');
      card.className = 'border border-border rounded-lg p-4 bg-surface-50 dark:bg-surface-900/60 space-y-3';
      card.setAttribute('data-block-id', String(b.id));

      var labelMap = {
        heading: 'Heading',
        paragraph: 'Paragraph',
        image: 'Image (Figure #' + (imgMap[b.id] ? imgMap[b.id].seq : '') + ')',
        table: 'Table Builder',
        list: 'Bullet List',
        code: 'Code Block',
        quote: 'Blockquote'
      };

      var header = '<div class="flex items-center justify-between gap-2">' +
        '<span class="text-xs font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">' +
        (idx + 1) + '. ' + (labelMap[b.type] || b.type) + '</span>' +
        '<div class="flex items-center gap-1.5">' +
        '<button type="button" data-cms-move="up" data-id="' + b.id + '" class="px-2 py-1 text-xs rounded border border-border bg-white dark:bg-surface-800 hover:bg-surface-100" title="Move Up">&uarr;</button>' +
        '<button type="button" data-cms-move="down" data-id="' + b.id + '" class="px-2 py-1 text-xs rounded border border-border bg-white dark:bg-surface-800 hover:bg-surface-100" title="Move Down">&darr;</button>' +
        '<button type="button" data-cms-del="' + b.id + '" class="px-2 py-1 text-xs rounded border border-border bg-white dark:bg-surface-800 text-red-600 hover:bg-surface-100" title="Remove">&times;</button>' +
        '</div></div>';

      var body = '';
      if (b.type === 'heading') {
        body = '<div class="flex flex-col sm:flex-row gap-2">' +
          '<select data-cms-field="level" data-id="' + b.id + '" class="input sm:w-28 text-xs">' +
          '<option value="1"' + (b.level === 1 ? ' selected' : '') + '>H1 (#)</option>' +
          '<option value="2"' + (b.level === 2 ? ' selected' : '') + '>H2 (##)</option>' +
          '<option value="3"' + (b.level === 3 ? ' selected' : '') + '>H3 (###)</option>' +
          '</select>' +
          '<input type="text" data-cms-field="text" data-id="' + b.id + '" class="input text-sm flex-1" value="' + escHtml(b.text) + '" placeholder="Section heading..." />' +
          '</div>';
      } else if (b.type === 'paragraph' || b.type === 'quote' || b.type === 'list') {
        var ph = b.type === 'list' ? 'One bullet item per line...' : (b.type === 'quote' ? 'Quote or callout text...' : 'Write paragraph content...');
        body = '<textarea rows="3" data-cms-field="text" data-id="' + b.id + '" class="input text-sm resize-y" placeholder="' + ph + '">' + escHtml(b.text) + '</textarea>';
      } else if (b.type === 'code') {
        body = '<input type="text" data-cms-field="lang" data-id="' + b.id + '" class="input text-xs mb-2" value="' + escHtml(b.lang || 'python') + '" placeholder="Language (e.g., python, cluster, bash)" />' +
          '<textarea rows="4" data-cms-field="text" data-id="' + b.id + '" class="input font-mono text-xs resize-y" placeholder="Paste code here...">' + escHtml(b.text) + '</textarea>';
      } else if (b.type === 'image') {
        var info = imgMap[b.id];
        body = '<div class="space-y-2">' +
          '<div class="flex flex-wrap items-center gap-3">' +
          '<input type="file" accept="image/*" data-cms-img-file="' + b.id + '" class="text-xs text-text-secondary" />' +
          '<span class="text-[11px] font-mono text-text-muted">Saved as: ' + escHtml(info.relPath) + '</span>' +
          '</div>' +
          (b.previewUrl ? '<img src="' + b.previewUrl + '" alt="Preview" class="max-h-40 rounded border border-border object-contain bg-white" />' : '') +
          '<div class="grid sm:grid-cols-2 gap-2">' +
          '<input type="text" data-cms-field="caption" data-id="' + b.id + '" class="input text-xs" value="' + escHtml(b.caption || '') + '" placeholder="Alt / Figure title..." />' +
          '<input type="text" data-cms-field="note" data-id="' + b.id + '" class="input text-xs" value="' + escHtml(b.note || '') + '" placeholder="Optional caption under figure..." />' +
          '</div></div>';
      } else if (b.type === 'table') {
        var rows = b.rows || [['Column 1', 'Column 2'], ['Row 1A', 'Row 1B']];
        var tblHtml = '<div class="overflow-x-auto"><table class="w-full text-xs border-collapse">';
        rows.forEach(function (row, rIdx) {
          tblHtml += '<tr>';
          row.forEach(function (cell, cIdx) {
            tblHtml += '<td class="p-1 border border-border">' +
              '<input type="text" data-cms-cell="1" data-id="' + b.id + '" data-r="' + rIdx + '" data-c="' + cIdx + '" ' +
              'class="input text-xs py-1 px-2 ' + (rIdx === 0 ? 'font-semibold bg-white dark:bg-surface-800' : '') + '" ' +
              'value="' + escHtml(cell) + '" placeholder="' + (rIdx === 0 ? 'Header' : 'Cell') + '" /></td>';
          });
          tblHtml += '</tr>';
        });
        tblHtml += '</table></div>' +
          '<div class="flex flex-wrap gap-2 pt-1">' +
          '<button type="button" data-cms-tbl="add-row" data-id="' + b.id + '" class="btn btn-secondary text-xs py-1 px-2.5">+ Row</button>' +
          '<button type="button" data-cms-tbl="del-row" data-id="' + b.id + '" class="btn btn-secondary text-xs py-1 px-2.5">- Row</button>' +
          '<button type="button" data-cms-tbl="add-col" data-id="' + b.id + '" class="btn btn-secondary text-xs py-1 px-2.5">+ Column</button>' +
          '<button type="button" data-cms-tbl="del-col" data-id="' + b.id + '" class="btn btn-secondary text-xs py-1 px-2.5">- Column</button>' +
          '</div>';
        body = tblHtml;
      }

      card.innerHTML = header + body;
      container.appendChild(card);
    });

    refreshPreview();
  }

  // Minimal CRC32 + Uncompressed ZIP (STORE method 0) builder — zero external dependencies
  var crcTable = (function () {
    var t = new Uint32Array(256);
    for (var i = 0; i < 256; i++) {
      var c = i;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZip(entries) {
    var enc = new TextEncoder();
    var parts = [];
    var central = [];
    var offset = 0;

    entries.forEach(function (entry) {
      var nameBytes = enc.encode(entry.name);
      var data = entry.data;
      var crc = crc32(data);

      var lfh = new Uint8Array(30 + nameBytes.length);
      var dv = new DataView(lfh.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true); // UTF-8
      dv.setUint16(8, 0, true);      // STORE
      dv.setUint16(10, 0, true);
      dv.setUint16(12, 0x5421, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);

      parts.push(lfh, data);

      var cdh = new Uint8Array(46 + nameBytes.length);
      var cdv = new DataView(cdh.buffer);
      cdv.setUint32(0, 0x02014b50, true);
      cdv.setUint16(4, 20, true);
      cdv.setUint16(6, 20, true);
      cdv.setUint16(8, 0x0800, true);
      cdv.setUint16(10, 0, true);
      cdv.setUint16(12, 0, true);
      cdv.setUint16(14, 0x5421, true);
      cdv.setUint32(16, crc, true);
      cdv.setUint32(20, data.length, true);
      cdv.setUint32(24, data.length, true);
      cdv.setUint16(28, nameBytes.length, true);
      cdv.setUint16(30, 0, true);
      cdv.setUint16(32, 0, true);
      cdv.setUint16(34, 0, true);
      cdv.setUint16(36, 0, true);
      cdv.setUint32(38, 0, true);
      cdv.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);
      central.push(cdh);

      offset += lfh.length + data.length;
    });

    var centralSize = central.reduce(function (acc, a) { return acc + a.length; }, 0);
    var eocd = new Uint8Array(22);
    var edv = new DataView(eocd.buffer);
    edv.setUint32(0, 0x06054b50, true);
    edv.setUint16(8, entries.length, true);
    edv.setUint16(10, entries.length, true);
    edv.setUint32(12, centralSize, true);
    edv.setUint32(16, offset, true);

    return new Blob(parts.concat(central).concat([eocd]), { type: 'application/zip' });
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function showStatus(msg) {
    var st = document.getElementById('cms-export-status');
    if (!st) return;
    st.textContent = msg;
    st.classList.remove('hidden');
  }

  function findBlock(id) {
    for (var i = 0; i < state.blocks.length; i++) {
      if (state.blocks[i].id === id) return i;
    }
    return -1;
  }

  function initCms() {
    var list = document.getElementById('cms-blocks-list');
    if (!list) return;
    loadDraft();
    renderBlocks();
  }

  document.addEventListener('click', function (e) {
    var tabBtn = e.target.closest('[data-submit-tab]');
    if (tabBtn) {
      var target = tabBtn.getAttribute('data-submit-tab');
      document.querySelectorAll('[data-submit-tab]').forEach(function (b) {
        var active = b.getAttribute('data-submit-tab') === target;
        b.className = active ? 'btn btn-primary text-sm' : 'btn btn-secondary text-sm';
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      document.querySelectorAll('[data-submit-panel]').forEach(function (p) {
        p.classList.toggle('hidden', p.getAttribute('data-submit-panel') !== target);
      });
      return;
    }

    var addBtn = e.target.closest('[data-cms-add]');
    if (addBtn) {
      var type = addBtn.getAttribute('data-cms-add');
      var nb = { id: state.nextId++, type: type, text: '' };
      if (type === 'heading') { nb.level = 2; nb.text = 'New Section'; }
      if (type === 'table') { nb.rows = [['Metric', 'Value', 'Notes'], ['Baseline', '100', 'Reference'], ['Proposed', '142', '+42% gain']]; }
      if (type === 'code') { nb.lang = 'cluster'; nb.text = 'fn main():\n    put "Hello, Research!"'; }
      state.blocks.push(nb);
      renderBlocks();
      saveDraft();
      return;
    }

    var moveBtn = e.target.closest('[data-cms-move]');
    if (moveBtn) {
      var dir = moveBtn.getAttribute('data-cms-move');
      var idx = findBlock(Number(moveBtn.getAttribute('data-id')));
      if (idx < 0) return;
      var swap = dir === 'up' ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= state.blocks.length) return;
      var tmp = state.blocks[idx];
      state.blocks[idx] = state.blocks[swap];
      state.blocks[swap] = tmp;
      renderBlocks();
      saveDraft();
      return;
    }

    var delBtn = e.target.closest('[data-cms-del]');
    if (delBtn) {
      var didx = findBlock(Number(delBtn.getAttribute('data-id')));
      if (didx >= 0) {
        state.blocks.splice(didx, 1);
        renderBlocks();
        saveDraft();
      }
      return;
    }

    var tblBtn = e.target.closest('[data-cms-tbl]');
    if (tblBtn) {
      var op = tblBtn.getAttribute('data-cms-tbl');
      var tidx = findBlock(Number(tblBtn.getAttribute('data-id')));
      if (tidx < 0) return;
      var rows = state.blocks[tidx].rows;
      if (op === 'add-row') rows.push(new Array(rows[0].length).fill(''));
      else if (op === 'del-row' && rows.length > 2) rows.pop();
      else if (op === 'add-col') rows.forEach(function (r, i) { r.push(i === 0 ? 'Column ' + (r.length + 1) : ''); });
      else if (op === 'del-col' && rows[0].length > 1) rows.forEach(function (r) { r.pop(); });
      renderBlocks();
      saveDraft();
      return;
    }

    if (e.target.closest('#cms-download-cld-btn')) {
      var res = generateCld();
      triggerDownload(new Blob([res.cld], { type: 'text/plain;charset=utf-8' }), res.meta.filename);
      clearDraft('Downloaded & cleared local draft');
      showStatus('Downloaded ' + res.meta.filename + '. Local draft cleared — attach it to your email to zk-mohammad@proton.me.');
      return;
    }

    if (e.target.closest('#cms-email-btn')) {
      clearDraft('Opened email & cleared local draft');
      return;
    }

    if (e.target.closest('#cms-copy-cld-btn')) {
      var resC = generateCld();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(resC.cld).then(function () {
          showStatus('.cld content copied to clipboard.');
        });
      }
      return;
    }

    if (e.target.closest('#cms-download-zip-btn')) {
      var resZ = generateCld();
      var enc = new TextEncoder();
      var entries = [{ name: resZ.meta.filename, data: enc.encode(resZ.cld) }];
      var jobs = [];

      if (state.coverFile) {
        jobs.push(state.coverFile.arrayBuffer().then(function (buf) {
          entries.push({ name: 'images/' + resZ.meta.slug + '-cover.' + fileExt(state.coverFile.name), data: new Uint8Array(buf) });
        }));
      }
      state.blocks.forEach(function (b) {
        if (b.type === 'image' && b.file && resZ.imgMap[b.id]) {
          var rel = resZ.imgMap[b.id].relPath;
          jobs.push(b.file.arrayBuffer().then(function (buf) {
            entries.push({ name: rel, data: new Uint8Array(buf) });
          }));
        }
      });

      Promise.all(jobs).then(function () {
        var zipBlob = buildZip(entries);
        var zipName = resZ.meta.date + '-' + resZ.meta.slug + '-bundle.zip';
        triggerDownload(zipBlob, zipName);
        clearDraft('Bundle downloaded & local draft cleared');
        showStatus('Downloaded ' + zipName + ' (' + entries.length + ' file(s): .cld + sequenced images). Local draft cleared — send to zk-mohammad@proton.me!');
      });
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id && e.target.id.indexOf('cms-') === 0) {
      refreshPreview();
      saveDraft();
      return;
    }
    var field = e.target && e.target.getAttribute('data-cms-field');
    if (field) {
      var idx = findBlock(Number(e.target.getAttribute('data-id')));
      if (idx >= 0) {
        state.blocks[idx][field] = field === 'level' ? Number(e.target.value) : e.target.value;
        refreshPreview();
        saveDraft();
      }
      return;
    }
    if (e.target && e.target.getAttribute('data-cms-cell')) {
      var tidx = findBlock(Number(e.target.getAttribute('data-id')));
      var r = Number(e.target.getAttribute('data-r'));
      var c = Number(e.target.getAttribute('data-c'));
      if (tidx >= 0 && state.blocks[tidx].rows[r]) {
        state.blocks[tidx].rows[r][c] = e.target.value;
        refreshPreview();
        saveDraft();
      }
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'cms-cover-input') {
      state.coverFile = e.target.files && e.target.files[0] ? e.target.files[0] : null;
      var lbl = document.getElementById('cms-cover-name');
      if (lbl) lbl.textContent = state.coverFile ? state.coverFile.name : '';
      refreshPreview();
      return;
    }
    if (e.target && e.target.id === 'cms-category') {
      refreshPreview();
      saveDraft();
      return;
    }
    var imgId = e.target && e.target.getAttribute('data-cms-img-file');
    if (imgId) {
      var idx = findBlock(Number(imgId));
      var f = e.target.files && e.target.files[0] ? e.target.files[0] : null;
      if (idx >= 0 && f) {
        state.blocks[idx].file = f;
        state.blocks[idx].previewUrl = URL.createObjectURL(f);
        if (!state.blocks[idx].caption) state.blocks[idx].caption = f.name.replace(/\.[^.]+$/, '');
        renderBlocks();
      }
    }
  });

  document.addEventListener('DOMContentLoaded', initCms);
  window.addEventListener('cluster:page-load', initCms);
})();
