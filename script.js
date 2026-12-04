(function () {
  'use strict';

  /*
   * ⬇⬇⬇ এখানে আপনার Google Apps Script Web App URL বসান (README.md দেখুন)
   * উদাহরণ: 'https://script.google.com/macros/s/AKfycb.../exec'
   */
  var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxvSLoYASo_CNIxuzPittPXkJZEJXvrRzG07g1Y2fj1wnJoGYnnx5vQBCvsRAoYSw/exec';

  var STORAGE_KEY = 'tour-poll-vote-v1';
  var REQUEST_TIMEOUT_MS = 20000;
  var VOTERS_REFRESH_MS = 60000;

  // Avatar colours come from the name only, so they say nothing about the vote.
  var AVATAR_TONES = ['#0F3B33', '#2E6B5E', '#A86A00', '#5B4E8C', '#8C3B4E', '#3D5A80'];

  var PHOTOS = {
    'সিলেট': 'images/sylhet.jpg',
    'কক্সবাজার': 'images/coxsbazar.jpg',
    'সুন্দরবন': 'images/sundarbans.jpg',
    'সেন্ট মার্টিন': 'images/saint-martin.jpg',
    'বান্দরবান': 'images/bandarban.jpg'
  };

  var MESSAGES = {
    destination: 'ভোট দিতে উপরের পাঁচটি জায়গার একটি বেছে নিন।',
    name: 'ভোট দিতে আপনার নাম লিখুন (অন্তত ২ অক্ষর)।',
    duplicate: 'এই নামে আগেই একটি ভোট জমা হয়েছে। আপনি অন্য কেউ হলে পুরো নাম লিখুন।',
    closed: 'ভোট নেওয়া শেষ হয়ে গেছে। ফলাফল আয়োজক জানিয়ে দেবেন।',
    busy: 'এই মুহূর্তে অনেকে একসাথে ভোট দিচ্ছেন। কয়েক সেকেন্ড পরে আবার "ভোট দিন" চাপুন।',
    server: 'ভোট জমা হয়নি। কয়েক সেকেন্ড পরে আবার "ভোট দিন" চাপুন।',
    network: 'ভোট জমা হয়নি। ইন্টারনেট সংযোগ দেখে আবার "ভোট দিন" চাপুন।',
    notConfigured: 'ভোট নেওয়া এখনো চালু হয়নি (SCRIPT_URL সেট করা নেই)। আয়োজককে জানান।'
  };

  var form = document.getElementById('poll');
  var grid = document.getElementById('destGrid');
  var tiles = Array.prototype.slice.call(grid.querySelectorAll('.dest'));
  var nameInput = document.getElementById('voterName');
  var honeypot = document.getElementById('website');
  var pickedText = document.getElementById('pickedText');
  var submitBtn = document.getElementById('submitBtn');
  var btnLabel = submitBtn.querySelector('.btn-label');
  var message = document.getElementById('formMessage');
  var messageText = document.getElementById('formMessageText');

  var done = document.getElementById('done');
  var donePhoto = document.getElementById('donePhoto');
  var doneText = document.getElementById('doneText');
  var doneName = document.getElementById('doneName');
  var doneDest = document.getElementById('doneDest');
  var voteAgain = document.getElementById('voteAgain');

  var votersSection = document.getElementById('voters');
  var votersCount = document.getElementById('votersCount');
  var voterList = document.getElementById('voterList');
  var votersEmpty = document.getElementById('votersEmpty');

  var busy = false;
  var shownVoters = [];
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function cleanName(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function pickedDestination() {
    var checked = grid.querySelector('input[name="destination"]:checked');
    return checked ? checked.value : '';
  }

  function updatePicked() {
    var value = pickedDestination();
    grid.classList.toggle('has-pick', Boolean(value));
    tiles.forEach(function (tile) {
      tile.classList.toggle('is-picked', tile.querySelector('input').checked);
    });

    if (value) {
      var strong = document.createElement('strong');
      strong.textContent = value;
      pickedText.replaceChildren('আপনার পছন্দ: ', strong);
    } else {
      pickedText.textContent = 'এখনো কোনো জায়গা বেছে নেননি';
    }
  }

  function showMessage(text) {
    messageText.textContent = text;
    message.hidden = false;
  }

  function hideMessage() {
    message.hidden = true;
    messageText.textContent = '';
    nameInput.removeAttribute('aria-invalid');
  }

  function setBusy(state) {
    busy = state;
    submitBtn.disabled = state;
    submitBtn.classList.toggle('is-busy', state);
    btnLabel.textContent = state ? 'ভোট জমা হচ্ছে…' : 'ভোট দিন';
  }

  function readSaved() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && saved.name && PHOTOS[saved.destination]) return saved;
    } catch (e) { /* private mode or bad data: ignore */ }
    return null;
  }

  function save(name, destination) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: name, destination: destination }));
    } catch (e) { /* storage blocked: the vote is still recorded on the server */ }
  }

  function showDone(name, destination, fresh) {
    form.hidden = true;
    done.hidden = false;
    done.classList.toggle('is-fresh', fresh);

    donePhoto.src = PHOTOS[destination];
    doneName.textContent = name;
    doneDest.textContent = destination;
    doneText.textContent = fresh
      ? 'ধন্যবাদ, ' + name + '! আপনার ভোট গোপনে জমা হয়েছে।'
      : 'এই ডিভাইস থেকে আগেই ভোট দেওয়া হয়েছে।';

    if (fresh) {
      done.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      done.focus({ preventScroll: true });
    }
  }

  function resetForAnotherVoter() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    form.reset();
    updatePicked();
    hideMessage();
    done.hidden = true;
    form.hidden = false;
    if (votersSupported) renderVoters(shownVoters, '');
    grid.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    var first = grid.querySelector('input');
    if (first) first.focus({ preventScroll: true });
  }

  function postVote(payload) {
    var controller = 'AbortController' in window ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS) : null;

    // Sent as text/plain so the browser makes a "simple" request that Apps Script accepts without a CORS preflight.
    return fetch(SCRIPT_URL, {
      method: 'POST',
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    })
      .then(function (res) { return res.json(); })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  /* ---------- Who has voted: names only, never the destination ---------- */

  var votersSupported = false;

  function isConfigured() {
    return Boolean(SCRIPT_URL) && SCRIPT_URL.indexOf('PASTE_') !== 0;
  }

  function nameKey(name) {
    return cleanName(name).toLowerCase();
  }

  function toBanglaDigits(n) {
    return String(n).replace(/\d/g, function (d) { return '০১২৩৪৫৬৭৮৯'.charAt(Number(d)); });
  }

  function firstLetter(name) {
    if (window.Intl && Intl.Segmenter) {
      var first = new Intl.Segmenter('bn', { granularity: 'grapheme' }).segment(name)[Symbol.iterator]().next();
      if (!first.done) return first.value.segment.toUpperCase();
    }
    return (Array.from(name)[0] || '?').toUpperCase();
  }

  function toneFor(key) {
    var hash = 0;
    for (var i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    return AVATAR_TONES[hash % AVATAR_TONES.length];
  }

  function renderVoters(names, newKey) {
    shownVoters = names.slice();
    var saved = readSaved();
    var meKey = saved ? nameKey(saved.name) : '';
    var fragment = document.createDocumentFragment();

    // Newest first, so a fresh vote shows up at the start of the list.
    names.slice().reverse().forEach(function (name) {
      var key = nameKey(name);
      var item = document.createElement('li');
      item.className = 'voter';
      if (key === meKey) item.classList.add('is-me');
      if (key === newKey) item.classList.add('is-new');

      var avatar = document.createElement('span');
      avatar.className = 'voter-avatar';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.style.setProperty('--tone', toneFor(key));
      avatar.textContent = firstLetter(name);

      var label = document.createElement('span');
      label.className = 'voter-name';
      label.textContent = name;

      item.append(avatar, label);
      if (key === meKey) {
        var me = document.createElement('span');
        me.className = 'voter-me';
        me.textContent = '(আপনি)';
        item.append(me);
      }
      fragment.appendChild(item);
    });

    voterList.replaceChildren(fragment);
    votersCount.textContent = names.length ? toBanglaDigits(names.length) + ' জন' : '';
    votersEmpty.hidden = names.length > 0;
    votersSection.hidden = false;
  }

  function loadVoters() {
    if (!isConfigured()) return;
    fetch(SCRIPT_URL, { method: 'GET', cache: 'no-store' })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        // A backend without the voter list (older Code.gs): keep the section hidden.
        if (!data || !Array.isArray(data.voters)) return;
        votersSupported = true;
        var names = data.voters.map(cleanName).filter(Boolean);
        if (!votersSection.hidden && JSON.stringify(names) === JSON.stringify(shownVoters)) return;
        renderVoters(names, '');
      })
      .catch(function () { /* keep whatever list is already on screen */ });
  }

  function addVoterLocally(name) {
    if (!votersSupported) return;
    var key = nameKey(name);
    var exists = shownVoters.some(function (n) { return nameKey(n) === key; });
    renderVoters(exists ? shownVoters : shownVoters.concat([name]), key);
  }

  grid.addEventListener('change', function () {
    updatePicked();
    hideMessage();
  });

  nameInput.addEventListener('input', function () {
    if (!message.hidden) hideMessage();
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (busy) return;
    nameInput.removeAttribute('aria-invalid');

    var destination = pickedDestination();
    var name = cleanName(nameInput.value);

    if (!destination) {
      showMessage(MESSAGES.destination);
      grid.querySelector('input').focus();
      return;
    }

    if (name.length < 2) {
      showMessage(MESSAGES.name);
      nameInput.setAttribute('aria-invalid', 'true');
      nameInput.focus();
      return;
    }

    if (!isConfigured()) {
      showMessage(MESSAGES.notConfigured);
      return;
    }

    hideMessage();
    setBusy(true);

    postVote({ name: name, destination: destination, website: honeypot.value })
      .then(function (data) {
        if (data && data.ok) {
          save(name, destination);
          showDone(name, destination, true);
          addVoterLocally(name);
          return;
        }
        var code = data && data.error;
        if (code === 'name') nameInput.setAttribute('aria-invalid', 'true');
        if (code === 'duplicate') {
          nameInput.setAttribute('aria-invalid', 'true');
          nameInput.focus();
        }
        showMessage(MESSAGES[code] || MESSAGES.server);
      })
      .catch(function () {
        showMessage(MESSAGES.network);
      })
      .finally(function () {
        setBusy(false);
      });
  });

  voteAgain.addEventListener('click', resetForAnotherVoter);

  // Someone who already voted from this browser sees their ticket instead of the form.
  var saved = readSaved();
  if (saved) {
    showDone(saved.name, saved.destination, false);
  } else {
    updatePicked();
  }

  loadVoters();
  setInterval(function () {
    if (document.visibilityState === 'visible') loadVoters();
  }, VOTERS_REFRESH_MS);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') loadVoters();
  });
})();
