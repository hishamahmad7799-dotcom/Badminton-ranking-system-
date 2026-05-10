/**
 * Aligarh NetKnights - Badminton Rankings
 * State is managed using localStorage so changes persist across page reloads.
 */

const defaultPlayers = [
    { name: "Dr. Abdullah", played: 0, wins: 0, losses: 0 },
    { name: "Zeya", played: 0, wins: 0, losses: 0 },
    { name: "Mohsin", played: 0, wins: 0, losses: 0 },
    { name: "Abdullah Talib", played: 0, wins: 0, losses: 0 },
    { name: "Syed Taj", played: 0, wins: 0, losses: 0 },
    { name: "Rehan", played: 0, wins: 0, losses: 0 },
    { name: "Salman", played: 0, wins: 0, losses: 0 },
    { name: "Hisham", played: 0, wins: 0, losses: 0 },
    { name: "Hassan", played: 0, wins: 0, losses: 0 },
    { name: "Zeeshan", played: 0, wins: 0, losses: 0 },
    { name: "Zubair", played: 0, wins: 0, losses: 0 },
    { name: "Divakar", played: 0, wins: 0, losses: 0 },
    { name: "Madhur", played: 0, wins: 0, losses: 0 },
    { name: "Tausif", played: 0, wins: 0, losses: 0 }
];

// Generate all possible unique doubles teams
const defaultDoublesTeams = [];
for (let i = 0; i < defaultPlayers.length; i++) {
    for (let j = i + 1; j < defaultPlayers.length; j++) {
        defaultDoublesTeams.push({
            pairName: `${defaultPlayers[i].name} & ${defaultPlayers[j].name}`,
            player1: defaultPlayers[i].name,
            player2: defaultPlayers[j].name,
            played: 0,
            wins: 0,
            losses: 0
        });
    }
}

// Load from localStorage or use defaults
let players = JSON.parse(localStorage.getItem('badminton_players')) || JSON.parse(JSON.stringify(defaultPlayers));
let doublesTeams = JSON.parse(localStorage.getItem('badminton_doubles')) || JSON.parse(JSON.stringify(defaultDoublesTeams));

// --- MIGRATION: Remove 'bhai' and trim trailing spaces from existing saved names ---
const cleanName = (str) => str.replace(/\s*bhai\s*/gi, '').trim();

// De-duplicate players based on clean names
const uniquePlayersMap = new Map();
players.forEach(p => {
    p.name = cleanName(p.name);
    if (uniquePlayersMap.has(p.name)) {
        const existing = uniquePlayersMap.get(p.name);
        existing.played += p.played;
        existing.wins += p.wins;
        existing.losses += p.losses;
    } else {
        uniquePlayersMap.set(p.name, p);
    }
});
players = Array.from(uniquePlayersMap.values());

// De-duplicate doubles teams based on clean names
const uniqueTeamsMap = new Map();
doublesTeams.forEach(t => {
    t.player1 = cleanName(t.player1);
    t.player2 = cleanName(t.player2);
    t.pairName = `${t.player1} & ${t.player2}`;
    
    if (uniqueTeamsMap.has(t.pairName)) {
        const existing = uniqueTeamsMap.get(t.pairName);
        existing.played += t.played;
        existing.wins += t.wins;
        existing.losses += t.losses;
    } else {
        uniqueTeamsMap.set(t.pairName, t);
    }
});
doublesTeams = Array.from(uniqueTeamsMap.values());
// --- MIGRATION END ---

// Merge new players if any were added to defaultPlayers but missing from localStorage
defaultPlayers.forEach(dp => {
    if (!players.find(p => p.name === dp.name)) {
        players.push(JSON.parse(JSON.stringify(dp)));
    }
});

// Merge new doubles teams if any were added
defaultDoublesTeams.forEach(dt => {
    if (!doublesTeams.find(t => t.pairName === dt.pairName)) {
        doublesTeams.push(JSON.parse(JSON.stringify(dt)));
    }
});

// Save state to localStorage
function saveState() {
    localStorage.setItem('badminton_players', JSON.stringify(players));
    localStorage.setItem('badminton_doubles', JSON.stringify(doublesTeams));
}

/**
 * Point Calculation System
 */
const calculatePoints = (stats) => {
    return (stats.wins * 3); 
};

/**
 * Render Singles Leaderboard
 */
