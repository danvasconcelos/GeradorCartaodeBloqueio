// Banco de dados em memória do App
let employees = [];
let uploadedPhotos = {};
let selectedEmployeeIds = new Set();

// Elementos da DOM
const toggleBtn = document.getElementById('toggleAdvancedBtn');
const advancedSection = document.getElementById('advancedSection');
const selectAllBtn = document.getElementById('selectAllBtn');
const deselectAllBtn = document.getElementById('deselectAllBtn');
const printAllBtn = document.getElementById('printAllBtn');
const printSelectedBtn = document.getElementById('printSelectedBtn');

// Controlar Seção Avançada e ARIA
if (toggleBtn && advancedSection) {
    toggleBtn.addEventListener('click', () => {
        const isHidden = advancedSection.classList.contains('hidden-section');
        advancedSection.classList.toggle('hidden-section', !isHidden);
        toggleBtn.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
        toggleBtn.textContent = isHidden
            ? '➖ Ocultar Cadastro Individual e Lista'
            : '➕ Mostrar Cadastro Individual e Lista';
    });
}

// Botões de Seleção e Impressão
if (selectAllBtn) selectAllBtn.addEventListener('click', () => selectAllEmployees(true));
if (deselectAllBtn) deselectAllBtn.addEventListener('click', () => selectAllEmployees(false));
if (printAllBtn) printAllBtn.addEventListener('click', printAll);
if (printSelectedBtn) printSelectedBtn.addEventListener('click', printSelected);

// 1. PROCESSAMENTO DA PLANILHA CSV
document.getElementById('csvInput').addEventListener('change', function (e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (event) {
        const text = event.target.result;
        processCSVData(text);
    };
    reader.readAsText(file, 'UTF-8');
});

