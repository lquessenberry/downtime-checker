/**
 * @file
 * Mobile Bible study layout: wraps the family tree notes in one row so they
 * can sit side by side and swipe on phones. The wrapper is a plain block, so
 * desktop is unchanged.
 */
(function (Drupal) {
  'use strict';

  function groupNotes() {
    document.querySelectorAll('#family-trees').forEach((root) => {
      const notes = Array.from(root.querySelectorAll(':scope > .gft-info'));
      if (notes.length < 2) {
        return;
      }
      const row = document.createElement('div');
      row.className = 'gft-info-row';
      notes[0].before(row);
      notes.forEach((note) => row.appendChild(note));
    });
  }

  Drupal.behaviors.gsMobileBibleStudy = {
    attach() {
      groupNotes();
    },
  };

  new MutationObserver(() => groupNotes()).observe(document.documentElement, { childList: true, subtree: true });
})(Drupal);
