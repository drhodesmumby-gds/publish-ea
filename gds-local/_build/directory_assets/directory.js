/* LGAM preview directory: tree selection, leaf filters, discrepancy disclosures,
   and local-only state from window.LGAM_DIRECTORY_LOCAL (preview/directory-local.js,
   git-ignored). Every step is a no-op when its element or the sidecar is missing.
   Plain ES2017, no modules, no build step. */
(function () {
  'use strict';

  // directory-local.js loads after this file, so everything runs once parsing has finished.
  function init() {
    var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var NOT_COMMITTED = 'Not yet committed';

    function all(selector, root) {
      return Array.prototype.slice.call((root || document).querySelectorAll(selector));
    }

    function el(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined && text !== null) node.textContent = String(text);
      return node;
    }

    function formatDate(seconds) {
      var d = new Date(seconds * 1000);
      var day = String(d.getUTCDate());
      if (day.length < 2) day = '0' + day;
      return day + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    }

    function formatIsoDate(iso) {
      var parts = String(iso || '').split('-');
      if (parts.length !== 3) return '';
      var month = MONTHS[parseInt(parts[1], 10) - 1];
      return month ? parts[2] + ' ' + month + ' ' + parts[0] : '';
    }

    function plural(n, word) {
      return n + ' ' + word + (n === 1 ? '' : 's');
    }

    /* ------------------------------------------------------------ tree and panels */

    var panels = all('.lgam-dir-panel');

    function panelFor(hash) {
      var id = (hash || '').replace(/^#/, '');
      if (id.indexOf('node-') !== 0) return null;
      return document.getElementById(id);
    }

    function showPanel(panel) {
      if (!panel || panels.indexOf(panel) === -1) return;
      panels.forEach(function (p) { p.hidden = p !== panel; });
      var key = panel.id.slice(5);
      all('.lgam-dir-tree a[data-node]').forEach(function (link) {
        if (link.getAttribute('data-node') === key) {
          link.setAttribute('aria-current', 'true');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    }

    function headingOf(panel) {
      return panel.querySelector('.lgam-dir-crumb__current');
    }

    function inView(node) {
      var rect = node.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= (window.innerHeight || document.documentElement.clientHeight);
    }

    function revealHeading(panel) {
      var heading = headingOf(panel);
      if (heading && !inView(heading)) heading.scrollIntoView({ block: 'start' });
    }

    function focusHeading(panel) {
      var heading = headingOf(panel);
      if (!heading) return;
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
      revealHeading(panel);
    }

    function inPanel(node) {
      return !!(node && node.closest && node.closest('.lgam-dir-panel'));
    }

    // Switch panel. When the trigger (or current focus) is inside a panel, that
    // panel is about to be hidden, so focus moves to the new panel's heading.
    // Tree links keep focus on the tree; the new heading is scrolled into view.
    function switchTo(panel, fromPanel) {
      showPanel(panel);
      if (fromPanel) {
        focusHeading(panel);
      } else {
        revealHeading(panel);
      }
    }

    function defaultPanelNode() {
      return document.getElementById('node-all') || panels[0] || null;
    }

    function syncToHash() {
      var panel = panelFor(location.hash) || (location.hash ? null : defaultPanelNode());
      if (panel && panel.hidden) switchTo(panel, inPanel(document.activeElement));
    }

    if (panels.length) {
      showPanel(panelFor(location.hash) || defaultPanelNode());
      window.addEventListener('hashchange', syncToHash);
      window.addEventListener('popstate', syncToHash);
      document.addEventListener('click', function (event) {
        var link = event.target.closest ? event.target.closest('a[href^="#node-"]') : null;
        if (!link) return;
        var panel = panelFor(link.getAttribute('href'));
        if (!panel) return;
        event.preventDefault();
        if (history.pushState) {
          history.pushState(null, '', '#' + panel.id);
        } else {
          location.hash = panel.id;
        }
        switchTo(panel, inPanel(link));
      });
    }

    /* ------------------------------------------------------------ discrepancy disclosures */

    all('.lgam-dir-why').forEach(function (button) {
      var target = document.getElementById(button.getAttribute('aria-controls'));
      if (!target) return;
      button.hidden = false;
      target.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('click', function () {
        var open = button.getAttribute('aria-expanded') === 'true';
        button.setAttribute('aria-expanded', open ? 'false' : 'true');
        target.hidden = open;
      });
    });

    /* ------------------------------------------------------------ local sidecar */

    var local = window.LGAM_DIRECTORY_LOCAL;
    var changed = (local && local.uncommitted && typeof local.uncommitted === 'object') ? local.uncommitted : null;

    function isChanged(row) {
      return !!(changed && Object.prototype.hasOwnProperty.call(changed, row.getAttribute('data-source')));
    }

    if (changed) {
      // Leaf rows: orange dot note under Last modified; local dates for files never committed.
      all('tr[data-source]').forEach(function (row) {
        if (!isChanged(row)) return;
        var mtime = changed[row.getAttribute('data-source')];
        ['.lgam-dir-date--modified', '.lgam-dir-date--created'].forEach(function (selector) {
          var cell = row.querySelector(selector);
          if (cell && cell.textContent.trim() === NOT_COMMITTED && typeof mtime === 'number') {
            cell.textContent = formatDate(mtime);
          }
        });
        var modified = row.querySelector('.lgam-dir-date--modified');
        if (modified) {
          var note = el('span', 'lgam-dir-local-note');
          note.appendChild(el('span', 'lgam-dir-dot'));
          note.appendChild(document.createTextNode('uncommitted'));
          modified.appendChild(note);
        }
      });

      // Branch tables: an Uncommitted column counting each group's changed sources.
      all('.lgam-dir-table--branch').forEach(function (table) {
        var headRow = table.querySelector('thead tr');
        if (!headRow) return;
        var th = el('th', 'govuk-table__header lgam-dir-local', 'Uncommitted');
        th.setAttribute('scope', 'col');
        headRow.appendChild(th);
        all('tr[data-group]', table).forEach(function (row) {
          var key = row.getAttribute('data-group');
          var count = 0;
          panels.forEach(function (panel) {
            var id = panel.id.slice(5);
            if (id !== key && id.indexOf(key + '--') !== 0) return;
            all('tr[data-source]', panel).forEach(function (r) { if (isChanged(r)) count += 1; });
          });
          var td = el('td', 'govuk-table__cell lgam-dir-local');
          if (count) {
            td.appendChild(el('span', 'lgam-dir-dot'));
            td.appendChild(document.createTextNode(plural(count, 'page')));
          } else {
            td.appendChild(el('span', 'lgam-dir-muted', '—'));
          }
          row.appendChild(td);
        });
      });
    }

    /* ------------------------------------------------------------ leaf filters */

    all('.lgam-dir-filters[data-leaf]').forEach(function (bar) {
      var panel = bar.closest ? bar.closest('.lgam-dir-panel') : null;
      var table = panel ? panel.querySelector('.lgam-dir-table--leaf') : null;
      if (!table) return;
      var rows = all('tr[data-source]', table);
      var input = bar.querySelector('.lgam-dir-filters__input');
      var chipBox = bar.querySelector('.lgam-dir-chips');
      if (!chipBox) return;

      if (changed) {
        var localChip = el('button', 'lgam-dir-chip lgam-dir-chip--local');
        localChip.type = 'button';
        localChip.setAttribute('data-filter', 'local');
        localChip.setAttribute('aria-pressed', 'false');
        localChip.appendChild(document.createTextNode('Uncommitted '));
        localChip.appendChild(el('span', 'lgam-dir-chip__count', '0'));
        chipBox.appendChild(localChip);
      }

      var chips = all('.lgam-dir-chip', chipBox);
      var active = 'all';

      function rowText(row) {
        var text = '';
        ['.lgam-dir-page', '.lgam-dir-desc-cell'].forEach(function (selector) {
          var cell = row.querySelector(selector);
          if (cell) text += ' ' + cell.textContent;
        });
        return text.toLowerCase();
      }

      function matchesChip(row, filter) {
        if (filter === 'all') return true;
        if (filter === 'local') return isChanged(row);
        return row.getAttribute('data-status') === filter;
      }

      function apply() {
        var query = input ? input.value.trim().toLowerCase() : '';
        var counts = {};
        chips.forEach(function (chip) { counts[chip.getAttribute('data-filter')] = 0; });
        rows.forEach(function (row) {
          var textOk = !query || rowText(row).indexOf(query) !== -1;
          Object.keys(counts).forEach(function (filter) {
            if (textOk && matchesChip(row, filter)) counts[filter] += 1;
          });
          row.hidden = !(textOk && matchesChip(row, active));
        });
        chips.forEach(function (chip) {
          var filter = chip.getAttribute('data-filter');
          var count = chip.querySelector('.lgam-dir-chip__count');
          if (count) count.textContent = String(counts[filter]);
          chip.setAttribute('aria-pressed', filter === active ? 'true' : 'false');
        });
      }

      chips.forEach(function (chip) {
        chip.addEventListener('click', function () {
          active = chip.getAttribute('data-filter');
          apply();
        });
      });
      if (input) input.addEventListener('input', apply);
      bar.hidden = false;
      apply();
    });

    /* ------------------------------------------------------------ experiments */

    var EXPERIMENT_TAG = { active: 'published', parked: 'modified', archived: 'draft' };
    var mainBody = document.querySelector('[data-experiments]');

    function experimentRow(exp) {
      var row = el('tr', 'govuk-table__row lgam-dir-row--local');
      row.setAttribute('data-status', exp.status || '');

      var name = el('td', 'govuk-table__cell');
      var link = el('a', 'govuk-link', exp.title || exp.name);
      link.href = exp.entry_href || '';
      name.appendChild(link);
      name.appendChild(el('span', 'lgam-dir-path', 'experiments/' + exp.name + '/'));
      var marker = el('span', 'lgam-dir-chip lgam-dir-chip--local lgam-dir-unlisted', 'unlisted');
      name.appendChild(marker);
      row.appendChild(name);

      var status = el('td', 'govuk-table__cell');
      status.appendChild(el('strong', 'lgam-dir-tag lgam-dir-tag--' + (EXPERIMENT_TAG[exp.status] || 'draft'), exp.status));
      row.appendChild(status);

      var dates = el('td', 'govuk-table__cell lgam-dir-date');
      var lines = [];
      if (exp.started && formatIsoDate(exp.started)) lines.push('started ' + formatIsoDate(exp.started));
      if (exp.updated && formatIsoDate(exp.updated)) lines.push('updated ' + formatIsoDate(exp.updated));
      lines.forEach(function (line, i) {
        if (i) dates.appendChild(document.createElement('br'));
        dates.appendChild(document.createTextNode(line));
      });
      row.appendChild(dates);

      var purpose = el('td', 'govuk-table__cell');
      purpose.appendChild(document.createTextNode(exp.summary || ''));
      if (Array.isArray(exp.contents) && exp.contents.length) {
        var labels = el('div', 'lgam-dir-features');
        exp.contents.forEach(function (c) { labels.appendChild(el('span', 'lgam-dir-feature', c)); });
        purpose.appendChild(labels);
      }
      if (exp.readme_href) {
        var readme = el('a', 'govuk-link lgam-dir-readme', 'README');
        readme.href = exp.readme_href;
        purpose.appendChild(readme);
      }
      row.appendChild(purpose);
      return row;
    }

    function bumpCount(key) {
      all('[data-exp-count="' + key + '"]').forEach(function (node) {
        var n = parseInt(node.textContent, 10);
        node.textContent = String((isNaN(n) ? 0 : n) + 1);
      });
    }

    // Working-copy links: the committed page links READMEs on GitHub; locally they open the files on disk.
    if (local && local.links && typeof local.links === 'object') {
      all('tr[data-experiment]').forEach(function (row) {
        var links = local.links[row.getAttribute('data-experiment')];
        if (!links) return;
        var entry = row.querySelector('td a.govuk-link:not(.lgam-dir-readme)');
        var readme = row.querySelector('.lgam-dir-readme');
        [[entry, links.entry], [readme, links.readme]].forEach(function (pair) {
          if (!pair[0] || !pair[1]) return;
          pair[0].setAttribute('href', pair[1]);
          all('.lgam-dir-ext', pair[0]).forEach(function (mark) { mark.parentNode.removeChild(mark); });
        });
      });
    }

    if (local && Array.isArray(local.unlisted) && mainBody) {
      var archivedBody = document.querySelector('[data-experiments-archived]');
      local.unlisted.forEach(function (exp) {
        if (!exp || !exp.name) return;
        var body = (exp.status === 'archived' && archivedBody) ? archivedBody : mainBody;
        body.appendChild(experimentRow(exp));
        bumpCount('all');
        bumpCount('tab');
        if (exp.status) bumpCount(exp.status);
      });
    }

    var expLinks = all('[data-exp-filter]');
    if (expLinks.length) {
      var archivedDetails = document.getElementById('exp-archived');
      var setFilter = function (filter) {
        all('[data-experiments] tr, [data-experiments-archived] tr').forEach(function (row) {
          row.hidden = !(filter === 'all' || row.getAttribute('data-status') === filter);
        });
        if (archivedDetails) {
          archivedDetails.hidden = !(filter === 'all' || filter === 'archived');
          if (filter === 'archived') archivedDetails.open = true;
        }
        if (mainBody) {
          var table = mainBody.closest ? mainBody.closest('table') : null;
          var visible = all('tr', mainBody).some(function (row) { return !row.hidden; });
          if (table) table.hidden = !visible && filter !== 'all';
        }
        expLinks.forEach(function (link) {
          if (link.getAttribute('data-exp-filter') === filter) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };
      expLinks.forEach(function (link) {
        link.addEventListener('click', function (event) {
          event.preventDefault();
          setFilter(link.getAttribute('data-exp-filter'));
        });
      });
      setFilter('all');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
