document.addEventListener("DOMContentLoaded", () => {
    // Page parts and screen checks.
    const nav = document.querySelector("nav");
    const navContainer = document.querySelector(".nav-container");
    const menuToggle = document.getElementById("playerMenuToggle");
    const links = document.querySelectorAll(".jump-link");
    const curtain = document.getElementById("topCurtain");
    const backToTop = document.getElementById("backToTop");
    const mobileQuery = window.matchMedia("(max-width: 1025px)");
    const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canHover = () => !mobileQuery.matches && hoverQuery.matches;
    const isMenuMode = () => menuToggle && getComputedStyle(menuToggle).display !== "none";

    // Intro: draw red box around Find Player, then flash jersey numbers (desktop only).
    let introDone = false;
    const intro = gsap.timeline({ defaults: { ease: "sine.inOut" }, onComplete: () => (introDone = true) });
    const outline = document.getElementById("outline");
    if (outline) {
        const length = outline.getTotalLength();
        gsap.set(outline, { strokeDasharray: length, strokeDashoffset: length });
        intro.to(outline, { strokeDashoffset: 0, duration: 2.5, ease: "power2.inOut" });
    }
    if (!mobileQuery.matches) {
        intro.to(links, { backgroundColor: "var(--courage-red)", scale: 1.1, duration: 0.2, stagger: { each: 0.06, from: "end" } }, "-=1.0");
        intro.to(links, { backgroundColor: "var(--courage-navy)", scale: 1, duration: 0.6, stagger: 0.04 });
    }

    // Curtain: drop navy curtain, jump page behind it, lift curtain. No motion wanted = plain jump.
    let curtainBusy = false;
    function coverJump(scroll) {
        if (reduceMotion.matches) return scroll("instant");
        if (!curtain) return scroll("smooth");
        if (curtainBusy) return;
        curtainBusy = true;
        const inner = curtain.querySelector(".curtain-inner");
        gsap.timeline({ onComplete: () => { gsap.set(curtain, { autoAlpha: 0 }); curtainBusy = false; } })
            .set(curtain, { autoAlpha: 1, yPercent: -100 })
            .set(inner, { autoAlpha: 0, y: 24 })
            .to(curtain, { yPercent: 0, duration: 0.6, ease: "power3.inOut" })
            .to(inner, { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, "-=0.15")
            .add(() => scroll("instant"))
            .to(curtain, { yPercent: -100, duration: 0.7, ease: "power3.inOut" }, "+=0.7");
    }

    // Phone menu: open/close.
    function setMenuOpen(open) {
        if (!navContainer || !menuToggle) return;
        navContainer.classList.toggle("menu-open", open);
        menuToggle.setAttribute("aria-expanded", String(open));
    }
    menuToggle?.addEventListener("click", () => setMenuOpen(!navContainer.classList.contains("menu-open")));

    // Floating name: player name pops up over hovered jersey number.
    const clearFloatingNames = () => document.querySelectorAll(".floating-name").forEach((n) => n.remove());
    function showFloatingName(link) {
        const name = link.dataset.name;
        if (!name) return;
        clearFloatingNames();
        const rect = link.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const floater = Object.assign(document.createElement("div"), { className: "floating-name", innerText: name });
        document.body.appendChild(floater);
        gsap.set(floater, { left: rect.left + rect.width / 2, top, xPercent: -50, opacity: 0, scale: 0.5 });
        gsap.timeline({ onComplete: () => floater.remove() })
            .to(floater, { top: top - 48, opacity: 1, scale: 1.08, duration: 1.0, ease: "power1.out" })
            .to(floater, { x: 9, duration: 0.16, ease: "sine.inOut", repeat: 1, yoyo: true }, "-=0.68")
            .to(floater, { opacity: 0, top: top - 62, duration: 0.38, delay: 0.1, ease: "power1.in" });
    }

    // Screen size change: wipe leftover intro/hover styles from jersey numbers.
    function resetLinkStyles() {
        gsap.set(links, { clearProps: "backgroundColor,scale,transform" });
        if (mobileQuery.matches) clearFloatingNames();
    }
    resetLinkStyles();
    mobileQuery.addEventListener("change", resetLinkStyles);
    hoverQuery.addEventListener("change", resetLinkStyles);

    // Jersey numbers: hover = grow + show name; click = close menu, curtain jump to player.
    links.forEach((link) => {
        link.addEventListener("mouseenter", () => {
            if (!canHover() || !introDone) return;
            gsap.to(link, { scale: 1.07, duration: 0.18, ease: "power2.out", overwrite: true });
            showFloatingName(link);
        });
        link.addEventListener("mouseleave", () => {
            if (!canHover()) return;
            gsap.to(link, { scale: 1, duration: 0.2, ease: "power2.out", overwrite: true });
        });
        link.addEventListener("click", (e) => {
            e.preventDefault();
            const target = document.querySelector(link.getAttribute("href"));
            if (!target) return;
            // Phone: land just under sticky header. Desktop: CSS scroll-margin handles it.
            const menuMode = isMenuMode();
            setMenuOpen(false);
            coverJump((behavior) => {
                if (!menuMode) return target.scrollIntoView({ behavior, block: "start" });
                const top = target.getBoundingClientRect().top + window.scrollY - (nav?.offsetHeight || 0) - 8;
                window.scrollTo({ top: Math.max(top, 0), behavior });
            });
        });
    });

    // Back to Top: show after 500px scrolled; click = curtain jump to top.
    if (backToTop) {
        let shown = false;
        const update = () => {
            const show = window.scrollY > 500;
            if (show !== shown) gsap.to(backToTop, { autoAlpha: (shown = show) ? 1 : 0, duration: 0.3 });
        };
        window.addEventListener("scroll", update, { passive: true });
        update();
        backToTop.addEventListener("click", () => coverJump((behavior) => window.scrollTo({ top: 0, behavior })));
    }
});
