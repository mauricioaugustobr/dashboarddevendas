const STORAGE_KEY = 'sales_dashboard_data';
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

let sales = [];
let editingId = null;

function loadData() {
    try {
        sales = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
        sales = [];
    }
    if (sales.length === 0) {
        sales = generateSampleData();
        saveData();
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sales));
}

function generateSampleData() {
    const clients = ['Maria Silva', 'João Oliveira', 'Ana Costa', 'Pedro Santos', 'Lucia Rocha'];
    const products = ['Consultoria mensal', 'Treinamento equipe', 'Produto A', 'Serviço de suporte', 'Licença software'];
    const categories = ['Serviços', 'Produtos', 'Consultorias', 'Treinamentos', 'Outros'];
    const statuses = ['Pago', 'Pago', 'Pago', 'Pendente', 'Cancelado'];
    const data = [];
    for (let i = 0; i < 15; i++) {
        const m = String(Math.floor(Math.random() * 5) + 1).padStart(2, '0');
        const d = String(Math.floor(Math.random() * 28) + 1).padStart(2, '0');
        data.push({
            id: Date.now() + i,
            date: `2025-${m}-${d}`,
            client: clients[Math.floor(Math.random() * clients.length)],
            product: products[Math.floor(Math.random() * products.length)],
            category: categories[Math.floor(Math.random() * categories.length)],
            value: Math.round((Math.random() * 4500 + 500) * 100) / 100,
            status: statuses[Math.floor(Math.random() * statuses.length)]
        });
    }
    return data;
}

function formatCurrency(v) {
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(s) {
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
}

function updateKPIs() {
    const paid = sales.filter(s => s.status !== 'Cancelado');
    const total = paid.reduce((a, s) => a + s.value, 0);
    document.getElementById('kpi-total').textContent = formatCurrency(total);
    document.getElementById('kpi-count').textContent = paid.length;
    document.getElementById('kpi-avg').textContent = paid.length ? formatCurrency(total / paid.length) : 'R$ 0,00';

    const byMonth = {};
    paid.forEach(s => {
        const key = s.date.substring(0, 7);
        byMonth[key] = (byMonth[key] || 0) + s.value;
    });
    const best = Object.entries(byMonth).sort((a, b) => b[1] - a[1])[0];
    if (best) {
        const [y, m] = best[0].split('-');
        document.getElementById('kpi-best').textContent = `${MONTHS[+m - 1]}/${y}`;
    } else {
        document.getElementById('kpi-best').textContent = '—';
    }
}

function renderCharts() {
    const year = document.getElementById('chart-year').value;
    renderBarChart(year);
    renderPieChart();
}

function renderBarChart(year) {
    const totals = Array(12).fill(0);
    sales.filter(s => s.status !== 'Cancelado' && s.date.startsWith(year)).forEach(s => {
        const m = parseInt(s.date.split('-')[1]) - 1;
        totals[m] += s.value;
    });

    const max = Math.max(...totals, 1);
    const steps = 5;
    const stepVal = Math.ceil(max / steps / 100) * 100 || 100;

    const yAxis = document.getElementById('y-axis');
    yAxis.innerHTML = '';
    for (let i = steps; i >= 0; i--) {
        const el = document.createElement('span');
        el.textContent = i === 0 ? '0' : `${(stepVal * i / 1000).toFixed(0)}k`;
        yAxis.appendChild(el);
    }

    const chart = document.getElementById('bar-chart');
    const labels = document.getElementById('bar-labels');
    chart.innerHTML = '';
    labels.innerHTML = '';

    totals.forEach((val, i) => {
        const pct = (val / (stepVal * steps)) * 100;

        const wrap = document.createElement('div');
        wrap.className = 'bar-wrap';

        const bar = document.createElement('div');
        bar.className = 'bar-inner';
        bar.style.height = pct + '%';
        bar.style.backgroundColor = val > 0 ? '#3b82f6' : '#e2e8f0';
        bar.style.minHeight = val > 0 ? '4px' : '0';

        const tooltip = document.createElement('div');
        tooltip.className = 'bar-tooltip';
        tooltip.textContent = formatCurrency(val);

        wrap.appendChild(tooltip);
        wrap.appendChild(bar);
        chart.appendChild(wrap);

        const label = document.createElement('span');
        label.textContent = MONTHS[i];
        labels.appendChild(label);
    });
}

function renderPieChart() {
    const categories = {};
    sales.filter(s => s.status !== 'Cancelado').forEach(s => {
        categories[s.category] = (categories[s.category] || 0) + s.value;
    });

    const total = Object.values(categories).reduce((a, b) => a + b, 0);
    const sorted = Object.entries(categories).sort((a, b) => b[1] - a[1]);

    const pie = document.getElementById('pie-chart');
    const legend = document.getElementById('legend');

    if (total === 0) {
        pie.style.background = '#e2e8f0';
        legend.innerHTML = '<span style="color:#94a3b8;font-size:13px">Sem dados</span>';
        return;
    }

    let gradient = '';
    let acc = 0;
    sorted.forEach(([, v], i) => {
        const pct = (v / total) * 100;
        const color = COLORS[i % COLORS.length];
        gradient += `${color} ${acc.toFixed(1)}% ${(acc + pct).toFixed(1)}%,`;
        acc += pct;
    });
    pie.style.background = `conic-gradient(${gradient.slice(0, -1)})`;

    legend.innerHTML = sorted.map(([cat, v], i) => `
        <div class="legend-item">
            <div class="legend-left">
                <div class="legend-color" style="background:${COLORS[i % COLORS.length]}"></div>
                <span>${cat}</span>
            </div>
            <span class="legend-pct">${((v / total) * 100).toFixed(0)}%</span>
        </div>
    `).join('');
}

function renderTable() {
    const search = document.getElementById('search').value.toLowerCase();
    const catFilter = document.getElementById('filter-category').value;

    const filtered = sales.filter(s => {
        const matchSearch = !search ||
            s.client.toLowerCase().includes(search) ||
            s.product.toLowerCase().includes(search);
        const matchCat = !catFilter || s.category === catFilter;
        return matchSearch && matchCat;
    }).sort((a, b) => b.date.localeCompare(a.date));

    const tbody = document.getElementById('sales-table-body');
    const empty = document.getElementById('empty-state');

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        empty.style.display = 'flex';
        return;
    }

    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(s => `
        <tr>
            <td>${formatDate(s.date)}</td>
            <td>${s.client}</td>
            <td>${s.product || '—'}</td>
            <td>${s.category}</td>
            <td><strong>${formatCurrency(s.value)}</strong></td>
            <td><span class="status-badge status-${s.status}">${s.status}</span></td>
            <td><button class="btn-delete" onclick="deleteSale(${s.id})">Excluir</button></td>
        </tr>
    `).join('');
}

