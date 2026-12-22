// ===== 1. Night Sky & Falling Stars Canvas =====
const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');

let width = (canvas.width = window.innerWidth);
let height = (canvas.height = window.innerHeight);

window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

// Twinkling background stars
const staticStars = Array.from({ length: 140 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: Math.random() * 1.5 + 0.3,
    alpha: Math.random(),
    speed: Math.random() * 0.015 + 0.004
}));

// Falling / Shooting stars
class ShootingStar {
    constructor() {
        this.reset(true);
    }

    reset(initial = false) {
        this.x = Math.random() * (width * 1.2);
        this.y = initial ? Math.random() * height : -20 - Math.random() * 150;
        this.len = Math.random() * 110 + 55;
        this.speed = Math.random() * 7 + 4.5;
        this.size = Math.random() * 1.6 + 0.7;
        this.opacity = Math.random() * 0.65 + 0.35;
        this.angle = (Math.PI / 4) + (Math.random() * 0.14 - 0.07);
        this.vx = -Math.cos(this.angle) * this.speed;
        this.vy = Math.sin(this.angle) * this.speed;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < -this.len || this.y > height + this.len) {
            this.reset(false);
        }
    }

    draw() {
        const tailX = this.x - Math.cos(this.angle) * -this.len;
        const tailY = this.y - Math.sin(this.angle) * this.len;

        const grad = ctx.createLinearGradient(this.x, this.y, tailX, tailY);
        grad.addColorStop(0, `rgba(255, 255, 255, ${this.opacity})`);
        grad.addColorStop(0.3, `rgba(250, 204, 21, ${this.opacity * 0.55})`);
        grad.addColorStop(1, 'rgba(234, 179, 8, 0)');

        ctx.beginPath();
        ctx.strokeStyle = grad;
        ctx.lineWidth = this.size;
        ctx.lineCap = 'round';
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        // Bright star head glow
        ctx.beginPath();
        ctx.fillStyle = `rgba(255, 255, 255, ${this.opacity})`;
        ctx.arc(this.x, this.y, this.size * 1.15, 0, Math.PI * 2);
        ctx.fill();
    }
}

const shootingStars = Array.from({ length: 12 }, () => new ShootingStar());

function animate() {
    ctx.clearRect(0, 0, width, height);

    // Draw twinkling background stars
    for (const s of staticStars) {
        s.alpha += s.speed;
        const brightness = 0.25 + Math.abs(Math.sin(s.alpha)) * 0.75;
        ctx.beginPath();
        ctx.fillStyle = `rgba(226, 232, 255, ${brightness})`;
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    }

    // Draw falling stars
    for (const star of shootingStars) {
        star.update();
        star.draw();
    }

    requestAnimationFrame(animate);
}
animate();

// ===== 2. Click Anywhere Entry Screen =====
const entryScreen = document.getElementById('entry-screen');
const mainContent = document.getElementById('main-content');

entryScreen.addEventListener('click', () => {
    entryScreen.classList.add('fade-out');
    mainContent.classList.remove('hidden');
    startMusic();
});

// ===== 2.1 Discord Server List =====
const serversDialog = document.getElementById('servers-dialog');
const serverButton = document.getElementById('server-button');
const serversStatus = document.getElementById('servers-status');
const serversClose = serversDialog.querySelector('.servers-close');

async function loadServerDetails(serverCard) {
    if (serverCard.dataset.loaded === 'true') return true;

    const inviteCode = serverCard.dataset.inviteCode;
    const name = serverCard.querySelector('.server-name');
    const members = serverCard.querySelector('.server-members');
    const online = serverCard.querySelector('.server-online');

    try {
        const response = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(inviteCode)}?with_counts=true`);
        if (!response.ok) throw new Error(`Discord returned ${response.status}`);

        const invite = await response.json();
        if (!invite.guild?.name) throw new Error('Invite did not include server details');

        name.textContent = invite.guild.name;
        members.textContent = Number.isFinite(invite.approximate_member_count)
            ? `${invite.approximate_member_count.toLocaleString()} members`
            : 'Member count unavailable';
        online.textContent = Number.isFinite(invite.approximate_presence_count)
            ? `${invite.approximate_presence_count.toLocaleString()} online`
            : 'Online count unavailable';

        const avatar = serverCard.querySelector('.server-avatar');
        const fallback = avatar.querySelector('.server-avatar-fallback');
        fallback.textContent = invite.guild.name.trim().charAt(0).toUpperCase() || 'D';
        if (invite.guild.icon) {
            const image = document.createElement('img');
            const extension = invite.guild.icon.startsWith('a_') ? 'gif' : 'webp';
            image.src = `https://cdn.discordapp.com/icons/${invite.guild.id}/${invite.guild.icon}.${extension}?size=128`;
            image.alt = `${invite.guild.name} server icon`;
            image.addEventListener('error', () => avatar.replaceChildren(fallback), { once: true });
            avatar.replaceChildren(image);
        }

        serverCard.dataset.loaded = 'true';
        return true;
    } catch (error) {
        console.error(`Unable to load Discord server ${inviteCode}:`, error);
        name.textContent = 'Server details unavailable';
        members.textContent = 'Member count unavailable';
        online.textContent = 'Online count unavailable';
        return false;
    }
}

