// Banco de dados em memória do App
let employees = [];
let uploadedPhotos = {};
let selectedEmployeeIds = new Set(); // Armazena múltiplos IDs selecionados

const toggleBtn = document.getElementById('toggleAdvancedBtn');
const advancedSection = document.getElementById('advancedSection');

if (toggleBtn && advancedSection) {
    toggleBtn.addEventListener('click', () => {
        const isHidden = advancedSection.classList.contains('hidden-section');
        advancedSection.classList.toggle('hidden-section', !isHidden);
        toggleBtn.textContent = isHidden
            ? '➖ Ocultar Cadastro Individual e Lista'
            : '➕ Mostrar Cadastro Individual e Lista';
    });
}

// 1. PROCESSAMENTO DA PLANILHA CSV (Leitura em lote)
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

        if (rowData.nome || rowData.matricula_cpf) {
            const checkTrue = (val) => val && val.toLowerCase() === 'sim';

            const newEmp = {
                id: Date.now() + i,
                nome: rowData.nome || '',
                matricula: rowData.matricula_cpf || '',
                empresa: rowData.empresa || '',
                setor: rowData.setor || 'OPERACIONAL',
                contato: rowData.contato || '',
                foto_original: rowData.foto || '',
                auth: {
                    ebd: checkTrue(rowData.ebd),
                    sb: checkTrue(rowData.sb),
                    lb: checkTrue(rowData.lb),
                    ob: checkTrue(rowData.ob),
                    es: checkTrue(rowData.es)
                }
            };
            employees.push(newEmp);
            loadedCount++;
        }
    }

    alert(`${loadedCount} funcionários carregados com sucesso da planilha!`);
    renderEmployeeList();
    updatePreview();
}

// 2. MOTOR DE ASSOCIAÇÃO MASSIVA DE FOTOS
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
                alert(`${processed} fotos processadas e vinculadas ao lote!`);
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
            lb: document.getElementById('authLB').checked,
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

// 4. RENDERIZAÇÃO DA LISTA COM MULTI-SELEÇÃO
function renderEmployeeList() {
    const listContainer = document.getElementById('employeeList');
    document.getElementById('empCount').innerText = employees.length;
    listContainer.innerHTML = '';

    employees.forEach(emp => {
        const item = document.createElement('div');
        const isSelected = selectedEmployeeIds.has(emp.id);

        item.className = `employee-item ${isSelected ? 'selected' : ''}`;

        const fotoVinculada = getEmployeePhoto(emp) ? '📷 OK' : '⚠️ S/ Foto';

        item.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" ${isSelected ? 'checked' : ''} style="cursor:pointer;" onclick="event.stopPropagation(); toggleEmployeeSelection(${emp.id});">
                <div>
                    <strong>${emp.nome}</strong><br>
                    <small>ID: ${emp.matricula} | ${fotoVinculada}</small>
                </div>
            </div>
        `;

        item.onclick = () => {
            toggleEmployeeSelection(emp.id);
        };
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

// 5. MÁSCARA PADRÃO DE GERAÇÃO (Frente e Verso CR-80)
function createCardHTML(emp, side) {
    const fotoDataUrl = getEmployeePhoto(emp);

    if (side === 'front') {
        return `
            <div class="loto-card card-front">
                <div class="card-inner">
                    <div class="card-header-black">
                        <div class="perigo-badge">PERIGO</div>
                        <div class="header-subtext">EQUIPAMENTO TRAVADO<br>PARA MINHA SEGURANÇA</div>
                    </div>
                    <div class="photo-box">
                        ${fotoDataUrl ? `<img src="${fotoDataUrl}">` : `<div class="photo-placeholder">SEM FOTO:<br>${emp.matricula || emp.nome}</div>`}
                    </div>
                    <div class="card-data-fields">
                        <div class="data-row"><strong>NOME:</strong> ${emp.nome}</div>
                        <div class="data-row"><strong>MATRÍCULA:</strong> ${emp.matricula}</div>
                        <div class="data-row"><strong>SETOR:</strong> ${emp.setor}</div>
                        <div class="data-row"><strong>EMPRESA:</strong> ${emp.empresa}</div>
                        <div class="data-row"><strong>CONTATO:</strong> ${emp.contato}</div>
                    </div>
                </div>
            </div>
        `;
    } else {
        return `
            <div class="loto-card card-back">
                <div class="card-inner">
                    <div class="card-header-black">
                        <div class="perigo-badge">PERIGO</div>
                        <div class="header-subtext">EQUIPAMENTO TRAVADO<br>PARA MINHA SEGURANÇA</div>
                    </div>
                    <div class="autorizacao-title">AUTORIZAÇÃO</div>
                    <div class="checkbox-container">
                        <div class="checkbox-row">
                            <div class="checkbox-label"><span class="abbr">EBD</span> <span>Executante do Bloqueio e Desbloqueio</span></div>
                            <div class="custom-box ${emp.auth.ebd ? 'checked' : ''}"></div>
                        </div>
                        <div class="checkbox-row">
                            <div class="checkbox-label"><span class="abbr">SB</span> <span>Solicitante de Bloqueio</span></div>
                            <div class="custom-box ${emp.auth.sb ? 'checked' : ''}"></div>
                        </div>
                        <div class="checkbox-row">
                            <div class="checkbox-label"><span class="abbr">LB</span> <span>Líder de Bloqueio</span></div>
                            <div class="custom-box ${emp.auth.lb ? 'checked' : ''}"></div>
                        </div>
                        <div class="checkbox-row">
                            <div class="checkbox-label"><span class="abbr">OB</span> <span>Oficial de Bloqueio</span></div>
                            <div class="custom-box ${emp.auth.ob ? 'checked' : ''}"></div>
                        </div>
                        <div class="checkbox-row">
                            <div class="checkbox-label"><span class="abbr">ES</span> <span>Executante de Serviço</span></div>
                            <div class="custom-box ${emp.auth.es ? 'checked' : ''}"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

// 6. ATUALIZAR PRÉ-VISUALIZAÇÃO
function updatePreview() {
    const previewArea = document.getElementById('previewArea');
    previewArea.innerHTML = '';

    let listToRender = employees;

    // Se houver itens selecionados via checkbox, exibe somente eles
    if (selectedEmployeeIds.size > 0) {
        listToRender = employees.filter(e => selectedEmployeeIds.has(e.id));
    }

    if (listToRender.length === 0) {
        previewArea.innerHTML = `<div class="no-print" style="color:#666; text-align:center; padding-top:100px; width:100%;">Nenhum colaborador carregado ou selecionado para visualização.</div>`;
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

// 7. IMPRESSÃO DOS SELECIONADOS
function printSelected() {
    if (selectedEmployeeIds.size === 0) {
        alert("Por favor, selecione ao menos um funcionário na lista lateral usando as caixas de seleção.");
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
    selectedEmployeeIds.clear(); // Limpa seleções para exibir todos
    renderEmployeeList();
    updatePreview();
    setTimeout(() => { window.print(); }, 300);
}
