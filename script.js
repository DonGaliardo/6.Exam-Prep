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
        
        // Update Chart
        metricsChart.data.labels = labels;
        metricsChart.data.datasets[0].data = customersData;
        metricsChart.data.datasets[1].data = profitData;
        metricsChart.update();

        // Update Summary
        const tUnit = timeUnit.value.toLowerCase();
        
        if (firstProfitable > -1) {
            summary.status.textContent = `Profitable in ${tUnit} #${firstProfitable}`;
            summary.status.style.color = '';
        } else {
            summary.status.textContent = 'Not profitable within this timeframe';
            summary.status.style.color = '#e03434';
        }

        summary.period.textContent = `At ${tUnit} #${p}:`;
        summary.customers.textContent = finalCustomers.toLocaleString();
        summary.revenue.textContent = formatCurrency(cumulativeRevenue);
        summary.expenses.textContent = formatCurrency(cumulativeExpenses);
        summary.profit.textContent = formatCurrency(finalProfit);

        // Avg Retention = 1 / Churn Rate
        let retention = vals.ccr > 0 ? (1 / vals.ccr).toFixed(2) : '∞';
        summary.retention.textContent = `${retention} ${tUnit}s`;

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

    // Init
    initChart();
    updateCalculator();
});