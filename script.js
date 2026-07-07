const EXCHANGES = [
    { name: 'Binance', pair: 'PAXG/USDT' },
    { name: 'Bybit', pair: 'XAUT/USDT' },
    { name: 'Coinbase', pair: 'PAXG/USDT' },
    { name: 'Kraken', pair: 'XAUT/USDT' },
    { name: 'Gate.io', pair: 'XAU/USDT' },
    { name: 'Hyperliquid', pair: 'XAU-PERP' }
];

let globalBuyPressure = 50; // 0 to 100
let basePrice = 2410.50;
let exchangeData = {};

// Initialize Exchange Data
EXCHANGES.forEach(ex => {
    exchangeData[ex.name] = {
        buyPercent: 50,
        volume: (Math.random() * 50 + 10).toFixed(1) + 'M'
    };
});

// DOM Elements
const exchangeGrid = document.getElementById('exchange-grid');
const whaleFeed = document.getElementById('whale-feed');
const predictionFill = document.getElementById('prediction-fill');
const predictionText = document.getElementById('prediction-text');
const predictionPercent = document.getElementById('prediction-percent');
const momentumText = document.getElementById('momentum-text');
const paxgPriceEl = document.getElementById('paxg-price');
const xauPriceEl = document.getElementById('xau-price');
const globalVolEl = document.getElementById('global-vol');

function init() {
    renderExchanges();
    
    // Simulate real-time updates
    setInterval(updateMarketData, 2000);
    setInterval(simulateWhaleOrder, 3500);
}

function renderExchanges() {
    exchangeGrid.innerHTML = '';
    EXCHANGES.forEach(ex => {
        const data = exchangeData[ex.name];
        const sellPercent = 100 - data.buyPercent;
        
        const row = document.createElement('div');
        row.className = 'exchange-row';
        row.innerHTML = `
            <div class="exchange-header">
                <span class="exchange-name">${ex.name} <span style="font-size: 0.7rem; color: #94a3b8; font-weight: normal; margin-left: 4px;">(${ex.pair})</span></span>
                <span class="exchange-vol">$${data.volume}</span>
            </div>
            <div class="order-flow-bar">
                <div class="order-flow-buy" style="width: ${data.buyPercent}%" id="bar-${ex.name}"></div>
            </div>
            <div class="flow-stats">
                <span class="buy-stat" id="buy-stat-${ex.name}">${data.buyPercent.toFixed(1)}% Buy</span>
                <span class="sell-stat" id="sell-stat-${ex.name}">${sellPercent.toFixed(1)}% Sell</span>
            </div>
        `;
        exchangeGrid.appendChild(row);
    });
}

function updateMarketData() {
    let totalBuy = 0;
    
    // Fetch real live price from Binance (PAXG/USDT) and Bybit (XAU/USDT)
    Promise.allSettled([
        fetch('https://api.binance.com/api/v3/ticker/price?symbol=PAXGUSDT').then(r => r.json()),
        fetch('https://api.bybit.com/v5/market/tickers?category=linear&symbol=XAUUSDT').then(r => r.json())
    ]).then(([paxgRes, xauRes]) => {
        let priceChange = 0;

        if (paxgRes.status === 'fulfilled' && paxgRes.value.price) {
            const livePrice = parseFloat(paxgRes.value.price);
            priceChange = livePrice - basePrice; // use paxg for momentum logic
            basePrice = livePrice;
            
            paxgPriceEl.innerText = `$${basePrice.toFixed(2)}`;
            if (priceChange > 0) paxgPriceEl.style.color = 'var(--buy-color)';
            else if (priceChange < 0) paxgPriceEl.style.color = 'var(--sell-color)';
            
            setTimeout(() => paxgPriceEl.style.color = 'var(--gold)', 500);
        }

        if (xauRes.status === 'fulfilled' && xauRes.value.retCode === 0 && xauRes.value.result.list.length > 0) {
            const liveXauPrice = parseFloat(xauRes.value.result.list[0].lastPrice);
            xauPriceEl.innerText = `$${liveXauPrice.toFixed(2)}`;
            xauPriceEl.style.color = 'var(--gold)';
        } else {
            // Fallback if fetch fails
            xauPriceEl.innerText = "N/A (Bybit)";
            xauPriceEl.style.color = 'var(--text-secondary)';
        }

        // Update each exchange
        EXCHANGES.forEach(ex => {
            let change = (Math.random() - 0.5) * 8; // Max 4% change per tick
            
            // Add momentum based on live price action
            if(priceChange > 1) change += 2;
            if(priceChange < -1) change -= 2;

            let newBuy = exchangeData[ex.name].buyPercent + change;
            newBuy = Math.max(10, Math.min(90, newBuy)); // Clamp between 10 and 90
            
            exchangeData[ex.name].buyPercent = newBuy;
            totalBuy += newBuy;

            // Update DOM
            const bar = document.getElementById(`bar-${ex.name}`);
            const buyStat = document.getElementById(`buy-stat-${ex.name}`);
            const sellStat = document.getElementById(`sell-stat-${ex.name}`);
            
            if (bar) {
                bar.style.width = `${newBuy}%`;
                buyStat.innerText = `${newBuy.toFixed(1)}% Buy`;
                sellStat.innerText = `${(100 - newBuy).toFixed(1)}% Sell`;
            }
        });

        globalBuyPressure = totalBuy / EXCHANGES.length;
        updatePredictionGauge();
    }).catch(err => console.error('Error fetching live prices:', err));
}

