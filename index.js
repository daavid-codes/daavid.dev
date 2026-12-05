 // Matrix Background
        const canvas = document.getElementById('matrix-bg');
        const ctx = canvas.getContext('2d');

        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const katakana = 'アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブヅプエェケセテネヘメレヱゲゼデベペオォコソトノホモヨョロヲゴゾドボポヴッン';
        const latin = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const nums = '0123456789';
        const alphabet = katakana + latin + nums;

        const fontSize = 16;
        const columns = canvas.width / fontSize;

        const rainDrops = [];

        for (let x = 0; x < columns; x++) {
            rainDrops[x] = 1;
        }

        const draw = () => {
            ctx.fillStyle = 'rgba(10, 25, 47, 0.05)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.fillStyle = '#64ffda';
            ctx.font = fontSize + 'px monospace';

            for (let i = 0; i < rainDrops.length; i++) {
                const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
                ctx.fillText(text, i * fontSize, rainDrops[i] * fontSize);

                if (rainDrops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                    rainDrops[i] = 0;
                }
                rainDrops[i]++;
            }
        };

        setInterval(draw, 30);

        // Hero: a terminal that runs neofetch, then lets visitors type commands
        const heroTerm = document.getElementById('hero-term');

        if (heroTerm) {
            const out = document.getElementById('hero-out');
            const input = document.getElementById('hero-input');
            const prompt = document.getElementById('hero-prompt');
            const heroBody = document.getElementById('hero-body');
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const wait = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
            const history = [];
            let histPos = 0;

            // "Last login" uses the visitor's own clock, uptime counts from the birthday
            const now = new Date();
            const pad = n => String(n).padStart(2, ' ');
            document.getElementById('hero-date').textContent =
                `${now.toLocaleDateString('en-US', { weekday: 'short' })} ${now.toLocaleDateString('en-US', { month: 'short' })} ${pad(now.getDate())} ` +
                `${now.toTimeString().slice(0, 8)} ${now.getFullYear()}`;

            const born = new Date(2006, 1, 18);
            let y = now.getFullYear() - born.getFullYear();
            let m = now.getMonth() - born.getMonth();
            let d = now.getDate() - born.getDate();
            if (d < 0) { m--; d += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
            if (m < 0) { y--; m += 12; }
            const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
            document.getElementById('nf-uptime').textContent = `${plural(y, 'year')}, ${plural(m, 'month')}, ${plural(d, 'day')}`;

            // intro: type "neofetch", then reveal its output line by line
            const cmd = document.getElementById('hero-cmd');
            const typed = cmd.textContent;
            const reveal = [...heroTerm.querySelectorAll('.nf-logo, .nf-title, .nf-rule, .nf-row, .nf-colors, .hero-prompt, .hero-chips')];
            if (!reduceMotion) {
                cmd.textContent = '';
                reveal.forEach(el => el.classList.add('reveal'));
                (async () => {
                    await wait(500);
                    for (const ch of typed) { cmd.textContent += ch; await wait(70); }
                    await wait(250);
                    for (const el of reveal) { el.classList.add('shown'); await wait(60); }
                })();
            }

            // the neofetch logo: an extruded "D" spinning in 3D, rendered as ASCII (donut.c style)
            const logo = heroTerm.querySelector('.nf-logo');
            if (logo && getComputedStyle(logo).display !== 'none') {
                const COLS = 44, ROWS = 22, SHADES = '.,-~:;=!*#$@';
                // 2D outline of the D: a bar on the left plus a half-ellipse bowl, with a matching hole
                const inD = (x, y) => {
                    const outer = x >= -0.9 && (x <= 0.3 ? Math.abs(y) <= 1 : (x - 0.3) ** 2 / 0.6 ** 2 + y * y <= 1);
                    const hole = x >= -0.5 && (x <= 0.3 ? Math.abs(y) <= 0.6 : (x - 0.3) ** 2 / 0.27 ** 2 + y * y / 0.6 ** 2 <= 1);
                    return outer && !hole;
                };
                // sample the solid's surface once: front/back faces and the side walls, each with a normal
                const pts = [], STEP = 0.035, DEPTH = 0.3;
                for (let x = -1; x <= 1; x += STEP) {
                    for (let y = -1.05; y <= 1.05; y += STEP) {
                        if (!inD(x, y)) continue;
                        pts.push([x, y, -DEPTH, 0, 0, -1], [x, y, DEPTH, 0, 0, 1]);
                        let nx = 0, ny = 0;
                        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
                            if (!inD(x + dx * STEP, y + dy * STEP)) { nx += dx; ny += dy; }
                        }
                        const len = Math.hypot(nx, ny);
                        if (len) for (let z = -DEPTH; z <= DEPTH; z += STEP) pts.push([x, y, z, nx / len, ny / len, 0]);
                    }
                }
                const light = [-0.5, 0.6, -0.62].map(v => v / Math.hypot(0.5, 0.6, 0.62));
                const frame = t => {
                    const a = t * 0.0008, cA = Math.cos(a), sA = Math.sin(a);
                    const tilt = 0.25 * Math.sin(t * 0.0005), cT = Math.cos(tilt), sT = Math.sin(tilt);
                    const zbuf = new Float32Array(COLS * ROWS), chars = new Array(COLS * ROWS).fill(' ');
                    for (const [x, y, z, nx, ny, nz] of pts) {
                        // spin around Y, then tilt around X
                        const x1 = x * cA + z * sA, z1 = -x * sA + z * cA;
                        const y2 = y * cT - z1 * sT, z2 = y * sT + z1 * cT;
                        const nx1 = nx * cA + nz * sA, nz1 = -nx * sA + nz * cA;
                        const ny2 = ny * cT - nz1 * sT, nz2 = ny * sT + nz1 * cT;
                        const ooz = 1 / (z2 + 3.2);               // perspective
                        const c = Math.round(COLS / 2 + x1 * ooz * 50);
                        const r = Math.round(ROWS / 2 - y2 * ooz * 27);
                        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
                        const i = r * COLS + c;
                        if (ooz <= zbuf[i]) continue;
                        zbuf[i] = ooz;
                        const lum = nx1 * light[0] + ny2 * light[1] + nz2 * light[2];
                        chars[i] = SHADES[Math.max(0, Math.min(SHADES.length - 1, Math.floor(Math.max(lum, 0.02) * SHADES.length)))];
                    }
                    let txt = '';
                    for (let r = 0; r < ROWS; r++) txt += chars.slice(r * COLS, (r + 1) * COLS).join('') + '\n';
                    logo.textContent = txt;
                };
                if (reduceMotion) frame(-600);
                else {
                    let visible = true, last = 0;
                    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(logo);
                    const loop = t => {
                        if (visible && !document.hidden && t - last > 40) { frame(t); last = t; }
                        requestAnimationFrame(loop);
                    };
                    requestAnimationFrame(loop);
                }
            }

            const print = (text, cls = '') => {
                const p = document.createElement('p');
                p.textContent = text;
                if (cls) p.className = cls;
                out.appendChild(p);
            };
            const goTo = id => {
                const el = document.getElementById(id);
                if (el) setTimeout(() => el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }), reduceMotion ? 0 : 350);
            };
            // key/value lines like the cat output in the About and Contact terminals
            const printKV = (key, value, href) => {
                const p = document.createElement('p');
                const k = Object.assign(document.createElement('span'), { className: 'tok-type', textContent: key.padEnd(11) });
                const v = href
                    ? Object.assign(document.createElement('a'), { className: 'term-link', href, textContent: value })
                    : Object.assign(document.createElement('span'), { className: 'term-out', textContent: value });
                if (href && href.startsWith('http')) { v.target = '_blank'; v.rel = 'noopener'; }
                p.append(k, v);
                out.appendChild(p);
            };
            const openMail = () => {
                const tab = document.getElementById('tab-mail');
                goTo('contact');
                if (tab) setTimeout(() => tab.click(), reduceMotion ? 0 : 900);
            };
            const sections = ['about', 'studies', 'skills', 'projects', 'contact'];
            const commands = {
                help: () => {
                    print('Available commands:');
                    [['about studies skills projects contact', 'jump to a section'],
                     ['cat bio.txt  cat contact.txt', 'read a file'],
                     ['./contact.sh', 'send me a message'],
                     ['git log  cat Skills.java', 'studies & skills'],
                     ['whoami ls neofetch clear history', 'the usual'],
                     ['sudo hire-me', 'you know you want to']].forEach(([c, d]) => {
                        const row = document.createElement('p');
                        row.className = 'help-row';
                        row.append(Object.assign(document.createElement('span'), { textContent: c }),
                                   Object.assign(document.createElement('span'), { textContent: '# ' + d }));
                        out.appendChild(row);
                    });
                },
                whoami: () => print('Dávid Tóth - Software Engineering Student & Intern @ Morgan Stanley'),
                ls: () => print([...sections.map(x => x + '/'), 'bio.txt', 'contact.txt', 'contact.sh', 'Skills.java'].join('  ')),
                'ls -la': () => commands.ls(),
                'cat bio.txt': () => {
                    printKV('Born:', '2006.02.18');
                    printKV('Location:', 'Budapest, Hungary');
                    printKV('Education:', 'Student at ELTE - BSc in Software Engineering');
                },
                'cat contact.txt': () => {
                    printKV('Email:', 'david@daavid.dev', 'mailto:david@daavid.dev');
                    printKV('Phone:', '+36 70 608 4996', 'tel:+36706084996');
                    printKV('GitHub:', 'github.com/daavid-codes', 'https://github.com/daavid-codes');
                    printKV('LinkedIn:', 'linkedin.com/in/tothdavid1', 'https://linkedin.com/in/tothdavid1/');
                    print('# want to write me a message? run ./contact.sh', 'dim');
                },
                './contact.sh': () => { print('Starting contact.sh...', 'ok'); openMail(); },
                'bash contact.sh': () => commands['./contact.sh'](),
                'cat skills.java': () => { print('Opening Skills.java...', 'dim'); goTo('skills'); },
                'git log --graph --all': () => { print('Opening git log...', 'dim'); goTo('studies'); },
                'git log': () => commands['git log --graph --all'](),
                neofetch: () => { print('Already on screen ↑', 'dim'); heroTerm.scrollIntoView({ behavior: 'smooth' }); },
                clear: () => { out.textContent = ''; },
                history: () => history.forEach((h, i) => print(`  ${String(i + 1).padStart(3)}  ${h}`)),
                exit: () => { print('logout... just kidding, there is more below ↓', 'dim'); goTo('about'); },
                'rm -rf /': () => print('Nice try. Permission denied.', 'warn'),
                'sudo hire-me': async () => {
                    print('[sudo] password for visitor: ********', 'dim');
                    await wait(500);
                    print('Permission granted. Opening contact.sh...', 'ok');
                    openMail();
                }
            };
            sections.forEach(sec => {
                commands[sec] = () => { print(`cd ~/${sec}`, 'dim'); goTo(sec); };
            });

            const run = async raw => {
                const line = raw.trim().replace(/\s+/g, ' ');
                const echo = document.createElement('p');
                echo.className = 'cmd';
                echo.textContent = `david@daavid:~$ ${raw}`;
                out.appendChild(echo);
                if (!line) return;
                history.push(line);
                histPos = history.length;

                let key = line.toLowerCase();
                if (key.startsWith('cd ')) key = key.slice(3).replace(/^~?\/?|\/$/g, '');
                if (commands[key]) await commands[key]();
                else if (key.startsWith('cat ')) print(`cat: ${line.slice(4)}: No such file or directory`, 'warn');
                else if (key === 'cat') print('usage: cat <file>   try: cat bio.txt', 'dim');
                else if (key.startsWith('sudo ')) print('visitor is not in the sudoers file. This incident will be reported.', 'warn');
                else print(`bash: ${line.split(' ')[0]}: command not found. Type 'help' to see what works.`, 'warn');

                // keep the terminal from growing forever
                while (out.children.length > 40) out.firstChild.remove();
                input.scrollIntoView({ block: 'nearest' });
            };

            prompt.addEventListener('submit', e => {
                e.preventDefault();
                const value = input.value;
                input.value = '';
                run(value);
            });

            input.addEventListener('keydown', e => {
                if (e.key === 'ArrowUp' && histPos > 0) {
                    e.preventDefault();
                    input.value = history[--histPos];
                } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    histPos = Math.min(histPos + 1, history.length);
                    input.value = history[histPos] || '';
                } else if (e.key === 'Tab' && input.value.trim()) {
                    // tab completion, like a real shell
                    const v = input.value.trim().toLowerCase();
                    const match = Object.keys(commands).filter(c => c.startsWith(v));
                    if (match.length) {
                        e.preventDefault();
                        if (match.length === 1) input.value = match[0];
                        else print(match.join('  '), 'dim');
                    }
                }
            });

            heroTerm.querySelectorAll('.hero-chip').forEach(chip => chip.addEventListener('click', () => run(chip.dataset.cmd)));

            // clicking inside the terminal focuses the prompt (never on page load, so phones don't pop a keyboard)
            heroBody.addEventListener('click', e => {
                if (e.target.closest('button, a, input') || window.getSelection().toString()) return;
                input.focus({ preventScroll: true });
            });
        }


        // Scroll Indicator
        const scrollIndicator = document.querySelector('.scroll-indicator');

        const footer = document.querySelector('.status-footer');

        window.addEventListener('scroll', () => {
            // keep the button above the footer's status bar instead of covering it
            const lift = Math.max(0, window.innerHeight - footer.getBoundingClientRect().top);
            scrollIndicator.style.bottom = lift ? `calc(2rem + ${lift}px)` : '';
            if (window.pageYOffset > 300) {
                scrollIndicator.classList.add('active');
            } else {
                scrollIndicator.classList.remove('active');
            }
        });

        scrollIndicator.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });

        // Navbar: highlight the section on screen and show it as a path after the logo (daavid.dev/Skills)
        const logoPath = document.getElementById('logo-path');
        const navItems = [...document.querySelectorAll('.nav-links a')];
        const navSections = navItems.map(a => document.querySelector(a.getAttribute('href')));
        let currentSection = -1;

        const updateCurrentSection = () => {
            const line = window.innerHeight * 0.4;
            let idx = 0;
            navSections.forEach((sec, i) => { if (sec && sec.getBoundingClientRect().top <= line) idx = i; });
            // the last section may be too short to reach the line, so count the page bottom as it
            if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) idx = navSections.length - 1;
            if (idx === currentSection) return;
            currentSection = idx;
            navItems.forEach((a, i) => {
                a.classList.toggle('current', i === idx);
                if (i === idx) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
            });
            logoPath.textContent = navItems[idx].textContent.replace(/^\s*\d+\s*/, '');
        };

        window.addEventListener('scroll', updateCurrentSection, { passive: true });
        window.addEventListener('resize', updateCurrentSection);
        updateCurrentSection();

        // Mobile Menu
        const menuBtn = document.querySelector('.menu-btn');
        const navLinks = document.querySelector('.nav-links');

        menuBtn.addEventListener('click', () => {
            navLinks.classList.toggle('active');
        });

        // Smooth Scrolling
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();

                document.querySelector(this.getAttribute('href')).scrollIntoView({
                    behavior: 'smooth'
                });

                navLinks.classList.remove('active');
            });
        });

        // Animation on Scroll
        const fadeElements = document.querySelectorAll('.fade-in');

        const fadeInOnScroll = () => {
            fadeElements.forEach(element => {
                const elementTop = element.getBoundingClientRect().top;
                const windowHeight = window.innerHeight;

                if (elementTop < windowHeight - 100) {
                    element.style.opacity = 1;
                    element.style.transform = 'translateY(0)';
                }
            });
        };

        window.addEventListener('scroll', fadeInOnScroll);
        window.addEventListener('load', fadeInOnScroll);
        // Studies: git branch graph
        const gitGraph = document.getElementById('git-graph');

        const drawGitGraph = () => {
            if (!gitGraph) return;
            const svg = gitGraph.querySelector('.git-lines');
            const commits = [...gitGraph.querySelectorAll('.commit')];
            const pos = {};
            const color = c => getComputedStyle(c).getPropertyValue('--node-color').trim() || '#64ffda';

            commits.forEach(c => {
                const node = c.querySelector('.commit-node');
                // offsetTop/offsetLeft ignore the fade-in transform
                pos[c.dataset.id] = {
                    x: node.offsetLeft + node.offsetWidth / 2,
                    y: c.offsetTop + node.offsetTop + node.offsetHeight / 2,
                    lane: +c.dataset.lane,
                    color: color(c)
                };
            });

            const r = 18;
            const lines = [];
            const forks = [];
            const path = (d, stroke, cls = '') => `<path d="${d}" stroke="${stroke}" class="${cls}"/>`;
            const add = (d, stroke, cls) => lines.push(path(d, stroke, cls));
            // fork curves get a navy halo so they visibly pass over lanes they cross
            const addFork = (d, stroke) => forks.push(path(d, '', 'halo') + path(d, stroke));
            const topY = Math.min(...Object.values(pos).map(p => p.y));

            commits.forEach(c => {
                const child = pos[c.dataset.id];
                c.dataset.parents.split(' ').filter(Boolean).forEach(pid => {
                    const p = pos[pid];
                    if (p.lane === child.lane) {
                        add(`M${p.x} ${p.y} L${child.x} ${child.y}`, child.color);
                    } else if (child.lane > p.lane) {
                        // branch off: from the parent commit, or from the parent's line just below the child
                        const y = c.dataset.fork === 'below' ? child.y + 4 * r : p.y;
                        addFork(`M${p.x} ${y} C${p.x} ${y - r} ${child.x} ${y - r} ${child.x} ${y - 2 * r} L${child.x} ${child.y}`, child.color);
                    } else {
                        // merge: go straight up, then curve back into the target lane
                        add(`M${p.x} ${p.y} L${p.x} ${child.y + 2 * r} C${p.x} ${child.y + r} ${child.x} ${child.y + r} ${child.x} ${child.y}`, p.color);
                    }
                });
                // branches still in progress: solid up to the newest commit, dashed beyond it
                if (c.hasAttribute('data-open')) {
                    add(`M${child.x} ${child.y} L${child.x} ${topY}`, child.color);
                    add(`M${child.x} ${topY} L${child.x} 0`, child.color, 'open');
                }
            });

            // main keeps going above the last merge
            const mains = commits.filter(c => c.dataset.lane === '0');
            if (mains.length) {
                const top = pos[mains[0].dataset.id];
                add(`M${top.x} ${top.y} L${top.x} 0`, top.color, 'open');
            }

            const paths = [...lines, ...forks];
            svg.innerHTML = paths.join('');
        };

        window.addEventListener('load', drawGitGraph);
        window.addEventListener('resize', drawGitGraph);
        if (document.fonts) document.fonts.ready.then(drawGitGraph);
        drawGitGraph();

        // Contact: one terminal window with two tabs, contact.txt and an interactive ./contact.sh wizard.
        // Messages are delivered by Web3Forms (https://web3forms.com). The access key is meant to be
        // public; it only lets this form email the inbox it was created for.
        const WEB3FORMS_ACCESS_KEY = 'eccdeef6-f886-4d9c-b414-a0e6e0627fec';
        const contactTerm = document.getElementById('contact-term');

        if (contactTerm) {
            const form = document.getElementById('contact-form');
            const tabs = [...contactTerm.querySelectorAll('[role="tab"]')];
            const status = document.getElementById('contact-status');
            const cmd = document.getElementById('wiz-cmd');
            const body = document.getElementById('wiz-body');
            const log = document.getElementById('wiz-log');
            const steps = [...form.querySelectorAll('.wiz-step')];
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const sleep = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
            let current = -1;   // index of the active step, -1 before the wizard starts
            let started = false;
            let sending = false;

            const field = i => steps[i].querySelector('.wiz-input');
            const err = (i, text) => { steps[i].querySelector('.wiz-err').textContent = text ? `✗ ${text}` : ''; };
            const print = (text, cls = '') => {
                const p = document.createElement('p');
                p.textContent = text;
                if (cls) p.className = cls;
                log.appendChild(p);
                return p;
            };
            const autosize = el => {
                if (el.tagName !== 'TEXTAREA') return;
                el.style.height = 'auto';
                el.style.height = el.scrollHeight + 'px';
            };
            const updateStatus = () => {
                const mail = tabs[1].classList.contains('active');
                if (!mail) status.textContent = 'contact.txt';
                else if (current < 0) status.textContent = 'contact.sh';
                else status.textContent = `step ${Math.min(current + 1, steps.length)}/${steps.length}`;
            };

            // --- tabs ---
            const selectTab = (tab, focusTab = false) => {
                tabs.forEach(t => {
                    const on = t === tab;
                    t.classList.toggle('active', on);
                    t.setAttribute('aria-selected', on);
                    t.tabIndex = on ? 0 : -1;
                    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
                });
                if (focusTab) tab.focus();
                updateStatus();
                if (tab.id === 'tab-mail') startWizard();
            };
            tabs.forEach((tab, i) => {
                tab.addEventListener('click', () => selectTab(tab));
                tab.addEventListener('keydown', e => {
                    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                    e.preventDefault();
                    selectTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
                });
            });
            contactTerm.querySelectorAll('[data-open-tab]').forEach(btn =>
                btn.addEventListener('click', () => selectTab(document.getElementById(btn.dataset.openTab))));

            // --- wizard ---
            const activate = i => {
                current = i;
                steps.forEach((st, j) => {
                    st.hidden = j > i;
                    st.classList.toggle('done', j < i);
                    st.querySelector('.wiz-mark').textContent = j < i ? '✔' : '?';
                    field(j).readOnly = j < i;
                    field(j).tabIndex = j === i ? 0 : -1;
                });
                if (i < steps.length) {
                    field(i).focus({ preventScroll: true });
                    steps[i].scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
                }
                updateStatus();
            };

            async function startWizard() {
                if (started) {
                    if (current >= 0 && current < steps.length) field(current).focus({ preventScroll: true });
                    return;
                }
                started = true;
                for (const ch of './contact.sh') {
                    cmd.textContent += ch;
                    await sleep(45);
                }
                await sleep(250);
                body.hidden = false;
                activate(0);
            }

            const validate = i => {
                const el = field(i);
                const v = el.value.trim();
                switch (steps[i].dataset.step) {
                    case 'name': return v ? '' : 'name: cannot be empty';
                    case 'email':
                        if (!v) return 'email: cannot be empty';
                        return el.checkValidity() && /\S+@\S+\.\S+/.test(v) ? '' : `email: '${v}' is not a valid address`;
                    case 'message': return v ? '' : 'message: cannot be empty';
                    case 'confirm': return /^(y|yes|n|no)?$/i.test(v) ? '' : "please answer 'y' or 'n'";
                    default: return '';
                }
            };

            const next = async () => {
                if (sending || current < 0 || current >= steps.length) return;
                const problem = validate(current);
                err(current, problem);
                if (problem) { field(current).focus(); return; }

                if (steps[current].dataset.step !== 'confirm') { activate(current + 1); return; }

                if (/^n/i.test(field(current).value.trim())) {
                    // let them edit: walk through the answers again, keeping what they typed
                    field(current).value = '';
                    print('Okay, let\'s go through it again. Press Enter to keep an answer.');
                    activate(0);
                    return;
                }
                await send();
            };

            async function send() {
                sending = true;
                log.textContent = '';
                steps[current].classList.add('done');
                steps[current].querySelector('.wiz-mark').textContent = '✔';
                field(current).readOnly = true;
                current = steps.length;
                updateStatus();

                const data = Object.fromEntries(new FormData(form));
                const payload = {
                    access_key: WEB3FORMS_ACCESS_KEY,
                    from_name: 'daavid.dev contact form',
                    name: data.name.trim(),
                    email: data.email.trim(),
                    subject: data.subject.trim() ? `daavid.dev: ${data.subject.trim()}` : `daavid.dev: message from ${data.name.trim()}`,
                    message: data.message,
                    botcheck: !!data.botcheck
                };

                print('Connecting to mail server...');
                await sleep(300);
                const progress = print('Sending message [          ] 0%');
                let pct = 0;
                const timer = setInterval(() => {
                    pct = Math.min(pct + 10, 90);
                    progress.textContent = `Sending message [${'#'.repeat(pct / 10).padEnd(10)}] ${pct}%`;
                }, reduceMotion ? 1000 : 120);

                try {
                    const res = await fetch('https://api.web3forms.com/submit', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    const result = await res.json().catch(() => ({}));
                    if (!res.ok || !result.success) throw new Error(result.message || res.statusText);

                    clearInterval(timer);
                    progress.textContent = 'Sending message [##########] 100%';
                    print(`✓ Delivered. Thanks, ${payload.name}! I'll reply to ${payload.email} soon.`, 'ok');
                    finish('Send another message');
                } catch (e) {
                    clearInterval(timer);
                    console.error('Contact form failed:', e);
                    progress.textContent = 'Sending message [    failed]';
                    print('✗ Could not send your message. Please email me directly at david@daavid.dev.', 'fail');
                    finish('Try again', true);
                } finally {
                    sending = false;
                    updateStatus();
                }
            }

            function finish(label, keep = false) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'term-hint';
                btn.textContent = `↻ ${label}`;
                btn.addEventListener('click', () => {
                    log.textContent = '';
                    if (!keep) form.reset();
                    steps.forEach((st, i) => { err(i, ''); autosize(field(i)); });
                    field(steps.length - 1).value = '';
                    activate(keep ? steps.length - 1 : 0);
                });
                const p = document.createElement('p');
                p.appendChild(btn);
                log.appendChild(p);
                btn.focus({ preventScroll: true });
            }

            steps.forEach((st, i) => {
                const el = field(i);
                el.addEventListener('keydown', e => {
                    if (e.key === 'Enter' && !(el.tagName === 'TEXTAREA' && e.shiftKey)) {
                        e.preventDefault();
                        next();
                    }
                });
                el.addEventListener('input', () => { err(i, ''); autosize(el); });
                st.querySelector('.wiz-next').addEventListener('click', next);
            });

            // clicking anywhere in the terminal puts the cursor back in the active prompt
            form.addEventListener('click', e => {
                if (e.target.closest('button, input, textarea, a')) return;
                if (current >= 0 && current < steps.length && !window.getSelection().toString()) {
                    field(current).focus({ preventScroll: true });
                }
            });
            form.addEventListener('submit', e => { e.preventDefault(); next(); });
        }

        // Editor/terminal windows "type in" their lines when they scroll into view
        const typeObserver = new IntersectionObserver((entries, obs) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('typed');
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: 0.25 });
        document.querySelectorAll('.editor').forEach(el => typeObserver.observe(el));

        // Skills: click a line to move the cursor
        const editor = document.getElementById('skills-editor');

        if (editor) {
            const cursor = document.getElementById('editor-cursor');
            const lines = [...editor.querySelectorAll('.code-line')];

            lines.forEach((line, i) => {
                line.addEventListener('click', () => {
                    lines.forEach(l => l.classList.remove('active'));
                    line.classList.add('active');
                    const sel = window.getSelection();
                    const col = sel && sel.anchorNode && line.contains(sel.anchorNode) ? sel.anchorOffset + 1 : 1;
                    cursor.textContent = `Ln ${i + 1}, Col ${col}`;
                });
            });
            lines[0].classList.add('active');
        }
