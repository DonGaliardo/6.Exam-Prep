document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const periodsInput = document.getElementById('periods');
    const timeUnit = document.getElementById('timeUnit');
    const inputs = {
        lcm: { slider: document.getElementById('lcm-slider'), input: document.getElementById('lcm-input') },
        rpc: { slider: document.getElementById('rpc-slider'), input: document.getElementById('rpc-input') },
        cgr: { slider: document.getElementById('cgr-slider'), input: document.getElementById('cgr-input') },
        arr: { slider: document.getElementById('arr-slider'), input: document.getElementById('arr-input') },
        ccr: { slider: document.getElementById('ccr-slider'), input: document.getElementById('ccr-input') },
        vc:  { slider: document.getElementById('vc-slider'),  input: document.getElementById('vc-input') },
        fc:  { slider: document.getElementById('fc-slider'),  input: document.getElementById('fc-input') },
        sc:  { slider: document.getElementById('sc-slider'),  input: document.getElementById('sc-input') }
    };

    const summary = {
        status: document.getElementById('profitability-status'),
        period: document.getElementById('summary-period'),
        customers: document.getElementById('summary-customers'),
        revenue: document.getElementById('summary-revenue'),
        expenses: document.getElementById('summary-expenses'),
        profit: document.getElementById('total-profit'),
        retention: document.getElementById('avg-retention'),
        roi: document.getElementById('roi')
    };

    let metricsChart;

    // Initialize Chart
    function initChart() {
        const ctx = document.getElementById('metricsChart').getContext('2d');
        metricsChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Customers',
                        type: 'bar',
                        data: [],
                        backgroundColor: '#3258a8',
                        order: 2,
                        yAxisID: 'y'
                    },
                    {
                        label: 'Profit',
                        type: 'line',
                        data: [],
                        borderColor: '#67a650',
                        backgroundColor: '#ffffff',
                        borderWidth: 3,
                        pointBackgroundColor: '#ffffff',
                        pointBorderColor: '#67a650',
                        pointBorderWidth: 2,
                        pointRadius: 4,
                        order: 1,
                        yAxisID: 'y1'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { display: false }
                    },
                    y: {
                        display: false,
                        position: 'left',
                        grid: { color: '#f0f0f0' }
                    },
                    y1: {
                        position: 'left',
                        grid: { color: '#f0f0f0' }
                    }
                }
            }
        });
    }

    // Format numbers
    function formatCurrency(num) {
        return '$' + num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    // Calculate and Update
    function updateCalculator() {
        const p = parseInt(periodsInput.value) || 12;
        const vals = {};
        for (let key in inputs) {
            vals[key] = parseFloat(inputs[key].input.value) || 0;
        }

        const labels = [];
        const customersData = [];
        const profitData = [];

        let currentCustomers = vals.lcm;
        let cumulativeRevenue = 0;
        let cumulativeExpenses = vals.sc; // starting cost

        let firstProfitable = -1;

        // Custom realistic compounding formula based on UI
        for (let i = 1; i <= p; i++) {
            labels.push(i);
            
            // Calculate growth
            if (i > 1) {
                // Growth and churn applied
                // This formula is an approximation to fit the visual curve
                currentCustomers = currentCustomers + (currentCustomers * vals.cgr) - (currentCustomers * vals.ccr);
            }
            
            // Calculate financials for this period
            let periodRev = currentCustomers * vals.rpc * vals.arr;
            let periodExp = vals.fc + (currentCustomers * vals.vc);
            let periodProfit = periodRev - periodExp;
            
            cumulativeRevenue += periodRev;
            cumulativeExpenses += periodExp;
            
            let cumulativeProfit = cumulativeRevenue - cumulativeExpenses;
            
            if (cumulativeProfit > 0 && firstProfitable === -1) {
                firstProfitable = i;
            }

            customersData.push(Math.round(currentCustomers));
            // Let's plot cumulative profit to match the ascending line in the screenshot
            profitData.push(cumulativeProfit);
        }

        const finalCustomers = Math.round(currentCustomers);
        const finalProfit = cumulativeRevenue - cumulativeExpenses;
        
        const currentLang = document.getElementById('languageSelect').value;
        const isBg = currentLang === 'bg';

        // Update Chart
        metricsChart.data.labels = labels;
        metricsChart.data.datasets[0].label = isBg ? 'Клиенти' : 'Customers';
        metricsChart.data.datasets[1].label = isBg ? 'Печалба' : 'Profit';
        metricsChart.data.datasets[0].data = customersData;
        metricsChart.data.datasets[1].data = profitData;
        metricsChart.update();

        // Update Summary
        const tUnit = timeUnit.value.toLowerCase();
        
        if (firstProfitable > -1) {
            if (isBg) {
                const bgUnit = tUnit === 'week' ? 'седмица' : 'месец';
                summary.status.textContent = `Печелившо през ${bgUnit} #${firstProfitable}`;
            } else {
                summary.status.textContent = `Profitable in ${tUnit} #${firstProfitable}`;
            }
            summary.status.style.color = '';
        } else {
            summary.status.textContent = isBg ? 'Не е печелившо в тази времева рамка' : 'Not profitable within this timeframe';
            summary.status.style.color = '#e03434';
        }

        if (isBg) {
            const bgUnit = tUnit === 'week' ? 'седмица' : 'месец';
            summary.period.textContent = `На ${bgUnit} #${p}:`;
        } else {
            summary.period.textContent = `At ${tUnit} #${p}:`;
        }
        
        summary.customers.textContent = finalCustomers.toLocaleString();
        summary.revenue.textContent = formatCurrency(cumulativeRevenue);
        summary.expenses.textContent = formatCurrency(cumulativeExpenses);
        summary.profit.textContent = formatCurrency(finalProfit);

        // Avg Retention = 1 / Churn Rate
        let retention = vals.ccr > 0 ? (1 / vals.ccr).toFixed(2) : '∞';
        if (isBg) {
            const retUnit = tUnit === 'week' ? 'седмици' : 'месеци';
            summary.retention.textContent = `${retention} ${retUnit}`;
        } else {
            summary.retention.textContent = `${retention} ${tUnit}s`;
        }

        // ROI = (Profit / Expenses) * 100
        let roi = cumulativeExpenses > 0 ? ((finalProfit / cumulativeExpenses) * 100).toFixed(2) : 0;
        summary.roi.textContent = `${roi}%`;
    }

    // Sync Slider and Input
    function setupSync(key) {
        const obj = inputs[key];
        obj.slider.addEventListener('input', (e) => {
            obj.input.value = e.target.value;
            updateCalculator();
        });
        obj.input.addEventListener('input', (e) => {
            obj.slider.value = e.target.value;
            updateCalculator();
        });
    }

    for (let key in inputs) {
        setupSync(key);
    }

    // Settings listeners
    periodsInput.addEventListener('input', updateCalculator);
    timeUnit.addEventListener('change', updateCalculator);

    // Language Translation
    const languageSelect = document.getElementById('languageSelect');
    
    const bgTranslations = {
        'RESULTSPREDICTOR': 'РЕЗУЛТАТИ-ПРЕДСКАЗАТЕЛ',
        'EMAIL CAMPAIGN': 'ИМЕЙЛ КАМПАНИЯ',
        'Time Unit': 'Единица време',
        'Week': 'Седмица',
        'Month': 'Месец',
        'Number of Periods': 'Брой периоди',
        'Currency': 'Валута',
        '$ USD': '$ Щатски долар',
        'Would you like to leverage a widget like this one in your campaigns?': 'Бихте ли искали да използвате подобен уиджет във вашите кампании?',
        'Widget like this are always valued by customers.': 'Подобни уиджети винаги се оценяват от клиентите.',
        'They are a great way to stimulate engagement and get more people to talk about your products.': 'Те са чудесен начин да стимулирате ангажираността и да накарате повече хора да говорят за вашите продукти.',
        "It's also a great way to generate leads.": 'Това също е чудесен начин за генериране на потенциални клиенти.',
        'Click here to learn more about how to get one.': 'Щракнете тук, за да научите повече как да получите такъв.',
        'Logo: Designed by ': 'Лого: Дизайн на ',
        'Metrics Over Time': 'Метрики във времето',
        'Profit': 'Печалба',
        'Customers': 'Клиенти',
        'Period': 'Период',
        'Revenue': 'Приходи',
        'Launching Customers': 'Начални клиенти',
        'Revenue Per Conversion': 'Приход за конверсия',
        'Customer Growth Rate': 'Темп на растеж на клиентите',
        'Average Response Rate': 'Среден процент на отговор',
        'Expenses': 'Разходи',
        'Customer Churn Rate': 'Процент на оттеглени клиенти',
        'Variable Cost': 'Променливи разходи',
        'Fixed Costs': 'Фиксирани разходи',
        'Starting Cost': 'Начални разходи',
        'Campaign Summary': 'Резюме на кампанията',
        'Total Profit': 'Обща печалба',
        'Average Retention': 'Средно задържане',
        'Return on Investment': 'Възвръщаемост на инвестициите',
        'Export Data': 'Експортиране на данни',
        'Download CSV': 'Изтегли CSV',
        'Load Data': 'Зареждане на данни',
        'Load CSV': 'Зареди CSV',
        "Let's connect": 'Свържете се с нас'
    };

    let originalTexts = new Map();

    function translateApp(lang) {
        if (originalTexts.size === 0) {
            document.querySelectorAll('h2, h3, h4, span, p, a, label, button, .chart-x-axis, option').forEach(el => {
                Array.from(el.childNodes).forEach(node => {
                    if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== '') {
                        originalTexts.set(node, node.textContent);
                    }
                });
            });
        }

        const dict = lang === 'bg' ? bgTranslations : {};
        
        for (let [node, originalText] of originalTexts.entries()) {
            let trimText = originalText.trim();
            // Skip placeholders or items we shouldn't translate
            if (trimText === '🇺🇸 English' || trimText === '🇧🇬 Български' || trimText === 'Freepik' || !isNaN(trimText)) continue;
            
            if (dict[trimText]) {
                node.textContent = originalText.replace(trimText, dict[trimText]);
            } else if (lang === 'en') {
                node.textContent = originalText;
            }
        }

        updateCalculator();
    }

    languageSelect.addEventListener('change', (e) => {
        translateApp(e.target.value);
    });

    // Init
    initChart();
    updateCalculator();
});