function updatePredictionGauge() {
    // Update gauge fill
    predictionFill.style.width = `${globalBuyPressure}%`;
    
    // Smooth color interpolation could be done, but CSS gradient handles it nicely.
    predictionPercent.innerText = `${globalBuyPressure.toFixed(1)}% BUY / ${(100 - globalBuyPressure).toFixed(1)}% SELL`;

    if (globalBuyPressure > 65) {
        predictionText.innerText = "STRONG BUY";
        predictionText.style.color = 'var(--buy-color)';
        momentumText.innerHTML = `<span class="buy">Upward Pressure Detected</span>`;
    } else if (globalBuyPressure > 53) {
        predictionText.innerText = "BUY";
        predictionText.style.color = 'var(--buy-color)';
        momentumText.innerHTML = `<span class="buy">Slight Bullish Divergence</span>`;
    } else if (globalBuyPressure < 35) {
        predictionText.innerText = "STRONG SELL";
        predictionText.style.color = 'var(--sell-color)';
        momentumText.innerHTML = `<span class="sell">Downward Pressure Detected</span>`;
    } else if (globalBuyPressure < 47) {
        predictionText.innerText = "SELL";
        predictionText.style.color = 'var(--sell-color)';
        momentumText.innerHTML = `<span class="sell">Slight Bearish Divergence</span>`;
    } else {
        predictionText.innerText = "NEUTRAL";
        predictionText.style.color = 'var(--text-primary)';
        momentumText.innerHTML = `<span class="neutral">Choppy / Accumulation</span>`;
    }
}

function simulateWhaleOrder() {
    const isBuy = Math.random() > (1 - (globalBuyPressure / 100)); // Bias towards global pressure
    const exchange = EXCHANGES[Math.floor(Math.random() * EXCHANGES.length)];
    const amount = (Math.random() * 50 + 10).toFixed(2); // 10 to 60 oz equivalent
    
    const item = document.createElement('div');
    item.className = `whale-item ${isBuy ? 'buy' : 'sell'}`;
    
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' });
    
    item.innerHTML = `
        <div style="display: flex; align-items: center; gap: 12px;">
            <div style="width: 8px; height: 8px; border-radius: 50%; background: ${isBuy ? 'var(--buy-color)' : 'var(--sell-color)'}"></div>
            <div>
                <div style="font-weight: 600; font-size: 0.9rem;">${isBuy ? 'MARKET BUY' : 'MARKET SELL'}</div>
                <div class="whale-amount">${amount} ${exchange.pair.split('/')[0]}</div>
            </div>
        </div>
        <div class="whale-details">
            <span class="whale-exchange">${exchange.name}</span>
            <span class="whale-time">${time}</span>
        </div>
    `;
    
    whaleFeed.insertBefore(item, whaleFeed.firstChild);
    
    // Keep max 20 items
    if (whaleFeed.children.length > 20) {
        whaleFeed.removeChild(whaleFeed.lastChild);
    }
}

// Start
init();
