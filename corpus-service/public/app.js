let currentEditId = null;
let currentType = '';

async function loadDocuments() {
  const res = await fetch('/api/documents');
  const docs = await res.json();
  const tbody = document.querySelector('#documentsTable tbody');
  tbody.innerHTML = '';

  docs.forEach(doc => {
    const row = document.createElement('tr');
    row.innerHTML = `
      <td>${doc.originalName}</td>
      <td><span class="badge bg-${doc.type === 'txt' ? 'success' : 'warning'}">${doc.type}</span></td>
      <td>${(doc.size / 1024).toFixed(1)} KB</td>
      <td>${new Date(doc.uploadedAt).toLocaleString('es-PE')}</td>
      <td>
        <button onclick="editDocument('${doc.id}', '${doc.type}')" class="btn btn-sm btn-primary">Editar</button>
        <button onclick="deleteDocument('${doc.id}')" class="btn btn-sm btn-danger">Eliminar</button>
      </td>
    `;
    tbody.appendChild(row);
  });
}

async function uploadFile() {
  const input = document.getElementById('fileInput');
  if (!input.files[0]) return alert('Selecciona un archivo');

  const formData = new FormData();
  formData.append('file', input.files[0]);

  const res = await fetch('/api/documents', { method: 'POST', body: formData });
  if (res.ok) {
    alert('Documento subido correctamente');
    loadDocuments();
    input.value = '';
  } else {
    alert('Error al subir');
  }
}

async function editDocument(id, type) {
  currentEditId = id;
  currentType = type;

  const res = await fetch(`/api/documents/${id}`);
  const doc = await res.json();

  document.getElementById('editTextarea').value = doc.textContent || '';
  document.getElementById('docxWarning').style.display = type === 'docx' ? 'block' : 'none';
  document.getElementById('saveBtn').disabled = type === 'docx';

  new bootstrap.Modal(document.getElementById('editModal')).show();
}

async function saveEdit() {
  if (currentType === 'docx') return;
  const content = document.getElementById('editTextarea').value;

  await fetch(`/api/documents/${currentEditId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content })
  });

  bootstrap.Modal.getInstance(document.getElementById('editModal')).hide();
  loadDocuments();
}

async function deleteDocument(id) {
  if (confirm('¿Eliminar este documento?')) {
    await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    loadDocuments();
  }
}

window.onload = loadDocuments;