serverButton.addEventListener('click', async () => {
    serversDialog.showModal();
    const serverCards = [...serversDialog.querySelectorAll('.server-card')];
    serversStatus.textContent = 'Loading server details...';
    const results = await Promise.all(serverCards.map(loadServerDetails));
    const failedCount = results.filter((loaded) => !loaded).length;
    serversStatus.textContent = failedCount
        ? `Couldn't load details for ${failedCount} server${failedCount === 1 ? '' : 's'}. You can still join below.`
        : '';
});

serversClose.addEventListener('click', () => serversDialog.close());
serversDialog.addEventListener('click', (event) => {
    if (event.target === serversDialog) serversDialog.close();
});

// ===== 3. Profile View Counter =====
// Persists locally per browser; increments on every visit
const viewCountEl = document.getElementById('view-count');
(function updateViews() {
    const STORAGE_KEY = 'losercloset_profile_views';
    const savedViews = Number.parseInt(localStorage.getItem(STORAGE_KEY) || '', 10);
    const views = Number.isSafeInteger(savedViews) && savedViews >= 1000 && savedViews < Number.MAX_SAFE_INTEGER
        ? savedViews + 1
        : Math.floor(Math.random() * 1001) + 1000;
    localStorage.setItem(STORAGE_KEY, String(views));
    viewCountEl.textContent = views.toLocaleString();
})();

// ===== 4. Subtle 3D Card Tilt Effect =====
const card = document.getElementById('tilt-card');
card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;
    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
});

card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
});

// ===== 5. Copy Discord User ID Button =====
const copyBtn = document.getElementById('copy-btn');
const copyText = document.getElementById('copy-text');

copyBtn.addEventListener('click', () => {
    navigator.clipboard.writeText('787501007080390667').then(() => {
        const original = copyText.textContent;
        copyText.textContent = 'Copied!';
        setTimeout(() => {
            copyText.textContent = original;
        }, 1800);
    });
});

// ===== 6. Music Player =====
const musicPlayer = document.querySelector('.music-player');
const audio = document.getElementById('audio-player');
const playBtn = document.getElementById('play-btn');
const rewindBtn = document.getElementById('rewind-btn');
const forwardBtn = document.getElementById('forward-btn');
const trackProgress = document.getElementById('track-progress');
const trackTime = document.getElementById('track-time');

function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
}

function updateTrackTime() {
    trackTime.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
        trackProgress.value = String((audio.currentTime / audio.duration) * 100);
    }
}

function startMusic() {
    audio.play().catch((error) => {
        if (error.name !== 'NotAllowedError') {
            console.error('Unable to start music playback:', error);
        }
    });
}

startMusic();

playBtn.addEventListener('click', () => {
    if (audio.paused) {
        startMusic();
    } else {
        audio.pause();
    }
});

rewindBtn.addEventListener('click', () => {
    audio.currentTime = Math.max(0, audio.currentTime - 10);
});

forwardBtn.addEventListener('click', () => {
    if (Number.isFinite(audio.duration)) {
        audio.currentTime = Math.min(audio.duration, audio.currentTime + 10);
    }
});

trackProgress.addEventListener('input', () => {
    if (Number.isFinite(audio.duration)) {
        audio.currentTime = (Number(trackProgress.value) / 100) * audio.duration;
        updateTrackTime();
    }
});

audio.addEventListener('play', () => {
    musicPlayer.classList.add('is-playing');
    playBtn.setAttribute('aria-label', 'Pause');
    playBtn.setAttribute('title', 'Pause');
});

audio.addEventListener('pause', () => {
    musicPlayer.classList.remove('is-playing');
    playBtn.setAttribute('aria-label', 'Play');
    playBtn.setAttribute('title', 'Play');
});

audio.addEventListener('loadedmetadata', updateTrackTime);
audio.addEventListener('durationchange', updateTrackTime);
audio.addEventListener('timeupdate', updateTrackTime);
audio.addEventListener('ended', () => {
    musicPlayer.classList.remove('is-playing');
});
