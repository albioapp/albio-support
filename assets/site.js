(function () {
      'use strict';

      var root = document.documentElement;
      var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      var reducedTransparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
      var supportsScrollTimeline = Boolean(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));

      /* Progressive Blink-only SVG backdrop refraction; Safari keeps clean -webkit-backdrop-filter */
      if ('chrome' in window && !reducedTransparency.matches) {
        root.classList.add('blink-refract');
      }

      /* ---------------------------------------------------------
         1. ADAPTIVE LIQUID GLASS HEADER TONE OVER LIGHT/DARK SCENES
         --------------------------------------------------------- */
      var siteHeader = document.getElementById('site-header');
      var themedBands = Array.prototype.slice.call(document.querySelectorAll('[data-header-theme]'));

      if (siteHeader && themedBands.length) {
        function syncHeaderTone() {
          var probeY = 38;
          var activeTheme = 'dark';
          for (var i = 0; i < themedBands.length; i++) {
            var rect = themedBands[i].getBoundingClientRect();
            if (rect.top <= probeY && rect.bottom > probeY) {
              activeTheme = themedBands[i].getAttribute('data-header-theme') || 'dark';
              break;
            }
          }
          siteHeader.classList.toggle('is-on-light', activeTheme === 'light');
        }

        function requestHeaderSync() {
          syncHeaderTone();
        }

        window.addEventListener('scroll', requestHeaderSync, { passive: true });
        window.addEventListener('resize', requestHeaderSync, { passive: true });
        syncHeaderTone();
      }

      /* ---------------------------------------------------------
         2. HERO INTERACTIVE COMPARISON CURTAIN (Pointer + Keyboard)
         --------------------------------------------------------- */
      var stage = document.getElementById('hero-compare');
      var handle = document.getElementById('compare-handle');
      var pillBefore = document.getElementById('pill-before');
      var pillAfter = document.getElementById('pill-after');
      var modeButtons = document.querySelectorAll('[data-stage-mode]');

      if (stage && handle) {
        var currentSplit = 50;
        var animFrame = 0;
        var dragging = false;

        function clamp(v, min, max) {
          return Math.min(max, Math.max(min, v));
        }

        function describeSplit(val) {
          if (val >= 95) return stage.getAttribute('data-before-text');
          if (val <= 5) return stage.getAttribute('data-after-text');
          return stage.getAttribute('data-split-text').replace('{a}', Math.round(val)).replace('{b}', Math.round(100 - val));
        }

        function renderSplit(val) {
          currentSplit = clamp(val, 0, 100);
          stage.style.setProperty('--split', currentSplit.toFixed(2));
          handle.setAttribute('aria-valuenow', String(Math.round(currentSplit)));
          handle.setAttribute('aria-valuetext', describeSplit(currentSplit));

          if (pillBefore) pillBefore.style.opacity = currentSplit < 14 ? '0' : '1';
          if (pillAfter) pillAfter.style.opacity = currentSplit > 86 ? '0' : '1';

          var activeMode = currentSplit >= 98 ? 'before' : (currentSplit <= 2 ? 'after' : 'split');
          modeButtons.forEach(function (btn) {
            btn.setAttribute('aria-pressed', String(btn.getAttribute('data-stage-mode') === activeMode));
          });
        }

        function animateTo(target) {
          cancelAnimationFrame(animFrame);
          if (reducedMotion.matches) {
            renderSplit(target);
            return;
          }
          var start = currentSplit;
          var diff = target - start;
          if (Math.abs(diff) < 0.2) {
            renderSplit(target);
            return;
          }
          var t0 = performance.now();
          var duration = 420;
          function tick(now) {
            var p = Math.min(1, (now - t0) / duration);
            var eased = 1 - Math.pow(1 - p, 3);
            renderSplit(start + diff * eased);
            if (p < 1) {
              animFrame = requestAnimationFrame(tick);
            }
          }
          animFrame = requestAnimationFrame(tick);
        }

        function updateFromClientX(clientX) {
          var rect = stage.getBoundingClientRect();
          if (!rect.width) return;
          var pct = ((clientX - rect.left) / rect.width) * 100;
          renderSplit(pct);
        }

        stage.addEventListener('pointerdown', function (e) {
          if (e.target.closest('.stage-dock')) return;
          cancelAnimationFrame(animFrame);
          dragging = true;
          if (stage.setPointerCapture) {
            try { stage.setPointerCapture(e.pointerId); } catch (err) {}
          }
          updateFromClientX(e.clientX);
        });

        stage.addEventListener('pointermove', function (e) {
          if (!dragging) return;
          updateFromClientX(e.clientX);
        });

        function stopDrag(e) {
          if (!dragging) return;
          dragging = false;
          if (stage.releasePointerCapture && e && e.pointerId != null) {
            try { stage.releasePointerCapture(e.pointerId); } catch (err) {}
          }
        }

        stage.addEventListener('pointerup', stopDrag);
        stage.addEventListener('pointercancel', stopDrag);

        handle.addEventListener('keydown', function (e) {
          var step = e.shiftKey ? 10 : 4;
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            cancelAnimationFrame(animFrame);
            renderSplit(currentSplit - step);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            cancelAnimationFrame(animFrame);
            renderSplit(currentSplit + step);
          } else if (e.key === 'PageDown') {
            e.preventDefault();
            animateTo(currentSplit - 15);
          } else if (e.key === 'PageUp') {
            e.preventDefault();
            animateTo(currentSplit + 15);
          } else if (e.key === 'Home') {
            e.preventDefault();
            animateTo(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            animateTo(100);
          }
        });

        modeButtons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            var mode = btn.getAttribute('data-stage-mode');
            if (mode === 'before') animateTo(100);
            else if (mode === 'after') animateTo(0);
            else animateTo(50);
          });
        });

        renderSplit(50);
      }

      /* ---------------------------------------------------------
         3. FAMILY AUTO-ROTATE (SCROLL FALLBACK + MANUAL TOGGLE)
         --------------------------------------------------------- */
      var familyStage = document.getElementById('family-stage');
      var familyBefore = document.getElementById('family-before');
      var familyAfter = document.getElementById('family-after');

      if (familyStage && familyBefore && familyAfter) {
        familyStage.style.cursor = 'pointer';

        function markFamilyManual() {
          familyStage.classList.add('is-manual');
          familyStage.classList.add('is-turned');
        }

        familyBefore.addEventListener('change', markFamilyManual);
        familyAfter.addEventListener('change', markFamilyManual);

        familyStage.addEventListener('click', function (e) {
          if (e.target.closest('.rotate-switch-dock')) return;
          markFamilyManual();
          if (familyBefore.checked) {
            familyAfter.checked = true;
          } else {
            familyBefore.checked = true;
          }
        });

        /* Fallback for browsers without CSS scroll-driven animation-timeline */
        if (!supportsScrollTimeline && !reducedMotion.matches && 'IntersectionObserver' in window) {
          familyStage.classList.add('js-scroll-rotate');
          var rotateIO = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                familyStage.classList.add('is-turned');
                rotateIO.unobserve(familyStage);
              }
            });
          }, { threshold: 0.42 });
          rotateIO.observe(familyStage);
        }
      }

      /* ---------------------------------------------------------
         4. ARCHIVE PRINTS GATHER (INTERSECTIONOBSERVER FALLBACK)
         --------------------------------------------------------- */
      var archiveGallery = document.getElementById('archive-gallery');
      if (archiveGallery && !supportsScrollTimeline && !reducedMotion.matches && 'IntersectionObserver' in window) {
        archiveGallery.classList.add('js-scatter-ready');
        var archiveIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              archiveGallery.classList.add('is-gathered');
              archiveIO.unobserve(archiveGallery);
            }
          });
        }, { threshold: 0.22 });
        archiveIO.observe(archiveGallery);
      }

      /* ---------------------------------------------------------
         5. APP WINDOW ZONE HIGHLIGHTER
         --------------------------------------------------------- */
      var windowVisual = document.getElementById('window-visual');
      var zoneButtons = document.querySelectorAll('[data-window-zone]');
      var zoneCards = document.querySelectorAll('[data-zone-card]');

      if (windowVisual && zoneButtons.length) {
        function setWindowZone(zone) {
          windowVisual.setAttribute('data-zone', zone);
          zoneButtons.forEach(function (btn) {
            btn.setAttribute('aria-pressed', String(btn.getAttribute('data-window-zone') === zone));
          });
          zoneCards.forEach(function (card) {
            card.classList.toggle('is-active', card.getAttribute('data-zone-card') === zone);
          });
        }

        zoneButtons.forEach(function (btn) {
          btn.addEventListener('click', function () {
            setWindowZone(btn.getAttribute('data-window-zone'));
          });
        });

        zoneCards.forEach(function (card) {
          card.style.cursor = 'pointer';
          card.addEventListener('click', function () {
            var z = card.getAttribute('data-zone-card');
            setWindowZone(windowVisual.getAttribute('data-zone') === z ? 'all' : z);
          });
        });
      }

      /* ---------------------------------------------------------
         6. MENUS: CLOSE ON OUTSIDE CLICK, LINK CLICK & ESCAPE
         --------------------------------------------------------- */
      var langPicker = document.getElementById('lang-picker');
      var mobileMenu = document.getElementById('mobile-menu');

      document.addEventListener('click', function (e) {
        if (langPicker && langPicker.open && !langPicker.contains(e.target)) {
          langPicker.open = false;
        }
        if (mobileMenu && mobileMenu.open && !mobileMenu.contains(e.target)) {
          mobileMenu.open = false;
        }
      });

      document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        if (langPicker && langPicker.open) {
          langPicker.open = false;
          var ls = langPicker.querySelector('summary');
          if (ls) ls.focus();
        }
        if (mobileMenu && mobileMenu.open) {
          mobileMenu.open = false;
          var ms = mobileMenu.querySelector('summary');
          if (ms) ms.focus();
        }
      });

      if (mobileMenu) {
        mobileMenu.querySelectorAll('a').forEach(function (link) {
          link.addEventListener('click', function () {
            mobileMenu.open = false;
          });
        });
      }
    })();
