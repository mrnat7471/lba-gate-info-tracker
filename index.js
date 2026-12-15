const axios = require('axios');
const { setIntervalAsync } = require('set-interval-async/dynamic');
const fs = require('fs');
const path = require('path');

const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

if (!webhookUrl) {
  console.error('Set DISCORD_WEBHOOK_URL before starting the tracker.');
  process.exit(1);
}
const FETCH_INTERVAL = 30000;
const POST_DELAY_MS = 2000;
const CACHE_FILE = path.join(__dirname, 'status_cache.json');

let sentStatusCache = {};

// Load cache from file if it exists
if (fs.existsSync(CACHE_FILE)) {
    try {
        sentStatusCache = JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'));
    } catch {
        sentStatusCache = {};
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function safeValue(value) {
    return value !== null && value !== undefined ? String(value) : 'N/A';
}

function saveCache() {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(sentStatusCache, null, 2));
}

async function postToDiscord(flight) {
    const {
        flight_ident,
        scheduled_time,
        airport_iata,
        airport_name,
        airline,
        message,
        status,
        gate
    } = flight;

    const embed = {
        title: `Flight ${safeValue(flight_ident)} Update`,
        fields: [
            { name: 'Scheduled Time', value: safeValue(scheduled_time), inline: true },
            { name: 'Airport', value: `${safeValue(airport_name)} (${safeValue(airport_iata)})`, inline: true },
            { name: 'Airline', value: safeValue(airline), inline: true },
            { name: 'Message', value: safeValue(message), inline: true },
            { name: 'Status', value: safeValue(status), inline: true },
            { name: 'Gate', value: safeValue(gate), inline: true }
        ],
        timestamp: new Date().toISOString()
    };

    try {
        await axios.post(webhookUrl, { embeds: [embed] });
        await delay(POST_DELAY_MS);
    } catch (err) {
        console.error(`❌ Failed to post webhook for flight ${flight_ident}:`);
        if (err.response) {
            console.error('Status:', err.response.status);
            console.error('Data:', err.response.data);
        } else {
            console.error('Error:', err.message);
        }
    }
}

async function fetchAndCheckFlights() {
    try {
        const res = await axios.get('https://lba-flights.production.parallax.dev/departures');
        const flights = res.data;

        for (const flight of flights) {
            const { id, airline_iata, status } = flight;

            if (airline_iata === 'LS') continue;
            if (!status || status === 'CKO') continue;

            const cacheKey = `${id}-${status}`;
            if (sentStatusCache[cacheKey]) continue;

            sentStatusCache[cacheKey] = true;
            saveCache();
            await postToDiscord(flight);
        }
    } catch (err) {
        console.error('❌ Error fetching flights:', err.message);
    }
}

fetchAndCheckFlights()
setIntervalAsync(fetchAndCheckFlights, FETCH_INTERVAL);
