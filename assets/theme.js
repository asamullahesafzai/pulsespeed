/* PulseSpeed light / dark theme controller */
(function () {
  'use strict';

  var KEY = 'pulsespeed-theme';
  var root = document.documentElement;

  function readStored() {
    try {
      var v = window.localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch (err) {
      return null;
    }
  }

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }

  function syncButtons(theme) {
    var next = theme === 'light' ? 'dark' : 'light';
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].setAttribute('aria-label', 'Switch to ' + next + ' mode');
      buttons[i].setAttribute('title', 'Switch to ' + next + ' mode');
      buttons[i].setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
  }

  function apply(theme) {
    root.setAttribute('data-theme', theme);
    syncButtons(theme);
    try {
      document.dispatchEvent(new CustomEvent('pulsespeed:themechange', { detail: { theme: theme } }));
    } catch (err) { /* older browsers */ }
  }

  apply(readStored() || systemTheme());

  function bind() {
    syncButtons(root.getAttribute('data-theme') || systemTheme());
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        try {
          window.localStorage.setItem(KEY, next);
        } catch (err) { /* storage blocked */ }
        apply(next);
      });
    }
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: light)');
      var onChange = function (event) {
        if (!readStored()) apply(event.matches ? 'light' : 'dark');
      };
      if (mq.addEventListener) mq.addEventListener('change', onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
