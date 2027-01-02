
const $ = s => document.querySelector(s);
const esc = s =>
    String(s ?? '').replace(
        /[&<>"]/g,
        c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;'
        }[c])
    );
const rs = n =>
    '₹' + Number(n).toLocaleString('en-IN');

const uid = () =>
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 6);

const CATS = [
    'Sightseeing',
    'Food',
    'Shopping',
    'Adventure',
    'Transport',
    'Hotel',
    'Other'
];

const CUR = [
    'INR',
    'USD',
    'EUR',
    'GBP',
    'JPY',
    'AUD',
    'CAD',
    'CHF',
    'CNY',
    'SGD',
    'THB'
];
const CC = {
    IN: 'INR',
    US: 'USD',
    GB: 'GBP',
    JP: 'JPY',
    AU: 'AUD',
    CA: 'CAD',
    CH: 'CHF',
    CN: 'CNY',
    SG: 'SGD',
    TH: 'THB',
    FR: 'EUR',
    DE: 'EUR',
    IT: 'EUR',
    ES: 'EUR',
    NL: 'EUR'
};


const newTrip = () => ({
    id: uid(),
    name: '',
    start: '',
    end: '',
    budget: 0,
    notes: '',
    acts: [],
    dest: null,
    created: new Date().toISOString()
});

let state = {
    trips: [],
    trip: newTrip(),
    dark: false,
    results: [],
    weather: null,
    editing: null
};

try {
    const s = JSON.parse(
        localStorage.getItem('tripwise')
    );

    if (
        s &&
        Array.isArray(s.trips) &&
        Array.isArray(s.trip?.acts)
    ) {
        Object.assign(state, {
            trips: s.trips,
            trip: s.trip,
            dark: !!s.dark
        });
    }

} catch {
    setTimeout(() =>
        toast('Saved data was damaged, starting fresh')
    );
}

const save = () => {
    const {
        trips,
        trip,
        dark
    } = state;

    try {
        localStorage.setItem(
            'tripwise',
            JSON.stringify({
                trips,
                trip,
                dark
            })
        );

    } catch {
        toast('Could not save in this browser');
    }
};


function toast(m) {
    const t = $('#toast');

    t.textContent = m;
    t.classList.add('on');

    clearTimeout(t.timer);

    t.timer = setTimeout(
        () => t.classList.remove('on'),
        2500
    );
}

async function api(url, signal) {
    const r = await fetch(url, { signal });

    if (!r.ok) {
        throw new Error(r.status);
    }

    return r.json();
}

const geo = async (name, signal) =>
    (
        await api(
            `https://geocoding-api.open-meteo.com/v1/search?count=6&name=${encodeURIComponent(name)}`,
            signal
        )
    ).results || [];

const forecast = p =>
    api(
        `https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}&timezone=auto&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset`
    );

const sky = c =>
    c === 0
        ? ['☀️', 'Clear']
        : c < 4
            ? ['⛅', 'Partly cloudy']
            : c < 50
                ? ['🌫️', 'Fog']
                : c < 70
                    ? ['🌧️', 'Rain']
                    : c < 80
                        ? ['❄️', 'Snow']
                        : c < 83
                            ? ['🌦️', 'Showers']
                            : c < 87
                                ? ['❄️', 'Snow showers']
                                : ['⛈️', 'Thunderstorm'];

const localTime = tz =>
    new Date().toLocaleString('en-IN', {
        timeZone: tz || 'UTC',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });


function flap(text) {
    const el = $('#flap');
    const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    clearInterval(el.timer);

    el.setAttribute('aria-label', text);

    const chars = [...text.toUpperCase()];
    let tick = 0;

    const draw = () => {
        el.innerHTML = chars
            .map((c, i) =>
                `<span aria-hidden="true">${
                    tick > i + 4
                        ? esc(c)
                        : A[Math.random() * 26 | 0]
                }</span>`
            )
            .join('');

        if (tick++ > chars.length + 4) {
            clearInterval(el.timer);
        }
    };

    el.timer = setInterval(draw, 70);

    draw();
}