function processCSVData(text) {
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) return;

    const headerLine = lines[0];
    const delimiter = headerLine.split(';').length > headerLine.split(',').length ? ';' : ',';
    const headers = headerLine.split(delimiter).map(h => h.trim().toLowerCase().replace(/["']/g, ''));

    let loadedCount = 0;

    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;

        const currentLine = lines[i].split(delimiter).map(v => v.trim().replace(/["']/g, ''));
        const rowData = {};

        headers.forEach((header, index) => {
            rowData[header] = currentLine[index] || '';
        });

        if (rowData.nome || rowData.matricula_cpf || rowData.matricula) {
            const checkTrue = (val) => val && (val.toLowerCase() === 'sim' || val.toLowerCase() === 'true' || val === '1');

            const newEmp = {
                id: Date.now() + i,
                nome: rowData.nome || '',
                matricula: rowData.matricula_cpf || rowData.matricula || '',
                empresa: rowData.empresa || '',
                setor: rowData.setor || rowData['setor/sup.'] || 'OPERACIONAL',
                contato: rowData.contato || '',
                foto_original: rowData.foto || '',
                auth: {
                    ebd: checkTrue(rowData.ebd),
                    sb: checkTrue(rowData.sb),
                    ld: checkTrue(rowData.ld || rowData.lb),
                    ob: checkTrue(rowData.ob),
                    es: checkTrue(rowData.es)
                }
            };
            employees.push(newEmp);
            loadedCount++;
        }
    }

    alert(`${loadedCount} funcionários carregados com sucesso!`);
    renderEmployeeList();
    updatePreview();
}

// 2. ASSOCIAÇÃO DE FOTOS
document.getElementById('photoInput').addEventListener('change', function (e) {
    const files = e.target.files;
    let processed = 0;

    for (let file of files) {
        const fullFileName = file.name.toLowerCase().trim();
        const nameWithoutExt = fullFileName.substring(0, fullFileName.lastIndexOf('.')).trim();

        const reader = new FileReader();
        reader.onload = function (event) {
            const base64Data = event.target.result;

            uploadedPhotos[fullFileName] = base64Data;
            uploadedPhotos[nameWithoutExt] = base64Data;

            processed++;
            if (processed === files.length) {
                alert(`${processed} fotos processadas e vinculadas!`);
                renderEmployeeList();
                updatePreview();
            }
        };
        reader.readAsDataURL(file);
    }
});

function getEmployeePhoto(emp) {
    const keyMatricula = emp.matricula.toString().toLowerCase().trim();
    const keyNome = emp.nome.toLowerCase().trim();
    const keyFotoPlanilha = emp.foto_original ? emp.foto_original.toLowerCase().trim() : '';
    const keyFotoPlanilhaSemExt = keyFotoPlanilha.substring(0, keyFotoPlanilha.lastIndexOf('.')).trim();

    if (uploadedPhotos[keyMatricula]) return uploadedPhotos[keyMatricula];
    if (uploadedPhotos[keyNome]) return uploadedPhotos[keyNome];
    if (keyFotoPlanilha && uploadedPhotos[keyFotoPlanilha]) return uploadedPhotos[keyFotoPlanilha];
    if (keyFotoPlanilhaSemExt && uploadedPhotos[keyFotoPlanilhaSemExt]) return uploadedPhotos[keyFotoPlanilhaSemExt];

    return null;
}

// 3. INCLUSÃO INDIVIDUAL
document.getElementById('employeeForm').addEventListener('submit', function (e) {
    e.preventDefault();

    const newEmp = {
        id: Date.now(),
        nome: document.getElementById('empNome').value,
        matricula: document.getElementById('empMatricula').value,
        setor: document.getElementById('empSetor').value,
        empresa: document.getElementById('empEmpresa').value,
        contato: document.getElementById('empContato').value,
        foto_original: '',
        auth: {
            ebd: document.getElementById('authEBD').checked,
            sb: document.getElementById('authSB').checked,
            ld: document.getElementById('authLD').checked,
            ob: document.getElementById('authOB').checked,
            es: document.getElementById('authES').checked
        }
    };

    employees.push(newEmp);
    this.reset();
    document.getElementById('empSetor').value = "OPERACIONAL";

    renderEmployeeList();
    updatePreview();
});

// 4. RENDERIZAÇÃO DA LISTA (Semântica atualizada para <li>)
function renderEmployeeList() {
    const listContainer = document.getElementById('employeeList');
    document.getElementById('empCount').innerText = employees.length;
    listContainer.innerHTML = '';

    employees.forEach(emp => {
        const item = document.createElement('li');
        const isSelected = selectedEmployeeIds.has(emp.id);

        item.className = `employee-item ${isSelected ? 'selected' : ''}`;
        const fotoVinculada = getEmployeePhoto(emp) ? '📷 OK' : '⚠️ S/ Foto';

        item.innerHTML = `
            <div class="employee-item-content">
                <input type="checkbox" class="employee-item-checkbox" ${isSelected ? 'checked' : ''} aria-label="Selecionar ${emp.nome}">
                <div>
                    <strong>${emp.nome}</strong><br>
                    <small>MAT: ${emp.matricula} | ${fotoVinculada}</small>
                </div>
            </div>
        `;

        const checkbox = item.querySelector('.employee-item-checkbox');
        checkbox.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleEmployeeSelection(emp.id);
        });

        item.addEventListener('click', () => { toggleEmployeeSelection(emp.id); });
        listContainer.appendChild(item);
    });
}

function toggleEmployeeSelection(id) {
    if (selectedEmployeeIds.has(id)) {
        selectedEmployeeIds.delete(id);
    } else {
        selectedEmployeeIds.add(id);
    }
    renderEmployeeList();
    updatePreview();
}

function selectAllEmployees(select) {
    if (select) {
        employees.forEach(emp => selectedEmployeeIds.add(emp.id));
    } else {
        selectedEmployeeIds.clear();
    }
    renderEmployeeList();
    updatePreview();
}

// 5. GERAÇÃO DE CARTÃO CONFORME PADRÃO PRO 040948 (65 mm x 100 mm)
function createCardHTML(emp, side) {
    const fotoDataUrl = getEmployeePhoto(emp);

    if (side === 'front') {
        return `
            <div class="loto-card card-front">
                <div class="hole-punch"></div>
                <div class="card-inner">
                    <div class="card-header-black">
                        <div class="perigo-badge">PERIGO</div>
                        <div class="header-subtext">EQUIPAMENTO BLOQUEADO<br>PARA A MINHA SEGURANÇA</div>
                    </div>
                    <div class="photo-box">
                        ${fotoDataUrl ? `<img src="${fotoDataUrl}" alt="Foto de ${emp.nome}">` : `<div class="photo-placeholder">FOTO</div>`}
                    </div>
                    <div class="card-data-fields">
                        <div class="data-row"><span class="lbl">NOME:</span><span class="val">${emp.nome}</span></div>
                        <div class="data-row"><span class="lbl">MATRÍCULA:</span><span class="val">${emp.matricula}</span></div>
                        <div class="data-row"><span class="lbl">SETOR/SUP.:</span><span class="val">${emp.setor}</span></div>
                        <div class="data-row"><span class="lbl">EMPRESA:</span><span class="val">${emp.empresa}</span></div>
                        <div class="data-row"><span class="lbl">CONTATO:</span><span class="val">${emp.contato}</span></div>
                    </div>
                </div>
            </div>
        `;
    } else {
        return `
            <div class="loto-card card-back">
                <div class="hole-punch"></div>
                <div class="card-inner">
                    <div class="card-header-black">
                        <div class="perigo-badge">PERIGO</div>
                        <div class="header-subtext">EQUIPAMENTO BLOQUEADO<br>PARA A MINHA SEGURANÇA</div>
                    </div>
                    <div class="autorizacao-title">AUTORIZAÇÃO</div>
                    <div class="auth-table">
                        <div class="auth-row">
                            <span class="abbr">EBD</span>
                            <span class="desc">Executante de Bloqueio e Desbloqueio</span>
                            <div class="custom-box ${emp.auth.ebd ? 'checked' : ''}"></div>
                        </div>
                        <div class="auth-row">
                            <span class="abbr">SB</span>
                            <span class="desc">Solicitante de Bloqueio</span>
                            <div class="custom-box ${emp.auth.sb ? 'checked' : ''}"></div>
                        </div>
                        <div class="auth-row">
                            <span class="abbr">LD</span>
                            <span class="desc">Líder de Bloqueio</span>
                            <div class="custom-box ${emp.auth.ld ? 'checked' : ''}"></div>
                        </div>
                        <div class="auth-row">
                            <span class="abbr">OB</span>
                            <span class="desc">Oficial de Bloqueio</span>
                            <div class="custom-box ${emp.auth.ob ? 'checked' : ''}"></div>
                        </div>
                        <div class="auth-row">
                            <span class="abbr">ES</span>
                            <span class="desc">Executante de Serviço</span>
                            <div class="custom-box ${emp.auth.es ? 'checked' : ''}"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// 6. ATUALIZAÇÃO DA PRÉ-VISUALIZAÇÃO
function updatePreview() {
    const previewArea = document.getElementById('previewArea');
    previewArea.innerHTML = '';

    let listToRender = employees;
    if (selectedEmployeeIds.size > 0) {
        listToRender = employees.filter(e => selectedEmployeeIds.has(e.id));
    }

    if (listToRender.length === 0) {
        previewArea.innerHTML = `<div class="no-print empty-preview">Nenhum colaborador carregado ou selecionado para visualização.</div>`;
        return;
    }

    listToRender.forEach(emp => {
        let pairHtml = `<div class="card-pair">`;
        pairHtml += createCardHTML(emp, 'front');
        pairHtml += createCardHTML(emp, 'back');
        pairHtml += `</div>`;
        previewArea.innerHTML += pairHtml;
    });
}

// 7. IMPRESSÃO
function printSelected() {
    if (selectedEmployeeIds.size === 0) {
        alert("Por favor, selecione ao menos um funcionário na lista lateral.");
        return;
    }
    updatePreview();
    setTimeout(() => { window.print(); }, 300);
}

function printAll() {
    if (employees.length === 0) {
        alert("A lista está vazia. Carregue uma planilha CSV primeiro.");
        return;
    }
    selectedEmployeeIds.clear();
    renderEmployeeList();
    updatePreview();
    setTimeout(() => { window.print(); }, 300);
}