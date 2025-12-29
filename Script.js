
const grid = document.getElementById('grid');
const headerRow = document.getElementById('headerRow');
const body = document.getElementById('body');
const addColBtn = document.getElementById('addColBtn');
const addRowBtn = document.getElementById('addRowBtn');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');
const statusEl = document.getElementById('status');
const toggleBtn = document.getElementById('toggleModeBtn');
const delColBtn = document.getElementById('delColBtn');

for (let i = 0; i < 2; i++) addColumn();
for (let i = 0; i < 3; i++) addRow();

function setStatus(message, type) {
  statusEl.textContent = message;
  statusEl.className = '';
  if (type) statusEl.classList.add(type);
}

function getColumnCount() {
  return headerRow.children.length - 1;
}

function addRow() {
  const tr = document.createElement('tr');

  const actionTd = document.createElement('td');
  actionTd.className = 'actions-col';
  const delBtn = document.createElement('button');
  delBtn.textContent = '❌ Delete';
  delBtn.onclick = () => tr.remove();
  actionTd.appendChild(delBtn);
  tr.appendChild(actionTd);
  
  function deleteColumn() {
    const colCount = getColumnCount();
    if (colCount === 0) {
      setStatus('⚠️ No columns left to delete.', 'error');
      return;
    }
    headerRow.removeChild(headerRow.lastElementChild);
    [...body.children].forEach(tr => { tr.removeChild(tr.lastElementChild); });
    setStatus('➖ Deleted last column.', 'success');
  }
  delColBtn.addEventListener('click', deleteColumn);
  const cols = getColumnCount();
  for (let c = 0; c < cols; c++) {
    const td = document.createElement('td');
    const div = document.createElement('div');
    div.className = 'cell';
    div.contentEditable = 'true';
    td.appendChild(div);
    tr.appendChild(td);
  }
  body.appendChild(tr);
}

function addColumn() {
  const th = document.createElement('th');
  const headerDiv = document.createElement('div');
  headerDiv.className = 'header-cell';
  headerDiv.contentEditable = 'true';
  headerDiv.textContent = 'Column ' + (getColumnCount() + 1);
  th.appendChild(headerDiv);
  headerRow.appendChild(th);

  [...body.children].forEach(tr => {
    const td = document.createElement('td');
    const div = document.createElement('div');
    div.className = 'cell';
    div.contentEditable = 'true';
    td.appendChild(div);
    tr.appendChild(td);
  });
}

function clearData() {
  [...body.querySelectorAll('.cell')].forEach(cell => cell.textContent = '');
  setStatus('✨ Cleared all cell data.', 'success');
}

function getHeaders() {
  const headers = [];
  for (let i = 1; i < headerRow.children.length; i++) {
    const div = headerRow.children[i].querySelector('.header-cell');
    const name = (div.textContent || '').trim();
    headers.push(name || ('Column ' + i));
  }
  return headers;
}

function serializeData() {
  const headers = getHeaders();
  const rows = [];
  [...body.children].forEach(tr => {
    const obj = {};
    for (let i = 1; i < tr.children.length; i++) {
      const cell = tr.children[i].querySelector('.cell');
      obj[headers[i - 1]] = (cell.textContent || '').trim();
    }
    const hasData = Object.values(obj).some(v => v.length > 0);
    if (hasData) rows.push(obj);
  });
  return { columns: headers, rows };
}

async function saveToServer() {
  const payload = serializeData();
  if (payload.rows.length === 0) {
    setStatus('⚠️ No data to save. Please enter some values.', 'error');
    return;
  }
  setStatus('⏳ Saving...', '');
  saveBtn.disabled = true;
  try {
    const res = await fetch('http://localhost:3000/insert', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Server error');
    setStatus(`✅ Saved ${data.inserted_rows} rows successfully.`, 'success');
  } catch (err) {
    setStatus('❌ Save failed: ' + err.message, 'error');
  } finally {
    saveBtn.disabled = false;
  }
}

toggleBtn.addEventListener('click', () => {
  document.body.classList.toggle('dark-mode');
  toggleBtn.textContent = document.body.classList.contains('dark-mode')
    ? '☀️ Toggle Light Mode'
    : '🌙 Toggle Dark Mode';
});

addRowBtn.addEventListener('click', addRow);
addColBtn.addEventListener('click', addColumn);
clearBtn.addEventListener('click', clearData);
saveBtn.addEventListener('click', saveToServer);

