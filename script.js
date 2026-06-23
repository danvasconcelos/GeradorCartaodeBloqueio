// Banco de dados em memória do App
let employees = [];
let uploadedPhotos = {}; // Mapeamento inteligente de chaves -> dados base64 da foto

// 1. PROCESSAMENTO DA PLANILHA CSV (Leitura em lote)
document.getElementById('csvInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(event) {
        const text = event.target.result;
        processCSVData(text);
    };
    reader.readAsText(file, 'UTF-8');
});

function processCSVData(text) {
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) return;

    // Identificação dinâmica de delimitador (, ou ;) comum em Excel brasileiro
    const headerLine = lines[0];
    const delimiter = headerLine.split(';').length > headerLine.split(',').length ? ';' : ',';
    
    // Limpa aspas e normaliza cabeçalhos para caixa baixa
    const headers = headerLine.split(delimiter).map(h => h.trim().toLowerCase().replace(/["']/g, ''));
    
    let loadedCount = 0;

    for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;

        const currentLine = lines[i].split(delimiter).map(v => v.trim().replace(/["']/g, ''));
        const rowData = {};
        
        headers.forEach((header, index) => {
            rowData[header] = currentLine[index] || '';
        });

        // Valida se a linha tem dados mínimos estruturais
        if (rowData.nome || rowData.matricula_cpf) {
            const checkTrue = (val) => val && val.toLowerCase() === 'sim';
            
            const newEmp = {
                id: Date.now() + i,
                nome: rowData.nome || '',
                matricula: rowData.matricula_cpf || '',
                empresa: rowData.empresa || '',
                setor: rowData.setor || 'OPERACIONAL',
                contato: rowData.contato || '',
                foto_original: rowData.foto || '', // referência da célula da planilha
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

// 2. MOTOR DE ASSOCIAÇÃO MASSIVA DE FOTOS (Por CPF/Matrícula, Nome ou Célula da Planilha)
document.getElementById('photoInput').addEventListener('change', function(e) {
    const files = e.target.files;
    let processed = 0;

    for (let file of files) {
        const fullFileName = file.name.toLowerCase().trim(); // ex: "10234567890.jpg"
        const nameWithoutExt = fullFileName.substring(0, fullFileName.lastIndexOf('.')).trim(); // ex: "10234567890"

        const reader = new FileReader();
        reader.onload = function(event) {
            const base64Data = event.target.result;
            
            // Alimenta o dicionário global indexando por todas as chaves possíveis de busca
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

// Mecanismo de busca inteligente para renderizar a imagem correta no cartão
function getEmployeePhoto(emp) {
    const keyMatricula = emp.matricula.toString().toLowerCase().trim();
    const keyNome = emp.nome.toLowerCase().trim();
    const keyFotoPlanilha = emp.foto_original ? emp.foto_original.toLowerCase().trim() : '';
    const keyFotoPlanilhaSemExt = keyFotoPlanilha.substring(0, keyFotoPlanilha.lastIndexOf('.')).trim();

    // Sequência de varredura prioritária
    if (uploadedPhotos[keyMatricula]) return uploadedPhotos[keyMatricula];
    if (uploadedPhotos[keyNome]) return uploadedPhotos[keyNome];
    if (keyFotoPlanilha && uploadedPhotos[keyFotoPlanilha]) return uploadedPhotos[keyFotoPlanilha];
    if (keyFotoPlanilhaSemExt && uploadedPhotos[keyFotoPlanilhaSemExt]) return uploadedPhotos[keyFotoPlanilhaSemExt];
    
    return null;
}

// 3. INCLUSÃO INDIVIDUAL (Inalterada)
document.getElementById('employeeForm').addEventListener('submit', function(e) {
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

function renderEmployeeList() {
    const listContainer = document.getElementById('employeeList');
    document.getElementById('empCount').innerText = employees.length;
    listContainer.innerHTML = '';
    
    employees.forEach(emp => {
        const item = document.createElement('div');
        item.className = 'employee-item';
        
        const fotoVinculada = getEmployeePhoto(emp) ? '📷 OK' : '⚠️ S/ Foto';
        item.innerHTML = `<div><strong>${emp.nome}</strong><br><small>ID: ${emp.matricula} | ${fotoVinculada}</small></div>`;
        
        item.onclick = () => {
            document.querySelectorAll('.employee-item').forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
            updatePreview(emp.id);
        };
        listContainer.appendChild(item);
    });
}

// 4. MÁSCARA PADRÃO DE GERAÇÃO (Frente e Verso Alinhadas à Imagem)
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
                        ${fotoDataUrl ? `<img src="${fotoDataUrl}">` : `<div class="photo-placeholder">FALTA CARREGAR FOTO: <br>${emp.matricula || emp.nome}</div>`}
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

function updatePreview(singleId = null) {
    const previewArea = document.getElementById('previewArea');
    previewArea.innerHTML = '';

    let listToRender = employees;
    if (singleId) {
        listToRender = employees.filter(e => e.id === singleId);
    }

    if (listToRender.length === 0) {
        previewArea.innerHTML = `<div class="no-print" style="color:#666; text-align:center; padding-top:100px; width:100%;">Nenhum cartão para exibir.</div>`;
        return;
    }

    listToRender.forEach(emp => {
        previewArea.innerHTML += createCardHTML(emp, 'front');
        previewArea.innerHTML += createCardHTML(emp, 'back');
    });
}

function printSelected() {
    const selected = document.querySelector('.employee-item.selected');
    if(!selected && employees.length > 0) {
        alert("Por favor, selecione um funcionário na lista lateral para imprimir individualmente.");
        return;
    }
    window.print();
}

function printAll() {
    if (employees.length === 0) {
        alert("A lista está vazia. Carregue uma planilha CSV primeiro.");
        return;
    }
    updatePreview(); 
    setTimeout(() => { window.print(); }, 300);
}
