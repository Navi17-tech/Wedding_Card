/* ============================================
   PREMIUM 3D HINDU WEDDING INVITATION
   Interactive Application Logic
   ============================================ */

(function () {
    'use strict';

    // ============ DOM REFERENCES ============
    const canvas = document.getElementById('particleCanvas');
    const ctx = canvas.getContext('2d');
    const petalsContainer = document.getElementById('petalsContainer');
    const homeScreen = document.getElementById('homeScreen');
    const navBtns = document.querySelectorAll('.nav-btn');
    const backBtns = document.querySelectorAll('.back-btn');
    const blessingBtn = document.getElementById('blessingBtn');
    const blessingModal = document.getElementById('blessingModal');
    const blessingClose = document.getElementById('blessingClose');
    const blessingPetals = document.getElementById('blessingPetals');
    const transitionOverlay = document.getElementById('transitionOverlay');
    const mainCard = document.getElementById('mainCard');

    // ============ STATE ============
    let currentSection = null;
    let isTransitioning = false;
    let particles = [];
    let animationId = null;

    // ============ AUDIO SYSTEM (MP3 Files) ============
    const FADE_DURATION = 800; // ms for fade in/out

    // Audio file mapping
    const audioFiles = {
        opening: 'blessing.mp3.mpeg',
        engagement: 'saagai.mp3.mpeg',
        mehendi: 'mehndi.mp3.mpeg',
        haldi: 'haldi.mp3.mpeg',
        sangeet: 'sangeet.mp3.mpeg',
        wedding: 'wedding.mp3.mpeg',
        reception: 'reception.mp3.mpeg',
        blessing: 'blessing.mp3.mpeg'
    };

    // Audio instances
    const audioPlayers = {};
    let currentAudio = null; // currently playing section audio
    let openingAudio = null; // reference to opening song

    function initAudio() {
        // Pre-create all audio elements
        Object.entries(audioFiles).forEach(([key, src]) => {
            const audio = new Audio(src);
            audio.preload = 'auto';
            audio.volume = 0;

            if (key === 'opening') {
                audio.loop = true; // Opening song loops
                openingAudio = audio;
            } else {
                audio.loop = true; // Section songs also loop while section is open
            }

            audioPlayers[key] = audio;
        });
    }

    // Smooth fade in
    function fadeIn(audio, duration, maxVolume) {
        if (!audio) return;
        maxVolume = maxVolume || 1.0;
        audio.volume = 0;

        const promise = audio.play();
        if (promise) {
            promise.catch(() => {
                // Autoplay blocked - will try again on next interaction
            });
        }

        const steps = 20;
        const stepTime = duration / steps;
        const volumeStep = maxVolume / steps;
        let step = 0;

        const fadeInterval = setInterval(() => {
            step++;
            if (step >= steps) {
                audio.volume = maxVolume;
                clearInterval(fadeInterval);
                return;
            }
            audio.volume = Math.min(maxVolume, volumeStep * step);
        }, stepTime);

        return fadeInterval;
    }

    // Smooth fade out
    function fadeOut(audio, duration, callback) {
        if (!audio || audio.paused) {
            if (callback) callback();
            return;
        }

        const startVolume = audio.volume;
        if (startVolume === 0) {
            audio.pause();
            if (callback) callback();
            return;
        }

        const steps = 20;
        const stepTime = duration / steps;
        const volumeStep = startVolume / steps;
        let step = 0;

        const fadeInterval = setInterval(() => {
            step++;
            if (step >= steps) {
                audio.volume = 0;
                audio.pause();
                audio.currentTime = 0;
                clearInterval(fadeInterval);
                if (callback) callback();
                return;
            }
            audio.volume = Math.max(0, startVolume - (volumeStep * step));
        }, stepTime);

        return fadeInterval;
    }

    // Play opening song
    function playOpeningSong() {
        if (!openingAudio) return;
        fadeIn(openingAudio, FADE_DURATION, 0.7);
        currentAudio = null; // opening is tracked separately
    }

    // Play section song (fades out opening, fades in section)
    function playSectionSong(sectionId) {
        const sectionAudio = audioPlayers[sectionId];
        if (!sectionAudio) return;

        // Fade out opening song
        if (openingAudio && !openingAudio.paused) {
            fadeOut(openingAudio, FADE_DURATION);
        }

        // Fade out any previous section audio
        if (currentAudio && !currentAudio.paused) {
            fadeOut(currentAudio, 300);
        }

        // Fade in section song after a brief delay
        setTimeout(() => {
            sectionAudio.currentTime = 0;
            fadeIn(sectionAudio, FADE_DURATION, 0.8);
            currentAudio = sectionAudio;
        }, 400);
    }

    // Stop section song and resume opening
    function stopSectionSong() {
        if (currentAudio && !currentAudio.paused) {
            fadeOut(currentAudio, FADE_DURATION, () => {
                // Resume opening song after section fades out
                if (openingAudio) {
                    fadeIn(openingAudio, FADE_DURATION, 0.7);
                }
            });
        } else {
            // No section audio playing, just resume opening
            if (openingAudio) {
                fadeIn(openingAudio, FADE_DURATION, 0.7);
            }
        }
        currentAudio = null;
    }

    // Play blessing song
    function playBlessingSong() {
        const blessingAudio = audioPlayers['blessing'];
        if (!blessingAudio) return;

        // Fade out whatever is playing
        if (openingAudio && !openingAudio.paused) {
            fadeOut(openingAudio, FADE_DURATION);
        }
        if (currentAudio && !currentAudio.paused) {
            fadeOut(currentAudio, FADE_DURATION);
        }

        setTimeout(() => {
            blessingAudio.currentTime = 0;
            fadeIn(blessingAudio, FADE_DURATION, 0.8);
            currentAudio = blessingAudio;
        }, 400);
    }

    // Stop blessing song
    function stopBlessingSong() {
        const blessingAudio = audioPlayers['blessing'];
        if (blessingAudio && !blessingAudio.paused) {
            fadeOut(blessingAudio, FADE_DURATION, () => {
                // Resume opening
                if (openingAudio) {
                    fadeIn(openingAudio, FADE_DURATION, 0.7);
                }
            });
        } else {
            if (openingAudio) {
                fadeIn(openingAudio, FADE_DURATION, 0.7);
            }
        }
        currentAudio = null;
    }

    // ============ INITIALIZATION ============
    function init() {
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        initParticles();
        startParticleAnimation();
        createFloatingPetals();
        initAudio();
        setupNavigation();
        setupBlessing();
        setup3DCardEffect();
        createSectionParticles();
    }

    // ============ CANVAS PARTICLE SYSTEM ============
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    class Particle {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * canvas.width;
            this.y = Math.random() * canvas.height;
            this.size = Math.random() * 2.5 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.3;
            this.speedY = (Math.random() - 0.5) * 0.3 - 0.15;
            this.opacity = Math.random() * 0.5 + 0.1;
            this.opacityDir = Math.random() > 0.5 ? 1 : -1;
            this.hue = 35 + Math.random() * 15; // Gold hue range
            this.lightness = 60 + Math.random() * 20;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.opacity += this.opacityDir * 0.003;

            if (this.opacity > 0.7) this.opacityDir = -1;
            if (this.opacity < 0.05) this.opacityDir = 1;

            if (this.x < -10 || this.x > canvas.width + 10 ||
                this.y < -10 || this.y > canvas.height + 10) {
                this.reset();
                this.y = canvas.height + 10;
            }
        }

        draw() {
            ctx.save();
            ctx.globalAlpha = this.opacity;
            ctx.fillStyle = `hsl(${this.hue}, 70%, ${this.lightness}%)`;
            ctx.shadowColor = `hsl(${this.hue}, 70%, ${this.lightness}%)`;
            ctx.shadowBlur = this.size * 4;
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function initParticles() {
        const count = Math.min(80, Math.floor((canvas.width * canvas.height) / 8000));
        particles = [];
        for (let i = 0; i < count; i++) {
            particles.push(new Particle());
        }
    }

    function startParticleAnimation() {
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => {
                p.update();
                p.draw();
            });
            animationId = requestAnimationFrame(animate);
        }
        animate();
    }

    // ============ FLOATING PETALS ============
    function createFloatingPetals() {
        const petalCount = 12;
        for (let i = 0; i < petalCount; i++) {
            createPetal(petalsContainer, i * 1.5);
        }
    }

    function createPetal(container, delay) {
        const petal = document.createElement('div');
        petal.className = 'petal';
        petal.style.left = Math.random() * 100 + '%';
        petal.style.animationDuration = (8 + Math.random() * 8) + 's';
        petal.style.animationDelay = delay + 's';
        petal.style.width = (12 + Math.random() * 16) + 'px';
        petal.style.height = (8 + Math.random() * 10) + 'px';

        const hue = 340 + Math.random() * 30;
        petal.style.background = `radial-gradient(ellipse, hsla(${hue}, 60%, 65%, 0.5), hsla(${hue}, 50%, 50%, 0.3))`;

        container.appendChild(petal);
    }

    // ============ 3D CARD PARALLAX EFFECT ============
    function setup3DCardEffect() {
        if (!mainCard) return;

        // Touch/Mouse parallax
        let ticking = false;

        function handleMove(clientX, clientY) {
            if (ticking) return;
            ticking = true;

            requestAnimationFrame(() => {
                const rect = mainCard.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;
                const rotateY = ((clientX - centerX) / rect.width) * 8;
                const rotateX = -((clientY - centerY) / rect.height) * 8;

                mainCard.style.transform = `translateY(${-Math.sin(Date.now() / 500) * 8}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
                ticking = false;
            });
        }

        document.addEventListener('mousemove', (e) => {
            if (currentSection) return;
            handleMove(e.clientX, e.clientY);
        });

        document.addEventListener('touchmove', (e) => {
            if (currentSection) return;
            const touch = e.touches[0];
            handleMove(touch.clientX, touch.clientY);
        }, { passive: true });

        // Reset on mouse leave
        document.addEventListener('mouseleave', () => {
            if (currentSection) return;
            mainCard.style.transform = '';
        });

        // Gyroscope support (mobile)
        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', (e) => {
                if (currentSection) return;
                const gamma = e.gamma || 0; // left-right
                const beta = e.beta || 0; // front-back
                const rotateY = (gamma / 45) * 10;
                const rotateX = ((beta - 45) / 45) * 10;
                mainCard.style.transform = `rotateX(${Math.max(-15, Math.min(15, rotateX))}deg) rotateY(${Math.max(-15, Math.min(15, rotateY))}deg)`;
            }, { passive: true });
        }
    }

    // ============ NAVIGATION ============
    function setupNavigation() {
        navBtns.forEach(btn => {
            // Click handler
            btn.addEventListener('click', () => {
                if (isTransitioning) return;
                const sectionId = btn.dataset.section;
                openSection(sectionId, btn);
            });
        });

        backBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                if (isTransitioning) return;
                closeSection();
            });
        });
    }

    // ============ SECTION TRANSITIONS ============
    function openSection(sectionId, triggerBtn) {
        isTransitioning = true;
        currentSection = sectionId;

        const section = document.getElementById(sectionId);
        if (!section) return;

        // Create swirl particles from button position
        if (triggerBtn) {
            const rect = triggerBtn.getBoundingClientRect();
            createSwirlParticles(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }

        // Show transition overlay
        transitionOverlay.classList.add('active');

        setTimeout(() => {
            homeScreen.classList.remove('active');
            section.style.opacity = '0';
            section.style.visibility = 'visible';
            section.classList.add('active', 'entering');

            // Play section-specific song (fades out opening)
            playSectionSong(sectionId);

            // Start section particles
            startSectionParticles(section);

            // Start fireworks for reception
            if (sectionId === 'reception') {
                startFireworks();
            }

            setTimeout(() => {
                section.style.opacity = '1';
                transitionOverlay.classList.remove('active');
                section.classList.remove('entering');
                isTransitioning = false;
            }, 700);
        }, 300);
    }

    function closeSection() {
        if (!currentSection) return;
        isTransitioning = true;

        const section = document.getElementById(currentSection);

        // Create reverse swirl
        createSwirlParticles(window.innerWidth / 2, window.innerHeight / 2, true);

        // Show overlay
        transitionOverlay.classList.add('active');

        // Stop section song and resume opening
        stopSectionSong();

        section.classList.add('exiting');

        setTimeout(() => {
            section.classList.remove('active', 'exiting');
            section.style.opacity = '0';
            section.style.visibility = 'hidden';
            homeScreen.classList.add('active');

            // Clear section particles
            clearSectionParticles(section);

            currentSection = null;

            setTimeout(() => {
                transitionOverlay.classList.remove('active');
                isTransitioning = false;
            }, 300);
        }, 500);
    }

    // ============ SWIRL PARTICLES ============
    function createSwirlParticles(cx, cy, reverse) {
        const count = 20;
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            particle.className = 'swirl-particle';

            const angle = (i / count) * Math.PI * 2;
            const distance = 150 + Math.random() * 200;
            const tx = Math.cos(angle) * distance * (reverse ? -0.5 : 1);
            const ty = Math.sin(angle) * distance * (reverse ? -0.5 : 1);

            particle.style.cssText = `
                left: ${cx}px;
                top: ${cy}px;
                width: ${4 + Math.random() * 6}px;
                height: ${4 + Math.random() * 6}px;
                background: radial-gradient(circle, rgba(212, 168, 83, 0.9), rgba(212, 168, 83, 0.3));
                --tx: ${tx}px;
                --ty: ${ty}px;
                animation-delay: ${i * 20}ms;
            `;

            document.body.appendChild(particle);

            setTimeout(() => {
                particle.remove();
            }, 900);
        }
    }

    // ============ SECTION PARTICLES ============
    function createSectionParticles() {
        document.querySelectorAll('.section-particles').forEach(container => {
            // Pre-create placeholder particles (hidden initially)
            for (let i = 0; i < 15; i++) {
                const p = document.createElement('div');
                p.className = 'section-particle';
                p.style.cssText = `
                    left: ${Math.random() * 100}%;
                    width: ${3 + Math.random() * 6}px;
                    height: ${3 + Math.random() * 6}px;
                    animation-duration: ${5 + Math.random() * 8}s;
                    animation-delay: ${Math.random() * 5}s;
                    opacity: 0;
                `;
                container.appendChild(p);
            }
        });
    }

    function startSectionParticles(section) {
        const particles = section.querySelectorAll('.section-particle');
        particles.forEach(p => {
            p.style.animationPlayState = 'running';
        });
    }

    function clearSectionParticles(section) {
        const particles = section.querySelectorAll('.section-particle');
        particles.forEach(p => {
            p.style.animationPlayState = 'paused';
        });
    }

    // ============ FIREWORKS (Reception) ============
    let fireworksInterval = null;

    function startFireworks() {
        const container = document.getElementById('fireworksContainer');
        if (!container) return;

        fireworksInterval = setInterval(() => {
            if (currentSection !== 'reception') {
                clearInterval(fireworksInterval);
                return;
            }
            launchFirework(container);
        }, 1500);

        // Initial burst
        for (let i = 0; i < 3; i++) {
            setTimeout(() => launchFirework(container), i * 500);
        }
    }

    function launchFirework(container) {
        const x = 10 + Math.random() * 80; // % position
        const y = 10 + Math.random() * 40;
        const colors = ['#ff6b6b', '#ffd93d', '#6bcb77', '#4d96ff', '#ff6fff', '#ffffff'];
        const color = colors[Math.floor(Math.random() * colors.length)];

        const sparkCount = 12;
        for (let i = 0; i < sparkCount; i++) {
            const spark = document.createElement('div');
            const angle = (i / sparkCount) * Math.PI * 2;
            const distance = 30 + Math.random() * 50;
            const dx = Math.cos(angle) * distance;
            const dy = Math.sin(angle) * distance;

            spark.className = 'firework';
            spark.style.cssText = `
                left: ${x}%;
                top: ${y}%;
                background: ${color};
                box-shadow: 0 0 6px ${color}, 0 0 12px ${color};
                width: ${3 + Math.random() * 4}px;
                height: ${3 + Math.random() * 4}px;
                animation: fireworkSpark 1s ease-out forwards;
            `;

            // Custom animation via JS
            spark.animate([
                { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0 }
            ], {
                duration: 1000 + Math.random() * 500,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                fill: 'forwards'
            });

            container.appendChild(spark);

            setTimeout(() => spark.remove(), 1600);
        }
    }

    // ============ BLESSING MODAL ============
    function setupBlessing() {
        blessingBtn.addEventListener('click', () => {
            openBlessing();
        });

        blessingClose.addEventListener('click', () => {
            closeBlessing();
        });
    }

    function openBlessing() {
        blessingModal.classList.add('active');
        createBlessingPetals();
        playBlessingSong();
    }

    function closeBlessing() {
        blessingModal.classList.remove('active');
        stopBlessingSong();
        setTimeout(() => {
            blessingPetals.innerHTML = '';
        }, 600);
    }

    function createBlessingPetals() {
        blessingPetals.innerHTML = '';
        for (let i = 0; i < 25; i++) {
            const petal = document.createElement('div');
            petal.className = 'blessing-petal';
            petal.style.left = Math.random() * 100 + '%';
            petal.style.animationDuration = (3 + Math.random() * 4) + 's';
            petal.style.animationDelay = Math.random() * 3 + 's';

            const size = 10 + Math.random() * 15;
            petal.style.width = size + 'px';
            petal.style.height = (size * 0.7) + 'px';

            blessingPetals.appendChild(petal);
        }
    }

    // ============ INITIAL INTERACTION — Start Opening Song ============
    let hasInteracted = false;

    function firstInteraction() {
        if (hasInteracted) return;
        hasInteracted = true;

        // Start the opening song with fade-in
        playOpeningSong();

        document.removeEventListener('click', firstInteraction);
        document.removeEventListener('touchstart', firstInteraction);
    }

    document.addEventListener('click', firstInteraction);
    document.addEventListener('touchstart', firstInteraction, { passive: true });

    // ============ START ============
    document.addEventListener('DOMContentLoaded', init);

    // Fallback if DOMContentLoaded already fired
    if (document.readyState !== 'loading') {
        init();
    }

})();
