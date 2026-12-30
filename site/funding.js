'use strict';
(() => {
  const figure = document.querySelector('.mekko');
  const el = selector => figure.querySelector(selector);
  const chart = el('.mosaic');
  const compact = window.matchMedia('(max-width: 760px)');
  const palette = ['#d83c22', '#1462cd', '#007d5b', '#8544ac'];
  const roles = DATA.groups.role;
  const eligible = DATA.rows.filter(row => row.roundUSD > 0);
  const dollars = n => '$' + (n / 1e6).toLocaleString('en-US', {maximumFractionDigits: 2}) + 'M';
  const percent = (n, total) => (n / total * 100).toFixed(1).replace(/\.0$/, '') + '%';
  const sum = items => items.reduce((total, row) => total + row.roundUSD, 0);
  const short = {
    'Cross-industry':'Cross-industry', 'Freight & logistics':'Freight',
    'Facilities & HVAC':'Facilities', 'Fleet & equipment':'Fleet'
  };
  const industries = DATA.groups.industry.map(name => ({
    name, rows: eligible.filter(row => row.industry === name)
  })).sort((a,b) => sum(b.rows) - sum(a.rows));
  let money = true;
  let selected;
  const amount = rows => money ? sum(rows) : rows.length;
  const format = value => money ? dollars(value) : String(value);

  function add(parent, tag, text, css) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.className = css;
    parent.append(node);
    return node;
  }

  function selectCell(cell, group, segment, role) {
    el('[aria-pressed="true"].block')?.setAttribute('aria-pressed','false');
    cell.setAttribute('aria-pressed','true');
    selected = cell.dataset.key;
    const reading = el('.reading');
    reading.replaceChildren();
    const name = group[0].industry;
    const share = percent(amount(segment), amount(group));
    const title = add(reading, 'b', name + ' · ' + role);
    title.style.setProperty('--tone', cell.style.getPropertyValue('--tone'));
    add(reading, 'span', money
      ? dollars(sum(segment)) + ' of ' + dollars(sum(group)) + ' in this group (' + share + ')'
      : segment.length + ' of ' + group.length + ' companies in this group (' + share + ')');
    const list = el('.funders');
    list.replaceChildren();
    el('.contributors summary').textContent = 'View ' + segment.length + (segment.length === 1 ? ' company' : ' companies') + ' and round amounts';
    for (const row of segment) {
      const link = add(list, 'a');
      link.href = 'index.html#company=' + row.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
      add(link, 'span', row.name + ' ↗');
      add(link, 'b', dollars(row.roundUSD));
    }
  }

  function draw() {
    const keep = row => !el('#outlier').checked || row.name !== 'Wonderful';
    const rows = eligible.filter(keep);
    const total = amount(rows);
    const unit = money ? 'reported dollars' : 'companies';
    el('#chart-instructions').textContent = (compact.matches
      ? 'Row height shows each industry’s share of ' + unit + '. Color widths'
      : 'Column width shows each industry’s share of ' + unit + '. Color heights') +
      ' show the mix of responsibilities within it. Select a rectangle for details.';
    el('#chart-total').textContent = '$' + (sum(rows)/1e9).toFixed(2) + 'B across ' + rows.length + ' companies';
    const key = el('.role-key');
    key.replaceChildren();
    roles.forEach((role,i) => {
      const part = amount(rows.filter(row => row.role===role));
      const label = add(key,'div',role);
      label.style.setProperty('--tone',palette[i]);
      add(label,'b',percent(part,total));
    });
    chart.classList.toggle('tight', !money || el('#outlier').checked);
    chart.replaceChildren();
    let initial;
    for (const {name,rows:all} of industries) {
      const group = all.filter(keep);
      const band = add(chart,'div',null,'band');
      band.style.flex = amount(group) + ' 0 0';
      const caption = add(band,'div',null,'caption');
      add(caption,'b',compact.matches ? short[name] || name : name);
      add(caption,'span',format(amount(group)));
      const track = add(band,'div',null,'blocks');
      roles.forEach((role,i) => {
        const segment = group.filter(row=>row.role===role).sort((a,b)=>b.roundUSD-a.roundUSD);
        if (!segment.length) return;
        const block = add(track,'button',null,'block');
        const value = amount(segment);
        block.style.flex = value + ' 0 0';
        block.style.setProperty('--tone', palette[i]);
        block.dataset.key = name + '/' + role;
        block.setAttribute('aria-pressed','false');
        const text = format(value);
        block.setAttribute('aria-label',name + ', ' + role + ', ' + text + (money?'':' companies') + ', ' + percent(value,amount(group)) + ' of the industry');
        const activate = () => selectCell(block, group, segment, role);
        block.onclick = () => {
          activate();
          el('.contributors').open = true;
          el('.contributors').scrollIntoView({block:'nearest'});
        };
        block.onfocus = activate;
        block.onpointerenter = event => {
          if (event.pointerType==='mouse' && !el('.contributors').open) activate();
        };
        if (!initial || block.dataset.key === selected) initial = activate;
        add(block,'span',text);
      });
    }
    initial();
    // Avoid distorting the area of a small cell to fit its label.
    for (const label of chart.querySelectorAll('.block span')) {
      const block = label.parentNode;
      label.hidden = block.clientWidth < label.offsetWidth+12 || block.clientHeight < 25;
    }
  }

  for (const button of figure.querySelectorAll('[data-measure]')) {
    button.onclick = () => {
      money = button.dataset.measure === 'roundUSD';
      for (const other of figure.querySelectorAll('[data-measure]'))
        other.setAttribute('aria-pressed',String(other===button));
      draw();
    };
  }
  el('#outlier').onchange = draw;
  figure.hidden = false;
  draw();
  if (location.hash === '#funding') figure.scrollIntoView();
  let width = chart.clientWidth;
  new ResizeObserver(() => {
    if (width !== chart.clientWidth) {
      width = chart.clientWidth;
      draw();
    }
  }).observe(chart);
})();