let wait;
let ctrl;

$('#q').addEventListener('input', e => {
    clearTimeout(wait);

    ctrl?.abort();

    const q = e.target.value.trim();
    const list = $('#results');

    if (q.length < 2) {
        return list.innerHTML = q
            ? '<li><p>Type at least 2 letters</p></li>'
            : '';
    }

    wait = setTimeout(async () => {
        ctrl = new AbortController();

        list.innerHTML = '<li><p>Searching…</p></li>';

        try {
            state.results = await geo(q, ctrl.signal);

            list.innerHTML = state.results
                .map((r, i) =>
                    `<li>
                        <button
                            data-act="pick"
                            data-i="${i}"
                        >
                            <b>${esc(r.name)}</b>

                            <small>
                                ${esc(
                                    [
                                        r.admin1,
                                        r.country
                                    ]
                                        .filter(Boolean)
                                        .join(', ')
                                )}
                            </small>
                        </button>
                    </li>`
                )
                .join('') ||
                '<li><p>No places found. Check the spelling.</p></li>';

        } catch (err) {
            if (err.name !== 'AbortError') {
                list.innerHTML =
                    '<li><p class="err">Search failed. Type again to retry.</p></li>';
            }
        }

    }, 400);
});


async function loadDest() {
    const d = state.trip.dest;
    const box = $('#weather');

    flap(d ? d.name : 'Anywhere');

    $('#where').textContent = d
        ? [
            d.admin1,
            d.country,
            `${d.latitude.toFixed(2)}, ${d.longitude.toFixed(2)}`,
            d.timezone,
            d.population &&
                `Population ${d.population.toLocaleString()}`
        ]
            .filter(Boolean)
            .join(' | ')
        : 'Search a city above to see its weather and local time.';

    if (!d) {
        return box.innerHTML = '';
    }

    $('#fx').to.value = CC[d.country_code] || 'USD';

    box.innerHTML =
        '<div class="skel" aria-label="Loading weather"></div>';

    try {
        const w = await forecast(d);

        if (d !== state.trip.dest) {
            return;
        }

        const c = w.current;
        const x = w.daily;

        const [icon, label] = sky(c.weather_code);

        box.innerHTML = `
            <div class="now">

                <span class="sky">${icon}</span>

                <div>
                    <div class="big">
                        ${Math.round(c.temperature_2m)}°C
                    </div>

                    ${label}
                </div>

                <div class="facts">
                    ${
                        [
                            [
                                'Wind',
                                c.wind_speed_10m + ' km/h'
                            ],
                            [
                                'Humidity',
                                c.relative_humidity_2m + '%'
                            ],
                            [
                                'Rain chance',
                                (x.precipitation_probability_max[0] ?? '–') + '%'
                            ],
                            [
                                'Sunrise',
                                x.sunrise[0].slice(11)
                            ],
                            [
                                'Sunset',
                                x.sunset[0].slice(11)
                            ]
                        ]
                            .map(([k, v]) =>
                                `<div>
                                    <small>${k}</small>
                                    <b>${v}</b>
                                </div>`
                            )
                            .join('')
                    }
                </div>

            </div>

            <div class="week">
                ${
                    x.time
                        .map((day, i) =>
                            `<div style="--i:${i}">

                                ${new Date(day + 'T12:00').toLocaleDateString(
                                    'en',
                                    { weekday: 'short' }
                                )}

                                <b>
                                    ${sky(x.weather_code[i])[0]}
                                    ${Math.round(x.temperature_2m_max[i])}°
                                </b>

                                <small>
                                    Low ${Math.round(x.temperature_2m_min[i])}°
                                </small>

                                <small>
                                    ${sky(x.weather_code[i])[1]},
                                    rain ${x.precipitation_probability_max[i] ?? '–'}%
                                </small>

                            </div>`
                        )
                        .join('')
                }
            </div>
        `;

    } catch {
        if (d === state.trip.dest) {
            box.innerHTML =
                '<p class="note err">Weather could not be loaded. <button data-act="refresh">Try again</button></p>';
        }
    }
}


