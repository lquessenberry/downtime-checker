/**
 * @file
 * Copies each column heading onto its cells as data-gs-mobile-label, so the phone
 * CSS can show tables and matrices as stacked key-value cards. The table
 * markup itself is not changed otherwise, so screen readers still get a table.
 */
(function (Drupal, once) {
  'use strict';

  function text(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function setup(root) {
    var tables = root.querySelectorAll('table');
    Array.prototype.forEach.call(tables, function (table) {
      var headRow = table.tHead && table.tHead.rows.length ? table.tHead.rows[table.tHead.rows.length - 1] : null;
      if (!headRow && table.rows.length && table.rows[0].querySelector('th')) {
        headRow = table.rows[0];
        headRow.classList.add('gs-mobile-kv__headrow');
      }
      if (!headRow) {
        return;
      }
      var labels = [];
      Array.prototype.forEach.call(headRow.cells, function (cell) {
        var span = cell.colSpan || 1;
        for (var i = 0; i < span; i++) {
          labels.push(text(cell));
        }
      });
      Array.prototype.forEach.call(table.rows, function (row) {
        if (row === headRow || (table.tHead && table.tHead.contains(row))) {
          return;
        }
        var col = 0;
        Array.prototype.forEach.call(row.cells, function (cell) {
          if (labels[col] && !cell.hasAttribute('data-gs-mobile-label')) {
            cell.setAttribute('data-gs-mobile-label', labels[col]);
          }
          col += cell.colSpan || 1;
        });
      });
    });
    root.setAttribute('data-gs-mobile-ready', 'true');
  }

  Drupal.behaviors.gsMobileUiKvCards = {
    attach: function (context) {
      once('gs-mobile-kv', '[data-gs-mobile-kv]', context).forEach(setup);
    }
  };
})(Drupal, once);
