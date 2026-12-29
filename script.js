(function () {
    'use strict';

    const root = document.documentElement;
    const $ = function (id) { return document.getElementById(id); };
    const header = $('site-header');
    const themeToggle = $('theme-toggle');
    const menuToggle = $('menu-toggle');
    const langButtons = Array.from(document.querySelectorAll('#lang-switch button'));
    const navLinks = Array.from(document.querySelectorAll('.site-nav a'));
    const wide = window.matchMedia('(min-width: 761px)');
    let lang = localStorage.getItem('language') === 'en' ? 'en' : 'pt';

    /* Labels that depend on state; visible copy lives in data-pt / data-en */
    const LABELS = {
        pt: { dark: 'Usar tema escuro', light: 'Usar tema claro', open: 'Abrir menu', close: 'Fechar menu', nav: 'Principal', langs: 'Idioma' },
        en: { dark: 'Use dark theme', light: 'Use light theme', open: 'Open menu', close: 'Close menu', nav: 'Main', langs: 'Language' }
    };

    function syncLabels() {
        const l = LABELS[lang];
        const open = header.classList.contains('is-open');
        const theme = root.getAttribute('data-theme') === 'light' ? l.dark : l.light;
        themeToggle.setAttribute('aria-label', theme);
        themeToggle.title = theme;
        menuToggle.setAttribute('aria-label', open ? l.close : l.open);
        menuToggle.setAttribute('aria-expanded', String(open));
        $('site-nav').setAttribute('aria-label', l.nav);
        $('lang-switch').setAttribute('aria-label', l.langs);
    }

    function applyLanguage() {
        document.querySelectorAll('[data-pt][data-en]').forEach(function (el) {
            el.textContent = el.getAttribute('data-' + lang);
        });
        root.lang = lang === 'pt' ? 'pt-BR' : 'en';
        langButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === lang)); });
        syncLabels();
        renderApp();
        document.dispatchEvent(new Event('site:language'));  // figures.js redraws its text
    }

    langButtons.forEach(function (b) {
        b.addEventListener('click', function () {
            lang = b.dataset.lang;
            localStorage.setItem('language', lang);
            applyLanguage();
        });
    });

    themeToggle.addEventListener('click', function () {
        const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        root.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        syncLabels();
    });

    /* ---------- App window ----------
       kind: which filter it belongs to. state: which group it is listed under. */
    const ITEMS = [
        { id: 'crta', kind: 'edu', state: 'doing', title: ['CRTA', 'CRTA'], meta: ['CyberWarFare Labs', 'CyberWarFare Labs'],
          text: ['Certificação de red team da CyberWarFare Labs.', 'Red team certification from CyberWarFare Labs.'], links: [['#formacao', 'Ver formação', 'See education']] },
        { id: 'bounty', kind: 'work', state: 'doing', title: ['Bug bounty', 'Bug bounty'], meta: ['HackerOne, Bugcrowd', 'HackerOne, Bugcrowd'],
          text: ['Prática independente de testes de segurança em aplicações web. Estou começando.', 'Independent security testing of web applications. I am just getting started.'], links: [['#experiencia', 'Ver experiência', 'See experience']] },
        { id: 'idciber', kind: 'work', state: 'doing', title: ['Comitê Público do IDCiber', 'IDCiber Public Committee'], meta: ['Membro', 'Member'],
          text: ['Membro do Comitê Público do Instituto de Defesa Cibernética.', 'Member of the Public Committee of Instituto de Defesa Cibernética, a Brazilian cyber defence institute.'], links: [['#experiencia', 'Ver experiência', 'See experience']] },
        { id: 'hunter', kind: 'project', state: 'live', title: ['PoC Hunter', 'PoC Hunter'], meta: ['Python', 'Python'], tech: 'Python, NIST NVD, CISA KEV',
          text: ['Busca exploits públicos de uma CVE e dá uma nota de confiança a cada repositório.', 'Finds public exploits for a CVE and gives every repository a trust score.'], links: [['https://github.com/jturini/PoC_Hunter', 'Código', 'Code'], ['#p-hunter', 'Ver demonstração', 'See the demo']] },
        { id: 'pync', kind: 'project', state: 'live', title: ['PyNC', 'PyNC'], meta: ['Python', 'Python'], tech: 'Python, Sockets, TCP',
          text: ['Ferramenta de rede feita com sockets TCP para praticar a comunicação em baixo nível.', 'A network tool built on TCP sockets to practise low-level communication.'], links: [['https://github.com/jturini/python-netcat', 'Código', 'Code'], ['#p-pycat', 'Ver demonstração', 'See the demo']] },
        { id: 'cnn', kind: 'project', state: 'live', title: ['Detecção de Câncer Cerebral', 'Brain Cancer Detection'], meta: ['PyTorch', 'PyTorch'], tech: 'Python, PyTorch, Streamlit',
          text: ['Rede neural convolucional com 96% de acurácia. Projeto de estudo, sem uso diagnóstico.', 'A convolutional neural network with 96% accuracy. A study project, not for diagnostic use.'], links: [['https://github.com/jturini/brain-cancer-detection-cnn', 'Código', 'Code'], ['https://cancerdetectionproject.streamlit.app/', 'Abrir aplicação', 'Open the app']] },
        { id: 'tomcat', kind: 'article', state: 'live', title: ['Hacking into a misconfigured Apache Tomcat webserver (and defending it later)', 'Hacking into a misconfigured Apache Tomcat webserver (and defending it later)'], meta: ['6 ago 2025', 'Aug 6, 2025'],
          text: ['Como explorar falhas comuns em servidores Tomcat mal configurados e, depois, como fechá-las.', 'How to exploit common flaws in misconfigured Tomcat servers, and then how to close them.'], links: [['https://medium.com/@cyberturini/hacking-into-a-misconfigured-apache-tomcat-webserver-and-defending-it-later-a373345956ee', 'Ler o artigo', 'Read the article']] },
        { id: 'protocols', kind: 'article', state: 'live', title: ['Simplifying Cybersecurity: What Network Protocols Are and Why You Should Actually Learn Them', 'Simplifying Cybersecurity: What Network Protocols Are and Why You Should Actually Learn Them'], meta: ['29 jul 2025', 'Jul 29, 2025'],
          text: ['O que são protocolos de rede e por que quem trabalha com segurança precisa entendê-los de verdade.', 'What network protocols are, and why anyone working in security needs to really understand them.'], links: [['https://medium.com/@cyberturini/simplifying-cybersecurity-what-network-protocols-are-and-why-you-should-actually-learn-them-f1b143d69554', 'Ler o artigo', 'Read the article']] },
        { id: 'sense', kind: 'project', state: 'done', title: ['SecureSense Live', 'SecureSense Live'], meta: ['VS Code', 'VS Code'], tech: 'SAST, IA',
          text: ['Extensão para VS Code que usa IA para identificar vulnerabilidades no código.', 'A VS Code extension that uses AI to spot vulnerabilities in code.'], links: [['#p-sense', 'Ver demonstração', 'See the demo']] },
        { id: 'prosinha', kind: 'project', state: 'done', title: ['Prosinha', 'Prosinha'], meta: ['Protótipo', 'Prototype'],
          text: ['Protótipo de aplicativo com cartões visuais para apoiar a comunicação de crianças autistas. Participei do desenvolvimento.', 'A prototype app with visual cards that supports communication for autistic children. I was part of the team that developed it.'], links: [] },
        { id: 'degree', kind: 'edu', state: 'done', title: ['Ciência da Computação', 'Computer Science'], meta: ['UNISAGRADO', 'UNISAGRADO'],
          text: ['Bacharelado concluído na UNISAGRADO, em Bauru.', 'Bachelor’s degree completed at UNISAGRADO, in Bauru.'], links: [['#formacao', 'Ver formação', 'See education']] },
        { id: 'support', kind: 'work', state: 'done', title: ['Suporte de TI, Help Desk N1 e N2', 'IT Support, L1 and L2 Help Desk'], meta: ['Teknoluvas', 'Teknoluvas'],
          text: ['Único responsável pelos chamados de cerca de 35 usuários, de janeiro a agosto de 2026.', 'Solely responsible for tickets from around 35 users, from January to August 2026.'], links: [['#experiencia', 'Ver experiência', 'See experience']] },
        { id: 'network', kind: 'work', state: 'done', title: ['Estágio em Infraestrutura de Redes', 'Network Infrastructure Internship'], meta: ['REVAL', 'REVAL'],
          text: ['Monitoramento com Zabbix e Grafana, firewall SonicWall e controle de acesso, de março a junho de 2025.', 'Monitoring with Zabbix and Grafana, SonicWall firewall and access control, from March to June 2025.'], links: [['#experiencia', 'Ver experiência', 'See experience']] }
    ];
    const STATES = { doing: ['Em andamento', 'In progress'], live: ['Publicado', 'Published'], done: ['Concluído', 'Completed'] };
    const FILTERS = [['all', 'Tudo', 'Everything'], ['project', 'Projetos', 'Projects'], ['article', 'Artigos', 'Writing'], ['work', 'Experiência', 'Experience'], ['edu', 'Formação', 'Education']];
    const KINDS = { project: ['Projeto', 'Project'], article: ['Artigo', 'Article'], work: ['Experiência', 'Experience'], edu: ['Formação', 'Education'] };
    let filter = 'all';
    let selected = 'hunter';

    function el(tag, cls, text) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    }
    function statusIcon(state) {
        const icon = el('i', 'status ' + (state === 'doing' ? 'doing' : 'done'));
        icon.setAttribute('aria-hidden', 'true');
        return icon;
    }

    function renderApp() {
        const L = lang === 'pt' ? 0 : 1;
        const shown = ITEMS.filter(function (it) { return filter === 'all' || it.kind === filter; });
        if (!shown.some(function (it) { return it.id === selected; })) selected = shown[0].id;

        document.dispatchEvent(new Event('app:before'));
        const filters = $('filters');
        filters.setAttribute('aria-label', L ? 'Filter the list' : 'Filtrar a lista');
        filters.replaceChildren.apply(filters, FILTERS.map(function (f) {
            const b = el('button', '', f[1 + L]);
            b.type = 'button';
            b.dataset.filter = f[0];
            b.setAttribute('aria-pressed', String(f[0] === filter));
            b.append(el('span', '', ITEMS.filter(function (it) { return f[0] === 'all' || it.kind === f[0]; }).length));
            return b;
        }));

        const list = $('list');
        list.replaceChildren();
        Object.keys(STATES).forEach(function (state) {
            const group = shown.filter(function (it) { return it.state === state; });
            if (!group.length) return;
            const head = el('div', 'group', STATES[state][L]);
            head.append(el('span', '', group.length));
            list.append(head);
            group.forEach(function (it) {
                const row = el('button', 'item');
                row.type = 'button';
                row.dataset.item = it.id;
                if (it.id === selected) row.setAttribute('aria-current', 'true');
                row.append(statusIcon(state), el('b', '', it.title[L]), el('span', '', it.meta[L]));
                list.append(row);
            });
        });

        const it = ITEMS.find(function (x) { return x.id === selected; });
        const props = el('dl');
        const status = el('dd');
        status.append(statusIcon(it.state), STATES[it.state][L]);
        props.append(el('dt', '', 'Status'), status, el('dt', '', L ? 'Type' : 'Tipo'), el('dd', '', KINDS[it.kind][L]));
        if (it.tech) props.append(el('dt', '', L ? 'Built with' : 'Feito com'), el('dd', '', it.tech));
        if (it.kind === 'article') props.append(el('dt', '', L ? 'Date' : 'Data'), el('dd', '', it.meta[L]));
        const links = el('div', 'links');
        it.links.forEach(function (k) {
            const a = el('a', 'btn', k[1 + L]);
            a.href = k[0];
            if (k[0][0] !== '#') { a.target = '_blank'; a.rel = 'noopener'; }
            links.append(a);
        });
        $('detail').replaceChildren(el('h2', '', it.title[L]), el('p', '', it.text[L]), props, links);
        document.dispatchEvent(new Event('app:after'));  // interactions.js animates the change
    }

    $('filters').addEventListener('click', function (e) {
        const b = e.target.closest('button');
        if (!b) return;
        filter = b.dataset.filter;
        renderApp();
        $('filters').querySelector('[data-filter="' + filter + '"]').focus();
    });
    function select(id) {
        selected = id;
        const top = $('list').scrollTop;
        renderApp();
        $('list').scrollTop = top;
        $('list').querySelector('[data-item="' + id + '"]').focus({ preventScroll: true });
        // On phones the details sit below the list, so bring them into view
        if (window.innerWidth <= 760) $('detail').scrollIntoView({ block: 'nearest' });
    }
    $('list').addEventListener('click', function (e) {
        const b = e.target.closest('.item');
        if (b) select(b.dataset.item);
    });
    $('list').addEventListener('keydown', function (e) {
        const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const rows = Array.from($('list').querySelectorAll('.item'));
        const next = rows[rows.indexOf(document.activeElement) + step];
        if (next) select(next.dataset.item);
    });

    /* ---------- Mobile menu ---------- */
    function setMenu(open) {
        if (open === header.classList.contains('is-open')) return;
        header.classList.toggle('is-open', open);
        document.dispatchEvent(new CustomEvent('site:menu', { detail: open }));
        syncLabels();
    }
    menuToggle.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
    navLinks.forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('click', function (e) { if (!header.contains(e.target)) setMenu(false); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && header.classList.contains('is-open')) {
            setMenu(false);
            menuToggle.focus();
        }
    });

    wide.addEventListener('change', function () { setMenu(false); });

    /* ---------- Header turns into a bar once the page scrolls ---------- */
    function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- Current section in the nav ---------- */
    const spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            navLinks.forEach(function (a) {
                if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
                else a.removeAttribute('aria-current');
            });
            document.dispatchEvent(new Event('site:section'));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main > section').forEach(function (s) { spy.observe(s); });

    $('year').textContent = new Date().getFullYear();
    applyLanguage();
})();