function renderPlan() {
    const t = state.trip;

    const spent = t.acts.reduce(
        (s, a) => s + a.cost,
        0
    );

    const pct = t.budget
        ? Math.round(spent / t.budget * 100)
        : 0;

    const days = new Set(
        t.acts.map(a => a.date)
    ).size;

    const byCat = CATS
        .map(c => [
            c,
            t.acts
                .filter(a => a.cat === c)
                .reduce((s, a) => s + a.cost, 0)
        ])
        .filter(x => x[1]);

    $('#money').innerHTML = `
        <b>
            ${rs(spent)} planned of ${rs(t.budget)}
        </b>

        (${pct}%, ${rs(t.budget - spent)} left,
        ${rs(days ? Math.round(spent / days) : 0)} a day)

        <div class="meter ${pct > 100 ? 'over' : ''}">
            <i style="width:${Math.min(pct, 100)}%"></i>
        </div>

        <small>
            ${byCat
                .map(([c, v]) => `${c} ${rs(v)}`)
                .join(', ')
            }
        </small>
    `;

    const list = t.acts
        .filter(a =>
            (
                !$('#fdate').value ||
                a.date === $('#fdate').value
            ) &&
            (
                !$('#fcat').value ||
                a.cat === $('#fcat').value
            )
        )
        .sort((a, b) =>
            (a.date + a.from).localeCompare(b.date + b.from)
        );

    const groups = list.reduce(
        (g, a) => (
            (g[a.date] ||= []).push(a),
            g
        ),
        {}
    );

    $('#days').innerHTML = Object.entries(groups)
        .map(([date, acts]) =>
            `<h3>
                ${new Date(date + 'T12:00').toDateString()}

                <small>
                    ${acts.length} planned,
                    ${rs(acts.reduce((s, a) => s + a.cost, 0))}
                </small>
            </h3>`

            +

            acts
                .map(a =>
                    `<article class="item">

                        <b>${a.from}–${a.to}</b>

                        <div>
                            <b>${esc(a.title)}</b>

                            <small>
                                ${esc(a.place)}
                                (${a.cat})
                                ${rs(a.cost)}
                            </small>

                            <small>${esc(a.note)}</small>
                        </div>

                        <button
                            data-act="edit"
                            data-id="${a.id}"
                        >
                            Edit
                        </button>

                        <button
                            data-act="del"
                            data-id="${a.id}"
                        >
                            Delete
                        </button>

                    </article>`
                )
                .join('')
        )
        .join('') ||
        '<p class="note">No activities here yet. Add one or clear the filters.</p>';
}


function renderTrips() {
    $('#trips').innerHTML = state.trips
        .map(t =>
            `<article class="item">

                <div>
                    <b>${esc(t.name)}</b>

                    <small>
                        ${esc(t.dest?.name || 'No city')}
                        | ${t.start} to ${t.end}
                        | ${t.acts.length} activities
                    </small>
                </div>

                ${
                    ['open', 'copy', 'remove']
                        .map(a =>
                            `<button
                                data-act="${a}"
                                data-id="${t.id}"
                            >
                                ${
                                    {
                                        open: 'Open',
                                        copy: 'Duplicate',
                                        remove: 'Delete'
                                    }[a]
                                }
                            </button>`
                        )
                        .join('')
                }

            </article>`
        )
        .join('') ||
        '<p class="note">No saved trips. Name one in Itinerary and save it.</p>';
}


function fillTrip() {
    const f = $('#trip');

    ['name', 'start', 'end', 'budget', 'notes']
        .forEach(k =>
            f.elements[k].value = state.trip[k] || ''
        );

    renderPlan();
}

function show(v) {
    document
        .querySelectorAll('.view, nav button')
        .forEach(el =>
            el.classList.toggle(
                'on',
                el.id === v || el.dataset.view === v
            )
        );
}


