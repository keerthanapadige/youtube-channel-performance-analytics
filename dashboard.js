const channelFilter = document.querySelector('#channel');
const yearFilter = document.querySelector('#year');
const number = new Intl.NumberFormat('en-US');

function addOptions(select, values) {
  for (const value of values) select.add(new Option(value, value));
}

function renderChart(groups) {
  const chart = document.querySelector('#views-by-channel');
  chart.replaceChildren();
  document.querySelector('#empty-chart').hidden = groups.length > 0;
  const maxViews = Math.max(1, ...groups.map(([, views]) => views));
  for (const [name, views] of groups) {
    const item = document.createElement('li');
    const channel = document.createElement('span');
    channel.textContent = name;
    const track = document.createElement('span');
    track.className = 'track';
    track.setAttribute('aria-hidden', 'true');
    const bar = document.createElement('span');
    bar.style.width = `${views / maxViews * 100}%`;
    track.append(bar);
    const amount = document.createElement('span');
    amount.className = 'amount';
    amount.textContent = number.format(views);
    item.append(channel, track, amount);
    chart.append(item);
  }
}

function renderTopVideos(videos) {
  const body = document.querySelector('#top-videos');
  body.replaceChildren();
  if (videos.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = 2;
    cell.textContent = 'No videos match these filters.';
    return;
  }
  for (const video of videos.slice(0, 5)) {
    const row = body.insertRow();
    row.insertCell().textContent = video.title;
    row.insertCell().textContent = number.format(video.views);
  }
}

function render() {
  const selected = youtubeVideos.filter(video =>
    (!channelFilter.value || video.channel === channelFilter.value)
    && (!yearFilter.value || video.year === yearFilter.value)
  );
  const byChannel = new Map();
  let totalViews = 0;
  for (const video of selected) {
    byChannel.set(video.channel, (byChannel.get(video.channel) ?? 0) + video.views);
    totalViews += video.views;
  }
  const cards = { 'video-count': selected.length, 'channel-count': byChannel.size, 'total-views': totalViews };
  for (const [id, value] of Object.entries(cards)) {
    document.getElementById(id).textContent = number.format(value);
  }
  document.querySelector('#filter-summary').textContent = `${number.format(selected.length)} matching videos.`;
  renderChart([...byChannel].sort((a, b) => b[1] - a[1]));
  renderTopVideos(selected);
}

addOptions(channelFilter, [...new Set(youtubeVideos.map(video => video.channel))].sort());
addOptions(yearFilter, [...new Set(youtubeVideos.map(video => video.year))].sort().reverse());
channelFilter.addEventListener('change', render);
yearFilter.addEventListener('change', render);
document.querySelector('#reset').addEventListener('click', () => {
  channelFilter.value = '';
  yearFilter.value = '';
  render();
});
render();
