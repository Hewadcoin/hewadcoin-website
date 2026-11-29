/* HEWAD COIN — original HDC Global Leaderboard.
   Uses the authenticated leaderboard RPC; no demo rows or client-side ranking. */
(function () {
  'use strict';

  var doc = document;
  var db = (typeof hwcSupabase !== 'undefined' ? hwcSupabase : (window.hwcSupabase || window.supabase));
  var tileObserver = null;
  var opened = false;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function amount(value) {
    var n = Number(value || 0);
    return (Number.isFinite(n) ? n : 0).toLocaleString(undefined, { maximumFractionDigits: 8 });
  }

  function dateLabel(value) {
    if (!value) return '—';
    var d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function notify(message) {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else window.alert(message);
  }

  function rankMark(rank) {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return String(rank).padStart(3, '0');
  }

  function rankClass(rank) {
    return rank <= 3 ? 'is-top-' + rank : '';
  }

  function field(label, value, icon) {
    return '<div class="hwc-lb-field"><span>' + icon + ' ' + label + '</span><strong>' + value + '</strong></div>';
  }

  function memberDetails(member) {
    return [
      field('Total Staked', amount(member.total_staked) + ' HDC', '💰'),
      field('Positions', amount(member.positions), '📊'),
      field('Referrals', amount(member.referrals), '🤝'),
      field('Active Referrals', amount(member.active_referrals), '🟢'),
      field('Registration Date', dateLabel(member.registration_date), '📅'),
      field('Referral Earnings', amount(member.referral_earnings) + ' HDC', '🎁')
    ].join('');
  }

  function memberCard(member, isMine) {
    var rank = Number(member.rank || 0);
    var score = Number(member.score || 0);
    var name = esc(member.name || 'HEWAD Member');
    var mine = isMine ? ' is-mine' : '';
    var id = esc(member.user_id || '');
    return '<article class="hwc-lb-card ' + rankClass(rank) + mine + '" data-hwc-rank-user="' + id + '">' +
      '<details class="hwc-lb-details" ' + (isMine ? 'data-hwc-my-details' : '') + '>' +
        '<summary class="hwc-lb-summary">' +
          '<span class="hwc-lb-rank">' + rankMark(rank) + '</span>' +
          '<span class="hwc-lb-member"><strong>' + name + (isMine ? ' <em>YOU</em>' : '') + '</strong><small>GLOBAL POSITION #' + rank + '</small></span>' +
          '<span class="hwc-lb-stake"><strong>' + amount(member.total_staked) + '</strong><small>HDC STAKED</small></span>' +
          '<span class="hwc-lb-expand" aria-hidden="true">⌄</span>' +
        '</summary>' +
        '<div class="hwc-lb-expanded">' +
          '<div class="hwc-lb-score"><span>LEAGUE SCORE</span><strong>' + score.toFixed(2) + ' / 100</strong></div>' +
          '<div class="hwc-lb-fields">' + memberDetails(member) + '</div>' +
        '</div>' +
      '</details>' +
    '</article>';
  }

  function personalCard(member) {
    return '<section class="hwc-lb-personal" id="hwcMyRankCard">' +
      '<div class="hwc-lb-personal-head"><span>📍 YOUR POSITION</span><strong>#' + Number(member.rank || 0) + '</strong></div>' +
      '<p>Your current position is outside the Top 200. Your personal ranking details are shown here; this does not add your account to the public Top 200 list.</p>' +
      '<div class="hwc-lb-score"><span>LEAGUE SCORE</span><strong>' + Number(member.score || 0).toFixed(2) + ' / 100</strong></div>' +
      '<div class="hwc-lb-fields">' + memberDetails(member) + '</div>' +
    '</section>';
  }

  function ensureStyles() {
    if (doc.getElementById('hwc-leaderboard-styles')) return;
    var style = doc.createElement('style');
    style.id = 'hwc-leaderboard-styles';
    style.textContent = [
      '#modulePage[data-hwc-active-module="leaderboard"]{padding-bottom:28px!important}',
      '.hwc-lb-wrap{max-width:880px;margin:0 auto;color:#f5f2e9}',
      '.hwc-lb-hero{position:relative;overflow:hidden;padding:22px 18px 18px;border:1px solid rgba(214,174,87,.35);border-radius:20px;background:radial-gradient(ellipse at 90% 0%,rgba(20,112,82,.28),transparent 45%),linear-gradient(145deg,#111b20,#0b1015 72%);box-shadow:0 16px 38px rgba(0,0,0,.24)}',
      '.hwc-lb-eyebrow{font-size:10px;letter-spacing:2.4px;color:#c9a95e;font-weight:800}',
      '.hwc-lb-hero h2{margin:8px 0 4px;font-size:25px;letter-spacing:1.4px;color:#f7f0df}',
      '.hwc-lb-hero p{margin:0;color:#aab5b0;font-size:12px}',
      '.hwc-lb-total{display:flex;align-items:end;justify-content:space-between;margin-top:18px;padding-top:14px;border-top:1px solid rgba(214,174,87,.2)}',
      '.hwc-lb-total strong{font-size:25px;color:#e2c16f;letter-spacing:.5px}',
      '.hwc-lb-total span{font-size:10px;color:#aab5b0;letter-spacing:1px}',
      '.hwc-lb-mybox{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 0;padding:14px 15px;border:1px solid rgba(214,174,87,.4);border-radius:16px;background:linear-gradient(115deg,rgba(107,81,31,.24),rgba(18,31,29,.82))}',
      '.hwc-lb-mybox small{display:block;color:#b9b7aa;font-size:10px;letter-spacing:1.4px;font-weight:800}',
      '.hwc-lb-mybox strong{display:block;margin-top:3px;color:#f1d17a;font-size:26px;line-height:1.1}',
      '.hwc-lb-mybox .hwc-lb-total-count{font-size:11px;color:#aab5b0;margin-top:5px}',
      '.hwc-lb-mybox button{flex:0 0 auto;border:1px solid #b8954b;border-radius:11px;padding:10px 12px;background:#d2ad5e;color:#17150f;font-size:11px;font-weight:900;letter-spacing:.3px}',
      '.hwc-lb-section-title{display:flex;align-items:center;justify-content:space-between;margin:22px 2px 10px}',
      '.hwc-lb-section-title strong{font-size:13px;letter-spacing:1.4px;color:#e9dfc7}',
      '.hwc-lb-section-title span{font-size:10px;color:#87958e}',
      '.hwc-lb-card{margin:9px 0;border:1px solid #293a37;border-radius:15px;overflow:hidden;background:linear-gradient(110deg,#121b1c,#101519)}',
      '.hwc-lb-card.is-top-1{border-color:#cda74f;box-shadow:0 0 0 1px rgba(205,167,79,.12)}',
      '.hwc-lb-card.is-top-2{border-color:#82949a}',
      '.hwc-lb-card.is-top-3{border-color:#a9784c}',
      '.hwc-lb-card.is-mine{outline:2px solid #d7b65f;outline-offset:2px}',
      '.hwc-lb-details{width:100%}',
      '.hwc-lb-summary{display:flex;align-items:center;gap:11px;list-style:none;padding:13px 12px;cursor:pointer;min-height:58px}',
      '.hwc-lb-summary::-webkit-details-marker{display:none}',
      '.hwc-lb-rank{display:grid;place-items:center;flex:0 0 42px;height:42px;border-radius:12px;background:#202c2b;color:#d8bd79;font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}',
      '.is-top-1 .hwc-lb-rank{background:rgba(203,162,66,.18);color:#f2d47d;font-size:23px}',
      '.is-top-2 .hwc-lb-rank{background:rgba(160,180,187,.14);color:#d8e2e5;font-size:23px}',
      '.is-top-3 .hwc-lb-rank{background:rgba(168,116,73,.16);color:#dba77d;font-size:23px}',
      '.hwc-lb-member{display:block;flex:1;min-width:0}',
      '.hwc-lb-member strong{display:block;color:#f3f0e8;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.hwc-lb-member em{font-style:normal;color:#d9bd6f;font-size:9px;letter-spacing:1px;margin-left:4px}',
      '.hwc-lb-member small,.hwc-lb-stake small{display:block;margin-top:4px;color:#87958e;font-size:9px;letter-spacing:.8px}',
      '.hwc-lb-stake{text-align:right;max-width:42%;min-width:0}',
      '.hwc-lb-stake strong{display:block;color:#d8c17e;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}',
      '.hwc-lb-expand{color:#b9a15f;font-size:18px;transition:transform .18s ease}',
      '.hwc-lb-details[open] .hwc-lb-expand{transform:rotate(180deg)}',
      '.hwc-lb-expanded{padding:0 13px 13px;border-top:1px solid #293a37}',
      '.hwc-lb-score{display:flex;justify-content:space-between;gap:10px;padding:11px 0;color:#8e9a94;font-size:10px;letter-spacing:1px}',
      '.hwc-lb-score strong{color:#d9bd6f;font-size:11px;letter-spacing:.4px}',
      '.hwc-lb-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.hwc-lb-field{min-width:0;padding:10px;border:1px solid #263431;border-radius:10px;background:rgba(255,255,255,.025)}',
      '.hwc-lb-field span{display:block;color:#91a099;font-size:10px;line-height:1.35}',
      '.hwc-lb-field strong{display:block;margin-top:5px;color:#f0eadc;font-size:12px;overflow-wrap:anywhere}',
      '.hwc-lb-rule{margin:14px 0;padding:12px 13px;border:1px solid #293a37;border-radius:13px;background:#111819;color:#aeb8b0;font-size:11px;line-height:1.65}',
      '.hwc-lb-rule strong{color:#e2c16f}',
      '.hwc-lb-personal{margin:18px 0;padding:15px;border:1px solid #cda74f;border-radius:16px;background:linear-gradient(135deg,rgba(91,70,31,.26),rgba(18,31,29,.9))}',
      '.hwc-lb-personal-head{display:flex;align-items:center;justify-content:space-between;color:#d8bd79;font-size:11px;letter-spacing:1.1px;font-weight:900}',
      '.hwc-lb-personal-head strong{font-size:24px;color:#f2d47d}',
      '.hwc-lb-personal p{color:#aab5b0;font-size:11px;line-height:1.5}',
      '.hwc-lb-empty,.hwc-lb-error{padding:22px 14px;border:1px solid #293a37;border-radius:14px;text-align:center;color:#aab5b0;background:#111819}',
      '.hwc-lb-back{display:inline-flex;align-items:center;gap:7px;margin:0 0 12px;padding:8px 12px;border:1px solid #45534d;border-radius:10px;background:#141c1d;color:#e8dfc8;font-size:12px;font-weight:700}',
      '@media(max-width:480px){.hwc-lb-hero{padding:18px 14px}.hwc-lb-hero h2{font-size:22px}.hwc-lb-summary{gap:8px;padding:11px 9px}.hwc-lb-rank{flex-basis:37px;height:39px}.hwc-lb-member strong{font-size:12px}.hwc-lb-stake{max-width:39%}.hwc-lb-stake strong{font-size:11px}.hwc-lb-fields{grid-template-columns:1fr 1fr}.hwc-lb-field{padding:9px}.hwc-lb-field strong{font-size:11px}.hwc-lb-mybox button{padding:9px 10px;font-size:10px}}',
      '@media(max-width:350px){.hwc-lb-fields{grid-template-columns:1fr}.hwc-lb-mybox{align-items:flex-start;flex-direction:column}.hwc-lb-mybox button{width:100%}}'
    ].join('');
    doc.head.appendChild(style);
  }

  function restoreDashboard(page, memberCards, memberCard) {
    page.classList.remove('active');
    page.hidden = true;
    page.removeAttribute('data-hwc-active-module');
    var main = doc.getElementById('dashboardMain');
    if (main) main.classList.add('active');
    memberCards.forEach(function (el) {
      if (el.getAttribute('data-hwc-leaderboard-card-hidden') === '1') {
        el.hidden = false;
        el.removeAttribute('data-hwc-leaderboard-card-hidden');
      }
    });
    if (memberCard) memberCard.hidden = false;
    doc.defaultView.scrollTo(0, 0);
  }

  function openPage(html) {
    var dash = doc.getElementById('dashboard');
    var page = doc.getElementById('modulePage');
    var card = doc.getElementById('memberCard');
    if (!dash || !page) {
      notify('Leaderboard is not available right now. Please refresh.');
      return null;
    }
    var memberCards = Array.prototype.slice.call(dash.querySelectorAll(
      '#memberCard,#member-card,[id*="memberCard"],[id*="member-card"],[class*="member-card"],[class*="gold-member-card"]'
    ));
    memberCards.forEach(function (el) {
      if (!el.hidden) {
        el.setAttribute('data-hwc-leaderboard-card-hidden', '1');
        el.hidden = true;
      }
    });
    if (card) card.hidden = true;
    dash.querySelectorAll('.dash-subpage').forEach(function (el) { el.classList.remove('active'); });
    page.hidden = false;
    page.classList.add('active');
    page.setAttribute('data-hwc-active-module', 'leaderboard');
    page.innerHTML = '<button type="button" class="hwc-lb-back" id="hwcLeaderboardBack">← Dashboard</button>' + html;
    doc.getElementById('hwcLeaderboardBack').addEventListener('click', function () {
      restoreDashboard(page, memberCards, card);
    });
    doc.defaultView.scrollTo(0, 0);
    return page;
  }

  function jumpToMyRank(data) {
    var member = data.my_rank;
    if (!member) return;
    var target = null;
    if (Number(member.rank) <= 200) {
      target = doc.querySelector('[data-hwc-rank-user="' + member.user_id + '"]');
      var details = target && target.querySelector('details');
      if (details) details.open = true;
    } else {
      target = doc.getElementById('hwcMyRankCard');
    }
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      target.classList.add('is-mine');
    }
  }

  function renderLeaderboard(data) {
    var entries = Array.isArray(data.top_members) ? data.top_members : [];
    var mine = data.my_rank || null;
    var total = Number(data.total_members || 0);
    var myRank = mine ? Number(mine.rank) : null;
    var rows = entries.map(function (entry) {
      return memberCard(entry, mine && entry.user_id === mine.user_id);
    }).join('');
    var myExtra = mine && myRank > 200 ? personalCard(mine) : '';
    var html = '<div class="hwc-lb-wrap">' +
      '<section class="hwc-lb-hero">' +
        '<div class="hwc-lb-eyebrow">HEWAD COIN · HDC ECOSYSTEM</div>' +
        '<h2>GLOBAL LEAGUE</h2>' +
        '<p>Performance earns position. Your activity moves your rank.</p>' +
        '<div class="hwc-lb-total"><strong>TOP 200</strong><span>' + total.toLocaleString() + ' ELIGIBLE MEMBERS</span></div>' +
      '</section>' +
      '<section class="hwc-lb-mybox">' +
        '<div><small>📍 YOUR CURRENT RANK</small><strong>' + (mine ? '#' + myRank : '—') + '</strong><div class="hwc-lb-total-count">' + (mine ? 'OUT OF ' + total.toLocaleString() + ' MEMBERS' : 'Your account is not currently ranked') + '</div></div>' +
        '<button type="button" id="hwcLeaderboardMyRank">FIND MY PLACE ↓</button>' +
      '</section>' +
      '<div class="hwc-lb-section-title"><strong>🏅 THE 200 LEADING MEMBERS</strong><span>' + entries.length + ' SHOWN</span></div>' +
      (rows || '<div class="hwc-lb-empty">No leaderboard members are available yet.</div>') +
      myExtra +
      '<div class="hwc-lb-rule"><strong>RANKING FORMULA</strong><br>💰 Total Staked HDC — 40% &nbsp;·&nbsp; 🟢 Active Referrals — 35% &nbsp;·&nbsp; 🎁 Referral Earnings — 25%.<br>📊 Positions and 📅 registration date are displayed; registration date decides a tie only after all three scoring values are equal.</div>' +
    '</div>';
    var page = openPage(html);
    if (!page) return;
    var jump = doc.getElementById('hwcLeaderboardMyRank');
    if (jump) jump.addEventListener('click', function () { jumpToMyRank(data); });
  }

  async function openLeaderboard() {
    if (opened) return;
    opened = true;
    if (!db || !db.auth || !db.rpc) {
      opened = false;
      notify('Leaderboard could not connect to the HEWAD account service.');
      return;
    }
    var page = openPage('<div class="hwc-lb-wrap"><div class="hwc-lb-empty">Loading the live HDC rankings…</div></div>');
    if (!page) {
      opened = false;
      return;
    }
    ensureStyles();
    try {
      var auth = await db.auth.getUser();
      if (auth.error || !auth.data || !auth.data.user) throw new Error('Please sign in to view the leaderboard.');
      var result = await db.rpc('hwc_global_leaderboard');
      if (result.error) throw result.error;
      renderLeaderboard(result.data || {});
    } catch (error) {
      var host = doc.querySelector('#modulePage .hwc-module-content') || doc.getElementById('modulePage');
      var target = doc.getElementById('modulePage');
      if (target) target.innerHTML = '<button type="button" class="hwc-lb-back" id="hwcLeaderboardBack">← Dashboard</button><div class="hwc-lb-wrap"><div class="hwc-lb-error">' + esc(error.message || 'Could not load the leaderboard.') + '</div></div>';
      var back = doc.getElementById('hwcLeaderboardBack');
      if (back) back.addEventListener('click', function () {
        var pageNode = doc.getElementById('modulePage');
        var cards = Array.prototype.slice.call(doc.querySelectorAll('[data-hwc-leaderboard-card-hidden="1"]'));
        restoreDashboard(pageNode, cards, doc.getElementById('memberCard'));
      });
      console.error('HEWAD Leaderboard:', error);
    } finally {
      opened = false;
    }
  }

  function installTile() {
    if (doc.getElementById('hwcLeaderboardTile')) return true;
    var referralTile = doc.querySelector('.dash-tile[data-action="Referral"]');
    if (!referralTile || !referralTile.parentElement) return false;

    /* Keep only the Leaderboard tile created here, after Referral.
       Remove any older/static duplicate from the dashboard grid first. */
    Array.prototype.slice.call(doc.querySelectorAll('.dash-tile')).forEach(function (existing) {
      if (existing.id === 'hwcLeaderboardTile') return;
      var action = String(existing.getAttribute('data-action') || '').trim().toLowerCase();
      var label = String(existing.innerText || existing.textContent || '').replace(/\\s+/g, ' ').trim();
      if (action === 'leaderboard' || /^leaderboard$/i.test(label)) existing.remove();
    });

    var tile = referralTile.cloneNode(true);
    tile.id = 'hwcLeaderboardTile';
    tile.setAttribute('data-action', 'Leaderboard');
    tile.setAttribute('data-hwc-leaderboard-open', '1');
    tile.setAttribute('aria-label', 'Leaderboard');
    tile.removeAttribute('onclick');
    tile.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
    var replaced = false;
    var walker = doc.createTreeWalker(tile, doc.defaultView.NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (/referral/i.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(/referral/ig, 'Leaderboard');
        replaced = true;
      } else if (/🤝|👥/.test(node.nodeValue)) {
        node.nodeValue = node.nodeValue.replace(/🤝|👥/g, '🏆');
      }
    }
    var icon = tile.querySelector('[class*="icon"]');
    if (icon) icon.textContent = '🏆';
    if (!replaced) {
      var label = tile.querySelector('.dash-tile-title,.dash-tile-label,.tile-title,.tile-label') || tile.lastElementChild;
      if (label) label.textContent = 'Leaderboard';
      else tile.appendChild(doc.createTextNode('Leaderboard'));
    }
    referralTile.parentElement.insertBefore(tile, referralTile.nextSibling);
    tile.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      openLeaderboard();
    }, true);
    return true;
  }

  function boot() {
    ensureStyles();
    if (installTile()) return;
    if (tileObserver) return;
    tileObserver = new MutationObserver(function () {
      if (installTile()) {
        tileObserver.disconnect();
        tileObserver = null;
      }
    });
    tileObserver.observe(doc.body, { childList: true, subtree: true });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
  doc.addEventListener('click', function (event) {
    var tile = event.target && event.target.closest ? event.target.closest('[data-hwc-leaderboard-open]') : null;
    if (!tile) return;
    event.preventDefault();
    event.stopPropagation();
    openLeaderboard();
  }, true);
})();