const actions = {

    pick: b => {
        state.trip.dest = state.results[b.dataset.i];

        save();

        $('#results').innerHTML = '';
        $('#q').value = '';

        show('dash');

        loadDest();
    },

    refresh: () => loadDest(),

    theme: () => {
        state.dark =
            document.documentElement.classList.toggle('dark');

        save();
    },

    add: () => {
        state.editing = null;

        $('#act').reset();
        $('#act .err').textContent = '';

        $('#modal').showModal();
    },

    edit: b => {
        actions.add();

        const a = state.trip.acts.find(
            a => a.id === b.dataset.id
        );

        const f = $('#act');

        state.editing = a.id;

        Object.keys(a).forEach(k =>
            k !== 'id' &&
            (f.elements[k].value = a[k])
        );
    },

    close: () => $('#modal').close(),

    del: b => {
        b.closest('.item').classList.add('gone');

        setTimeout(() => {
            state.trip.acts = state.trip.acts.filter(
                a => a.id !== b.dataset.id
            );

            save();

            renderPlan();

            toast('Activity deleted');

        }, 300);
    },

    new: () => {
        state.trip = newTrip();

        save();

        fillTrip();
        loadDest();
    },

    open: b => {
        state.trip = structuredClone(
            state.trips.find(t => t.id === b.dataset.id)
        );

        save();

        fillTrip();
        loadDest();

        show('plan');
    },

    copy: b => {
        const t = state.trips.find(
            t => t.id === b.dataset.id
        );

        state.trips.push({
            ...structuredClone(t),
            id: uid(),
            name: t.name + ' copy'
        });

        save();

        renderTrips();
    },

    remove: b => {
        if (!confirm('Delete this trip?')) {
            return;
        }

        state.trips = state.trips.filter(
            t => t.id !== b.dataset.id
        );

        save();

        renderTrips();
    }
};


document.addEventListener('click', e => {
    const b = e.target.closest('button');

    if (!b) {
        return;
    }

    if (b.dataset.view) {
        show(b.dataset.view);
    }

    actions[b.dataset.act]?.(b);
});