function updateCategoryFilter() {
    const cats = [...new Set(sales.map(s => s.category))].sort();
    const sel = document.getElementById('filter-category');
    const current = sel.value;
    sel.innerHTML = '<option value="">Todas as categorias</option>' +
        cats.map(c => `<option value="${c}"${c === current ? ' selected' : ''}>${c}</option>`).join('');
}

function refreshAll() {
    updateKPIs();
    renderCharts();
    updateCategoryFilter();
    renderTable();
}

function openModal() {
    editingId = null;
    document.getElementById('modal-title').textContent = 'Nova Venda';
    document.getElementById('sale-form').reset();
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('f-date').value = today;
    document.getElementById('modal').classList.add('open');
}

function closeModal() {
    document.getElementById('modal').classList.remove('open');
}

function closeOnOverlay(e) {
    if (e.target === document.getElementById('modal')) closeModal();
}

function saveSale(e) {
    e.preventDefault();
    const sale = {
        id: editingId || Date.now(),
        date: document.getElementById('f-date').value,
        client: document.getElementById('f-client').value.trim(),
        product: document.getElementById('f-product').value.trim(),
        category: document.getElementById('f-category').value,
        value: parseFloat(document.getElementById('f-value').value),
        status: document.getElementById('f-status').value
    };

    if (editingId) {
        const idx = sales.findIndex(s => s.id === editingId);
        if (idx !== -1) sales[idx] = sale;
    } else {
        sales.push(sale);
    }

    saveData();
    closeModal();
    refreshAll();
}

function deleteSale(id) {
    if (!confirm('Excluir esta venda?')) return;
    sales = sales.filter(s => s.id !== id);
    saveData();
    refreshAll();
}

document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
});

loadData();
refreshAll();
