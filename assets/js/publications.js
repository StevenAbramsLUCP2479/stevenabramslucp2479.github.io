(function () {
  'use strict';
  var list = document.getElementById('journal-publications');
  if (!list) return;

  var acceptedSection = document.getElementById('accepted-publications');
  var acceptedCount = document.getElementById('accepted-count');
  var entries = Array.from(list.querySelectorAll('[data-publication]'));
  if (acceptedSection) entries = entries.concat(Array.from(acceptedSection.querySelectorAll('[data-publication]')));
  var status = document.getElementById('pub-status');
  var search = document.getElementById('pub-search');
  var year = document.getElementById('pub-year');
  var topic = document.getElementById('pub-topic');
  var count = document.getElementById('pub-count');
  var empty = document.getElementById('no-results');
  var reset = document.getElementById('pub-reset');

  function normalise(text) {
    return text.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  var records = entries.map(function (entry) {
    return {
      element: entry,
      text: normalise(entry.textContent),
      year: entry.dataset.filterYear || (entry.dataset.category === 'accepted' ? '' : entry.dataset.year),
      status: entry.dataset.category === 'accepted' ? 'accepted' : 'published',
      topics: (entry.dataset.topics || '').split('|').filter(Boolean)
    };
  });

  function addOptions(select, values) {
    values.forEach(function (value) {
      var option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      select.appendChild(option);
    });
  }

  addOptions(year, Array.from(new Set(records.map(function (r) { return r.year; }).filter(Boolean))).sort().reverse());
  addOptions(topic, Array.from(new Set(records.reduce(function (all, r) { return all.concat(r.topics); }, []))).sort());

  // Annual chart links open this list with the selected year already applied.
  var params = new URLSearchParams(window.location.search);
  var requestedStatus = params.get('status');
  if (requestedStatus === 'published' || requestedStatus === 'accepted') status.value = requestedStatus;
  var requestedYear = params.get('year');
  if (requestedYear && /^\d{4}$/.test(requestedYear)) {
    if (!records.some(function (record) { return record.year === requestedYear; })) {
      addOptions(year, [requestedYear]);
    }
    year.value = requestedYear;
  }

  function filter() {
    var terms = normalise(search.value.trim()).split(/\s+/).filter(Boolean);
    var visible = 0;
    var visibleAccepted = 0;
    records.forEach(function (record) {
      var show = terms.every(function (term) { return record.text.indexOf(term) !== -1; }) &&
        (!year.value || record.year === year.value) &&
        (!topic.value || record.topics.indexOf(topic.value) !== -1) &&
        (!status.value || record.status === status.value);
      record.element.hidden = !show;
      if (show) {
        visible += 1;
        if (record.status === 'accepted') visibleAccepted += 1;
      }
    });
    count.textContent = visible + ' of ' + records.length + ' papers (' + (visible - visibleAccepted) + ' published, ' + visibleAccepted + ' accepted)';
    if (acceptedSection) acceptedSection.hidden = visibleAccepted === 0;
    if (acceptedCount) acceptedCount.textContent = String(visibleAccepted);
    empty.hidden = visible !== 0;
  }

  search.addEventListener('input', filter);
  year.addEventListener('change', filter);
  topic.addEventListener('change', filter);
  status.addEventListener('change', filter);
  reset.addEventListener('click', function () {
    search.value = '';
    year.value = '';
    topic.value = '';
    status.value = '';
    filter();
    search.focus();
  });
  document.getElementById('publication-filters').hidden = false;
  filter();
})();