const submits = {

    trip(f, d) {
        if (!d.name.trim() || !d.start || !d.end) {
            return toast(
                'Add a name, start date and end date'
            );
        }

        if (d.end < d.start) {
            return toast('End date is before start date');
        }

        if (!(+d.budget > 0)) {
            return toast('Budget must be above zero');
        }

        Object.assign(state.trip, d, {
            budget: +d.budget
        });

        const i = state.trips.findIndex(
            t => t.id === state.trip.id
        );

        state.trips[
            i < 0 ? state.trips.length : i
        ] = structuredClone(state.trip);

        save();

        renderPlan();
        renderTrips();

        toast('Trip saved');
    },

    act(f, d) {
        const err = m =>
            f.querySelector('.err').textContent = m;

        if (
            !d.title.trim() ||
            !d.place.trim() ||
            !d.date ||
            !d.from ||
            !d.to
        ) {
            return err(
                'Fill title, location, date and both times.'
            );
        }

        if (d.to <= d.from) {
            return err(
                'End time must be after start time.'
            );
        }

        if (+d.cost < 0) {
            return err('Cost cannot be negative.');
        }

        const clash = state.trip.acts.find(
            a =>
                a.id !== state.editing &&
                a.date === d.date &&
                d.from < a.to &&
                d.to > a.from
        );

        if (clash) {
            return err(
                `Overlaps with ${clash.title} (${clash.from}–${clash.to}). Change the time.`
            );
        }

        const a = {
            ...d,
            cost: +d.cost,
            id: state.editing || uid()
        };

        state.trip.acts = [
            ...state.trip.acts.filter(x => x.id !== a.id),
            a
        ];

        save();

        renderPlan();

        $('#modal').close();

        toast('Activity saved');
    },

    async fx(f, d) {
        const out = f.querySelector('output');
        const btn = f.querySelector('button');

        if (!(+d.amount > 0)) {
            return out.textContent =
                'Enter an amount above zero.';
        }

        if (d.from === d.to) {
            return out.textContent =
                'Pick two different currencies.';
        }

        btn.disabled = true;

        out.textContent = 'Converting…';

        try {
            const r = await api(
                `https://api.frankfurter.dev/v1/latest?base=${d.from}&symbols=${d.to}`
            );

            const rate = r.rates[d.to];

            out.innerHTML = `
                ${(d.amount * rate).toLocaleString(
                    'en-IN',
                    { maximumFractionDigits: 2 }
                )}

                ${d.to}

                <small>
                    1 ${d.from} = ${rate} ${d.to},
                    updated ${r.date}
                </small>
            `;

        } catch {
            out.textContent =
                'Conversion failed. Press Convert to retry.';
        }

        btn.disabled = false;
    },

    async cmp(f, d) {
        const box = $('#versus');

        const names = [
            d.a.trim(),
            d.b.trim()
        ];

        if (names.some(n => n.length < 2)) {
            return box.innerHTML =
                '<p class="note err">Enter two city names.</p>';
        }

        box.innerHTML = '<div class="skel"></div>';

        const res = await Promise.allSettled(
            names.map(async n => {
                const [p] = await geo(n);

                if (!p) {
                    throw new Error('not found');
                }

                const w = await forecast(p);
                const cur = CC[p.country_code];

                const money = !cur
                    ? 'Not available'
                    : cur === 'INR'
                        ? 'INR'
                        : await api(
                            `https://api.frankfurter.dev/v1/latest?base=INR&symbols=${cur}`
                        )
                            .then(
                                r =>
                                    `₹1000 = ${(r.rates[cur] * 1000).toFixed(2)} ${cur}`
                            )
                            .catch(() => 'Rate failed');

                const x = w.daily;

                const range =
                    `${Math.round(Math.min(...x.temperature_2m_min))}° to ${Math.round(Math.max(...x.temperature_2m_max))}°`;

                return [
                    `${p.name}, ${p.country}`,
                    w.current.temperature_2m + '°C',
                    sky(w.current.weather_code).join(' '),
                    (x.precipitation_probability_max[0] ?? '–') + '%',
                    range,
                    p.timezone,
                    localTime(p.timezone),
                    `${p.latitude.toFixed(2)}, ${p.longitude.toFixed(2)}`,
                    money
                ];
            })
        );

        const rows = [
            'City',
            'Now',
            'Condition',
            'Rain chance',
            '7-day range',
            'Timezone',
            'Local time',
            'Coordinates',
            'Currency'
        ];

        box.innerHTML = `
            <div style="overflow-x:auto">

                <table>
                    ${
                        rows
                            .map((k, i) =>
                                `<tr>

                                    <th>${k}</th>

                                    ${
                                        res
                                            .map((r, n) =>
                                                `<td>
                                                    ${
                                                        r.status === 'fulfilled'
                                                            ? esc(r.value[i])
                                                            : i
                                                                ? '–'
                                                                : `<span class="err">Could not load ${esc(names[n])}. Press Compare to retry.</span>`
                                                    }
                                                </td>`
                                            )
                                            .join('')
                                    }

                                </tr>`
                            )
                            .join('')
                    }
                </table>

            </div>
        `;
    }
};


document.addEventListener('submit', e => {
    e.preventDefault();

    submits[e.target.id]?.(
        e.target,
        Object.fromEntries(
            new FormData(e.target)
        )
    );
});


['#fdate', '#fcat'].forEach(s =>
    $(s).addEventListener('change', renderPlan)
);

document.addEventListener('keydown', e =>
    e.key === 'Escape' &&
    ($('#results').innerHTML = '')
);


const opts = a =>
    a.map(x => `<option>${x}</option>`).join('');

$('#fcat').innerHTML =
    '<option value="">All categories</option>' +
    opts(CATS);

$('#act').cat.innerHTML = opts(CATS);

$('#fx').from.innerHTML =
    $('#fx').to.innerHTML = opts(CUR);

$('#fx').to.value = 'USD';

document.documentElement.classList.toggle(
    'dark',
    state.dark
);

setInterval(
    () =>
        $('#clock').textContent =
            state.trip.dest
                ? localTime(state.trip.dest.timezone)
                : '',
    1000
);
fillTrip();
renderTrips();
loadDest();
