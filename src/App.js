import React, { useState, useEffect } from 'react';
import { Upload, Plus, LogOut, Home, BarChart3, Settings, X, ChevronDown, Trophy, Users, Calendar, TrendingUp } from 'lucide-react';

// ===== PREMIUM DESIGN TOKENS =====
const COLORS = {
  // Regina Golf Club Green Palette
  primary: '#6B8E2F',        // Forest Green (main)
  primaryLight: '#A8C77A',   // Sage Green (accents)
  primaryDark: '#4A5D24',    // Deep Forest (dark)
  
  // Luxury Accents
  gold: '#D4A574',           // Champagne Gold
  goldLight: '#E8C9A0',      // Light Gold
  goldDark: '#9B7E52',       // Dark Gold
  
  // Neutrals
  white: '#FFFFFF',
  cream: '#FAFAF8',
  slate: {
    50: '#F8F7F6',
    100: '#F0EFED',
    200: '#E5E3E0',
    300: '#D4D1CC',
    600: '#5C5652',
    700: '#46403A',
    900: '#2A2520',
  }
};

const GolfScoringPremium = () => {
  // ===== STATE =====
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loginInput, setLoginInput] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('home');

  // Modals
  const [showNewRound, setShowNewRound] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [showScoreInput, setShowScoreInput] = useState(false);
  const [showNewTournament, setShowNewTournament] = useState(false);
  const [showNewTeeSheet, setShowNewTeeSheet] = useState(false);

  // Data
  const [players, setPlayers] = useState([
    { id: '1', name: 'Antonio', hcp: 8, email: 'antonio@golf.com', joinDate: '2024-01-01', isGuest: false, ghin: 'SAMPLE001', teeHandicaps: {}, preferredPartners: [], restrictedPartners: [] },
    { id: '2', name: 'Carlos', hcp: 15, email: 'carlos@golf.com', joinDate: '2024-01-01', isGuest: false, ghin: 'SAMPLE002', teeHandicaps: {}, preferredPartners: [], restrictedPartners: [] },
    { id: '3', name: 'Diego', hcp: 22, email: 'diego@golf.com', joinDate: '2024-01-01', isGuest: false, ghin: 'SAMPLE003', teeHandicaps: {}, preferredPartners: [], restrictedPartners: [] },
    { id: '4', name: 'Miguel', hcp: 5, email: 'miguel@golf.com', joinDate: '2024-01-01', isGuest: false, ghin: 'SAMPLE004', teeHandicaps: {}, preferredPartners: [], restrictedPartners: [] },
    { id: '5', name: 'Juan', hcp: 18, email: 'juan@golf.com', joinDate: '2024-01-01', isGuest: false, ghin: 'SAMPLE005', teeHandicaps: {}, preferredPartners: [], restrictedPartners: [] },
  ]);

  const [teeSheets, setTeeSheets] = useState([]);
  const [birdieCompetition, setBirdieCompetition] = useState([]);
  
  // Tee time configuration
  const TEE_TIME_OPTIONS = [
    '6:30 AM', '6:40 AM', '6:50 AM', '7:00 AM', '7:10 AM',
    '7:20 AM', '7:30 AM', '7:40 AM', '7:50 AM', '8:00 AM'
  ];
  
  const [useHole1, setUseHole1] = useState(true);
  const [useHole10, setUseHole10] = useState(false);
  const [startTimeHole1, setStartTimeHole1] = useState('6:30 AM');
  const [startTimeHole10, setStartTimeHole10] = useState('7:20 AM');

  const [rounds, setRounds] = useState([
    {
      id: '1',
      date: '2024-08-18',
      type: 'regular',
      isLive: true,
      scores: [
        { playerId: '1', name: 'Antonio', grossScore: 82, hcp: 8 },
        { playerId: '2', name: 'Carlos', grossScore: 95, hcp: 15 },
        { playerId: '3', name: 'Diego', grossScore: 105, hcp: 22 },
        { playerId: '4', name: 'Miguel', grossScore: 78, hcp: 5 },
      ]
    }
  ]);

  const [tournaments, setTournaments] = useState([]);
  const [currentRoundId, setCurrentRoundId] = useState(null);
  const [scoreInputData, setScoreInputData] = useState({ playerId: '', grossScore: '', tee: 'Amarillo', updatedHcp: '' });
  const [formData, setFormData] = useState({ name: '', hcp: '', email: '', isGuest: false, ghin: '' });
  const [newRoundType, setNewRoundType] = useState('regular');
  const [tournamentData, setTournamentData] = useState({ name: '', date: '' });
  const [editingPairingsFor, setEditingPairingsFor] = useState(null);

  const TEE_COLORS = ['Rojo', 'Amarillo', 'Blanco', 'Azul'];
  const COURSE_NAME = 'Summit Golf Club, Panama';

  // ===== AUTHENTICATION =====
  const handleLogin = () => {
    if (loginInput === 'master2024') {
      setIsAuthenticated(true);
      setCurrentUser('Master User');
      setLoginInput('');
    } else {
      alert('Invalid password');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    setActiveTab('home');
  };

  // ===== CALCULATIONS =====
  const calculateNetScore = (grossScore, hcp) => grossScore - hcp;

  const getFlightAssignment = (hcp) => {
    if (hcp < 12) return 'A';
    if (hcp <= 20) return 'B';
    return 'C';
  };

  // Returns the player's whole-number course handicap for the tee they played,
  // falling back to their general HCP if no tee-specific value has been set yet.
  const getEffectiveHcp = (player, tee) => {
    if (!player) return 0;
    if (player.teeHandicaps && player.teeHandicaps[tee] !== undefined && player.teeHandicaps[tee] !== null && player.teeHandicaps[tee] !== '') {
      return player.teeHandicaps[tee];
    }
    return player.hcp;
  };

  // ===== TEE TIME PAIRINGS =====
  // ===== CONSTRAINED GROUPING (respects preferred + restricted partners) =====
  const buildConstrainedGroups = (sortedPlayers) => {
    const remaining = [...sortedPlayers];
    const groups = [];

    const hasConflict = (group, candidate) => {
      return group.some(g =>
        (g.restrictedPartners || []).includes(candidate.id) ||
        (candidate.restrictedPartners || []).includes(g.id)
      );
    };

    while (remaining.length > 0) {
      const anchor = remaining.shift();
      const group = [anchor];

      // Step 1: try to pull in preferred partners of anyone currently in the group
      let addedPreferred = true;
      while (group.length < 4 && addedPreferred) {
        addedPreferred = false;
        for (const member of group) {
          const prefIds = member.preferredPartners || [];
          for (const prefId of prefIds) {
            const idx = remaining.findIndex(p => p.id === prefId);
            if (idx !== -1 && group.length < 4) {
              const candidate = remaining[idx];
              if (!hasConflict(group, candidate)) {
                group.push(candidate);
                remaining.splice(idx, 1);
                addedPreferred = true;
                break;
              }
            }
          }
          if (addedPreferred) break;
        }
      }

      // Step 2: fill remaining slots by handicap order, skipping restricted conflicts
      let i = 0;
      while (group.length < 4 && i < remaining.length) {
        const candidate = remaining[i];
        if (!hasConflict(group, candidate)) {
          group.push(candidate);
          remaining.splice(i, 1);
        } else {
          i++;
        }
      }

      // Step 3: edge case — if everyone left conflicts, fill anyway so no one is left out
      while (group.length < 4 && remaining.length > 0) {
        group.push(remaining.shift());
      }

      groups.push(group);
    }

    return groups;
  };

  const generateTeePairings = (selectedPlayerIds = null) => {
    // Use selected players or all registered players
    const playersToUse = selectedPlayerIds 
      ? players.filter(p => selectedPlayerIds.includes(p.id))
      : players;

    if (playersToUse.length === 0) {
      alert('No players selected');
      return;
    }

    // Validate that at least one hole is selected
    if (!useHole1 && !useHole10) {
      alert('Please select at least one starting hole (Hole 1 or Hole 10)');
      return;
    }

    // Sort by handicap
    const sorted = [...playersToUse].sort((a, b) => a.hcp - b.hcp);

    // Create foursomes, respecting preferred + restricted partner constraints
    const groups = buildConstrainedGroups(sorted);

    // Distribute groups across holes
    const groupsWithTimes = [];
    let hole1GroupCount = 0;
    let hole10GroupCount = 0;
    
    // Calculate how many groups per hole
    const totalGroups = groups.length;
    const hole1Groups = useHole1 && useHole10 ? Math.ceil(totalGroups / 2) : (useHole1 ? totalGroups : 0);
    const hole10Groups = useHole10 ? totalGroups - hole1Groups : 0;

    groups.forEach((group, idx) => {
      let hole, startTime, groupNum;
      
      if (idx < hole1Groups) {
        // Assign to Hole 1
        hole = '1';
        startTime = startTimeHole1;
        groupNum = hole1GroupCount++;
      } else {
        // Assign to Hole 10
        hole = '10';
        startTime = startTimeHole10;
        groupNum = hole10GroupCount++;
      }

      const timeIndex = TEE_TIME_OPTIONS.indexOf(startTime);
      const adjustedTimeIndex = (timeIndex + groupNum) % TEE_TIME_OPTIONS.length;
      const teeTime = TEE_TIME_OPTIONS[adjustedTimeIndex];

      groupsWithTimes.push({
        groupNumber: idx + 1,
        hole: hole,
        teeTime: teeTime,
        players: group,
        pairingType: group.length === 4 ? 'Foursome' : `${group.length} Players`
      });
    });

    // Sort by hole, then by tee time
    groupsWithTimes.sort((a, b) => {
      if (a.hole !== b.hole) return a.hole - b.hole;
      return TEE_TIME_OPTIONS.indexOf(a.teeTime) - TEE_TIME_OPTIONS.indexOf(b.teeTime);
    });

    // Create tee sheet
    const newTeeSheet = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      totalPlayers: playersToUse.length,
      holesUsed: [useHole1 ? '1' : null, useHole10 ? '10' : null].filter(Boolean),
      startTimes: {
        hole1: useHole1 ? startTimeHole1 : null,
        hole10: useHole10 ? startTimeHole10 : null
      },
      groups: groupsWithTimes,
      createdAt: new Date().toLocaleString()
    };

    setTeeSheets([newTeeSheet, ...teeSheets]);
    setShowNewTeeSheet(false);
    
    const holesText = newTeeSheet.holesUsed.map(h => `Hole ${h}`).join(' + ');
    const groupsPerHole = hole1Groups > 0 && hole10Groups > 0 
      ? `${hole1Groups} groups from Hole 1, ${hole10Groups} groups from Hole 10`
      : `${totalGroups} groups`;
    
    alert(`✅ Tee sheet created!\n${groupsPerHole}\n${holesText}\n${playersToUse.length} total players`);
  };

  const getRoundResults = (round) => {
    if (round.scores.length === 0) return null;

    const scoresWithNet = round.scores.map(s => ({
      ...s,
      net: calculateNetScore(s.grossScore, s.hcp),
      flight: getFlightAssignment(s.hcp)
    }));

    return {
      topGross: [...scoresWithNet].sort((a, b) => a.grossScore - b.grossScore)[0],
      topNet: [...scoresWithNet].sort((a, b) => a.net - b.net)[0],
      tanga: [...scoresWithNet].sort((a, b) => b.net - a.net)[0],
      all: scoresWithNet
    };
  };

  const getPlayerStats = (playerId) => {
    const playerRounds = rounds.filter(r => r.scores.some(s => s.playerId === playerId));
    if (playerRounds.length === 0) {
      return { roundsPlayed: 0, avgGross: 0, bestGross: 0, wins: 0, tangas: 0 };
    }

    const playerScores = playerRounds.flatMap(r => r.scores.filter(s => s.playerId === playerId));
    const grossScores = playerScores.map(s => s.grossScore);
    const player = players.find(p => p.id === playerId);

    let wins = 0, tangas = 0;
    playerRounds.forEach(round => {
      const results = getRoundResults(round);
      if (results) {
        if (results.topNet.playerId === playerId) wins++;
        if (results.tanga.playerId === playerId) tangas++;
      }
    });

    return {
      roundsPlayed: playerRounds.length,
      avgGross: (grossScores.reduce((a, b) => a + b, 0) / grossScores.length).toFixed(1),
      bestGross: Math.min(...grossScores),
      currentHcp: player.hcp,
      wins,
      tangas
    };
  };

  // ===== PLAYER MANAGEMENT =====
  const addPlayer = () => {
    if (!formData.name || formData.hcp === '') {
      alert('Name and HCP required');
      return;
    }
    const newPlayer = {
      id: Date.now().toString(),
      ...formData,
      hcp: parseFloat(formData.hcp),
      joinDate: new Date().toISOString().split('T')[0],
      teeHandicaps: {},
      preferredPartners: [],
      restrictedPartners: []
    };
    setPlayers([...players, newPlayer]);
    setFormData({ name: '', hcp: '', email: '', isGuest: false, ghin: '' });
    setShowAddPlayer(false);
  };

  const deletePlayer = (id) => {
    if (window.confirm('Delete player?')) {
      setPlayers(players.filter(p => p.id !== id));
    }
  };

  // ===== PAIRING PREFERENCES =====
  const togglePreferredPartner = (playerId, partnerId) => {
    setPlayers(players.map(p => {
      if (p.id !== playerId) return p;
      const current = p.preferredPartners || [];
      const isIn = current.includes(partnerId);
      return {
        ...p,
        preferredPartners: isIn ? current.filter(id => id !== partnerId) : [...current, partnerId],
        // A player can't be both preferred and restricted at once
        restrictedPartners: (p.restrictedPartners || []).filter(id => id !== partnerId)
      };
    }));
  };

  const toggleRestrictedPartner = (playerId, partnerId) => {
    setPlayers(players.map(p => {
      if (p.id !== playerId) return p;
      const current = p.restrictedPartners || [];
      const isIn = current.includes(partnerId);
      return {
        ...p,
        restrictedPartners: isIn ? current.filter(id => id !== partnerId) : [...current, partnerId],
        preferredPartners: (p.preferredPartners || []).filter(id => id !== partnerId)
      };
    }));
  };

  // ===== CSV IMPORT PLAYERS =====
  // Expected header: FirstName,LastName,GHIN,HCP,Email
  // Expected header: FirstName,LastName,GHIN,Email,Rojo,Amarillo,Blanco,Azul
  // The Rojo/Amarillo/Blanco/Azul columns are each player's whole-number
  // course handicap at Summit for that tee. Leave a cell blank (or "NA"/"NH")
  // if they don't have a handicap for that tee yet.
  const importPlayersFromCSV = (file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target.result;
        const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
        if (lines.length < 2) {
          alert('CSV file appears empty');
          return;
        }

        // Skip header row
        const dataLines = lines.slice(1);
        let addedCount = 0;
        let updatedCount = 0;
        const updatedPlayers = [...players];

        const parseTeeValue = (raw) => {
          if (raw === undefined) return null;
          const v = raw.trim().toUpperCase();
          if (v === '' || v === 'NA' || v === 'NH' || v === 'N/A') return null;
          const num = parseInt(v, 10);
          return isNaN(num) ? null : num;
        };

        dataLines.forEach(line => {
          // Basic CSV split (handles simple comma-separated; wrap names with commas in quotes)
          const cols = line.match(/(".*?"|[^",]+)(?=\s*,|\s*$)/g) || [];
          const clean = cols.map(c => c.replace(/^"|"$/g, '').trim());

          if (clean.length < 3) return; // need at least FirstName,LastName,GHIN

          const [firstName, lastName, ghin, email, rojoRaw, amarilloRaw, blancoRaw, azulRaw] = clean;
          const fullName = `${firstName} ${lastName}`.trim();
          if (!fullName) return;

          const teeHandicaps = {};
          const rojo = parseTeeValue(rojoRaw);
          const amarillo = parseTeeValue(amarilloRaw);
          const blanco = parseTeeValue(blancoRaw);
          const azul = parseTeeValue(azulRaw);
          if (rojo !== null) teeHandicaps.Rojo = rojo;
          if (amarillo !== null) teeHandicaps.Amarillo = amarillo;
          if (blanco !== null) teeHandicaps.Blanco = blanco;
          if (azul !== null) teeHandicaps.Azul = azul;

          // Default overall HCP: prefer Amarillo (most commonly played tee),
          // otherwise the first tee handicap found.
          const defaultHcp = teeHandicaps.Amarillo ?? teeHandicaps.Rojo ?? teeHandicaps.Blanco ?? teeHandicaps.Azul ?? null;

          // Check if player already exists by GHIN
          const existingIndex = updatedPlayers.findIndex(p => p.ghin && ghin && p.ghin === ghin);

          if (existingIndex >= 0) {
            const existing = updatedPlayers[existingIndex];
            updatedPlayers[existingIndex] = {
              ...existing,
              name: fullName,
              email: email || existing.email,
              ghin: ghin || existing.ghin,
              teeHandicaps: { ...(existing.teeHandicaps || {}), ...teeHandicaps },
              hcp: defaultHcp !== null ? defaultHcp : existing.hcp
            };
            updatedCount++;
          } else {
            updatedPlayers.push({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
              name: fullName,
              hcp: defaultHcp !== null ? defaultHcp : 0,
              email: email || '',
              ghin: ghin || '',
              joinDate: new Date().toISOString().split('T')[0],
              isGuest: false,
              teeHandicaps,
              preferredPartners: [],
              restrictedPartners: []
            });
            addedCount++;
          }
        });

        setPlayers(updatedPlayers);
        alert(`✅ Import complete!\n${addedCount} new players added\n${updatedCount} existing players updated`);
      } catch (err) {
        alert('Error reading CSV file. Please check the format matches: FirstName,LastName,GHIN,HCP,Email');
      }
    };
    reader.readAsText(file);
  };

  // ===== CSV EXPORT STATS (Full Roster with Round History) =====
  const exportStatsCSV = () => {
    // Get all rounds sorted by date
    const sortedRounds = [...rounds].sort((a, b) => new Date(a.date) - new Date(b.date));

    // Build header: Player, GHIN, HCP, then each round date
    const header = ['Player', 'GHIN', 'HCP', ...sortedRounds.map(r => r.date)];

    // Build one row per player
    const rows = players.map(player => {
      const row = [player.name, player.ghin || '', player.hcp];
      sortedRounds.forEach(round => {
        const scoreEntry = round.scores.find(s => s.playerId === player.id);
        row.push(scoreEntry ? scoreEntry.grossScore : 'X');
      });
      return row;
    });

    // Convert to CSV text
    const csvContent = [header, ...rows]
      .map(row => row.map(val => `"${val}"`).join(','))
      .join('\n');

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvContent));
    element.setAttribute('download', `regina-golf-stats-${new Date().toISOString().split('T')[0]}.csv`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // ===== BIRDIE COMPETITION (Par 3, $1 pot) =====
  const addBirdieWinner = (roundId, playerId, holeNumber) => {
    const player = players.find(p => p.id === playerId);
    const round = rounds.find(r => r.id === roundId);
    if (!player || !round) return;

    const newBirdie = {
      id: Date.now().toString(),
      roundId,
      roundDate: round.date,
      playerId,
      playerName: player.name,
      holeNumber: holeNumber || null,
      timestamp: new Date().toLocaleString()
    };

    setBirdieCompetition([...birdieCompetition, newBirdie]);
  };

  const removeBirdieEntry = (birdieId) => {
    setBirdieCompetition(birdieCompetition.filter(b => b.id !== birdieId));
  };

  const getBirdiePotForRound = (roundId) => {
    const roundBirdies = birdieCompetition.filter(b => b.roundId === roundId);
    // Every player who DIDN'T get a birdie pays $1 into the pot, winners split the pot
    // Simplified model: pot = $1 per participant in the round, winners split evenly
    const round = rounds.find(r => r.id === roundId);
    const totalParticipants = round ? round.scores.length : 0;
    const potTotal = totalParticipants; // $1 per player
    const winners = [...new Set(roundBirdies.map(b => b.playerId))];
    const perWinnerShare = winners.length > 0 ? (potTotal / winners.length).toFixed(2) : 0;

    return {
      totalParticipants,
      potTotal,
      winners: winners.map(id => {
        const p = players.find(pl => pl.id === id);
        const birdieCount = roundBirdies.filter(b => b.playerId === id).length;
        return { id, name: p ? p.name : 'Unknown', birdieCount, share: perWinnerShare };
      }),
      allEntries: roundBirdies
    };
  };

  // ===== ROUND MANAGEMENT =====
  const createRound = () => {
    const newRound = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      type: newRoundType,
      isLive: true,
      scores: []
    };
    setRounds([newRound, ...rounds]);
    setCurrentRoundId(newRound.id);
    setShowNewRound(false);
    setShowScoreInput(true);
  };

  const addScore = () => {
    if (!scoreInputData.playerId || !scoreInputData.grossScore) {
      alert('Select player and enter score');
      return;
    }

    setRounds(rounds.map(round => {
      if (round.id === currentRoundId) {
        const player = players.find(p => p.id === scoreInputData.playerId);
        const effectiveHcp = getEffectiveHcp(player, scoreInputData.tee);
        const existingScore = round.scores.find(s => s.playerId === scoreInputData.playerId);

        if (existingScore) {
          existingScore.grossScore = parseInt(scoreInputData.grossScore);
          existingScore.tee = scoreInputData.tee;
          existingScore.hcp = effectiveHcp;
        } else {
          round.scores.push({
            playerId: scoreInputData.playerId,
            name: player.name,
            grossScore: parseInt(scoreInputData.grossScore),
            hcp: effectiveHcp,
            tee: scoreInputData.tee
          });
        }
      }
      return round;
    }));

    // If an updated handicap was entered, save it to the player's profile,
    // tracked per tee color (Rojo/Amarillo/Blanco/Azul)
    if (scoreInputData.updatedHcp !== '' && !isNaN(parseInt(scoreInputData.updatedHcp))) {
      const newHcp = parseInt(scoreInputData.updatedHcp);
      setPlayers(prevPlayers => prevPlayers.map(p => {
        if (p.id !== scoreInputData.playerId) return p;
        return {
          ...p,
          hcp: newHcp,
          teeHandicaps: {
            ...(p.teeHandicaps || {}),
            [scoreInputData.tee]: newHcp
          }
        };
      }));
    }

    setScoreInputData({ playerId: '', grossScore: '', tee: 'Amarillo', updatedHcp: '' });
  };

  const endRound = (roundId) => {
    setRounds(rounds.map(r => r.id === roundId ? { ...r, isLive: false } : r));
  };

  // ===== LOGIN SCREEN =====
  if (!isAuthenticated) {
    return (
      <div style={{
        minHeight: '100vh',
        background: `linear-gradient(135deg, ${COLORS.primaryDark} 0%, ${COLORS.primary} 100%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif'
      }}>
        <div style={{
          background: COLORS.white,
          borderRadius: '20px',
          boxShadow: '0 25px 50px rgba(0,0,0,0.3)',
          padding: '3rem 2rem',
          width: '100%',
          maxWidth: '450px',
          border: `1px solid ${COLORS.primaryLight}`
        }}>
          {/* LOGO */}
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{
              width: '100px',
              height: '100px',
              background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
              boxShadow: `0 10px 30px rgba(107, 142, 47, 0.3)`
            }}>
              <Trophy style={{ width: '50px', height: '50px', color: COLORS.white }} />
            </div>
            
            <h1 style={{
              fontSize: '2.5rem',
              fontWeight: '700',
              color: COLORS.primaryDark,
              margin: '0 0 0.5rem',
              fontFamily: 'Georgia, serif'
            }}>
              Regina Golf
            </h1>
            <p style={{
              fontSize: '1rem',
              color: COLORS.primary,
              fontWeight: '600',
              letterSpacing: '1px',
              margin: '0 0 0.5rem'
            }}>
              SCORING SYSTEM
            </p>
            <p style={{
              fontSize: '0.85rem',
              color: COLORS.slate[600],
              margin: '0'
            }}>
              Caribbean Championship Golf
            </p>
          </div>

          {/* LOGIN FORM */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{
              display: 'block',
              fontSize: '0.9rem',
              fontWeight: '600',
              color: COLORS.primaryDark,
              marginBottom: '0.75rem'
            }}>
              Master Password
            </label>
            <input
              type="password"
              value={loginInput}
              onChange={(e) => setLoginInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
              placeholder="Enter password"
              style={{
                width: '100%',
                padding: '0.875rem 1rem',
                border: `2px solid ${COLORS.primaryLight}`,
                borderRadius: '10px',
                fontSize: '1rem',
                boxSizing: 'border-box',
                transition: 'all 0.3s ease',
                outline: 'none'
              }}
              onFocus={(e) => e.target.style.borderColor = COLORS.gold}
              onBlur={(e) => e.target.style.borderColor = COLORS.primaryLight}
            />
            <p style={{
              fontSize: '0.8rem',
              color: COLORS.slate[600],
              margin: '0.5rem 0 0'
            }}>
              Demo: master2024
            </p>
          </div>

          {/* LOGIN BUTTON */}
          <button
            onClick={handleLogin}
            style={{
              width: '100%',
              padding: '1rem',
              background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
              color: COLORS.white,
              border: 'none',
              borderRadius: '10px',
              fontSize: '1rem',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxShadow: `0 10px 25px rgba(107, 142, 47, 0.3)`,
              letterSpacing: '0.5px'
            }}
            onMouseOver={(e) => {
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = `0 15px 35px rgba(107, 142, 47, 0.4)`;
            }}
            onMouseOut={(e) => {
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = `0 10px 25px rgba(107, 142, 47, 0.3)`;
            }}
          >
            Login
          </button>

          {/* GUEST ACCESS */}
          <div style={{
            marginTop: '2rem',
            paddingTop: '2rem',
            borderTop: `1px solid ${COLORS.primaryLight}`
          }}>
            <p style={{
              textAlign: 'center',
              fontSize: '0.9rem',
              color: COLORS.slate[600],
              marginBottom: '1rem'
            }}>
              <strong>Guest Access:</strong> View leaderboards without login
            </p>
            <button
              onClick={() => setActiveTab('home')}
              style={{
                width: '100%',
                padding: '0.875rem',
                background: COLORS.primaryLight,
                color: COLORS.primaryDark,
                border: 'none',
                borderRadius: '10px',
                fontSize: '0.95rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onMouseOver={(e) => e.target.style.background = COLORS.gold}
              onMouseOut={(e) => e.target.style.background = COLORS.primaryLight}
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ===== MAIN APP =====
  return (
    <div style={{
      minHeight: '100vh',
      background: COLORS.cream,
      fontFamily: '"Segoe UI", Tahoma, Geneva, Verdana, sans-serif'
    }}>
      {/* HEADER */}
      <header style={{
        background: `linear-gradient(135deg, ${COLORS.primaryDark} 0%, ${COLORS.primary} 100%)`,
        color: COLORS.white,
        padding: '1.5rem 1rem',
        boxShadow: `0 10px 30px rgba(0,0,0,0.2)`,
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <h1 style={{
              fontSize: '1.8rem',
              fontWeight: '700',
              margin: '0',
              fontFamily: 'Georgia, serif',
              letterSpacing: '1px'
            }}>
              Regina Golf Club
            </h1>
            <p style={{
              fontSize: '0.85rem',
              color: COLORS.primaryLight,
              margin: '0.25rem 0 0',
              letterSpacing: '0.5px'
            }}>
              Caribbean Championship Scoring • {COURSE_NAME}
            </p>
          </div>
          {isAuthenticated && (
            <div style={{ textAlign: 'right' }}>
              <p style={{ fontSize: '0.9rem', color: COLORS.primaryLight, margin: '0 0 0.5rem' }}>
                {currentUser}
              </p>
              <button
                onClick={handleLogout}
                style={{
                  fontSize: '0.85rem',
                  background: 'transparent',
                  color: COLORS.primaryLight,
                  border: `1px solid ${COLORS.primaryLight}`,
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = COLORS.primaryLight;
                  e.target.style.color = COLORS.primaryDark;
                }}
                onMouseOut={(e) => {
                  e.target.style.background = 'transparent';
                  e.target.style.color = COLORS.primaryLight;
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* NAVIGATION */}
      <nav style={{
        background: COLORS.white,
        borderBottom: `2px solid ${COLORS.primaryLight}`,
        position: 'sticky',
        top: '80px',
        zIndex: 40,
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          overflowX: 'auto',
          gap: '0.5rem',
          padding: '0 1rem'
        }}>
          {[
            { id: 'home', label: 'Leaderboard', icon: '📊' },
            { id: 'scores', label: 'Scoring', icon: '⛳' },
            { id: 'tee_times', label: 'Tee Times', icon: '🕐' },
            { id: 'tournaments', label: 'Tournaments', icon: '🏆' },
            { id: 'birdiepot', label: 'Birdie Pot', icon: '🍀' },
            { id: 'roster', label: 'Players', icon: '👥' },
            { id: 'stats', label: 'Stats', icon: '📈' },
            { id: 'admin', label: 'Admin', icon: '⚙️' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '1rem 1.25rem',
                background: 'transparent',
                border: 'none',
                fontWeight: activeTab === tab.id ? '700' : '500',
                fontSize: '0.95rem',
                color: activeTab === tab.id ? COLORS.primary : COLORS.slate[600],
                borderBottom: activeTab === tab.id ? `3px solid ${COLORS.gold}` : 'none',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                whiteSpace: 'nowrap'
              }}
              onMouseOver={(e) => {
                if (activeTab !== tab.id) e.target.style.color = COLORS.primary;
              }}
              onMouseOut={(e) => {
                if (activeTab !== tab.id) e.target.style.color = COLORS.slate[600];
              }}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* MAIN CONTENT */}
      <main style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '2rem 1rem'
      }}>

        {/* HOME - LEADERBOARD */}
        {activeTab === 'home' && (
          <div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '2rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontFamily: 'Georgia, serif',
                color: COLORS.primaryDark,
                margin: 0,
                fontWeight: '700'
              }}>
                Live Leaderboard
              </h2>
              {rounds.some(r => r.isLive) && (
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: '#FF4444',
                  color: COLORS.white,
                  padding: '0.75rem 1.25rem',
                  borderRadius: '50px',
                  fontSize: '0.85rem',
                  fontWeight: '700',
                  letterSpacing: '0.5px'
                }}>
                  <span style={{
                    width: '8px',
                    height: '8px',
                    background: COLORS.white,
                    borderRadius: '50%',
                    animation: 'pulse 2s infinite'
                  }} />
                  LIVE SCORING
                </span>
              )}
            </div>

            {rounds.length === 0 ? (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '3rem 2rem',
                textAlign: 'center',
                border: `1px solid ${COLORS.primaryLight}`
              }}>
                <Trophy style={{
                  width: '60px',
                  height: '60px',
                  color: COLORS.primaryLight,
                  margin: '0 auto 1rem'
                }} />
                <p style={{
                  color: COLORS.slate[600],
                  fontSize: '1.1rem',
                  margin: 0
                }}>
                  No rounds yet. Create one to begin scoring!
                </p>
              </div>
            ) : (
              rounds.slice(0, 3).map(round => {
                const results = getRoundResults(round);
                if (!results) return null;

                return (
                  <div
                    key={round.id}
                    style={{
                      background: COLORS.white,
                      borderRadius: '15px',
                      overflow: 'hidden',
                      marginBottom: '2rem',
                      boxShadow: '0 5px 20px rgba(0,0,0,0.08)',
                      border: `1px solid ${COLORS.primaryLight}`
                    }}
                  >
                    {/* ROUND HEADER */}
                    <div style={{
                      background: `linear-gradient(135deg, ${COLORS.primaryLight}, ${COLORS.primary})`,
                      padding: '1.5rem',
                      borderBottom: `3px solid ${COLORS.gold}`
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}>
                        <div>
                          <h3 style={{
                            margin: 0,
                            fontSize: '1.3rem',
                            color: COLORS.white,
                            fontWeight: '700',
                            fontFamily: 'Georgia, serif'
                          }}>
                            {new Date(round.date).toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </h3>
                          <p style={{
                            margin: '0.5rem 0 0',
                            color: COLORS.cream,
                            fontSize: '0.9rem'
                          }}>
                            {round.type === 'tournament' ? '🏆 TOURNAMENT' : '⛳ Regular Round'} • 18 Holes • {round.scores.length} Players
                          </p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{
                            fontSize: '0.9rem',
                            fontWeight: '700',
                            color: round.isLive ? '#FF4444' : COLORS.white
                          }}>
                            {round.isLive ? '🔴 LIVE' : '✓ Final'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* AWARDS */}
                    <div style={{
                      background: `linear-gradient(135deg, ${COLORS.goldLight}, ${COLORS.gold})`,
                      padding: '1.5rem',
                      borderBottom: `2px solid ${COLORS.goldDark}`
                    }}>
                      <p style={{
                        fontSize: '0.75rem',
                        fontWeight: '700',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        color: COLORS.primaryDark,
                        marginBottom: '1rem'
                      }}>
                        🏆 Round Awards
                      </p>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: '1rem'
                      }}>
                        <div style={{
                          background: COLORS.white,
                          padding: '1rem',
                          borderRadius: '10px',
                          textAlign: 'center',
                          border: `1px solid ${COLORS.primaryLight}`
                        }}>
                          <p style={{
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            color: COLORS.primaryDark,
                            margin: '0 0 0.5rem'
                          }}>
                            🥇 BEST GROSS
                          </p>
                          <p style={{
                            fontSize: '1.2rem',
                            fontWeight: '700',
                            color: COLORS.primaryDark,
                            margin: 0
                          }}>
                            {results.topGross.name}
                          </p>
                          <p style={{
                            fontSize: '0.9rem',
                            color: COLORS.slate[600],
                            margin: '0.5rem 0 0'
                          }}>
                            {results.topGross.grossScore}
                          </p>
                        </div>

                        <div style={{
                          background: COLORS.white,
                          padding: '1rem',
                          borderRadius: '10px',
                          textAlign: 'center',
                          border: `2px solid ${COLORS.primary}`,
                          boxShadow: `0 5px 15px rgba(107, 142, 47, 0.2)`
                        }}>
                          <p style={{
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            color: COLORS.primary,
                            margin: '0 0 0.5rem'
                          }}>
                            🥈 BEST NET (WINNER)
                          </p>
                          <p style={{
                            fontSize: '1.2rem',
                            fontWeight: '700',
                            color: COLORS.primary,
                            margin: 0
                          }}>
                            {results.topNet.name}
                          </p>
                          <p style={{
                            fontSize: '0.9rem',
                            color: COLORS.primary,
                            margin: '0.5rem 0 0',
                            fontWeight: '600'
                          }}>
                            {results.topNet.net}
                          </p>
                        </div>

                        <div style={{
                          background: COLORS.white,
                          padding: '1rem',
                          borderRadius: '10px',
                          textAlign: 'center',
                          border: `1px solid #CCC`
                        }}>
                          <p style={{
                            fontSize: '0.75rem',
                            fontWeight: '700',
                            color: '#666',
                            margin: '0 0 0.5rem'
                          }}>
                            ⚫ TANGA (WORST NET)
                          </p>
                          <p style={{
                            fontSize: '1.2rem',
                            fontWeight: '700',
                            color: '#666',
                            margin: 0
                          }}>
                            {results.tanga.name}
                          </p>
                          <p style={{
                            fontSize: '0.9rem',
                            color: '#666',
                            margin: '0.5rem 0 0'
                          }}>
                            {results.tanga.net}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* LEADERBOARD TABLE */}
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '0.95rem'
                      }}>
                        <thead>
                          <tr style={{ background: COLORS.slate[50], borderBottom: `2px solid ${COLORS.primaryLight}` }}>
                            <th style={{
                              padding: '1rem',
                              textAlign: 'left',
                              fontWeight: '700',
                              color: COLORS.primaryDark,
                              borderRight: `1px solid ${COLORS.primaryLight}`
                            }}>
                              Player
                            </th>
                            <th style={{
                              padding: '1rem',
                              textAlign: 'center',
                              fontWeight: '700',
                              color: COLORS.primaryDark,
                              borderRight: `1px solid ${COLORS.primaryLight}`
                            }}>
                              HCP
                            </th>
                            <th style={{
                              padding: '1rem',
                              textAlign: 'center',
                              fontWeight: '700',
                              color: COLORS.primaryDark,
                              borderRight: `1px solid ${COLORS.primaryLight}`
                            }}>
                              Gross
                            </th>
                            <th style={{
                              padding: '1rem',
                              textAlign: 'center',
                              fontWeight: '700',
                              color: COLORS.primaryDark,
                              borderRight: `1px solid ${COLORS.primaryLight}`
                            }}>
                              Net
                            </th>
                            <th style={{
                              padding: '1rem',
                              textAlign: 'center',
                              fontWeight: '700',
                              color: COLORS.primaryDark
                            }}>
                              Flight
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {results.all.sort((a, b) => a.net - b.net).map((score, idx) => (
                            <tr
                              key={score.playerId}
                              style={{
                                background: idx % 2 === 0 ? COLORS.white : COLORS.cream,
                                borderBottom: `1px solid ${COLORS.primaryLight}`,
                                transition: 'all 0.3s ease'
                              }}
                              onMouseOver={(e) => e.currentTarget.style.background = COLORS.primaryLight + '15'}
                              onMouseOut={(e) => e.currentTarget.style.background = idx % 2 === 0 ? COLORS.white : COLORS.cream}
                            >
                              <td style={{
                                padding: '1rem',
                                fontWeight: '600',
                                color: COLORS.primaryDark,
                                borderRight: `1px solid ${COLORS.primaryLight}`
                              }}>
                                {score.name}
                                {score.playerId === results.topNet.playerId && (
                                  <span style={{
                                    display: 'block',
                                    fontSize: '0.75rem',
                                    color: COLORS.primary,
                                    marginTop: '0.25rem',
                                    fontWeight: '700'
                                  }}>
                                    🥈 Leader
                                  </span>
                                )}
                              </td>
                              <td style={{
                                padding: '1rem',
                                textAlign: 'center',
                                color: COLORS.slate[600],
                                borderRight: `1px solid ${COLORS.primaryLight}`
                              }}>
                                {score.hcp}
                              </td>
                              <td style={{
                                padding: '1rem',
                                textAlign: 'center',
                                fontWeight: '700',
                                color: COLORS.primaryDark,
                                borderRight: `1px solid ${COLORS.primaryLight}`
                              }}>
                                {score.grossScore}
                              </td>
                              <td style={{
                                padding: '1rem',
                                textAlign: 'center',
                                borderRight: `1px solid ${COLORS.primaryLight}`
                              }}>
                                <span style={{
                                  display: 'inline-block',
                                  background: COLORS.primary,
                                  color: COLORS.white,
                                  padding: '0.5rem 1rem',
                                  borderRadius: '8px',
                                  fontWeight: '700',
                                  fontSize: '1rem'
                                }}>
                                  {score.net}
                                </span>
                              </td>
                              <td style={{
                                padding: '1rem',
                                textAlign: 'center'
                              }}>
                                <span style={{
                                  display: 'inline-block',
                                  padding: '0.4rem 0.8rem',
                                  borderRadius: '6px',
                                  fontWeight: '700',
                                  fontSize: '0.85rem',
                                  background: score.flight === 'A' ? '#E3F2FD' :
                                             score.flight === 'B' ? '#F3E5F5' : '#FFF3E0',
                                  color: score.flight === 'A' ? '#1976D2' :
                                        score.flight === 'B' ? '#7B1FA2' : '#E65100'
                                }}>
                                  {score.flight}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {round.isLive && isAuthenticated && (
                      <div style={{
                        padding: '1.5rem',
                        borderTop: `1px solid ${COLORS.primaryLight}`,
                        display: 'flex',
                        gap: '1rem',
                        flexWrap: 'wrap'
                      }}>
                        <button
                          onClick={() => {
                            setCurrentRoundId(round.id);
                            setShowScoreInput(true);
                          }}
                          style={{
                            padding: '0.75rem 1.5rem',
                            background: COLORS.primary,
                            color: COLORS.white,
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease',
                            fontSize: '0.95rem'
                          }}
                          onMouseOver={(e) => {
                            e.target.style.background = COLORS.primaryDark;
                            e.target.style.transform = 'translateY(-2px)';
                          }}
                          onMouseOut={(e) => {
                            e.target.style.background = COLORS.primary;
                            e.target.style.transform = 'translateY(0)';
                          }}
                        >
                          + Add Score
                        </button>
                        <button
                          onClick={() => endRound(round.id)}
                          style={{
                            padding: '0.75rem 1.5rem',
                            background: COLORS.slate[300],
                            color: COLORS.slate[700],
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            transition: 'all 0.3s ease'
                          }}
                          onMouseOver={(e) => e.target.style.background = COLORS.slate[400]}
                          onMouseOut={(e) => e.target.style.background = COLORS.slate[300]}
                        >
                          End Round
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TEE TIMES */}
        {activeTab === 'tee_times' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '2rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontFamily: 'Georgia, serif',
                color: COLORS.primaryDark,
                margin: 0,
                fontWeight: '700'
              }}>
                🕐 Tee Time Builder
              </h2>
              {isAuthenticated && (
                <button
                  onClick={() => setShowNewTeeSheet(true)}
                  style={{
                    padding: '0.875rem 1.5rem',
                    background: COLORS.primary,
                    color: COLORS.white,
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    fontSize: '0.95rem',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.background = COLORS.primaryDark;
                    e.target.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = COLORS.primary;
                    e.target.style.transform = 'translateY(0)';
                  }}
                >
                  ⊕ Create Tee Sheet
                </button>
              )}
            </div>

            {showNewTeeSheet && (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '2rem',
                marginBottom: '2rem',
                border: `2px solid ${COLORS.primary}`,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem'
                }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    color: COLORS.primaryDark,
                    margin: 0,
                    fontWeight: '700'
                  }}>
                    Create Weekly Tee Sheet
                  </h3>
                  <button
                    onClick={() => setShowNewTeeSheet(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: COLORS.slate[600]
                    }}
                  >
                    ✕
                  </button>
                </div>

                <p style={{
                  color: COLORS.slate[600],
                  marginBottom: '1.5rem',
                  fontSize: '0.95rem'
                }}>
                  📋 Select players, starting hole, and tee time. Auto-pairs by handicap into foursomes, honoring each player's preferred/restricted partners set in their profile.
                </p>

                {/* HOLE 1 CONFIGURATION */}
                <div style={{
                  background: COLORS.slate[50],
                  padding: '1.5rem',
                  borderRadius: '10px',
                  marginBottom: '1.5rem',
                  border: `2px solid ${useHole1 ? COLORS.primary : COLORS.slate[300]}`
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    marginBottom: '1rem'
                  }}>
                    <input
                      type="checkbox"
                      checked={useHole1}
                      onChange={() => setUseHole1(!useHole1)}
                      style={{
                        width: '20px',
                        height: '20px',
                        cursor: 'pointer'
                      }}
                    />
                    <h4 style={{
                      fontSize: '1rem',
                      fontWeight: '700',
                      color: COLORS.primary,
                      margin: 0
                    }}>
                      ⛳ Hole 1 Configuration
                    </h4>
                  </div>
                  
                  {useHole1 && (
                    <div>
                      <p style={{
                        fontSize: '0.85rem',
                        color: COLORS.slate[600],
                        margin: '0 0 1rem'
                      }}>
                        Select starting tee time for Hole 1 groups:
                      </p>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(75px, 1fr))',
                        gap: '0.5rem'
                      }}>
                        {TEE_TIME_OPTIONS.map(time => (
                          <button
                            key={`hole1-${time}`}
                            onClick={() => setStartTimeHole1(time)}
                            style={{
                              padding: '0.65rem',
                              background: startTimeHole1 === time ? COLORS.primary : COLORS.white,
                              color: startTimeHole1 === time ? COLORS.white : COLORS.primaryDark,
                              border: `2px solid ${startTimeHole1 === time ? COLORS.primary : COLORS.primaryLight}`,
                              borderRadius: '6px',
                              fontWeight: startTimeHole1 === time ? '700' : '600',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* HOLE 10 CONFIGURATION */}
                <div style={{
                  background: COLORS.slate[50],
                  padding: '1.5rem',
                  borderRadius: '10px',
                  marginBottom: '1.5rem',
                  border: `2px solid ${useHole10 ? COLORS.gold : COLORS.slate[300]}`
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    marginBottom: '1rem'
                  }}>
                    <input
                      type="checkbox"
                      checked={useHole10}
                      onChange={() => setUseHole10(!useHole10)}
                      style={{
                        width: '20px',
                        height: '20px',
                        cursor: 'pointer'
                      }}
                    />
                    <h4 style={{
                      fontSize: '1rem',
                      fontWeight: '700',
                      color: COLORS.gold,
                      margin: 0
                    }}>
                      ⛳ Hole 10 Configuration
                    </h4>
                  </div>
                  
                  {useHole10 && (
                    <div>
                      <p style={{
                        fontSize: '0.85rem',
                        color: COLORS.slate[600],
                        margin: '0 0 1rem'
                      }}>
                        Select starting tee time for Hole 10 groups:
                      </p>
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(75px, 1fr))',
                        gap: '0.5rem'
                      }}>
                        {TEE_TIME_OPTIONS.map(time => (
                          <button
                            key={`hole10-${time}`}
                            onClick={() => setStartTimeHole10(time)}
                            style={{
                              padding: '0.65rem',
                              background: startTimeHole10 === time ? COLORS.gold : COLORS.white,
                              color: startTimeHole10 === time ? COLORS.primaryDark : COLORS.primaryDark,
                              border: `2px solid ${startTimeHole10 === time ? COLORS.gold : COLORS.primaryLight}`,
                              borderRadius: '6px',
                              fontWeight: startTimeHole10 === time ? '700' : '600',
                              cursor: 'pointer',
                              fontSize: '0.8rem',
                              transition: 'all 0.2s ease'
                            }}
                          >
                            {time}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div style={{
                  background: COLORS.slate[50],
                  padding: '1.5rem',
                  borderRadius: '10px',
                  marginBottom: '1.5rem',
                  border: `1px solid ${COLORS.primaryLight}`
                }}>
                  <h4 style={{
                    fontSize: '0.95rem',
                    fontWeight: '700',
                    color: COLORS.primaryDark,
                    margin: '0 0 1rem'
                  }}>
                    Select Players:
                  </h4>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                    gap: '0.75rem',
                    maxHeight: '300px',
                    overflowY: 'auto'
                  }}>
                    {players.map(player => (
                      <label key={player.id} style={{
                        display: 'flex',
                        alignItems: 'center',
                        padding: '0.75rem',
                        background: COLORS.white,
                        borderRadius: '8px',
                        cursor: 'pointer',
                        border: `1px solid ${COLORS.primaryLight}`,
                        transition: 'all 0.2s ease'
                      }}>
                        <input
                          type="checkbox"
                          defaultChecked={true}
                          style={{
                            marginRight: '0.75rem',
                            width: '18px',
                            height: '18px',
                            cursor: 'pointer',
                            accentColor: COLORS.primary
                          }}
                        />
                        <span style={{
                          fontSize: '0.9rem',
                          fontWeight: '500',
                          color: COLORS.primaryDark
                        }}>
                          {player.name}
                        </span>
                        <span style={{
                          fontSize: '0.75rem',
                          color: COLORS.slate[600],
                          marginLeft: 'auto'
                        }}>
                          HCP {player.hcp}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => {
                    // Get selected players
                    const checkboxes = document.querySelectorAll('input[type="checkbox"]');
                    const selectedIds = [];
                    players.forEach((player, idx) => {
                      if (checkboxes[idx]?.checked) {
                        selectedIds.push(player.id);
                      }
                    });
                    generateTeePairings(selectedIds);
                  }}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: COLORS.primary,
                    color: COLORS.white,
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '700',
                    fontSize: '1rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.background = COLORS.primaryDark;
                    e.target.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = COLORS.primary;
                    e.target.style.transform = 'translateY(0)';
                  }}
                >
                  Generate Tee Sheet
                </button>
              </div>
            )}

            {teeSheets.length === 0 ? (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '3rem 2rem',
                textAlign: 'center',
                border: `1px solid ${COLORS.primaryLight}`
              }}>
                <Calendar style={{
                  width: '60px',
                  height: '60px',
                  color: COLORS.primaryLight,
                  margin: '0 auto 1rem'
                }} />
                <p style={{
                  color: COLORS.slate[600],
                  fontSize: '1.1rem',
                  margin: 0
                }}>
                  No tee sheets yet. Create one to organize your weekly play!
                </p>
              </div>
            ) : (
              teeSheets.map(sheet => (
                <div
                  key={sheet.id}
                  style={{
                    background: COLORS.white,
                    borderRadius: '15px',
                    overflow: 'hidden',
                    marginBottom: '2rem',
                    boxShadow: '0 5px 20px rgba(0,0,0,0.08)',
                    border: `1px solid ${COLORS.primaryLight}`
                  }}
                >
                  {/* HEADER */}
                  <div style={{
                    background: `linear-gradient(135deg, ${COLORS.primaryLight}, ${COLORS.primary})`,
                    padding: '1.5rem',
                    borderBottom: `3px solid ${COLORS.gold}`
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                      flexWrap: 'wrap'
                    }}>
                      <div>
                        <h3 style={{
                          margin: 0,
                          fontSize: '1.3rem',
                          color: COLORS.white,
                          fontWeight: '700',
                          fontFamily: 'Georgia, serif'
                        }}>
                          {new Date(sheet.date).toLocaleDateString('en-US', {
                            weekday: 'long',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </h3>
                        <p style={{
                          margin: '0.5rem 0 0',
                          color: COLORS.cream,
                          fontSize: '0.9rem'
                        }}>
                          {sheet.holesUsed && sheet.holesUsed.map((hole, idx) => (
                            <span key={hole}>
                              {idx > 0 && ' + '}
                              ⛳ Hole {hole} @ {sheet.startTimes['hole' + hole]}
                            </span>
                          ))} • {sheet.groups.length} Groups • {sheet.totalPlayers} Players
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* SUMMARY STATS */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: '1rem',
                    padding: '1.5rem',
                    background: COLORS.slate[50],
                    borderBottom: `1px solid ${COLORS.primaryLight}`
                  }}>
                    {sheet.holesUsed && sheet.holesUsed.map(hole => (
                      <div key={hole} style={{
                        textAlign: 'center',
                        padding: '1rem',
                        background: hole === '1' ? 'rgba(107, 142, 47, 0.1)' : 'rgba(212, 165, 116, 0.1)',
                        borderRadius: '8px',
                        border: `2px solid ${hole === '1' ? COLORS.primary : COLORS.gold}`
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.slate[600],
                          margin: '0 0 0.5rem',
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          Hole {hole} Start
                        </p>
                        <p style={{
                          fontSize: '1.1rem',
                          fontWeight: '700',
                          color: hole === '1' ? COLORS.primary : COLORS.gold,
                          margin: 0
                        }}>
                          {sheet.startTimes['hole' + hole]}
                        </p>
                      </div>
                    ))}
                    <div style={{
                      textAlign: 'center',
                      padding: '1rem',
                      background: COLORS.white,
                      borderRadius: '8px'
                    }}>
                      <p style={{
                        fontSize: '0.75rem',
                        color: COLORS.slate[600],
                        margin: '0 0 0.5rem',
                        fontWeight: '700',
                        textTransform: 'uppercase'
                      }}>
                        Groups
                      </p>
                      <p style={{
                        fontSize: '2rem',
                        fontWeight: '700',
                        color: COLORS.primary,
                        margin: 0
                      }}>
                        {sheet.groups.length}
                      </p>
                    </div>
                    <div style={{
                      textAlign: 'center',
                      padding: '1rem',
                      background: COLORS.white,
                      borderRadius: '8px'
                    }}>
                      <p style={{
                        fontSize: '0.75rem',
                        color: COLORS.slate[600],
                        margin: '0 0 0.5rem',
                        fontWeight: '700',
                        textTransform: 'uppercase'
                      }}>
                        Players
                      </p>
                      <p style={{
                        fontSize: '2rem',
                        fontWeight: '700',
                        color: COLORS.primary,
                        margin: 0
                      }}>
                        {sheet.totalPlayers}
                      </p>
                    </div>
                    <div style={{
                      textAlign: 'center',
                      padding: '1rem',
                      background: COLORS.white,
                      borderRadius: '8px'
                    }}>
                      <p style={{
                        fontSize: '0.75rem',
                        color: COLORS.slate[600],
                        margin: '0 0 0.5rem',
                        fontWeight: '700',
                        textTransform: 'uppercase'
                      }}>
                        Est. Finish
                      </p>
                      <p style={{
                        fontSize: '1.2rem',
                        fontWeight: '700',
                        color: COLORS.primary,
                        margin: 0
                      }}>
                        {Math.floor((sheet.groups.length * 270) / 60)}m
                      </p>
                    </div>
                  </div>

                  {/* TEE GROUPS */}
                  <div style={{ padding: '1.5rem' }}>
                    <h4 style={{
                      fontSize: '1rem',
                      fontWeight: '700',
                      color: COLORS.primaryDark,
                      margin: '0 0 1.5rem'
                    }}>
                      Tee Time Groups
                    </h4>

                    {sheet.groups.map((group, idx) => (
                      <div
                        key={idx}
                        style={{
                          background: COLORS.cream,
                          border: `2px solid ${COLORS.primaryLight}`,
                          borderRadius: '12px',
                          padding: '1.5rem',
                          marginBottom: '1rem',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => e.currentTarget.style.boxShadow = `0 5px 15px ${COLORS.primaryLight}40`}
                        onMouseOut={(e) => e.currentTarget.style.boxShadow = 'none'}
                      >
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '1rem',
                          flexWrap: 'wrap',
                          gap: '1rem'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1rem'
                          }}>
                            <div style={{
                              background: `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`,
                              color: COLORS.white,
                              width: '50px',
                              height: '50px',
                              borderRadius: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: '700',
                              fontSize: '1.2rem'
                            }}>
                              {group.groupNumber}
                            </div>
                            <div>
                              <p style={{
                                fontSize: '1.1rem',
                                fontWeight: '700',
                                color: COLORS.primaryDark,
                                margin: 0
                              }}>
                                Group {group.groupNumber}
                              </p>
                              <p style={{
                                fontSize: '0.85rem',
                                color: COLORS.slate[600],
                                margin: '0.25rem 0 0'
                              }}>
                                {group.pairingType}
                              </p>
                            </div>
                          </div>
                          <div style={{
                            display: 'flex',
                            gap: '0.75rem',
                            flexWrap: 'wrap'
                          }}>
                            <div style={{
                              background: COLORS.gold,
                              color: COLORS.primaryDark,
                              padding: '0.75rem 1.25rem',
                              borderRadius: '8px',
                              fontWeight: '700',
                              fontSize: '1rem',
                              textAlign: 'center'
                            }}>
                              ⛳ Hole {group.hole}
                            </div>
                            <div style={{
                              background: COLORS.primary,
                              color: COLORS.white,
                              padding: '0.75rem 1.25rem',
                              borderRadius: '8px',
                              fontWeight: '700',
                              fontSize: '1rem',
                              textAlign: 'center'
                            }}>
                              🕐 {group.teeTime}
                            </div>
                          </div>
                        </div>

                        {/* PLAYERS IN GROUP */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                          gap: '0.75rem'
                        }}>
                          {group.players.map((player, pIdx) => (
                            <div
                              key={player.id}
                              style={{
                                background: COLORS.white,
                                padding: '1rem',
                                borderRadius: '8px',
                                border: `1px solid ${COLORS.primaryLight}`,
                                textAlign: 'center'
                              }}
                            >
                              <p style={{
                                fontSize: '0.9rem',
                                fontWeight: '700',
                                color: COLORS.primaryDark,
                                margin: '0 0 0.5rem'
                              }}>
                                {player.name}
                              </p>
                              <div style={{
                                display: 'flex',
                                justifyContent: 'center',
                                gap: '0.5rem',
                                fontSize: '0.8rem'
                              }}>
                                <span style={{
                                  background: COLORS.primaryLight + '30',
                                  padding: '0.25rem 0.75rem',
                                  borderRadius: '4px',
                                  color: COLORS.primary,
                                  fontWeight: '600'
                                }}>
                                  HCP {player.hcp}
                                </span>
                                <span style={{
                                  background: COLORS.gold + '30',
                                  padding: '0.25rem 0.75rem',
                                  borderRadius: '4px',
                                  color: COLORS.primaryDark,
                                  fontWeight: '600'
                                }}>
                                  {getFlightAssignment(player.hcp)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ACTIONS */}
                  {isAuthenticated && (
                    <div style={{
                      padding: '1.5rem',
                      borderTop: `1px solid ${COLORS.primaryLight}`,
                      display: 'flex',
                      gap: '1rem',
                      flexWrap: 'wrap'
                    }}>
                      <button
                        onClick={() => {
                          const csv = sheet.groups.map(g => 
                            `Group ${g.groupNumber},Hole ${g.hole},${g.teeTime},"${g.players.map(p => p.name).join(', ')}"`
                          ).join('\n');
                          const element = document.createElement('a');
                          element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(csv));
                          element.setAttribute('download', `tee-sheet-${sheet.date}.csv`);
                          element.style.display = 'none';
                          document.body.appendChild(element);
                          element.click();
                          document.body.removeChild(element);
                        }}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: COLORS.primary,
                          color: COLORS.white,
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          transition: 'all 0.3s ease'
                        }}
                        onMouseOver={(e) => {
                          e.target.style.background = COLORS.primaryDark;
                          e.target.style.transform = 'translateY(-2px)';
                        }}
                        onMouseOut={(e) => {
                          e.target.style.background = COLORS.primary;
                          e.target.style.transform = 'translateY(0)';
                        }}
                      >
                        📥 Export CSV
                      </button>
                      <button
                        onClick={() => {
                          const holesLine = (sheet.holesUsed || []).map(h => `Hole ${h} @ ${sheet.startTimes['hole' + h]}`).join(' + ');
                          const text = `Regina Golf Club - Tee Sheet for ${new Date(sheet.date).toLocaleDateString()}\n${COURSE_NAME}\n${holesLine}\n\n` + sheet.groups.map(g => 
                            `GROUP ${g.groupNumber} - HOLE ${g.hole} - ${g.teeTime}\n${g.players.map(p => `  • ${p.name} (HCP ${p.hcp})`).join('\n')}\n`
                          ).join('\n');
                          navigator.clipboard.writeText(text);
                          alert('✅ Tee sheet copied to clipboard!');
                        }}
                        style={{
                          padding: '0.75rem 1.5rem',
                          background: COLORS.primaryLight,
                          color: COLORS.primaryDark,
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: '700',
                          cursor: 'pointer'
                        }}
                      >
                        📋 Copy Text
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* SCORES */}
        {activeTab === 'scores' && isAuthenticated && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '2rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontFamily: 'Georgia, serif',
                color: COLORS.primaryDark,
                margin: 0,
                fontWeight: '700'
              }}>
                Score Input
              </h2>
              <button
                onClick={() => setShowNewRound(true)}
                style={{
                  padding: '0.875rem 1.5rem',
                  background: COLORS.primary,
                  color: COLORS.white,
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  fontSize: '0.95rem',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = COLORS.primaryDark;
                  e.target.style.transform = 'translateY(-2px)';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = COLORS.primary;
                  e.target.style.transform = 'translateY(0)';
                }}
              >
                ⊕ New Round
              </button>
            </div>

            {showNewRound && (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '2rem',
                marginBottom: '2rem',
                border: `2px solid ${COLORS.primary}`,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
              }}>
                <h3 style={{
                  fontSize: '1.5rem',
                  color: COLORS.primaryDark,
                  margin: '0 0 1.5rem',
                  fontWeight: '700'
                }}>
                  Create New Round
                </h3>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    color: COLORS.primaryDark,
                    marginBottom: '0.75rem'
                  }}>
                    Round Type
                  </label>
                  <select
                    value={newRoundType}
                    onChange={(e) => setNewRoundType(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: `2px solid ${COLORS.primaryLight}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      boxSizing: 'border-box',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="regular">⛳ Regular Round</option>
                    <option value="tournament">🏆 Tournament</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button
                    onClick={createRound}
                    style={{
                      flex: 1,
                      padding: '1rem',
                      background: COLORS.primary,
                      color: COLORS.white,
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Create Round
                  </button>
                  <button
                    onClick={() => setShowNewRound(false)}
                    style={{
                      flex: 1,
                      padding: '1rem',
                      background: COLORS.slate[200],
                      color: COLORS.slate[700],
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: '700',
                      cursor: 'pointer'
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {showScoreInput && (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '2rem',
                marginBottom: '2rem',
                border: `2px solid ${COLORS.primary}`,
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem'
                }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    color: COLORS.primaryDark,
                    margin: 0,
                    fontWeight: '700'
                  }}>
                    Input Score
                  </h3>
                  <button
                    onClick={() => setShowScoreInput(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: COLORS.slate[600]
                    }}
                  >
                    ✕
                  </button>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    color: COLORS.primaryDark,
                    marginBottom: '0.75rem'
                  }}>
                    Player
                  </label>
                  <select
                    value={scoreInputData.playerId}
                    onChange={(e) => setScoreInputData({ ...scoreInputData, playerId: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: `2px solid ${COLORS.primaryLight}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      boxSizing: 'border-box',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="">Select player...</option>
                    {players.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} (HCP {p.hcp})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    color: COLORS.primaryDark,
                    marginBottom: '0.75rem'
                  }}>
                    Gross Score
                  </label>
                  <input
                    type="number"
                    value={scoreInputData.grossScore}
                    onChange={(e) => setScoreInputData({ ...scoreInputData, grossScore: e.target.value })}
                    placeholder="e.g., 82"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: `2px solid ${COLORS.primaryLight}`,
                      borderRadius: '8px',
                      fontSize: '1.1rem',
                      boxSizing: 'border-box',
                      fontWeight: '600',
                      textAlign: 'center'
                    }}
                  />
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    color: COLORS.primaryDark,
                    marginBottom: '0.75rem'
                  }}>
                    Tee Played
                  </label>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    {TEE_COLORS.map(tee => (
                      <button
                        key={tee}
                        type="button"
                        onClick={() => setScoreInputData({ ...scoreInputData, tee })}
                        style={{
                          flex: 1,
                          padding: '0.75rem',
                          background: scoreInputData.tee === tee ? COLORS.primary : COLORS.white,
                          color: scoreInputData.tee === tee ? COLORS.white : COLORS.primaryDark,
                          border: `2px solid ${scoreInputData.tee === tee ? COLORS.primary : COLORS.primaryLight}`,
                          borderRadius: '8px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          fontSize: '0.9rem'
                        }}
                      >
                        {tee}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '1rem' }}>
                  <label style={{
                    display: 'block',
                    fontSize: '0.9rem',
                    fontWeight: '600',
                    color: COLORS.primaryDark,
                    marginBottom: '0.75rem'
                  }}>
                    Updated Course Handicap for {scoreInputData.tee} (optional)
                  </label>
                  <input
                    type="number"
                    step="1"
                    value={scoreInputData.updatedHcp}
                    onChange={(e) => setScoreInputData({ ...scoreInputData, updatedHcp: e.target.value })}
                    placeholder="Leave blank to keep current HCP"
                    style={{
                      width: '100%',
                      padding: '0.875rem',
                      border: `2px solid ${COLORS.primaryLight}`,
                      borderRadius: '8px',
                      fontSize: '1rem',
                      boxSizing: 'border-box'
                    }}
                  />
                  <p style={{
                    fontSize: '0.75rem',
                    color: COLORS.slate[600],
                    margin: '0.5rem 0 0'
                  }}>
                    If the player's course handicap for {scoreInputData.tee} changed, enter the new whole number here. It's saved to their profile for that tee only.
                  </p>
                </div>

                {scoreInputData.playerId && (
                  <div style={{
                    background: COLORS.primaryLight + '20',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    border: `1px solid ${COLORS.primaryLight}`
                  }}>
                    <p style={{ margin: '0 0 0.5rem', color: COLORS.slate[600] }}>
                      {scoreInputData.tee} Course HCP: <span style={{ fontWeight: '700', color: COLORS.primary }}>
                        {getEffectiveHcp(players.find(p => p.id === scoreInputData.playerId), scoreInputData.tee)}
                      </span>
                    </p>
                    {scoreInputData.grossScore && (
                      <p style={{ margin: 0, color: COLORS.primary, fontWeight: '700' }}>
                        Net Score: {parseInt(scoreInputData.grossScore) - getEffectiveHcp(players.find(p => p.id === scoreInputData.playerId), scoreInputData.tee)}
                      </p>
                    )}
                  </div>
                )}

                <button
                  onClick={addScore}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: COLORS.primary,
                    color: COLORS.white,
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '700',
                    fontSize: '1rem',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.background = COLORS.primaryDark;
                    e.target.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.background = COLORS.primary;
                    e.target.style.transform = 'translateY(0)';
                  }}
                >
                  Add Score
                </button>
              </div>
            )}

            {currentRoundId && rounds.find(r => r.id === currentRoundId) && (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '2rem',
                border: `1px solid ${COLORS.primaryLight}`
              }}>
                <h3 style={{
                  fontSize: '1.3rem',
                  color: COLORS.primaryDark,
                  margin: '0 0 1.5rem',
                  fontWeight: '700'
                }}>
                  Current Round Scores
                </h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '0.95rem'
                  }}>
                    <thead>
                      <tr style={{ borderBottom: `2px solid ${COLORS.primaryLight}` }}>
                        <th style={{
                          padding: '1rem',
                          textAlign: 'left',
                          fontWeight: '700',
                          color: COLORS.primaryDark
                        }}>
                          Player
                        </th>
                        <th style={{
                          padding: '1rem',
                          textAlign: 'center',
                          fontWeight: '700',
                          color: COLORS.primaryDark
                        }}>
                          Gross
                        </th>
                        <th style={{
                          padding: '1rem',
                          textAlign: 'center',
                          fontWeight: '700',
                          color: COLORS.primaryDark
                        }}>
                          HCP
                        </th>
                        <th style={{
                          padding: '1rem',
                          textAlign: 'center',
                          fontWeight: '700',
                          color: COLORS.primaryDark
                        }}>
                          Net
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rounds.find(r => r.id === currentRoundId)?.scores.map((score, idx) => (
                        <tr key={score.playerId} style={{
                          borderBottom: `1px solid ${COLORS.primaryLight}`,
                          background: idx % 2 === 0 ? COLORS.white : COLORS.cream
                        }}>
                          <td style={{
                            padding: '1rem',
                            fontWeight: '600',
                            color: COLORS.primaryDark
                          }}>
                            {score.name}
                          </td>
                          <td style={{
                            padding: '1rem',
                            textAlign: 'center',
                            fontWeight: '700'
                          }}>
                            {score.grossScore}
                          </td>
                          <td style={{
                            padding: '1rem',
                            textAlign: 'center',
                            color: COLORS.slate[600]
                          }}>
                            {score.hcp}
                          </td>
                          <td style={{
                            padding: '1rem',
                            textAlign: 'center',
                            fontWeight: '700',
                            color: COLORS.primary
                          }}>
                            {calculateNetScore(score.grossScore, score.hcp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BIRDIE POT */}
        {activeTab === 'birdiepot' && (
          <div>
            <div style={{
              marginBottom: '2rem'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontFamily: 'Georgia, serif',
                color: COLORS.primaryDark,
                margin: 0,
                fontWeight: '700'
              }}>
                🍀 Birdie Pot — Par 3 Competition
              </h2>
              <p style={{
                color: COLORS.slate[600],
                marginTop: '0.5rem',
                fontSize: '0.95rem'
              }}>
                $1 per player, per round. Anyone who birdies a Par 3 splits the pot for that round.
              </p>
            </div>

            {rounds.length === 0 && (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '3rem',
                textAlign: 'center',
                color: COLORS.slate[600]
              }}>
                No rounds yet. Create a round in the Scoring tab first.
              </div>
            )}

            {[...rounds].sort((a, b) => new Date(b.date) - new Date(a.date)).map(round => {
              const potInfo = getBirdiePotForRound(round.id);
              return (
                <div key={round.id} style={{
                  background: COLORS.white,
                  borderRadius: '15px',
                  marginBottom: '1.5rem',
                  border: `2px solid ${COLORS.primaryLight}`,
                  overflow: 'hidden',
                  boxShadow: '0 5px 15px rgba(0,0,0,0.05)'
                }}>
                  {/* HEADER */}
                  <div style={{
                    background: `linear-gradient(135deg, ${COLORS.primaryLight}, ${COLORS.primary})`,
                    padding: '1.25rem 1.5rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '1rem'
                  }}>
                    <div>
                      <h3 style={{
                        margin: 0,
                        color: COLORS.white,
                        fontFamily: 'Georgia, serif',
                        fontSize: '1.2rem'
                      }}>
                        {new Date(round.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                      </h3>
                      <p style={{ margin: '0.25rem 0 0', color: COLORS.cream, fontSize: '0.85rem' }}>
                        {round.type === 'tournament' ? '🏆 Tournament' : 'Regular Round'} • {potInfo.totalParticipants} players
                      </p>
                    </div>
                    <div style={{
                      background: COLORS.gold,
                      color: COLORS.primaryDark,
                      padding: '0.6rem 1.25rem',
                      borderRadius: '10px',
                      fontWeight: '700',
                      fontSize: '1.1rem'
                    }}>
                      💰 Pot: ${potInfo.potTotal}
                    </div>
                  </div>

                  <div style={{ padding: '1.5rem' }}>
                    {/* WINNERS */}
                    {potInfo.winners.length > 0 ? (
                      <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{
                          fontSize: '0.9rem',
                          fontWeight: '700',
                          color: COLORS.primaryDark,
                          textTransform: 'uppercase',
                          margin: '0 0 0.75rem'
                        }}>
                          🏅 Winners (split the pot)
                        </h4>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                          gap: '0.75rem'
                        }}>
                          {potInfo.winners.map(w => (
                            <div key={w.id} style={{
                              background: `${COLORS.gold}20`,
                              border: `2px solid ${COLORS.gold}`,
                              borderRadius: '10px',
                              padding: '0.85rem 1rem'
                            }}>
                              <p style={{ margin: 0, fontWeight: '700', color: COLORS.primaryDark }}>
                                {w.name}
                              </p>
                              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: COLORS.slate[600] }}>
                                {w.birdieCount} birdie{w.birdieCount !== 1 ? 's' : ''} • wins ${w.share}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p style={{ color: COLORS.slate[600], fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                        No birdies logged yet for this round.
                      </p>
                    )}

                    {/* LOG ENTRIES */}
                    {potInfo.allEntries.length > 0 && (
                      <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{
                          fontSize: '0.9rem',
                          fontWeight: '700',
                          color: COLORS.primaryDark,
                          textTransform: 'uppercase',
                          margin: '0 0 0.75rem'
                        }}>
                          Birdie Log
                        </h4>
                        {potInfo.allEntries.map(entry => (
                          <div key={entry.id} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.6rem 0.85rem',
                            background: COLORS.slate[50],
                            borderRadius: '8px',
                            marginBottom: '0.5rem'
                          }}>
                            <span style={{ fontSize: '0.9rem', color: COLORS.primaryDark }}>
                              🍀 {entry.playerName}{entry.holeNumber ? ` — Hole ${entry.holeNumber}` : ''}
                            </span>
                            {isAuthenticated && (
                              <button
                                onClick={() => removeBirdieEntry(entry.id)}
                                style={{
                                  background: 'transparent',
                                  border: 'none',
                                  color: '#FF6B6B',
                                  cursor: 'pointer',
                                  fontSize: '0.9rem'
                                }}
                              >
                                ✕
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* ADD BIRDIE ENTRY */}
                    {isAuthenticated && (
                      <div style={{
                        background: COLORS.slate[50],
                        borderRadius: '10px',
                        padding: '1rem',
                        display: 'flex',
                        gap: '0.75rem',
                        flexWrap: 'wrap',
                        alignItems: 'center'
                      }}>
                        <select
                          id={`birdie-player-${round.id}`}
                          style={{
                            padding: '0.6rem',
                            borderRadius: '8px',
                            border: `2px solid ${COLORS.primaryLight}`,
                            fontSize: '0.9rem'
                          }}
                        >
                          {round.scores.map(s => (
                            <option key={s.playerId} value={s.playerId}>{s.name}</option>
                          ))}
                        </select>
                        <select
                          id={`birdie-hole-${round.id}`}
                          style={{
                            padding: '0.6rem',
                            borderRadius: '8px',
                            border: `2px solid ${COLORS.primaryLight}`,
                            fontSize: '0.9rem'
                          }}
                        >
                          <option value="3">Hole 3 (Par 3)</option>
                          <option value="6">Hole 6 (Par 3)</option>
                          <option value="12">Hole 12 (Par 3)</option>
                          <option value="16">Hole 16 (Par 3)</option>
                        </select>
                        <button
                          onClick={() => {
                            const playerSelect = document.getElementById(`birdie-player-${round.id}`);
                            const holeSelect = document.getElementById(`birdie-hole-${round.id}`);
                            if (playerSelect && playerSelect.value) {
                              addBirdieWinner(round.id, playerSelect.value, holeSelect ? holeSelect.value : null);
                            }
                          }}
                          style={{
                            padding: '0.6rem 1.25rem',
                            background: COLORS.primary,
                            color: COLORS.white,
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '700',
                            cursor: 'pointer',
                            fontSize: '0.9rem'
                          }}
                        >
                          🍀 Log Birdie
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ROSTER */}
        {activeTab === 'roster' && (
          <div>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '2rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}>
              <h2 style={{
                fontSize: '2.5rem',
                fontFamily: 'Georgia, serif',
                color: COLORS.primaryDark,
                margin: 0,
                fontWeight: '700'
              }}>
                Players Roster
              </h2>
              {isAuthenticated && (
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <label
                    htmlFor="csv-import-input"
                    style={{
                      padding: '0.875rem 1.5rem',
                      background: COLORS.gold,
                      color: COLORS.primaryDark,
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      fontSize: '0.95rem',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                  >
                    ⬆️ Import CSV
                  </label>
                  <input
                    id="csv-import-input"
                    type="file"
                    accept=".csv"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        importPlayersFromCSV(e.target.files[0]);
                        e.target.value = '';
                      }
                    }}
                  />
                  <button
                    onClick={exportStatsCSV}
                    style={{
                      padding: '0.875rem 1.5rem',
                      background: COLORS.primaryLight,
                      color: COLORS.primaryDark,
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      fontSize: '0.95rem'
                    }}
                  >
                    ⬇️ Export Stats
                  </button>
                  <button
                    onClick={() => setShowAddPlayer(true)}
                    style={{
                      padding: '0.875rem 1.5rem',
                      background: COLORS.primary,
                      color: COLORS.white,
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: '700',
                      cursor: 'pointer',
                      fontSize: '0.95rem'
                    }}
                  >
                    ⊕ Add Player
                  </button>
                </div>
              )}
            </div>

            {isAuthenticated && (
              <div style={{
                background: `${COLORS.primaryLight}20`,
                border: `1px solid ${COLORS.primaryLight}`,
                borderRadius: '10px',
                padding: '1rem 1.5rem',
                marginBottom: '1.5rem',
                fontSize: '0.85rem',
                color: COLORS.slate[700]
              }}>
                💡 <strong>CSV Import format:</strong> FirstName,LastName,GHIN,Email,Rojo,Amarillo,Blanco,Azul — the last 4 columns are each player's whole-number Summit course handicap for that tee (leave blank or "NA" if not applicable). First row is the header. Existing players are matched and updated by GHIN number.
              </div>
            )}

            {showAddPlayer && (
              <div style={{
                background: COLORS.white,
                borderRadius: '15px',
                padding: '2rem',
                marginBottom: '2rem',
                border: `2px solid ${COLORS.primary}`
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.5rem'
                }}>
                  <h3 style={{
                    fontSize: '1.5rem',
                    color: COLORS.primaryDark,
                    margin: 0,
                    fontWeight: '700'
                  }}>
                    Add Player
                  </h3>
                  <button
                    onClick={() => setShowAddPlayer(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      fontSize: '1.5rem',
                      cursor: 'pointer',
                      color: COLORS.slate[600]
                    }}
                  >
                    ✕
                  </button>
                </div>

                <input
                  type="text"
                  placeholder="Player Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: `2px solid ${COLORS.primaryLight}`,
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />

                <input
                  type="number"
                  placeholder="Handicap"
                  value={formData.hcp}
                  onChange={(e) => setFormData({ ...formData, hcp: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: `2px solid ${COLORS.primaryLight}`,
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                  step="0.1"
                />

                <input
                  type="text"
                  placeholder="GHIN Number (optional)"
                  value={formData.ghin || ''}
                  onChange={(e) => setFormData({ ...formData, ghin: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: `2px solid ${COLORS.primaryLight}`,
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />

                <input
                  type="email"
                  placeholder="Email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.875rem',
                    border: `2px solid ${COLORS.primaryLight}`,
                    borderRadius: '8px',
                    marginBottom: '1.5rem',
                    fontSize: '1rem',
                    boxSizing: 'border-box'
                  }}
                />

                <button
                  onClick={addPlayer}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    background: COLORS.primary,
                    color: COLORS.white,
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '700',
                    fontSize: '1rem',
                    cursor: 'pointer'
                  }}
                >
                  Add Player
                </button>
              </div>
            )}

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '1.5rem'
            }}>
              {players.map(player => {
                const flight = getFlightAssignment(player.hcp);
                const stats = getPlayerStats(player.id);
                return (
                  <div
                    key={player.id}
                    style={{
                      background: COLORS.white,
                      borderRadius: '15px',
                      padding: '1.5rem',
                      border: `1px solid ${COLORS.primaryLight}`,
                      boxShadow: '0 5px 15px rgba(0,0,0,0.05)',
                      transition: 'all 0.3s ease'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.boxShadow = '0 10px 30px rgba(107, 142, 47, 0.15)'}
                    onMouseOut={(e) => e.currentTarget.style.boxShadow = '0 5px 15px rgba(0,0,0,0.05)'}
                  >
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'start',
                      marginBottom: '1rem'
                    }}>
                      <div>
                        <h3 style={{
                          fontSize: '1.2rem',
                          fontWeight: '700',
                          color: COLORS.primaryDark,
                          margin: '0 0 0.25rem'
                        }}>
                          {player.name}
                        </h3>
                        <p style={{
                          fontSize: '0.8rem',
                          color: COLORS.slate[600],
                          margin: 0
                        }}>
                          {player.isGuest ? '👥 Guest' : '⛳ Member'}{player.ghin ? ` • GHIN ${player.ghin}` : ''}
                        </p>
                      </div>
                      {isAuthenticated && (
                        <button
                          onClick={() => deletePlayer(player.id)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#FF6B6B',
                            cursor: 'pointer',
                            fontSize: '1.2rem'
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div style={{
                      background: `linear-gradient(135deg, ${COLORS.primaryLight}, ${COLORS.primary})`,
                      padding: '1rem',
                      borderRadius: '10px',
                      marginBottom: '1rem',
                      textAlign: 'center'
                    }}>
                      <p style={{
                        fontSize: '0.75rem',
                        color: COLORS.white,
                        margin: 0,
                        fontWeight: '700',
                        letterSpacing: '0.5px'
                      }}>
                        HANDICAP
                      </p>
                      <p style={{
                        fontSize: '2rem',
                        fontWeight: '700',
                        color: COLORS.white,
                        margin: '0.25rem 0 0'
                      }}>
                        {player.hcp}
                      </p>
                    </div>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '0.75rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{
                        background: COLORS.slate[50],
                        padding: '0.75rem',
                        borderRadius: '8px',
                        textAlign: 'center'
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.slate[600],
                          margin: 0,
                          fontWeight: '700'
                        }}>
                          Flight
                        </p>
                        <p style={{
                          fontSize: '1.3rem',
                          fontWeight: '700',
                          color: COLORS.primary,
                          margin: '0.25rem 0 0'
                        }}>
                          {flight}
                        </p>
                      </div>
                      <div style={{
                        background: COLORS.slate[50],
                        padding: '0.75rem',
                        borderRadius: '8px',
                        textAlign: 'center'
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.slate[600],
                          margin: 0,
                          fontWeight: '700'
                        }}>
                          Rounds
                        </p>
                        <p style={{
                          fontSize: '1.3rem',
                          fontWeight: '700',
                          color: COLORS.primary,
                          margin: '0.25rem 0 0'
                        }}>
                          {stats.roundsPlayed}
                        </p>
                      </div>
                    </div>

                    {player.email && (
                      <p style={{
                        fontSize: '0.8rem',
                        color: COLORS.slate[600],
                        margin: '0 0 1rem',
                        textBreak: 'break-word'
                      }}>
                        {player.email}
                      </p>
                    )}

                    {player.teeHandicaps && Object.keys(player.teeHandicaps).length > 0 && (
                      <div style={{
                        display: 'flex',
                        gap: '0.5rem',
                        flexWrap: 'wrap',
                        marginBottom: '1rem'
                      }}>
                        {TEE_COLORS.filter(tee => player.teeHandicaps[tee] !== undefined).map(tee => (
                          <span key={tee} style={{
                            fontSize: '0.7rem',
                            background: COLORS.slate[100],
                            color: COLORS.primaryDark,
                            padding: '0.25rem 0.6rem',
                            borderRadius: '12px',
                            fontWeight: '600'
                          }}>
                            {tee}: {player.teeHandicaps[tee]}
                          </span>
                        ))}
                      </div>
                    )}

                    {((player.preferredPartners && player.preferredPartners.length > 0) ||
                      (player.restrictedPartners && player.restrictedPartners.length > 0)) && (
                      <div style={{ marginBottom: '1rem', fontSize: '0.75rem' }}>
                        {player.preferredPartners && player.preferredPartners.length > 0 && (
                          <p style={{ margin: '0 0 0.25rem', color: COLORS.primary }}>
                            ✅ Prefers: {player.preferredPartners.map(id => players.find(p => p.id === id)?.name).filter(Boolean).join(', ')}
                          </p>
                        )}
                        {player.restrictedPartners && player.restrictedPartners.length > 0 && (
                          <p style={{ margin: 0, color: '#C0392B' }}>
                            🚫 Avoid: {player.restrictedPartners.map(id => players.find(p => p.id === id)?.name).filter(Boolean).join(', ')}
                          </p>
                        )}
                      </div>
                    )}

                    {isAuthenticated && (
                      <button
                        onClick={() => setEditingPairingsFor(editingPairingsFor === player.id ? null : player.id)}
                        style={{
                          width: '100%',
                          padding: '0.6rem',
                          background: editingPairingsFor === player.id ? COLORS.primary : COLORS.slate[50],
                          color: editingPairingsFor === player.id ? COLORS.white : COLORS.primaryDark,
                          border: `2px solid ${COLORS.primaryLight}`,
                          borderRadius: '8px',
                          fontWeight: '700',
                          cursor: 'pointer',
                          fontSize: '0.8rem'
                        }}
                      >
                        🔗 Manage Pairings
                      </button>
                    )}

                    {editingPairingsFor === player.id && (
                      <div style={{
                        marginTop: '1rem',
                        padding: '1rem',
                        background: COLORS.slate[50],
                        borderRadius: '10px',
                        border: `1px solid ${COLORS.primaryLight}`
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          color: COLORS.primary,
                          margin: '0 0 0.5rem',
                          textTransform: 'uppercase'
                        }}>
                          ✅ Prefer to play with
                        </p>
                        <div style={{ maxHeight: '150px', overflowY: 'auto', marginBottom: '1rem' }}>
                          {players.filter(p => p.id !== player.id).map(other => (
                            <label key={`pref-${other.id}`} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              fontSize: '0.8rem',
                              padding: '0.25rem 0',
                              cursor: 'pointer'
                            }}>
                              <input
                                type="checkbox"
                                checked={(player.preferredPartners || []).includes(other.id)}
                                onChange={() => togglePreferredPartner(player.id, other.id)}
                              />
                              {other.name}
                            </label>
                          ))}
                        </div>

                        <p style={{
                          fontSize: '0.75rem',
                          fontWeight: '700',
                          color: '#C0392B',
                          margin: '0 0 0.5rem',
                          textTransform: 'uppercase'
                        }}>
                          🚫 Cannot play with
                        </p>
                        <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
                          {players.filter(p => p.id !== player.id).map(other => (
                            <label key={`restrict-${other.id}`} style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              fontSize: '0.8rem',
                              padding: '0.25rem 0',
                              cursor: 'pointer'
                            }}>
                              <input
                                type="checkbox"
                                checked={(player.restrictedPartners || []).includes(other.id)}
                                onChange={() => toggleRestrictedPartner(player.id, other.id)}
                              />
                              {other.name}
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STATS */}
        {activeTab === 'stats' && (
          <div>
            <h2 style={{
              fontSize: '2.5rem',
              fontFamily: 'Georgia, serif',
              color: COLORS.primaryDark,
              margin: '0 0 2rem',
              fontWeight: '700'
            }}>
              Player Statistics
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '2rem'
            }}>
              {players.map(player => {
                const stats = getPlayerStats(player.id);
                return (
                  <div
                    key={player.id}
                    style={{
                      background: COLORS.white,
                      borderRadius: '15px',
                      padding: '2rem',
                      border: `1px solid ${COLORS.primaryLight}`,
                      boxShadow: '0 5px 20px rgba(0,0,0,0.08)'
                    }}
                  >
                    <h3 style={{
                      fontSize: '1.4rem',
                      fontWeight: '700',
                      color: COLORS.primaryDark,
                      margin: '0 0 1.5rem'
                    }}>
                      {player.name}
                    </h3>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '1rem',
                      marginBottom: '1rem'
                    }}>
                      <div style={{
                        background: `linear-gradient(135deg, ${COLORS.primaryLight}, ${COLORS.primary})`,
                        padding: '1rem',
                        borderRadius: '10px',
                        textAlign: 'center'
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.white,
                          margin: 0,
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          Rounds
                        </p>
                        <p style={{
                          fontSize: '2rem',
                          fontWeight: '700',
                          color: COLORS.white,
                          margin: '0.5rem 0 0'
                        }}>
                          {stats.roundsPlayed}
                        </p>
                      </div>

                      <div style={{
                        background: COLORS.slate[50],
                        padding: '1rem',
                        borderRadius: '10px',
                        textAlign: 'center'
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.slate[600],
                          margin: 0,
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          Avg Gross
                        </p>
                        <p style={{
                          fontSize: '2rem',
                          fontWeight: '700',
                          color: COLORS.primaryDark,
                          margin: '0.5rem 0 0'
                        }}>
                          {stats.avgGross}
                        </p>
                      </div>

                      <div style={{
                        background: COLORS.slate[50],
                        padding: '1rem',
                        borderRadius: '10px',
                        textAlign: 'center'
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.slate[600],
                          margin: 0,
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          Best
                        </p>
                        <p style={{
                          fontSize: '2rem',
                          fontWeight: '700',
                          color: COLORS.primaryDark,
                          margin: '0.5rem 0 0'
                        }}>
                          {stats.bestGross}
                        </p>
                      </div>

                      <div style={{
                        background: COLORS.gold + '20',
                        padding: '1rem',
                        borderRadius: '10px',
                        textAlign: 'center',
                        border: `1px solid ${COLORS.gold}`
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: COLORS.primaryDark,
                          margin: 0,
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          Net Wins
                        </p>
                        <p style={{
                          fontSize: '2rem',
                          fontWeight: '700',
                          color: COLORS.gold,
                          margin: '0.5rem 0 0'
                        }}>
                          {stats.wins}
                        </p>
                      </div>

                      <div style={{
                        background: '#FFE8E8',
                        padding: '1rem',
                        borderRadius: '10px',
                        textAlign: 'center',
                        border: '1px solid #FFB3B3',
                        gridColumn: '1 / -1'
                      }}>
                        <p style={{
                          fontSize: '0.75rem',
                          color: '#CC0000',
                          margin: 0,
                          fontWeight: '700',
                          textTransform: 'uppercase'
                        }}>
                          ⚫ Tanga Awards
                        </p>
                        <p style={{
                          fontSize: '1.8rem',
                          fontWeight: '700',
                          color: '#CC0000',
                          margin: '0.5rem 0 0'
                        }}>
                          {stats.tangas}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ADMIN */}
        {activeTab === 'admin' && isAuthenticated && (
          <div>
            <h2 style={{
              fontSize: '2.5rem',
              fontFamily: 'Georgia, serif',
              color: COLORS.primaryDark,
              margin: '0 0 2rem',
              fontWeight: '700'
            }}>
              ⚙️ Admin Panel
            </h2>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '2rem'
            }}>
              {[
                { label: 'Total Players', value: players.length, icon: '👥', color: COLORS.primary },
                { label: 'Rounds Played', value: rounds.length, icon: '⛳', color: COLORS.primaryLight },
                { label: 'Tournaments', value: tournaments.length, icon: '🏆', color: COLORS.gold },
              ].map((stat, idx) => (
                <div
                  key={idx}
                  style={{
                    background: COLORS.white,
                    borderRadius: '15px',
                    padding: '2rem',
                    border: `2px solid ${stat.color}`,
                    boxShadow: `0 5px 20px ${stat.color}22`
                  }}
                >
                  <p style={{
                    fontSize: '0.85rem',
                    color: COLORS.slate[600],
                    margin: 0,
                    fontWeight: '700',
                    textTransform: 'uppercase',
                    letterSpacing: '1px'
                  }}>
                    {stat.icon} {stat.label}
                  </p>
                  <p style={{
                    fontSize: '3rem',
                    fontWeight: '700',
                    color: stat.color,
                    margin: '1rem 0 0'
                  }}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* FOOTER */}
      <footer style={{
        background: `linear-gradient(135deg, ${COLORS.primaryDark}, ${COLORS.primary})`,
        color: COLORS.white,
        padding: '3rem 1rem',
        marginTop: '4rem',
        textAlign: 'center'
      }}>
        <h3 style={{
          fontSize: '1.3rem',
          fontFamily: 'Georgia, serif',
          margin: '0 0 0.5rem',
          fontWeight: '700'
        }}>
          Regina Golf Club
        </h3>
        <p style={{
          color: COLORS.primaryLight,
          margin: '0 0 1rem',
          fontSize: '0.95rem'
        }}>
          Caribbean Championship Scoring System
        </p>
        <p style={{
          color: COLORS.primaryLight + '99',
          fontSize: '0.85rem',
          margin: 0
        }}>
          {COURSE_NAME}
        </p>
      </footer>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        * {
          scroll-behavior: smooth;
        }
      `}</style>
    </div>
  );
};

export default GolfScoringPremium;
