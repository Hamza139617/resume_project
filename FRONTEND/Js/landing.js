(() => {
    const menuButton = document.getElementById("mobileMenuButton");
    const mobileMenu = document.getElementById("mobileMenu");

    function setMenuOpen(open) {
        mobileMenu.classList.toggle("hidden", !open);
        menuButton.setAttribute("aria-expanded", String(open));
    }

    menuButton.addEventListener("click", () => {
        setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });
    mobileMenu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuOpen(false));
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            menuButton.focus();
        }
    });

    const { gsap, ScrollTrigger, Lenis } = window;
    if (!gsap || !ScrollTrigger) return;

    gsap.registerPlugin(ScrollTrigger);

    const header = document.querySelector("[data-site-header]");
    const tour = document.getElementById("how-it-works");
    const stage = tour.querySelector("[data-tour-stage]");
    const scenes = Array.from(tour.querySelectorAll(".landing-demo-card"));
    const steps = Array.from(tour.querySelectorAll(".landing-demo-nav a"));
    const media = gsap.matchMedia();
    let lenis = null;
    let tourTrigger = null;

    function headerOffset() {
        return Math.ceil(header.getBoundingClientRect().bottom) + 12;
    }

    function getFragmentTarget(hash) {
        return document.getElementById(hash.slice(1));
    }

    function scrollToTarget(target, immediate = false) {
        const step = scenes.indexOf(target);
        const destination = tourTrigger && step !== -1
            ? tourTrigger.start + (tourTrigger.end - tourTrigger.start) * ((step + 0.45) / scenes.length)
            : Math.max(0, window.scrollY + target.getBoundingClientRect().top - headerOffset());

        if (lenis) {
            lenis.scrollTo(destination, { immediate });
        } else {
            window.scrollTo({ top: destination, behavior: immediate ? "instant" : "smooth" });
        }
    }

    document.addEventListener("click", (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href^="#"]');
        if (!link) return;
        const target = getFragmentTarget(link.hash);
        if (!target || (!lenis && !(tourTrigger && scenes.includes(target)))) return;

        event.preventDefault();
        if (location.hash !== link.hash) history.pushState(null, "", link.hash);
        scrollToTarget(target);
    });

    window.addEventListener("hashchange", () => {
        const target = getFragmentTarget(location.hash);
        if (tourTrigger && scenes.includes(target)) scrollToTarget(target, true);
    });

    media.add("(prefers-reduced-motion: no-preference)", () => {
        if (Lenis) {
            const scrolling = new Lenis({ lerp: 0.085, smoothWheel: true, syncTouch: false });
            const tick = (time) => scrolling.raf(time * 1000);
            lenis = scrolling;
            scrolling.on("scroll", ScrollTrigger.update);
            gsap.ticker.add(tick);
            gsap.ticker.lagSmoothing(0);

            return () => {
                gsap.ticker.remove(tick);
                gsap.ticker.lagSmoothing(500, 33);
                scrolling.destroy();
                lenis = null;
            };
        }
    });

    media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.timeline({ defaults: { ease: "power3.out" } })
            .from("[data-hero-line]", { yPercent: 106, duration: 1.02, stagger: 0.13 }, 0)
            .from("[data-hero-intro]", { y: 16, autoAlpha: 0, duration: 0.7, stagger: 0.11 }, 0.2)
            .from("[data-hero-preview]", { y: 38, autoAlpha: 0, duration: 0.9 }, 0.45);

        for (const element of document.querySelectorAll("[data-scroll-reveal]")) {
            gsap.from(element, {
                y: 26,
                autoAlpha: 0,
                duration: 0.85,
                ease: "power3.out",
                scrollTrigger: { trigger: element, start: "top 88%", once: true },
            });
        }

        const featureGrid = document.querySelector("[data-feature-grid]");
        gsap.from(featureGrid.children, {
            y: 25,
            autoAlpha: 0,
            duration: 0.7,
            stagger: 0.09,
            ease: "power3.out",
            scrollTrigger: { trigger: featureGrid, start: "top 85%", once: true },
        });

        for (const layer of document.querySelectorAll("[data-parallax]")) {
            const section = layer.closest("section");
            gsap.to(layer, {
                y: Number(layer.dataset.parallax),
                ease: "none",
                scrollTrigger: {
                    trigger: section,
                    start: section.hasAttribute("data-hero") ? "top top" : "top bottom",
                    end: "bottom top",
                    scrub: 0.6,
                },
            });
        }
    });

    media.add("(min-width: 60rem) and (min-height: 44rem) and (prefers-reduced-motion: no-preference)", () => {
        tour.classList.add("is-pinned");
        gsap.set(scenes.slice(1), { autoAlpha: 0, y: 18 });
        const progressBar = tour.querySelector(".landing-demo-progress span");
        gsap.set(progressBar, { scaleX: 0 });

        let activeStep = -1;

        function selectStep(step) {
            if (step === activeStep) return;
            activeStep = step;
            scenes.forEach((scene, index) => {
                scene.inert = index !== step;
                if (index === step) {
                    steps[index].setAttribute("aria-current", "step");
                } else {
                    steps[index].removeAttribute("aria-current");
                }
            });
        }

        const sequence = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
                id: "paidagogos-tour",
                trigger: stage,
                start: () => `top top+=${headerOffset()}`,
                end: () => `+=${Math.round(window.innerHeight * 1.65)}`,
                pin: true,
                scrub: 0.45,
                anticipatePin: 1,
                invalidateOnRefresh: true,
            },
        });

        sequence.to(progressBar, { scaleX: 1, duration: scenes.length }, 0);
        for (let index = 1; index < scenes.length; index += 1) {
            const transitionStart = index - 0.18;
            sequence
                .to(scenes[index - 1], { autoAlpha: 0, y: -18, duration: 0.36 }, transitionStart)
                .to(scenes[index], { autoAlpha: 1, y: 0, duration: 0.36 }, transitionStart);
        }

        selectStep(0);
        sequence.eventCallback("onUpdate", () => {
            selectStep(Math.min(scenes.length - 1, Math.floor(sequence.time())));
        });
        tourTrigger = sequence.scrollTrigger;

        return () => {
            tourTrigger = null;
            tour.classList.remove("is-pinned");
            scenes.forEach((scene, index) => {
                scene.inert = false;
                steps[index].removeAttribute("aria-current");
            });
        };
    });

    ScrollTrigger.refresh();
    if (lenis) lenis.resize();

    const initialHash = location.hash;
    if (initialHash) {
        // The browser can seek to a fragment during load. Align it after the pin spacer is in place.
        const alignInitialTarget = () => {
            requestAnimationFrame(() => requestAnimationFrame(() => {
                if (location.hash !== initialHash) return;
                const target = getFragmentTarget(initialHash);
                if (!target || (!lenis && !tourTrigger)) return;
                ScrollTrigger.refresh();
                if (lenis) lenis.resize();
                scrollToTarget(target, true);
            }));
        };
        if (document.readyState === "complete") {
            alignInitialTarget();
        } else {
            window.addEventListener("load", alignInitialTarget, { once: true });
        }
    }
})();