function renderLeaderboard() {
    const tbody = document.getElementById('leaderboard-body');
    tbody.innerHTML = '';

    const sortedPlayers = [...players].map(p => ({
        ...p,
        points: calculatePoints(p)
    })).sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        const aRatio = a.played > 0 ? a.wins / a.played : 0;
        const bRatio = b.played > 0 ? b.wins / b.played : 0;
        if (bRatio !== aRatio) return bRatio - aRatio;
        return b.played - a.played;
    });

    sortedPlayers.forEach((player, index) => {
        const rank = index + 1;
        const tr = document.createElement('tr');
        if (rank <= 3 && player.points > 0) tr.classList.add(`rank-${rank}`);
        tr.style.animationDelay = `${index * 0.05}s`;

        tr.innerHTML = `
            <td>#${rank}</td>
            <td><div class="player-name">${player.name}</div></td>
            <td>${player.played}</td>
            <td>${player.wins}</td>
            <td>${player.losses}</td>
            <td>${player.points}</td>
        `;
        tbody.appendChild(tr);
    });
}

/**
 * Render Doubles Leaderboard
 */
function renderDoublesLeaderboard(filterText = '') {
    const tbody = document.getElementById('doubles-leaderboard-body');
    if(!tbody) return; // safety check
    
    tbody.innerHTML = '';

    // Filter teams based on search input
    let filteredTeams = doublesTeams;
    if (filterText.trim() !== '') {
        const search = filterText.toLowerCase();
        filteredTeams = doublesTeams.filter(t => t.pairName.toLowerCase().includes(search));
    }

    const sortedTeams = [...filteredTeams].map(t => {
        const winRate = t.played > 0 ? ((t.wins / t.played) * 100).toFixed(1) : 0;
        return {
            ...t,
            points: calculatePoints(t),
            winRate: winRate
        };
    }).sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        const aRatio = a.played > 0 ? a.wins / a.played : 0;
        const bRatio = b.played > 0 ? b.wins / b.played : 0;
        if (bRatio !== aRatio) return bRatio - aRatio;
        return b.played - a.played;
    });

    if (sortedTeams.length === 0) {
        const tr = document.createElement('tr');
        tr.innerHTML = `<td colspan="7" style="text-align: center; color: var(--text-secondary); padding: 2rem;">No teams found with that name.</td>`;
        tbody.appendChild(tr);
        return;
    }

    sortedTeams.forEach((team, index) => {
        const rank = index + 1;
        const tr = document.createElement('tr');
        if (rank <= 3 && team.points > 0) tr.classList.add(`rank-${rank}`);
        
        // Use a smaller delay so large lists don't take forever to animate
        tr.style.animationDelay = `${Math.min(index * 0.02, 1)}s`; 

        tr.innerHTML = `
            <td>#${rank}</td>
            <td><div class="player-name">${team.pairName}</div></td>
            <td>${team.played}</td>
            <td>${team.wins}</td>
            <td>${team.losses}</td>
            <td>${team.points}</td>
            <td>${team.winRate}%</td>
        `;
        tbody.appendChild(tr);
    });
}

// Populate select dropdowns for Singles and Doubles Match form
function populateSelects() {
    const winnerSelect = document.getElementById('winner-select');
    const loserSelect = document.getElementById('loser-select');
    const doublesWinnerSelect = document.getElementById('doubles-winner-select');
    const doublesLoserSelect = document.getElementById('doubles-loser-select');
    
    winnerSelect.innerHTML = '<option value="" disabled selected>Select Winner</option>';
    loserSelect.innerHTML = '<option value="" disabled selected>Select Loser</option>';
    if (doublesWinnerSelect) doublesWinnerSelect.innerHTML = '<option value="" disabled selected>Select Winning Team</option>';
    if (doublesLoserSelect) doublesLoserSelect.innerHTML = '<option value="" disabled selected>Select Losing Team</option>';
    
    const sortedByName = [...players].sort((a, b) => a.name.localeCompare(b.name));
    sortedByName.forEach(p => {
        winnerSelect.innerHTML += `<option value="${p.name}">${p.name}</option>`;
        loserSelect.innerHTML += `<option value="${p.name}">${p.name}</option>`;
    });

    const sortedTeamsByName = [...doublesTeams].sort((a, b) => a.pairName.localeCompare(b.pairName));
    if (doublesWinnerSelect && doublesLoserSelect) {
        sortedTeamsByName.forEach(t => {
            doublesWinnerSelect.innerHTML += `<option value="${t.pairName}">${t.pairName}</option>`;
            doublesLoserSelect.innerHTML += `<option value="${t.pairName}">${t.pairName}</option>`;
        });
    }
}

// ==========================================
// Event Listeners
// ==========================================

