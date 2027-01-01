/**
 * @file
 * Marks pictures that a cover-cropped frame would cut at the top and bottom.
 *
 * Frames such as .card-image, .gallery and the presentation cards use
 * object-fit: cover with a fixed ratio (usually 16/10). When the picture is
 * taller in shape than its frame, cover cuts off the top and bottom, which
 * removes heads from portraits and the tops and bottoms of coats of arms.
 * Those pictures get the gs-fit-contain class and are shown whole.
 * Pictures that are wider than their frame (landscape scenes) are left alone,
 * as are pictures that are already shown with contain.
 */
(function (Drupal) {
  'use strict';

  var CLASS = 'gs-fit-contain';
  // Frames that crop their picture with object-fit: cover.
  var SELECTOR = [
    '.gallery img',
    '.card-image img',
    'img.detail-image',
    '.detail-figure img',
    '.media-frame img',
    'img.feature-img',
    '.sp-card-image img',
    '.sp-card-media img',
    '.sp-slide-figure img',
    '.panel-empty img',
    'img.enlarged',
    '.gsv-band-art img'
  ].join(',');
  // Pictures narrower in shape than this share of their frame lose more than
  // about 6% of their height to the crop, so they are shown whole.
  var TOLERANCE = 0.94;
  var pending = false;

  function decide(img) {
    if (!img.naturalWidth || !img.naturalHeight) {
      return;
    }
    var rect = img.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) {
      return;
    }
    var style = window.getComputedStyle(img);
    var marked = img.classList.contains(CLASS);
    // Only pictures drawn with cover (or already switched by this script).
    if (style.objectFit !== 'cover' && !marked) {
      return;
    }
    var natural = img.naturalWidth / img.naturalHeight;
    var frame = rect.width / rect.height;
    var tallerThanFrame = natural < frame * TOLERANCE;
    if (tallerThanFrame !== marked) {
      img.classList.toggle(CLASS, tallerThanFrame);
    }
  }

  function scan() {
    pending = false;
    var imgs = document.querySelectorAll(SELECTOR);
    for (var i = 0; i < imgs.length; i++) {
      decide(imgs[i]);
    }
  }

  function schedule() {
    if (!pending) {
      pending = true;
      window.requestAnimationFrame(scan);
    }
  }

  Drupal.behaviors.gsImageFit = {
    attach: function () {
      if (!Drupal.behaviors.gsImageFit.started) {
        Drupal.behaviors.gsImageFit.started = true;
        // load does not bubble, so listen in the capture phase.
        document.addEventListener('load', function (e) {
          if (e.target && e.target.tagName === 'IMG') {
            schedule();
          }
        }, true);
        window.addEventListener('resize', schedule);
        window.addEventListener('hashchange', schedule);
        new MutationObserver(schedule).observe(document.documentElement, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['src', 'class', 'hidden', 'open', 'style']
        });
      }
      schedule();
    }
  };
})(Drupal);
