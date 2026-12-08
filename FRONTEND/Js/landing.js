(() => {
    const menuButton = document.getElementById("mobileMenuButton");
    const menu = document.getElementById("mobileMenu");

    function setMenuOpen(open) {
        menu.classList.toggle("is-open", open);
        menuButton.setAttribute("aria-expanded", String(open));
    }

    menuButton.addEventListener("click", () => {
        setMenuOpen(menuButton.getAttribute("aria-expanded") !== "true");
    });
    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => setMenuOpen(false));
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
            setMenuOpen(false);
            menuButton.focus();
        }
    });

    async function loadMissingMotionScripts() {
        const fallbacks = document.getElementById("motion-cdn").content.querySelectorAll("script");
        for (const fallback of fallbacks) {
            if (window[fallback.dataset.global]) continue;

            await new Promise((resolve) => {
                const script = document.createElement("script");
                script.src = fallback.src;
                script.crossOrigin = fallback.crossOrigin;
                script.onload = resolve;
                script.onerror = resolve;
                document.head.append(script);
            });
        }
    }

    function startMotion() {
        const { gsap, ScrollTrigger, Lenis } = window;
        if (!gsap || !ScrollTrigger) return;
        gsap.registerPlugin(ScrollTrigger);

        const header = document.querySelector("[data-site-header]");
        const track = document.querySelector("[data-demo-track]");
        const pin = document.querySelector("[data-demo-pin]");
        const scenes = Array.from(track.querySelectorAll(".demo-scene"));
        const stepLinks = Array.from(track.querySelectorAll(".walkthrough-steps a"));
        const motion = gsap.matchMedia();
        let lenis = null;
        let tourTrigger = null;

        function scrollToAnchor(hash, immediate = false) {
            const target = document.getElementById(hash.slice(1));
            if (!target) return;

            const step = scenes.indexOf(target);
            const destination = tourTrigger && step !== -1
                ? tourTrigger.start + (tourTrigger.end - tourTrigger.start) * ((step + 0.45) / scenes.length)
                : Math.max(0, scrollY + target.getBoundingClientRect().top - header.offsetHeight - 14);

            if (lenis) {
                lenis.scrollTo(destination, { immediate });
            } else {
                window.scrollTo({ top: destination, behavior: immediate ? "instant" : "smooth" });
            }
        }

        document.addEventListener("click", (event) => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            const link = event.target.closest('a[href^="#"]');
            if (!link || link.classList.contains("skip-link")) return;

            const target = document.getElementById(link.hash.slice(1));
            if (!target || (!lenis && !(tourTrigger && scenes.includes(target)))) return;

            event.preventDefault();
            if (location.hash !== link.hash) history.pushState(null, "", link.hash);
            scrollToAnchor(link.hash);
        });

        window.addEventListener("hashchange", () => {
            const target = document.getElementById(location.hash.slice(1));
            if (tourTrigger && scenes.includes(target)) scrollToAnchor(location.hash, true);
        });

        motion.add("(prefers-reduced-motion: no-preference)", () => {
            let disposeScrolling;
            if (Lenis) {
                const scrolling = new Lenis({ lerp: 0.08, smoothWheel: true, syncTouch: false });
                const tick = (seconds) => scrolling.raf(seconds * 1000);
                lenis = scrolling;
                scrolling.on("scroll", ScrollTrigger.update);
                gsap.ticker.add(tick);
                gsap.ticker.lagSmoothing(0);
                disposeScrolling = () => {
                    gsap.ticker.remove(tick);
                    gsap.ticker.lagSmoothing(500, 33);
                    scrolling.destroy();
                    lenis = null;
                };
            }

            gsap.timeline({ defaults: { ease: "power3.out" } })
                .from("[data-hero-reveal]", { opacity: 0, y: 27, duration: 0.82, stagger: 0.11 }, 0)
                .from("[data-hero-art]", { opacity: 0, y: 38, duration: 1.05 }, 0.12);

            const heroTrigger = { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: 0.4 };

            gsap.to("[data-hero-copy]", {
                opacity: 0.1, y: -48, ease: "none",
                scrollTrigger: { ...heroTrigger, start: "top -12%", end: "bottom 28%" },
            });

            const depth = {
                photo: { from: { yPercent: -8 }, to: { yPercent: 10 } },
                card: { from: { y: 0 }, to: { y: -132 } },
                orbit: { from: { y: -28, rotation: -14 }, to: { y: 148, rotation: 6 } },
            };

            for (const layer of document.querySelectorAll("[data-parallax]")) {
                const { from, to } = depth[layer.dataset.parallax];
                gsap.fromTo(layer, from, { ...to, ease: "none", scrollTrigger: heroTrigger });
            }

            for (const element of document.querySelectorAll("[data-scroll-fade]")) {
                gsap.timeline({
                    defaults: { ease: "none" },
                    scrollTrigger: { trigger: element, start: "top 96%", end: "bottom 9%", scrub: 0.35 },
                })
                    .fromTo(element, { opacity: 0.18, y: 25 }, { opacity: 1, y: 0, duration: 0.27 }, 0)
                    .to(element, { opacity: 0.2, y: -20, duration: 0.26 }, 0.74);
            }

            return disposeScrolling;
        });

        motion.add("(min-height: 32rem) and (prefers-reduced-motion: no-preference)", () => {
            track.classList.add("is-enhanced");
            const pinOffset = () => parseFloat(getComputedStyle(pin).top);
            if (pin.offsetHeight + pinOffset() + 12 > innerHeight) {
                track.classList.remove("is-enhanced");
                return;
            }
            const progressBar = track.querySelector(".walkthrough-progress span");
            gsap.set(progressBar, { scaleX: 0 });
            gsap.set(scenes.slice(1), { autoAlpha: 0, y: 19 });
            let activeStep = -1;

            function selectStep(step) {
                if (activeStep === step) return;
                activeStep = step;
                scenes.forEach((scene, index) => {
                    scene.inert = index !== step;
                    if (index === step) {
                        stepLinks[index].setAttribute("aria-current", "step");
                    } else {
                        stepLinks[index].removeAttribute("aria-current");
                    }
                });
            }

            const sequence = gsap.timeline({
                defaults: { ease: "none" },
                scrollTrigger: {
                    id: "paidagogos-walkthrough",
                    trigger: track,
                    start: () => `top top+=${pinOffset()}`,
                    end: () => `+=${track.offsetHeight - pin.offsetHeight}`,
                    scrub: 0.35,
                    invalidateOnRefresh: true,
                },
            });

            sequence.to(progressBar, { scaleX: 1, duration: scenes.length }, 0);
            for (let step = 1; step < scenes.length; step += 1) {
                const transition = step - 0.18;
                sequence
                    .to(scenes[step - 1], { autoAlpha: 0, y: -19, duration: 0.36 }, transition)
                    .to(scenes[step], { autoAlpha: 1, y: 0, duration: 0.36 }, transition);
            }

            selectStep(0);
            sequence.eventCallback("onUpdate", () => {
                selectStep(Math.min(scenes.length - 1, Math.floor(sequence.time())));
            });
            tourTrigger = sequence.scrollTrigger;

            return () => {
                track.classList.remove("is-enhanced");
                tourTrigger = null;
                scenes.forEach((scene, index) => {
                    scene.inert = false;
                    stepLinks[index].removeAttribute("aria-current");
                });
            };
        });

        ScrollTrigger.refresh();
        lenis?.resize();

        const initialHash = location.hash;
        if (initialHash && (lenis || tourTrigger)) {
            // Let the browser finish its initial fragment scroll before aligning the walkthrough.
            const alignInitialAnchor = () => requestAnimationFrame(() => requestAnimationFrame(() => {
                if (location.hash !== initialHash) return;
                ScrollTrigger.refresh();
                lenis?.resize();
                scrollToAnchor(initialHash, true);
            }));
            if (document.readyState === "complete") {
                alignInitialAnchor();
            } else {
                window.addEventListener("load", alignInitialAnchor, { once: true });
            }
        }
    }

    if (window.gsap && window.ScrollTrigger && window.Lenis) {
        startMotion();
    } else {
        loadMissingMotionScripts().then(startMotion);
    }
})();