// Doubles Search Filter
const searchInput = document.getElementById('team-search');
if(searchInput) {
    searchInput.addEventListener('input', (e) => {
        renderDoublesLeaderboard(e.target.value);
    });
}

// Form Tabs Logic
let currentMatchType = 'singles';
const tabSingles = document.getElementById('tab-singles');
const tabDoubles = document.getElementById('tab-doubles');
const singlesFields = document.getElementById('singles-fields');
const doublesFields = document.getElementById('doubles-fields');
const winnerSelect = document.getElementById('winner-select');
const loserSelect = document.getElementById('loser-select');
const doublesWinnerSelect = document.getElementById('doubles-winner-select');
const doublesLoserSelect = document.getElementById('doubles-loser-select');

if (tabSingles && tabDoubles) {
    tabSingles.addEventListener('click', () => {
        currentMatchType = 'singles';
        tabSingles.classList.add('active');
        tabDoubles.classList.remove('active');
        singlesFields.style.display = 'block';
        doublesFields.style.display = 'none';
        
        winnerSelect.required = true;
        loserSelect.required = true;
        doublesWinnerSelect.required = false;
        doublesLoserSelect.required = false;
    });

    tabDoubles.addEventListener('click', () => {
        currentMatchType = 'doubles';
        tabDoubles.classList.add('active');
        tabSingles.classList.remove('active');
        doublesFields.style.display = 'block';
        singlesFields.style.display = 'none';
        
        winnerSelect.required = false;
        loserSelect.required = false;
        doublesWinnerSelect.required = true;
        doublesLoserSelect.required = true;
    });
}

const matchForm = document.getElementById('match-form');
const resetBtn = document.getElementById('reset-btn');

matchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const adminPassword = document.getElementById('admin-password').value;
    if (adminPassword !== 'mohsin') {
        alert("Incorrect password! Only authorized users can update the rankings.");
        return;
    }
    
    if (currentMatchType === 'singles') {
        const winnerName = document.getElementById('winner-select').value;
        const loserName = document.getElementById('loser-select').value;
        
        if (winnerName === loserName) {
            alert("Winner and loser cannot be the same person!");
            return;
        }
        
        // Update stats
        players = players.map(p => {
            if (p.name === winnerName) {
                return { ...p, played: p.played + 1, wins: p.wins + 1 };
            }
            if (p.name === loserName) {
                return { ...p, played: p.played + 1, losses: p.losses + 1 };
            }
            return p;
        });
    } else {
        const winnerTeam = document.getElementById('doubles-winner-select').value;
        const loserTeam = document.getElementById('doubles-loser-select').value;
        
        if (winnerTeam === loserTeam) {
            alert("Winning team and losing team cannot be the same!");
            return;
        }
        
        // Update stats for doubles
        doublesTeams = doublesTeams.map(t => {
            if (t.pairName === winnerTeam) {
                return { ...t, played: t.played + 1, wins: t.wins + 1 };
            }
            if (t.pairName === loserTeam) {
                return { ...t, played: t.played + 1, losses: t.losses + 1 };
            }
            return t;
        });
    }
    
    saveState();
    renderLeaderboard();
    renderDoublesLeaderboard();
    
    matchForm.reset();
    document.getElementById('update-modal').classList.remove('show');
});

resetBtn.addEventListener('click', () => {
    const adminPassword = document.getElementById('admin-password').value;
    if (adminPassword !== 'mohsin') {
        alert("Incorrect password! Only authorized users can reset the rankings.");
        return;
    }
    
    if(confirm("Are you sure you want to reset all rankings (Singles & Doubles) to zero? This cannot be undone.")) {
        players = JSON.parse(JSON.stringify(defaultPlayers));
        doublesTeams = JSON.parse(JSON.stringify(defaultDoublesTeams));
        saveState();
        renderLeaderboard();
        renderDoublesLeaderboard();
        document.getElementById('update-modal').classList.remove('show');
    }
});

// Modal UI Logic
const modal = document.getElementById('update-modal');
const btn = document.getElementById('update-btn');
const closeBtn = document.querySelector('.close-btn');

btn.addEventListener('click', () => {
    populateSelects(); 
    modal.classList.add('show');
});

closeBtn.addEventListener('click', () => {
    modal.classList.remove('show');
});

window.addEventListener('click', (event) => {
    if (event.target === modal) {
        modal.classList.remove('show');
    }
});

// Initialize app when DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
    renderLeaderboard();
    renderDoublesLeaderboard();
    populateSelects();
});
