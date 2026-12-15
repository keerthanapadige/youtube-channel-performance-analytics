const channelFilter = document.querySelector('#channel');
const yearFilter = document.querySelector('#year');
const rankFilter = document.querySelector('#rank');
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 2 });
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const month = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const yearOf = video => video.published.slice(0, 4);
const lengthOf = video => video.minutes < 2 ? 'Under 2 min' : video.minutes < 10 ? '2 to under 10 min' : '10 min and longer';

function optionValues(select, values) {
  for (const value of values) select.add(new Option(value, value));
}

function summarize(videos, key) {
  const groups = new Map();
  for (const video of videos) {
    const label = key(video);
    if (!groups.has(label)) groups.set(label, { videos: 0, views: 0, likes: 0, comments: 0 });
    const group = groups.get(label);
    group.videos += 1;
    group.views += video.views;
    group.likes += video.likes;
    group.comments += video.comments;
  }
  return groups;
}

function interactionRate(group) {
  return group.views ? (group.likes + group.comments) / group.views : null;
}

function chooseChannel(channel) {
  channelFilter.value = channelFilter.value === channel ? '' : channel;
  render();
  channelFilter.focus({ preventScroll: true });
}

function chooseYear(year) {
  yearFilter.value = year;
  render();
  yearFilter.focus({ preventScroll: true });
}

function emptyRow(list) {
  const item = document.createElement('li');
  item.className = 'empty';
  item.textContent = 'No videos match this selection.';
  list.append(item);
}

function renderBars(id, rows, format, onSelect) {
  const list = document.getElementById(id);
  list.replaceChildren();
  if (!rows.length) {
    emptyRow(list);
    return;
  }
  const maximum = Math.max(Number.EPSILON, ...rows.map(row => row.value ?? 0));
  for (const { label, value, detail } of rows) {
    const item = document.createElement('li');
    const labelNode = document.createElement(onSelect ? 'button' : 'span');
    labelNode.textContent = label;
    if (onSelect) {
      labelNode.type = 'button';
      labelNode.className = 'label-button';
      labelNode.setAttribute('aria-pressed', String(channelFilter.value === label));
      labelNode.addEventListener('click', () => onSelect(label));
    } else if (detail) {
      const hint = document.createElement('small');
      hint.textContent = detail;
      labelNode.append(hint);
    }
    const track = document.createElement('span');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    bar.style.width = `${(value ?? 0) / maximum * 100}%`;
    track.append(bar);
    const amount = document.createElement('span');
    amount.className = 'amount';
    amount.textContent = value === null ? '—' : format(value);
    item.append(labelNode, track, amount);
    list.append(item);
  }
}

function renderPublishing(videos) {
  const year = yearFilter.value;
  const list = document.querySelector('#publishing');
  document.querySelector('#publishing-title').textContent = year ? 'Videos by publication month' : 'Videos by publication year';
  document.querySelector('#publishing-context').textContent = year
    ? `Videos published in ${year}.`
    : 'Select a year to see its monthly breakdown.';
  list.replaceChildren();
  if (!videos.length) {
    emptyRow(list);
    return;
  }

  const counts = summarize(videos, video => year ? video.published.slice(5, 7) : yearOf(video));
  const periods = year
    ? Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, '0'))
    : [...counts.keys()].sort();
  const maximum = Math.max(1, ...[...counts.values()].map(group => group.videos));
  for (const period of periods) {
    const count = counts.get(period)?.videos ?? 0;
    const periodLabel = year ? month.format(new Date(`${year}-${period}-01T00:00:00Z`)) : period;
    const item = document.createElement('li');
    const column = document.createElement(year ? 'div' : 'button');
    column.className = 'column';
    if (!year) {
      column.type = 'button';
      column.setAttribute('aria-label', `${periodLabel}, ${count} videos. Filter to ${periodLabel}`);
      column.addEventListener('click', () => chooseYear(period));
    }
    const barArea = document.createElement('span');
    barArea.className = 'column-scale';
    const bar = document.createElement('span');
    bar.className = 'column-bar';
    bar.style.height = `${count / maximum * 100}%`;
    bar.setAttribute('aria-hidden', 'true');
    barArea.append(bar);
    const amount = document.createElement('span');
    amount.className = 'column-value';
    amount.textContent = number.format(count);
    const label = document.createElement('span');
    label.className = 'column-label';
    label.textContent = periodLabel;
    column.append(amount, barArea, label);
    item.append(column);
    list.append(item);
  }
}

function renderVideos(videos) {
  const body = document.querySelector('#top-videos');
  body.replaceChildren();
  if (videos.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 5;
    cell.textContent = 'No videos match this selection.';
    return;
  }
  const metric = rankFilter.value;
  const sorted = [...videos].sort((a, b) => b[metric] - a[metric] || b.views - a.views);
  for (const video of sorted.slice(0, 5)) {
    const row = body.insertRow();
    const values = [video.title, video.channel, ...['views', 'likes', 'comments'].map(key => number.format(video[key]))];
    values.forEach(value => { row.insertCell().textContent = value; });
  }
}

function render() {
  const selected = youtubeVideos.filter(video =>
    (!channelFilter.value || video.channel === channelFilter.value)
    && (!yearFilter.value || yearOf(video) === yearFilter.value)
  );
  const byChannel = summarize(selected, video => video.channel);
  const totals = summarize(selected, () => 'total').get('total') ?? { videos: 0, views: 0, likes: 0, comments: 0 };
  const engagement = interactionRate(totals);
  const cards = {
    'video-count': number.format(totals.videos),
    'channel-count': number.format(byChannel.size),
    'total-views': number.format(totals.views),
    'total-likes': number.format(totals.likes),
    'engagement': engagement === null ? '—' : percent.format(engagement),
  };
  for (const [id, value] of Object.entries(cards)) document.getElementById(id).textContent = value;
  document.querySelector('#filter-summary').textContent = `${cards['video-count']} matching videos.`;

  const groups = [...byChannel.entries()];
  renderBars('views-by-channel', groups.map(([label, group]) => ({ label, value: group.views }))
    .sort((a, b) => b.value - a.value), value => compact.format(value), chooseChannel);
  renderBars('engagement-by-channel', groups.map(([label, group]) => ({ label, value: interactionRate(group) }))
    .sort((a, b) => (b.value ?? -1) - (a.value ?? -1)), value => percent.format(value), chooseChannel);

  const byLength = summarize(selected, lengthOf);
  const lengths = ['Under 2 min', '2 to under 10 min', '10 min and longer'];
  const lengthRows = lengths.filter(label => byLength.has(label)).map(label => {
    const group = byLength.get(label);
    return { label, value: group.views / group.videos, detail: `${number.format(group.videos)} videos` };
  });
  renderBars('views-by-length', lengthRows, value => compact.format(value));
  renderPublishing(selected);
  renderVideos(selected);
}

optionValues(channelFilter, [...new Set(youtubeVideos.map(video => video.channel))].sort());
optionValues(yearFilter, [...new Set(youtubeVideos.map(yearOf))].sort().reverse());
for (const select of [channelFilter, yearFilter, rankFilter]) select.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', () => {
  channelFilter.value = '';
  yearFilter.value = '';
  rankFilter.value = 'views';
  render();
});
render();
